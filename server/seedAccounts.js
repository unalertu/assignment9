import { RequestError } from "./errors.js";
import User, { emailPattern } from "./models/User.js";
import { passwordProblem } from "./passwords.js";

export function readSeedPassword(name) {
  const password = process.env[name];
  if (!password) throw new RequestError(`${name} must be set in server/.env`);
  const problem = passwordProblem(password);
  if (problem) throw new RequestError(`${name}: ${problem}`);
  return password;
}

export function readAdminEmail(email) {
  if (!email || !emailPattern.test(email.trim())) {
    throw new RequestError("Set ADMIN_EMAIL to a valid email address in server/.env");
  }
  return email.trim().toLowerCase();
}

export async function saveAdmin(email, passwordHash) {
  await User.updateOne(
    { email },
    { $set: { email, passwordHash, role: "admin" } },
    { upsert: true, runValidators: true }
  );
}
