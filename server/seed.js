import mongoose from "mongoose";
import { connectDatabase } from "./db.js";
import { RequestError } from "./errors.js";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import User from "./models/User.js";
import { hashPassword } from "./passwords.js";
import { readAdminEmail, readSeedPassword, saveAdmin } from "./seedAccounts.js";

const readerEmails = ["reader1@example.test", "reader2@example.test"];

try {
  const password = readSeedPassword("SEED_PASSWORD");
  const adminEmail = readAdminEmail(process.env.ADMIN_EMAIL ?? "admin@example.test");
  if (readerEmails.includes(adminEmail)) {
    throw new RequestError("ADMIN_EMAIL must be different from the demo reader emails");
  }

  const [firstHash, secondHash, adminHash] = await Promise.all([
    hashPassword(password), hashPassword(password), hashPassword(password)
  ]);

  await connectDatabase();
  await Book.deleteMany({});
  await Author.deleteMany({});
  await User.deleteMany({});

  const [first, second] = await User.create([
    { email: readerEmails[0], passwordHash: firstHash },
    { email: readerEmails[1], passwordHash: secondHash }
  ]);
  await saveAdmin(adminEmail, adminHash);

  const [leGuin, butcher, sagan, christie] = await Author.insertMany([
    { name: "Ursula K. Le Guin", born: 1929 },
    { name: "Jim Butcher", born: 1971 },
    { name: "Carl Sagan", born: 1934 },
    { name: "Agatha Christie", born: 1890 }
  ]);

  const books = await Book.insertMany([
    { title: "A Wizard of Earthsea", owner: first.id, author: leGuin.id, year: 1968, genre: "fantasy", read: true, rating: 5, tags: ["magic", "classic"] },
    { title: "The Left Hand of Darkness", owner: first.id, author: leGuin.id, year: 1969, genre: "fiction", tags: ["classic"] },
    { title: "Storm Front", owner: first.id, author: butcher.id, year: 2000, genre: "fantasy", tags: ["magic", "mystery"] },
    { title: "Fool Moon", owner: first.id, author: butcher.id, year: 2001, genre: "fantasy" },
    { title: "Cosmos", owner: first.id, author: sagan.id, year: 1980, genre: "science", read: true, rating: 5, tags: ["space"] },
    { title: "Pale Blue Dot", owner: second.id, author: sagan.id, year: 1994, genre: "science", read: true, tags: ["space"] },
    { title: "Murder on the Orient Express", owner: second.id, author: christie.id, year: 1934, genre: "fiction", read: true, rating: 4, tags: ["mystery"] },
    { title: "The ABC Murders", owner: second.id, author: christie.id, year: 1936, genre: "fiction" }
  ]);

  console.log(`Added 2 readers, 1 administrator, 4 authors and ${books.length} books.`);
} catch (error) {
  console.error("Seed failed.", error instanceof RequestError ? error.message : error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
