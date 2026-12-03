/* eslint-env jest */
import { getClockSkew, getServerNowInSeconds, getReAuthWaitTime } from './tokenExpiry';

// SSO server time when the tokens were issued. Access token lives 5 minutes and
// the refresh token 30 minutes, like the BC Gov SSO standard realm.
const ISSUED_AT = 1796330000;
const ACCESS_TOKEN_EXP = ISSUED_AT + 5 * 60;
const REFRESH_TOKEN_EXP = ISSUED_AT + 30 * 60;
const GRACE_MS = 10 * 1000;
const THREE_HOURS = 3 * 60 * 60;

describe('getClockSkew', () => {
  it('is zero when the local clock matches the server clock', () => {
    expect(getClockSkew(ISSUED_AT, ISSUED_AT * 1000)).toBe(0);
  });

  it('is positive when the local clock is ahead of the server clock', () => {
    expect(getClockSkew(ISSUED_AT, (ISSUED_AT + THREE_HOURS) * 1000)).toBe(THREE_HOURS);
  });

  it('is negative when the local clock is behind the server clock', () => {
    expect(getClockSkew(ISSUED_AT, (ISSUED_AT - THREE_HOURS) * 1000)).toBe(-THREE_HOURS);
  });

  it('falls back to zero when the token has no iat claim', () => {
    expect(getClockSkew(undefined, ISSUED_AT * 1000)).toBe(0);
  });
});

describe('getServerNowInSeconds', () => {
  it('removes the clock skew from the local time', () => {
    expect(getServerNowInSeconds(THREE_HOURS, (ISSUED_AT + THREE_HOURS) * 1000)).toBe(ISSUED_AT);
  });

  it('uses the local time when there is no skew', () => {
    expect(getServerNowInSeconds(undefined, ISSUED_AT * 1000)).toBe(ISSUED_AT);
  });
});

describe('getReAuthWaitTime (#1444)', () => {
  const expectedWaitMs = (REFRESH_TOKEN_EXP - ISSUED_AT) * 1000 - GRACE_MS;

  it('waits until the refresh token expires when the clocks are in sync', () => {
    const waitTime = getReAuthWaitTime({
      accessTokenExp: ACCESS_TOKEN_EXP,
      refreshTokenExp: REFRESH_TOKEN_EXP,
      clockSkew: 0,
      graceMs: GRACE_MS,
      localNowMs: ISSUED_AT * 1000,
    });

    expect(waitTime).toBe(expectedWaitMs);
  });

  it('does not ask a freshly signed-in user to sign in again when their clock is ahead', () => {
    const localNowMs = (ISSUED_AT + THREE_HOURS) * 1000;

    const waitTime = getReAuthWaitTime({
      accessTokenExp: ACCESS_TOKEN_EXP,
      refreshTokenExp: REFRESH_TOKEN_EXP,
      clockSkew: getClockSkew(ISSUED_AT, localNowMs),
      graceMs: GRACE_MS,
      localNowMs,
    });

    expect(waitTime).toBe(expectedWaitMs);
  });

  it('does not extend the session when the local clock is behind', () => {
    const localNowMs = (ISSUED_AT - THREE_HOURS) * 1000;

    const waitTime = getReAuthWaitTime({
      accessTokenExp: ACCESS_TOKEN_EXP,
      refreshTokenExp: REFRESH_TOKEN_EXP,
      clockSkew: getClockSkew(ISSUED_AT, localNowMs),
      graceMs: GRACE_MS,
      localNowMs,
    });

    expect(waitTime).toBe(expectedWaitMs);
  });

  it('asks to sign in again immediately once both tokens have really expired', () => {
    const waitTime = getReAuthWaitTime({
      accessTokenExp: ACCESS_TOKEN_EXP,
      refreshTokenExp: REFRESH_TOKEN_EXP,
      clockSkew: THREE_HOURS,
      graceMs: GRACE_MS,
      localNowMs: (REFRESH_TOKEN_EXP + THREE_HOURS + 1) * 1000,
    });

    expect(waitTime).toBe(0);
  });

  it('falls back to the access token expiry when the refresh token cannot be parsed', () => {
    const waitTime = getReAuthWaitTime({
      accessTokenExp: ACCESS_TOKEN_EXP,
      clockSkew: 0,
      graceMs: GRACE_MS,
      localNowMs: ISSUED_AT * 1000,
    });

    expect(waitTime).toBe((ACCESS_TOKEN_EXP - ISSUED_AT) * 1000 - GRACE_MS);
  });
});
