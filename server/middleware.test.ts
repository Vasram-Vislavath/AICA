import test from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import { aiRateLimiter, mapGeminiError } from './middleware';
import { getCandidateModels, getCachedLesson, getConfiguredModel, setCachedLesson } from './aiService';

test('mapGeminiError distinguishes Google Free Tier daily quota exhaustion vs per-minute burst vs 503 overload', () => {
  const originalKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-key-for-unit-tests';

  try {
    const dailyQuota = mapGeminiError(
      new Error('429 Rate limit exceeded for model gemini-4-hydrogen (limit: 20 requests per day on Free Tier). Please retry in 18h8s')
    );
    assert.equal(dailyQuota.status, 429);
    assert.equal(dailyQuota.source, 'google_api');
    assert.equal(dailyQuota.errorCode, 'QUOTA_EXHAUSTED');
    assert.match(dailyQuota.message, /18h8s/);

    const burstLimit = mapGeminiError(
      new Error('429 RESOURCE_EXHAUSTED: Rate limit exceeded per minute. Please retry in 12s')
    );
    assert.equal(burstLimit.status, 429);
    assert.equal(burstLimit.source, 'google_api');
    assert.equal(burstLimit.errorCode, 'UPSTREAM_RATE_LIMITED');

    const overloaded = mapGeminiError(
      new Error('503 gemini-3.8-flash is currently experiencing high demand')
    );
    assert.equal(overloaded.status, 503);
    assert.equal(overloaded.source, 'google_api');
    assert.equal(overloaded.errorCode, 'MODEL_OVERLOADED');

    const invalidKey = mapGeminiError(new Error('403 API_KEY_INVALID'));
    assert.equal(invalidKey.status, 403);
    assert.equal(invalidKey.source, 'google_api');
    assert.equal(invalidKey.errorCode, 'API_KEY_INVALID');

    const missingModel = mapGeminiError(new Error('404 NOT_FOUND'));
    assert.equal(missingModel.status, 404);
    assert.equal(missingModel.errorCode, 'MODEL_NOT_FOUND');
  } finally {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  }
});

test('mapGeminiError identifies missing API key as configuration error', () => {
  const originalKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const missing = mapGeminiError(new Error('GEMINI_API_KEY_MISSING'));
    assert.equal(missing.status, 503);
    assert.equal(missing.source, 'configuration');
    assert.equal(missing.errorCode, 'API_KEY_MISSING');
  } finally {
    if (originalKey !== undefined) {
      process.env.GEMINI_API_KEY = originalKey;
    }
  }
});

test('aiRateLimiter returns application source and Retry-After header when limit is exceeded', () => {
  const originalLimit = process.env.AI_RATE_LIMIT_PER_MINUTE;
  process.env.AI_RATE_LIMIT_PER_MINUTE = '2';

  try {
    const makeRes = () => {
      const headers: Record<string, string> = {};
      let statusCode = 200;
      let body: Record<string, unknown> | null = null;
      const res = {
        setHeader(k: string, v: string) {
          headers[k] = v;
        },
        status(code: number) {
          statusCode = code;
          return this;
        },
        json(payload: Record<string, unknown>) {
          body = payload;
          return this;
        },
      } as unknown as Response;
      return { res, getResult: () => ({ statusCode, body, headers }) };
    };

    const req = { ip: '10.99.99.99', socket: { remoteAddress: '10.99.99.99' } } as unknown as Request;
    let nextCount = 0;

    aiRateLimiter(req, makeRes().res, () => { nextCount += 1; });
    aiRateLimiter(req, makeRes().res, () => { nextCount += 1; });
    assert.equal(nextCount, 2);

    const third = makeRes();
    aiRateLimiter(req, third.res, () => { nextCount += 1; });
    const out = third.getResult();
    assert.equal(nextCount, 2);
    assert.equal(out.statusCode, 429);
    assert.equal(out.body?.source, 'application');
    assert.equal(out.body?.errorCode, 'APP_RATE_LIMITED');
    assert.ok(Number(out.headers['Retry-After']) >= 1);
  } finally {
    if (originalLimit === undefined) {
      delete process.env.AI_RATE_LIMIT_PER_MINUTE;
    } else {
      process.env.AI_RATE_LIMIT_PER_MINUTE = originalLimit;
    }
  }
});

test('getConfiguredModel accepts supported free-tier models and rejects paid-only models', () => {
  const originalModel = process.env.GEMINI_MODEL;
  try {
    delete process.env.GEMINI_MODEL;
    assert.equal(getConfiguredModel(), 'gemini-3.5-flash-lite');

    process.env.GEMINI_MODEL = 'models/gemini-3.5-flash';
    assert.equal(getConfiguredModel(), 'gemini-3.5-flash');

    process.env.GEMINI_MODEL = 'gemini-4-neon';
    assert.equal(getConfiguredModel(), 'gemini-3.5-flash-lite');

    const candidates = getCandidateModels();
    assert.ok(candidates.includes('gemini-3.5-flash-lite'));
    assert.ok(candidates.includes('gemini-3.5-flash'));
    assert.equal(candidates.includes('gemini-4-neon'), false);
  } finally {
    if (originalModel === undefined) {
      delete process.env.GEMINI_MODEL;
    } else {
      process.env.GEMINI_MODEL = originalModel;
    }
  }
});

test('lesson cache stores and retrieves generated lessons', () => {
  const key = 'test-cache-key-binary-search';
  assert.equal(getCachedLesson(key), null);
  setCachedLesson(key, { topicTitle: 'Binary Search', subject: 'Computer Science' });
  const hit = getCachedLesson<{ topicTitle: string; subject: string }>(key);
  assert.deepEqual(hit, { topicTitle: 'Binary Search', subject: 'Computer Science' });
});
