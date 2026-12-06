import mongoose from "mongoose";
import { schemaOptions } from "./schemaOptions.js";

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    cast: false,
    required: true,
    trim: true,
    lowercase: true,
    match: [emailPattern, "Enter a valid email address"],
    unique: true
  },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["user", "admin"], default: "user", required: true }
}, schemaOptions);

export default mongoose.model("User", userSchema);
