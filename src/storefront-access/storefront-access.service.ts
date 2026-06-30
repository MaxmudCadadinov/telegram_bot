import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { createHash, createHmac, randomUUID, timingSafeEqual } from 'crypto';

type EntryTokenPayload = {
  purpose: 'storefront-entry';
  uid: string;
  exp: number;
  jti: string;
  nextPath: string;
};

type SessionTokenPayload = {
  purpose: 'storefront-session';
  uid: string;
  exp: number;
  sid: string;
  uafp: string;
};

type VerifiedTelegramInitData = {
  userId: string;
};

const STOREFRONT_SESSION_COOKIE = 'storefront_session';
const ENTRY_ROUTE_PREFIX = '/__tg_entry__/';
const EXCHANGE_ROUTE_PATH = '/__tg_entry__/session';
const ENTRY_TOKEN_TTL_SECONDS = 120;
const SESSION_TOKEN_TTL_SECONDS = 12 * 60 * 60;
const TELEGRAM_INIT_DATA_MAX_AGE_SECONDS = 5 * 60;

const PROTECTED_STOREFRONT_PATHS = new Set([
  '/',
  '/index.html',
  '/dashboard.html',
  '/mobile.html',
  '/catalog',
  '/catalog/',
  '/catalog/index.html',
  '/app.js',
  '/style.css',
  '/logo.png',
]);

@Injectable()
export class StorefrontAccessService {
  private readonly consumedEntryTokens = new Map<string, number>();

  constructor(private readonly configService: ConfigService) {}

  private getNowInSeconds() {
    return Math.floor(Date.now() / 1000);
  }

  private cleanupConsumedEntryTokens() {
    const now = this.getNowInSeconds();

    for (const [jti, exp] of this.consumedEntryTokens.entries()) {
      if (exp <= now) {
        this.consumedEntryTokens.delete(jti);
      }
    }
  }

  private base64UrlEncode(value: string) {
    return Buffer.from(value, 'utf8').toString('base64url');
  }

  private base64UrlDecode(value: string) {
    return Buffer.from(value, 'base64url').toString('utf8');
  }

  private getDerivedSecret(purpose: 'entry' | 'session') {
    const configuredSecret =
      this.configService.get<string>('STOREFRONT_ACCESS_SECRET') ||
      this.configService.get<string>('ACCESS_TOKEN_SECRET') ||
      this.configService.get<string>('BOT_TOKEN');

    if (!configuredSecret) {
      throw new Error(
        'STOREFRONT_ACCESS_SECRET, ACCESS_TOKEN_SECRET or BOT_TOKEN is required',
      );
    }

    return createHash('sha256')
      .update(`storefront:${purpose}:${configuredSecret}`)
      .digest();
  }

  private signTokenPayload(payload: EntryTokenPayload | SessionTokenPayload) {
    const payloadPart = this.base64UrlEncode(JSON.stringify(payload));
    const secret = this.getDerivedSecret(
      payload.purpose === 'storefront-entry' ? 'entry' : 'session',
    );
    const signature = createHmac('sha256', secret)
      .update(payloadPart)
      .digest('base64url');

    return `${payloadPart}.${signature}`;
  }

  private verifySignedToken<T extends EntryTokenPayload | SessionTokenPayload>(
    token: string,
    purpose: T['purpose'],
  ) {
    const [payloadPart, signature] = token.split('.');

    if (!payloadPart || !signature) {
      return null;
    }

    const secret = this.getDerivedSecret(
      purpose === 'storefront-entry' ? 'entry' : 'session',
    );
    const expectedSignature = createHmac('sha256', secret)
      .update(payloadPart)
      .digest();
    const actualSignature = Buffer.from(signature, 'base64url');

    if (
      expectedSignature.length !== actualSignature.length ||
      !timingSafeEqual(expectedSignature, actualSignature)
    ) {
      return null;
    }

    try {
      const parsed = JSON.parse(this.base64UrlDecode(payloadPart)) as T;

      if (parsed.purpose !== purpose) {
        return null;
      }

      if (!Number.isFinite(parsed.exp) || parsed.exp <= this.getNowInSeconds()) {
        return null;
      }

      return parsed;
    } catch {
      return null;
    }
  }

  private getBotToken() {
    const token = this.configService.get<string>('BOT_TOKEN');

    if (!token) {
      throw new Error('BOT_TOKEN environment variable is required');
    }

    return token;
  }

  private normalizeStorefrontPath(pathname: string) {
    const cleanPath = pathname && pathname.startsWith('/') ? pathname : '/catalog/';

    if (cleanPath === '/catalog/index.html') {
      return '/catalog/';
    }

    if (PROTECTED_STOREFRONT_PATHS.has(cleanPath)) {
      return cleanPath;
    }

    return '/catalog/';
  }

