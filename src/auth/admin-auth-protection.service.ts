import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

type BucketState = {
  attempts: number;
  windowStartedAt: number;
  lockedUntil: number;
};

@Injectable()
export class AdminAuthProtectionService {
  private static readonly WINDOW_MS = 15 * 60 * 1000;
  private static readonly LOCKOUT_MS = 30 * 60 * 1000;
  private static readonly MAX_ATTEMPTS_PER_IP = 8;
  private static readonly MAX_ATTEMPTS_PER_LOGIN = 5;

  private readonly buckets = new Map<string, BucketState>();

  private getIpKey(ipAddress: string) {
    return `ip:${ipAddress || 'unknown'}`;
  }

  private getLoginKey(ipAddress: string, login: string) {
    return `login:${ipAddress || 'unknown'}:${login.trim().toLowerCase()}`;
  }

  private getOrCreateBucket(key: string, now: number) {
    const current = this.buckets.get(key);

    if (
      current &&
      current.lockedUntil <= now &&
      now - current.windowStartedAt < AdminAuthProtectionService.WINDOW_MS
    ) {
      return current;
    }

    const nextBucket: BucketState = {
      attempts: 0,
      windowStartedAt: now,
      lockedUntil: 0,
    };

    this.buckets.set(key, nextBucket);
    return nextBucket;
  }

  private assertNotLocked(key: string, now: number) {
    const bucket = this.buckets.get(key);

    if (bucket?.lockedUntil && bucket.lockedUntil > now) {
      throw new HttpException(
        'Слишком много попыток входа. Попробуйте позже.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private registerBucketFailure(key: string, maxAttempts: number, now: number) {
    const bucket = this.getOrCreateBucket(key, now);

    if (now - bucket.windowStartedAt >= AdminAuthProtectionService.WINDOW_MS) {
      bucket.attempts = 0;
      bucket.windowStartedAt = now;
      bucket.lockedUntil = 0;
    }

    bucket.attempts += 1;

    if (bucket.attempts >= maxAttempts) {
      bucket.lockedUntil = now + AdminAuthProtectionService.LOCKOUT_MS;
    }
  }

  ensureLoginAllowed(ipAddress: string, login: string) {
    const now = Date.now();
    this.assertNotLocked(this.getIpKey(ipAddress), now);
    this.assertNotLocked(this.getLoginKey(ipAddress, login), now);
  }

  registerLoginFailure(ipAddress: string, login: string) {
    const now = Date.now();

    this.registerBucketFailure(
      this.getIpKey(ipAddress),
      AdminAuthProtectionService.MAX_ATTEMPTS_PER_IP,
      now,
    );
    this.registerBucketFailure(
      this.getLoginKey(ipAddress, login),
      AdminAuthProtectionService.MAX_ATTEMPTS_PER_LOGIN,
      now,
    );
  }

  registerLoginSuccess(ipAddress: string, login: string) {
    this.buckets.delete(this.getIpKey(ipAddress));
    this.buckets.delete(this.getLoginKey(ipAddress, login));
  }
}
