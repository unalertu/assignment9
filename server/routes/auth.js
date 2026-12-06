import User, { emailPattern } from "../models/User.js";
import { hashPassword, passwordProblem } from "../passwords.js";
import { pickFields } from "./inputs.js";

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
