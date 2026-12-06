export const jwtSecret = process.env.JWT_SECRET;
export const jwtLifetime = Number(process.env.JWT_EXPIRES_IN ?? "3600");

export function checkJwtSettings() {
  if (!jwtSecret || jwtSecret.trim().length < 32) {
    throw new Error("JWT_SECRET must be set and at least 32 characters long.");
  }
  if (!Number.isSafeInteger(jwtLifetime) || jwtLifetime < 1) {
    throw new Error("JWT_EXPIRES_IN must be a positive whole number of seconds.");
  }
}
