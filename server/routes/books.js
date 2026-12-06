import Author from "../models/Author.js";
import Book from "../models/Book.js";
import { runLibraryWrite } from "../libraryWrites.js";
import { RequestError } from "../errors.js";
import { pickFields } from "./inputs.js";
import { readBookQuery } from "./bookQuery.js";

const bookFields = ["title", "author", "year", "genre", "read", "rating", "tags"];
const authorName = { path: "author", select: "name" };

async function saveBook(book) {
  await book.validate();
  if (!await Author.exists({ _id: book.author })) {
    throw new RequestError("Author does not exist. Choose an existing author.");
  }
  await book.save();
  await book.populate(authorName);
}

export async function listBooks(req, res) {
  const { filter, sort, limit, skip } = readBookQuery(req.query);
  const [books, count] = await Promise.all([
    Book.find(filter).sort(sort).skip(skip).limit(limit).populate(authorName),
    Book.countDocuments(filter)
  ]);
  res.set("X-Total-Count", String(count)).json(books);
}

export async function getBook(req, res) {
  const book = await Book.findById(req.params.id).populate(authorName);
  if (!book) return res.status(404).json({ error: "Book not found" });
  res.json(book);
}

export async function createBook(req, res) {
  const book = new Book(pickFields(req.body, bookFields));
  await runLibraryWrite(async () => {
    await saveBook(book);
    res.status(201).location(`/api/books/${book.id}`).json(book);
  });
}

export async function changeBook(req, res) {
  await runLibraryWrite(async () => {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });

    const changes = pickFields(req.body, bookFields);
    if (req.method === "PUT") {
      const blank = new Book();
      const defaults = Object.fromEntries(bookFields.map(field => [field, blank.get(field)]));
      book.set({ ...defaults, ...changes });
    } else {
      if (Object.keys(changes).length === 0) {
        await book.populate(authorName);
        return res.json(book);
      }
      book.set(changes);
    }

    await saveBook(book);
    res.json(book);
  });
}


export async function deleteBook(req, res) {
  await runLibraryWrite(async () => {
    const result = await Book.deleteOne({ _id: req.params.id });
    if (result.deletedCount === 0) return res.status(404).json({ error: "Book not found" });
    res.status(204).end();
  });
}
