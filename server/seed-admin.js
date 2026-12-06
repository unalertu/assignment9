import mongoose from "mongoose";
import { connectDatabase } from "./db.js";
import { RequestError } from "./errors.js";
import { hashPassword } from "./passwords.js";
import { readAdminEmail, readSeedPassword, saveAdmin } from "./seedAccounts.js";

try {
  const password = readSeedPassword("ADMIN_PASSWORD");
  const email = readAdminEmail(process.env.ADMIN_EMAIL);
  await connectDatabase();
  await saveAdmin(email, await hashPassword(password));
  console.log("Administrator saved.");
} catch (error) {
  console.error("Could not save administrator.", error instanceof RequestError ? error.message : error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
