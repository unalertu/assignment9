import mongoose from "mongoose";
import { connectDatabase } from "./db.js";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

try {
  await connectDatabase();
  await Book.deleteMany({});
  await Author.deleteMany({});

  const [leGuin, butcher, sagan, christie] = await Author.insertMany([
    { name: "Ursula K. Le Guin", born: 1929 },
    { name: "Jim Butcher", born: 1971 },
    { name: "Carl Sagan", born: 1934 },
    { name: "Agatha Christie", born: 1890 }
  ]);

  const books = await Book.insertMany([
    { title: "A Wizard of Earthsea", author: leGuin.id, year: 1968, genre: "fantasy", read: true, rating: 5, tags: ["magic", "classic"] },
    { title: "The Left Hand of Darkness", author: leGuin.id, year: 1969, genre: "fiction", tags: ["classic"] },
    { title: "Storm Front", author: butcher.id, year: 2000, genre: "fantasy", tags: ["magic", "mystery"] },
    { title: "Fool Moon", author: butcher.id, year: 2001, genre: "fantasy" },
    { title: "Cosmos", author: sagan.id, year: 1980, genre: "science", read: true, rating: 5, tags: ["space"] },
    { title: "Pale Blue Dot", author: sagan.id, year: 1994, genre: "science", read: true, tags: ["space"] },
    { title: "Murder on the Orient Express", author: christie.id, year: 1934, genre: "fiction", read: true, rating: 4, tags: ["mystery"] },
    { title: "The ABC Murders", author: christie.id, year: 1936, genre: "fiction" }
  ]);

  console.log(`Added 4 authors and ${books.length} books.`);
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
