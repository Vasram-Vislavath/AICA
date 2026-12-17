import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOtpToken, validateEmailAddress, validateOtpToken } from './supabaseClient';

test('validateEmailAddress accepts standard emails and rejects invalid input', () => {
  assert.equal(validateEmailAddress('student@college.edu'), true);
  assert.equal(validateEmailAddress('  aica.learner+1@gmail.com '), true);
  assert.equal(validateEmailAddress(''), false);
  assert.equal(validateEmailAddress('not-an-email'), false);
  assert.equal(validateEmailAddress('user@localhost'), false);
});

test('validateOtpToken and normalizeOtpToken handle 6-8 digit numeric codes safely', () => {
  assert.equal(normalizeOtpToken(' 123 456 '), '123456');
  assert.equal(validateOtpToken('123456'), true);
  assert.equal(validateOtpToken(' 987 654 '), true);
  assert.equal(validateOtpToken('12345'), false);
  assert.equal(validateOtpToken('12ab56'), false);
});
