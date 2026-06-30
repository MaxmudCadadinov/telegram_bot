import type { Request } from 'express';
import * as crypto from 'crypto';

const MAX_USER_AGENT_LENGTH = 512;

export function createUserAgentFingerprint(userAgent?: string | null) {
  const normalizedUserAgent =
    typeof userAgent === 'string'
      ? userAgent.trim().slice(0, MAX_USER_AGENT_LENGTH)
      : '';

  return crypto
    .createHash('sha256')
    .update('admin-session-fingerprint')
    .update('\n')
    .update(normalizedUserAgent || 'unknown')
    .digest('hex');
}

export function getRequestUserAgent(request: Request) {
  const header = request.headers['user-agent'];
  return Array.isArray(header) ? header[0] ?? '' : (header ?? '');
}

export function getClientIp(request: Request) {
  const forwardedFor = request.headers['x-forwarded-for'];
  const forwardedValue = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : forwardedFor;

  if (typeof forwardedValue === 'string' && forwardedValue.trim()) {
    const [firstIp] = forwardedValue.split(',');
    return firstIp?.trim() || request.ip || request.socket.remoteAddress || '';
  }

  return request.ip || request.socket.remoteAddress || '';
}

export function getCookieValue(
  request: Request,
  cookieName: string,
) {
  const cookieHeader = request.headers.cookie;

  if (!cookieHeader) {
    return null;
  }

  const cookieChunk = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));

  if (!cookieChunk) {
    return null;
  }

  return decodeURIComponent(cookieChunk.slice(cookieName.length + 1));
}