  private getCookieOptions() {
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';

    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: isProduction,
      path: '/',
      maxAge: SESSION_TOKEN_TTL_SECONDS * 1000,
    };
  }

  private parseCookies(req: Request) {
    const cookieHeader = req.headers.cookie;

    if (!cookieHeader) {
      return new Map<string, string>();
    }

    return cookieHeader.split(';').reduce((cookies, item) => {
      const separatorIndex = item.indexOf('=');

      if (separatorIndex === -1) {
        return cookies;
      }

      const key = item.slice(0, separatorIndex).trim();
      const value = item.slice(separatorIndex + 1).trim();
      cookies.set(key, decodeURIComponent(value));
      return cookies;
    }, new Map<string, string>());
  }

  private fingerprintUserAgent(req: Request) {
    const userAgent = (req.headers['user-agent'] || '').trim().toLowerCase();

    return createHash('sha256').update(userAgent).digest('hex');
  }

  private verifyTelegramInitData(initData: string): VerifiedTelegramInitData | null {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    const authDateRaw = params.get('auth_date');
    const userRaw = params.get('user');

    if (!hash || !authDateRaw || !userRaw) {
      return null;
    }

    params.delete('hash');

    const dataCheckString = [...params.entries()]
      .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    const secretKey = createHmac('sha256', 'WebAppData')
      .update(this.getBotToken())
      .digest();
    const expectedHash = createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest();
    const actualHash = Buffer.from(hash, 'hex');

    if (
      expectedHash.length !== actualHash.length ||
      !timingSafeEqual(expectedHash, actualHash)
    ) {
      return null;
    }

    const authDate = Number(authDateRaw);

    if (!Number.isFinite(authDate)) {
      return null;
    }

    const now = this.getNowInSeconds();

    if (
      authDate > now + 30 ||
      now - authDate > TELEGRAM_INIT_DATA_MAX_AGE_SECONDS
    ) {
      return null;
    }

    try {
      const user = JSON.parse(userRaw) as { id?: number | string };
      const userId = String(user?.id ?? '').trim();

      if (!userId) {
        return null;
      }

      return {
        userId,
      };
    } catch {
      return null;
    }
  }

  private buildEntryToken(telegramUserId: number | string, nextPath: string) {
    return this.signTokenPayload({
      purpose: 'storefront-entry',
      uid: String(telegramUserId),
      exp: this.getNowInSeconds() + ENTRY_TOKEN_TTL_SECONDS,
      jti: randomUUID(),
      nextPath,
    });
  }

  private createSessionToken(req: Request, telegramUserId: string) {
    return this.signTokenPayload({
      purpose: 'storefront-session',
      uid: telegramUserId,
      exp: this.getNowInSeconds() + SESSION_TOKEN_TTL_SECONDS,
      sid: randomUUID(),
      uafp: this.fingerprintUserAgent(req),
    });
  }

  private readEntryTokenPayload(token: string) {
    this.cleanupConsumedEntryTokens();
    return this.verifySignedToken<EntryTokenPayload>(token, 'storefront-entry');
  }

  getStorefrontEntryRoute(token: string) {
    return `${ENTRY_ROUTE_PREFIX}${token}`;
  }

  isStorefrontEntryRoute(pathname: string) {
    return pathname.startsWith(ENTRY_ROUTE_PREFIX);
  }

  isStorefrontExchangeRoute(pathname: string) {
    return pathname === EXCHANGE_ROUTE_PATH;
  }

  isProtectedStorefrontRequest(req: Request) {
    const pathname = req.path;

    if (PROTECTED_STOREFRONT_PATHS.has(pathname)) {
      return true;
    }

    return (
      pathname === '/api/categories/public' ||
      pathname === '/products/public' ||
      pathname.startsWith('/products/get_category/') ||
      pathname === '/contacts/get-all' ||
      (pathname === '/applications' && req.method.toUpperCase() === 'POST')
    );
  }

  createEntryUrl(rawUrl: string, telegramUserId: number | string) {
    const parsedUrl = new URL(rawUrl);
    const nextPath = this.normalizeStorefrontPath(parsedUrl.pathname || '/catalog/');
    const token = this.buildEntryToken(telegramUserId, nextPath);

    parsedUrl.pathname = this.getStorefrontEntryRoute(token);
    parsedUrl.search = '';
    parsedUrl.hash = '';

    return parsedUrl.toString();
  }

  previewEntryToken(token: string) {
    const payload = this.readEntryTokenPayload(token);

    if (!payload) {
      return null;
    }

    if (this.consumedEntryTokens.has(payload.jti)) {
      return null;
    }

    return payload;
  }

  exchangeEntryTokenForSession(req: Request, token: string, initData: string) {
    const entryPayload = this.readEntryTokenPayload(token);

    if (!entryPayload || this.consumedEntryTokens.has(entryPayload.jti)) {
      return null;
    }

    const telegramData = this.verifyTelegramInitData(initData);

    if (!telegramData || telegramData.userId !== entryPayload.uid) {
      return null;
    }

    this.consumedEntryTokens.set(entryPayload.jti, entryPayload.exp);

    return {
      sessionToken: this.createSessionToken(req, telegramData.userId),
      redirectPath: entryPayload.nextPath,
    };
  }

  setStorefrontSessionCookie(res: Response, token: string) {
    res.cookie(STOREFRONT_SESSION_COOKIE, token, this.getCookieOptions());
  }

  clearStorefrontSessionCookie(res: Response) {
    res.clearCookie(STOREFRONT_SESSION_COOKIE, this.getCookieOptions());
  }

  hasValidStorefrontSession(req: Request) {
    const cookies = this.parseCookies(req);
    const token = cookies.get(STOREFRONT_SESSION_COOKIE);

    if (!token) {
      return false;
    }

    const payload = this.verifySignedToken<SessionTokenPayload>(
      token,
      'storefront-session',
    );

    if (!payload) {
      return false;
    }

    return payload.uafp === this.fingerprintUserAgent(req);
  }

  applyProtectedHeaders(res: Response) {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, proxy-revalidate, private',
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  }

  applyEntryHeaders(res: Response) {
    this.applyProtectedHeaders(res);
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; connect-src 'self'; img-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' https://telegram.org https://*.telegram.org; base-uri 'none'; form-action 'none'; frame-ancestors 'self' https://web.telegram.org https://*.telegram.org",
    );
  }

  respondWithNotFound(res: Response) {
    this.applyProtectedHeaders(res);
    return res.status(404).type('text/plain').send('Not Found');
  }

  renderBootstrapPage(entryToken: string) {
    const safeToken = JSON.stringify(entryToken);

    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="robots" content="noindex,nofollow,noarchive" />
    <title></title>
    <style>
      html,body{margin:0;width:100%;height:100%;background:#fff;color:#17202a;font-family:Arial,sans-serif}
      body{display:grid;place-items:center}
      main{box-sizing:border-box;max-width:360px;padding:24px;text-align:center}
      p{margin:0 0 16px;line-height:1.45}
      button{border:0;border-radius:10px;background:#17202a;color:#fff;padding:12px 16px;font:inherit}
    </style>
  </head>
  <body>
    <script src="https://telegram.org/js/telegram-web-app.js"></script>
    <script>
      (() => {
        const entryToken = ${safeToken};

        const getTelegramInitDataFromUrl = () => {
          const hash = window.location.hash.startsWith('#')
            ? window.location.hash.slice(1)
            : window.location.hash;
          const hashParams = new URLSearchParams(hash);
          const queryParams = new URLSearchParams(window.location.search);

          return (
            hashParams.get('tgWebAppData') ||
            queryParams.get('tgWebAppData') ||
            ''
          );
        };

        const getTelegramInitData = () => {
          const tg = window.Telegram && window.Telegram.WebApp;
          const sdkInitData =
            tg && typeof tg.initData === 'string' ? tg.initData : '';

          return sdkInitData || getTelegramInitDataFromUrl();
        };

        const fallback = () => {
          document.body.innerHTML = [
            '<main>',
            '<p>Telegram verification failed. Close this screen and open the catalog from the bot again.</p>',
            '<button id="retryEntry" type="button">Try again</button>',
            '</main>'
          ].join('');
          document.getElementById('retryEntry')?.addEventListener('click', () => {
            startExchange();
          });
        };

        const startExchange = (attempt = 0) => {
          const tg = window.Telegram && window.Telegram.WebApp;
          const initData = getTelegramInitData();

          if (!initData) {
            if (attempt >= 100) {
              fallback();
              return;
            }

            window.setTimeout(() => startExchange(attempt + 1), 50);
            return;
          }

          try { tg.ready && tg.ready(); } catch {}
          try { tg.expand && tg.expand(); } catch {}

          fetch('${EXCHANGE_ROUTE_PATH}', {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-store'
            },
            body: JSON.stringify({
              token: entryToken,
              initData
            })
          })
            .then((response) => {
              if (!response.ok) {
                throw new Error('Not found');
              }

              return response.json();
            })
            .then((payload) => {
              const redirectPath =
                payload && typeof payload.redirect === 'string'
                  ? payload.redirect
                  : '/catalog/';

              window.location.replace(redirectPath);
            })
            .catch(fallback);
        };

        startExchange();
      })();
    </script>
  </body>
</html>`;
  }

  getAllowedOrigins() {
    const origins = new Set<string>();
    const rawUrl = this.configService.get<string>('WEB_APP_URL')?.trim();
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';

    if (rawUrl) {
      try {
        origins.add(new URL(rawUrl).origin);
      } catch {
        // Ignore malformed URL here; startup validation happens elsewhere.
      }
    }

    const extraOrigins =
      this.configService.get<string>('CORS_ALLOWED_ORIGINS') || '';

    extraOrigins
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
      .forEach((origin) => origins.add(origin));

    if (!isProduction) {
      origins.add('http://localhost:3000');
      origins.add('http://127.0.0.1:3000');
    }

    return origins;
  }
}
