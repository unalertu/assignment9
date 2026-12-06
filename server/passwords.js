import bcrypt from "bcrypt";

export const maxPasswordBytes = 72;

export function passwordProblem(password) {
  if (typeof password !== "string" || Array.from(password).length < 8) {
    return "Password must be at least 8 characters";
  }
  if (Buffer.byteLength(password, "utf8") > maxPasswordBytes) {
    return "Password must be at most 72 bytes";
  }
  return null;
}

export function hashPassword(password) {
  return bcrypt.hash(password, 12);
}
