import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { unauthorized } from "../errors.js";
import { jwtLifetime, jwtSecret } from "../jwtConfig.js";
import User, { emailPattern } from "../models/User.js";
import { hashPassword, maxPasswordBytes, passwordProblem } from "../passwords.js";
import { pickFields } from "./inputs.js";

let dummyHash;

export async function prepareLogin() {
  dummyHash = await hashPassword(randomBytes(24).toString("hex"));
}

export async function register(req, res) {
  const { email, password } = pickFields(req.body, ["email", "password"]);
  if (typeof email !== "string" || !emailPattern.test(email.trim())) {
    return res.status(400).json({ error: "Enter a valid email address" });
  }

  const problem = passwordProblem(password);
  if (problem) return res.status(400).json({ error: problem });

  const user = await User.create({
    email: email.trim().toLowerCase(),
    passwordHash: await hashPassword(password)
  });
  return res.status(201).json(user);
}

export async function login(req, res) {
  const { email, password } = pickFields(req.body, ["email", "password"]);
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Email and password must be strings" });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
  const withinLimit = Buffer.byteLength(password, "utf8") <= maxPasswordBytes;
  // Do a bcrypt comparison even when the email was not found.
  const matches = await bcrypt.compare(withinLimit ? password : "", user?.passwordHash ?? dummyHash);
  if (!user || !withinLimit || !matches) return unauthorized(res, "Invalid email or password");

  const token = jwt.sign({ role: user.role }, jwtSecret, {
    algorithm: "HS256",
    subject: user.id,
    expiresIn: jwtLifetime,
    noTimestamp: true
  });
  return res.json({ token, user });
}
