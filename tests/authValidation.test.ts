import assert from 'node:assert/strict';
import test from 'node:test';
import { validateLogin, validateRegister } from '../src/lib/authValidation.ts';

test('login accepts an existing password without registration-only complexity rules', () => {
  assert.deepEqual(validateLogin(' person+tag@example.co.uk ', 'old'), {});
});

test('login rejects a missing or malformed email and a missing password', () => {
  assert.deepEqual(validateLogin('not-an-email', ''), {
    email: 'That email address does not look right.',
    password: 'Please enter your password.',
  });
  assert.equal(validateLogin('   ', 'anything').email, 'Please enter your email address.');
});

test('registration accepts one-character and Unicode names with a strong password', () => {
  assert.deepEqual(validateRegister(' É ', 'person@example.com', 'Éclair123!'), {});
});

test('registration rejects unsupported names and malformed email domains', () => {
  assert.ok(validateRegister('Sam42', 'person@-example.com', 'SecurePass123!').name);
  assert.ok(validateRegister('Sam', 'person@example..com', 'SecurePass123!').email);
  assert.ok(validateRegister('A'.repeat(41), 'person@example.com', 'SecurePass123!').name);
});

test('registration checks password length, character classes, and UTF-8 byte limit', () => {
  assert.equal(validateRegister('Sam', 'person@example.com', 'Short1!').password, 'Use at least 10 characters.');
  assert.equal(validateRegister('Sam', 'person@example.com', 'longpassword').password, 'Include at least one letter, one number, and one symbol.');
  assert.equal(validateRegister('Sam', 'person@example.com', `Aa1!${'x'.repeat(69)}`).password, 'Passwords must be no more than 72 UTF-8 bytes.');
  assert.deepEqual(validateRegister('Sam', 'person@example.com', `Aa1!${'x'.repeat(68)}`), {});
});
