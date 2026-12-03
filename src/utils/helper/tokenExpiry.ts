// Token `exp`/`iat` claims are in SSO server time, while the browser clock can be
// wrong (bad time zone, manually set clock). Expiry checks must therefore be made
// against the server's notion of "now", derived from the skew measured when the
// tokens were received.

/**
 * @param issuedAt the token's `iat` claim (seconds, server time)
 * @param localNowMs the local time the token was received
 * @returns how many seconds the local clock is ahead of the SSO server clock
 */
export const getClockSkew = (issuedAt: number | undefined, localNowMs: number = Date.now()): number => {
  if (typeof issuedAt !== 'number' || !Number.isFinite(issuedAt)) return 0;

  return Math.round(localNowMs / 1000 - issuedAt);
};

/**
 * @param clockSkew seconds the local clock is ahead of the SSO server clock
 * @param localNowMs the local time
 * @returns the current SSO server time in seconds
 */
export const getServerNowInSeconds = (clockSkew = 0, localNowMs: number = Date.now()): number =>
  localNowMs / 1000 - (clockSkew || 0);

interface ReAuthWaitTimeParams {
  accessTokenExp: number;
  refreshTokenExp?: number;
  clockSkew?: number;
  graceMs: number;
  localNowMs?: number;
}

/**
 * @returns milliseconds to wait before asking the user to sign in again
 */
export const getReAuthWaitTime = ({
  accessTokenExp,
  refreshTokenExp,
  clockSkew = 0,
  graceMs,
  localNowMs = Date.now(),
}: ReAuthWaitTimeParams): number => {
  const serverNow = getServerNowInSeconds(clockSkew, localNowMs);
  const accessTokenValidPeriod = accessTokenExp - serverNow;
  const refreshTokenValidPeriod = typeof refreshTokenExp === 'number' ? refreshTokenExp - serverNow : 0;
  const latestTime = Math.max(accessTokenValidPeriod, refreshTokenValidPeriod) * 1000;

  return Math.max(latestTime - graceMs, 0);
};
