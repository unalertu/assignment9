import { RequestError } from "../errors.js";
import { GENRES } from "../models/Book.js";
import { isId } from "./inputs.js";

const SORT_FIELDS = ["title", "year", "rating", "createdAt"];

function pageNumber(value, name, max = Number.MAX_SAFE_INTEGER) {
  const number = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < 1 || number > max) {
    throw new RequestError(name === "limit" ? "limit must be a whole number from 1 to 50" : "page must be a positive whole number");
  }
  return number;
}

export function readBookQuery(query) {
  for (const [key, value] of Object.entries(query)) {
    if (typeof value !== "string") throw new RequestError(`${key} must not be repeated`);
  }

  const { genre, read, author, tag, q, sort = "createdAt", order = "asc" } = query;
  const filter = {};
  if (genre !== undefined) {
    if (!GENRES.includes(genre)) throw new RequestError("Invalid genre");
    filter.genre = genre;
  }
  if (read !== undefined) {
    if (read !== "true" && read !== "false") throw new RequestError("read must be true or false");
    filter.read = read === "true";
  }
  if (author !== undefined) {
    if (!isId(author)) throw new RequestError("Invalid author id");
    filter.author = author;
  }
  if (tag !== undefined) {
    const cleanTag = tag.trim().toLowerCase();
    if (!cleanTag || cleanTag.length > 20) throw new RequestError("tag must have 1 to 20 characters");
    filter.tags = cleanTag;
  }
  if (q) filter.title = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

  if (!SORT_FIELDS.includes(sort)) throw new RequestError("Invalid sort field");
  if (order !== "asc" && order !== "desc") throw new RequestError("order must be asc or desc");

  const limit = pageNumber(query.limit ?? "10", "limit", 50);
  const page = pageNumber(query.page ?? "1", "page");
  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip)) throw new RequestError("Page number is too large");

  const direction = order === "asc" ? 1 : -1;
  return { filter, sort: { [sort]: direction, _id: direction }, limit, skip };
}
