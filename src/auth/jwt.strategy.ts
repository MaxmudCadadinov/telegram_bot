import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ADMIN_ACCESS_COOKIE } from './auth.constants';
import {
  createUserAgentFingerprint,
  getCookieValue,
  getRequestUserAgent,
} from './auth.helpers';

function extractAccessTokenFromCookie(request: Request) {
  return getCookieValue(request, ADMIN_ACCESS_COOKIE);
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    const accessTokenSecret = configService.get<string>('ACCESS_TOKEN_SECRET');

    if (!accessTokenSecret) {
      throw new Error('ACCESS_TOKEN_SECRET environment variable is required');
    }

    super({
      passReqToCallback: true,
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        extractAccessTokenFromCookie,
      ]),
      ignoreExpiration: false,
      secretOrKey: accessTokenSecret,
    });
  }

  async validate(req: Request, payload: any) {
    const expectedFingerprint = createUserAgentFingerprint(
      getRequestUserAgent(req),
    );

    if (payload?.uafp && payload.uafp !== expectedFingerprint) {
      throw new UnauthorizedException('Недействительная сессия');
    }

    return {
      id: payload.id,
      login: payload.login,
      name: payload.name,
    };
  }
}
