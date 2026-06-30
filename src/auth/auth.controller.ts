import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AdminAuthProtectionService } from './admin-auth-protection.service';
import { AuthService } from './auth.service';
import { LoginDto, UpdateAdminCredentialsDto } from './dto';
import { getClientIp, getRequestUserAgent } from './auth.helpers';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly authProtectionService: AdminAuthProtectionService,
  ) {}

  @Post('login')
  async login(
    @Req() req: Request,
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    console.log("ssxsxsxsxsxsxsxs")
    this.authService.applyNoStoreHeaders(res);

    const ipAddress = getClientIp(req);
    this.authProtectionService.ensureLoginAllowed(ipAddress, dto.login);

    let result: Awaited<ReturnType<AuthService['login']>>;

    try {
      result = await this.authService.login(dto, getRequestUserAgent(req));
    } catch (error) {
      this.authProtectionService.registerLoginFailure(ipAddress, dto.login);
      throw error;
    }

    this.authProtectionService.registerLoginSuccess(ipAddress, dto.login);
    this.authService.setAuthCookie(res, result.accessToken);

    return {
      message: result.message,
      admin: result.admin,
    };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  async logout(
    @Req()
    req: Request & { user: { id: number; login: string; name: string } },
    @Res({ passthrough: true }) res: Response,
  ) {
    this.authService.applyNoStoreHeaders(res);
    res.setHeader('Clear-Site-Data', '"cache", "cookies", "storage"');
    this.authService.clearAuthCookie(res);
    return this.authService.logout(req.user.id);
  }

  @Get('session')
  @UseGuards(JwtAuthGuard)
  getSession(
    @Req()
    req: Request & { user: { id: number; login: string; name: string } },
    @Res({ passthrough: true }) res: Response,
  ) {
    this.authService.applyNoStoreHeaders(res);
    return {
      admin: req.user,
    };
  }

  @Put('credentials')
  @UseGuards(JwtAuthGuard)
  async updateCredentials(
    @Req()
    req: Request & { user: { id: number; login: string; name: string } },
    @Body() dto: UpdateAdminCredentialsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.authService.applyNoStoreHeaders(res);

    const result = await this.authService.changeCredentials(
      req.user.id,
      dto,
      getRequestUserAgent(req),
    );

    this.authService.setAuthCookie(res, result.accessToken);

    return {
      message: result.message,
      admin: result.admin,
    };
  }
}
