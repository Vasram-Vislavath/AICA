import type { Request, Response, NextFunction } from 'express';

interface RateBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateBucket>();
const WINDOW_MS = 60_000;

export function getRateLimitPerMinute(): number {
  const parsed = Number(process.env.AI_RATE_LIMIT_PER_MINUTE || 30);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 120) : 30;
}

export function aiRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const limit = getRateLimitPerMinute();
  const ip = (req.ip || req.socket.remoteAddress || 'local').toString();
  const now = Date.now();
  const bucket = buckets.get(ip) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < WINDOW_MS);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.status(429).json({
      status: 429,
      source: 'application',
      errorCode: 'APP_RATE_LIMITED',
      retryAfterSeconds,
      limitPerMinute: limit,
      message: `Application rate limit reached (${limit} AI requests/minute). Please wait ${retryAfterSeconds}s before sending another request.`,
    });
    return;
  }

  bucket.timestamps.push(now);
  buckets.set(ip, bucket);
  next();
}

export function sanitizeUserString(value: unknown, maxLength = 2000): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export interface FriendlyApiError {
  status: number;
  source: 'configuration' | 'google_api' | 'application';
  errorCode: string;
  message: string;
}

export function mapGeminiError(err: unknown): FriendlyApiError {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (!process.env.GEMINI_API_KEY || lower.includes('gemini_api_key_missing')) {
    return {
      status: 503,
      source: 'configuration',
      errorCode: 'API_KEY_MISSING',
      message:
        'AI service is not configured yet. Set GEMINI_API_KEY in Settings > Secrets, or continue exploring curated starter lessons and interactive labs.',
    };
  }

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('too_many_requests') || lower.includes('quota')) {
    const retryMatch = rawMessage.match(/retry in ([0-9a-zA-Z.]+)/i);
    const retryHint = retryMatch ? ` (upstream suggested retry in ${retryMatch[1]})` : '';
    const isDailyQuota = lower.includes('per day') || lower.includes('daily') || lower.includes('free tier');
    return {
      status: 429,
      source: 'google_api',
      errorCode: isDailyQuota ? 'QUOTA_EXHAUSTED' : 'UPSTREAM_RATE_LIMITED',
      message: isDailyQuota
        ? `Google Gemini Free Tier quota is exhausted for the active model${retryHint}. Wait a short while and retry, or continue exploring curated AICA starter lessons and visual labs.`
        : `Google Gemini API rate limit reached${retryHint}. Please wait a few seconds and retry.`,
    };
  }

  if (lower.includes('503') || lower.includes('high demand') || lower.includes('unavailable') || lower.includes('overloaded')) {
    return {
      status: 503,
      source: 'google_api',
      errorCode: 'MODEL_OVERLOADED',
      message:
        'The Google Gemini model is temporarily experiencing high demand. Please retry in a few seconds.',
    };
  }

  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid') || lower.includes('api key not valid')) {
    return {
      status: 403,
      source: 'google_api',
      errorCode: 'API_KEY_INVALID',
      message:
        'The configured Gemini API key could not be authenticated. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      status: 404,
      source: 'google_api',
      errorCode: 'MODEL_NOT_FOUND',
      message:
        'The requested Gemini model was not found. Verify GEMINI_MODEL is set to a supported free-tier model such as gemini-3.5-flash-lite.',
    };
  }

  if (lower.includes('400') || lower.includes('invalid_argument')) {
    return {
      status: 400,
      source: 'google_api',
      errorCode: 'INVALID_REQUEST',
      message: 'The AI request could not be processed with the current parameters. Please simplify your prompt and try again.',
    };
  }

  if (lower.includes('timeout') || lower.includes('aborted')) {
    return {
      status: 504,
      source: 'google_api',
      errorCode: 'TIMEOUT',
      message: 'The AI request timed out. Please retry with a more focused prompt.',
    };
  }

  return {
    status: 500,
    source: 'google_api',
    errorCode: 'AI_UPSTREAM_ERROR',
    message: 'Unable to complete the AI request right now. Please try again.',
  };
}
