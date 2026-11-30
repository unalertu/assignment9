import mongoose from "mongoose";
import { RequestError } from "../errors.js";

export const isId = value => typeof value === "string" && mongoose.isObjectIdOrHexString(value);

export function checkId(req, res, next, id) {
  if (!isId(id)) return next(new RequestError("Invalid id. Use a 24-character ObjectId."));
  next();
}

export function pickFields(body = {}, fields) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new RequestError("The request body must be a JSON object");
  }
  return Object.fromEntries(
    fields.filter(field => Object.hasOwn(body, field)).map(field => [field, body[field]])
  );
}
