import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import User from "./models/User.js";

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
  await Promise.all([Author.init(), Book.init(), User.init()]);

  // The old Assignment 10 index prevented users from owning the same title.
  const oldIndex = "unique_title_author";
  const indexes = await Book.listIndexes();
  if (indexes.some(index => index.name === oldIndex)) {
    try {
      await Book.cleanIndexes({ toDrop: [oldIndex] });
    } catch (error) {
      if (error.code !== 27) throw error;
    }
  }
}
