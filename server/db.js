import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import User from "./models/User.js";

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
  await Promise.all([Author.init(), Book.init(), User.init()]);
}
