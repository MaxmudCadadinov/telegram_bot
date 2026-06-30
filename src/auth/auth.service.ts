import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import type { CookieOptions, Request, Response } from 'express';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { AdminEntity } from '../users/adminEntity';
import { AdminService } from '../users/users.service';
import { LoginDto, UpdateAdminCredentialsDto } from './dto';
import {
  ACCESS_TOKEN_LIFETIME_MS,
  ADMIN_ACCESS_COOKIE,
} from './auth.constants';
import {
  createUserAgentFingerprint,
  getCookieValue,
  getRequestUserAgent,
} from './auth.helpers';

@Injectable()
export class AuthService {
  private static readonly BCRYPT_HASH_PATTERN =
    /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;
  private static readonly FAKE_PASSWORD_HASH =
    '$2b$12$PGvmfomEhLXx7swYBwk48OnEMk3Q50Xfhyfcbn3LqPhtfTWDvLtG2';

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,

    @InjectRepository(AdminEntity)
    private readonly adminRepo: Repository<AdminEntity>,

    private readonly adminService: AdminService,
  ) {}

  private isPasswordHashed(value: string) {
    return AuthService.BCRYPT_HASH_PATTERN.test(value);
  }

  private getAccessTokenSecret() {
    const secret = this.configService.get<string>('ACCESS_TOKEN_SECRET');

    if (!secret) {
      throw new Error('ACCESS_TOKEN_SECRET environment variable is required');
    }

    return secret;
  }

  private getCookieOptions(): CookieOptions {
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';

    return {
      httpOnly: true,
      sameSite: 'strict',
      secure: isProduction,
      path: '/',
      maxAge: ACCESS_TOKEN_LIFETIME_MS,
      priority: 'high',
    };
  }

  applyNoStoreHeaders(response: Response) {
    response.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, proxy-revalidate',
    );
    response.setHeader('Pragma', 'no-cache');
    response.setHeader('Expires', '0');
  }

  setAuthCookie(response: Response, accessToken: string) {
    response.cookie(
      ADMIN_ACCESS_COOKIE,
      accessToken,
      this.getCookieOptions(),
    );
  }

  clearAuthCookie(response: Response) {
    response.clearCookie(ADMIN_ACCESS_COOKIE, this.getCookieOptions());
  }

  hasValidAdminSession(request: Request) {
    const accessToken = getCookieValue(request, ADMIN_ACCESS_COOKIE);

    if (!accessToken) {
      return false;
    }

    try {
      const payload = this.jwtService.verify(accessToken, {
        secret: this.getAccessTokenSecret(),
      }) as { uafp?: string };

      if (!payload?.uafp) {
        return false;
      }

      return (
        payload.uafp ===
        createUserAgentFingerprint(getRequestUserAgent(request))
      );
    } catch {
      return false;
    }
  }

  async login(dto: LoginDto, userAgent?: string) {
    const admin = await this.adminRepo.findOne({
      where: { login: dto.login },
    });
    console.log('admin', admin);
    if (!admin) {
      await bcrypt.compare(dto.password, AuthService.FAKE_PASSWORD_HASH);
      throw new UnauthorizedException('Неверный логин или пароль');
    }

    const passwordMatches = this.isPasswordHashed(admin.password)
      ? await bcrypt.compare(dto.password, admin.password)
      : admin.password === dto.password;

    if (!passwordMatches) {
      throw new UnauthorizedException('Неверный логин или пароль');
    }

    if (!this.isPasswordHashed(admin.password)) {
      const hashedPassword = await bcrypt.hash(dto.password, 12);
      await this.adminService.update(admin.id, {
        password: hashedPassword,
      });
    }

    const payload = {
      id: admin.id,
      login: admin.login,
      name: admin.name,
      uafp: createUserAgentFingerprint(userAgent),
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.getAccessTokenSecret(),
      expiresIn: '15m',
    });

    return {
      message: 'Успешный вход',
      accessToken,
      admin: {
        id: admin.id,
        name: admin.name,
        login: admin.login,
      },
    };
  }

  async logout(adminId: number) {
    if (Number.isFinite(adminId) && adminId > 0) {
      await this.adminService.update(adminId, {
        refresh_token: null,
      });
    }

    return {
      message: 'Вы успешно вышли из системы',
    };
  }

  async changeCredentials(
    adminId: number,
    dto: UpdateAdminCredentialsDto,
    userAgent?: string,
  ) {
    const admin = await this.adminRepo.findOne({
      where: { id: adminId },
    });

    if (!admin) {
      throw new UnauthorizedException('Недействительная сессия');
    }

    const currentPasswordMatches = this.isPasswordHashed(admin.password)
      ? await bcrypt.compare(dto.currentPassword, admin.password)
      : admin.password === dto.currentPassword;

    if (!currentPasswordMatches) {
      throw new UnauthorizedException('Текущий пароль указан неверно');
    }

    const nextLogin = dto.newLogin.trim();
    const loginChanged = nextLogin !== admin.login;

    if (loginChanged) {
      const existingAdmin = await this.adminRepo.findOne({
        where: { login: nextLogin },
      });

      if (existingAdmin && existingAdmin.id !== admin.id) {
        throw new ConflictException('Этот логин уже занят');
      }
    }

    const nextPasswordMatchesCurrent = this.isPasswordHashed(admin.password)
      ? await bcrypt.compare(dto.newPassword, admin.password)
      : admin.password === dto.newPassword;

    if (!loginChanged && nextPasswordMatchesCurrent) {
      throw new BadRequestException(
        'Укажите новый логин или новый пароль, отличающийся от текущих данных',
      );
    }

    const updatedAdmin = await this.adminService.update(admin.id, {
      login: nextLogin,
      password: dto.newPassword,
    });

    if (!updatedAdmin) {
      throw new UnauthorizedException('Не удалось обновить учётные данные');
    }

    const payload = {
      id: updatedAdmin.id,
      login: updatedAdmin.login,
      name: updatedAdmin.name,
      uafp: createUserAgentFingerprint(userAgent),
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.getAccessTokenSecret(),
      expiresIn: '15m',
    });

    return {
      message: 'Логин и пароль обновлены',
      accessToken,
      admin: {
        id: updatedAdmin.id,
        name: updatedAdmin.name,
        login: updatedAdmin.login,
      },
    };
  }
}
