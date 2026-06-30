import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as express from 'express';
import { join } from 'path';
import type { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth/auth.service';
import { StorefrontAccessService } from './storefront-access/storefront-access.service';

const ADMIN_PATH_PREFIXES = ['/admin', '/auth'];
const PUBLIC_ADMIN_PATHS = new Set([
  '/admin',
  '/admin/',
  '/admin/index.html',
  '/admin/login.html',
  '/admin/login.css',
  '/admin/login.js',
  '/admin/shared.js',
]);
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "script-src 'self' https://telegram.org https://*.telegram.org",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: https:",
  "connect-src 'self'",
].join('; ');

function applyBaseSecurityHeaders(
  req: Request,
  res: Response,
  isProduction: boolean,
) {
  res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=()',
  );
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');

  if (isProduction) {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains',
    );
  }

  if (ADMIN_PATH_PREFIXES.some((prefix) => req.path.startsWith(prefix))) {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, proxy-revalidate',
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
}

function isProtectedAdminStaticRequest(req: Request) {
  if (!req.path.startsWith('/admin')) {
    return false;
  }

  if (PUBLIC_ADMIN_PATHS.has(req.path)) {
    return false;
  }

  return (
    req.path.endsWith('.html') ||
    req.path.endsWith('.js') ||
    req.path.endsWith('.css')
  );
}

function respondWithHiddenNotFound(res: Response) {
  res.setHeader(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, proxy-revalidate, private',
  );
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  return res.status(404).type('text/plain').send('Not Found');
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const isProduction = process.env.NODE_ENV === 'production';
  const port = process.env.PORT ?? 3000;
  const httpAdapter = app.getHttpAdapter().getInstance();
  const authService = app.get(AuthService);
  const storefrontAccessService = app.get(StorefrontAccessService);

  if (isProduction) {
    httpAdapter.set('trust proxy', 1);
  }

  httpAdapter.disable('x-powered-by');

  app.enableCors({
    origin: (origin, callback) => {
      const allowedOrigins = storefrontAccessService.getAllowedOrigins();

      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true,
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    applyBaseSecurityHeaders(req, res, isProduction);

    if (isProtectedAdminStaticRequest(req)) {
      if (authService.hasValidAdminSession(req)) {
        next();
        return;
      }

      respondWithHiddenNotFound(res);
      return;
    }

    next();
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    if (
      storefrontAccessService.isStorefrontEntryRoute(req.path) ||
      storefrontAccessService.isStorefrontExchangeRoute(req.path)
    ) {
      storefrontAccessService.applyProtectedHeaders(res);
      next();
      return;
    }

    if (!storefrontAccessService.isProtectedStorefrontRequest(req)) {
      next();
      return;
    }

    storefrontAccessService.applyProtectedHeaders(res);

    if (storefrontAccessService.hasValidStorefrontSession(req)) {
      next();
      return;
    }

    return storefrontAccessService.respondWithNotFound(res);
  });

  app.use(express.static(join(__dirname, '..', 'public')));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
      transform: true,
    }),
  );

  await app.listen(port);
  console.log(`Server is listening on 0.0.0.0:${port}`);
}

bootstrap();
