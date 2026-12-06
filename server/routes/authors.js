import Author from "../models/Author.js";
import Book from "../models/Book.js";
import { runLibraryWrite } from "../libraryWrites.js";
import { pickFields } from "./inputs.js";

const authorFields = ["name", "born"];

export async function listAuthors(req, res) {
  const authors = await Author.find().sort({ name: 1 });
  res.json(authors);
}

export async function getAuthor(req, res) {
  const author = await Author.findById(req.params.id);
  if (!author) return res.status(404).json({ error: "Author not found" });
  res.json(author);
}

export async function createAuthor(req, res) {
  const author = await Author.create(pickFields(req.body, authorFields));
  res.status(201).location(`/api/authors/${author.id}`).json(author);
}

export async function changeAuthor(req, res) {
  await runLibraryWrite(async () => {
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: "Author not found" });

    author.set(pickFields(req.body, authorFields));
    await author.save();
    res.json(author);
  });
}

export async function deleteAuthor(req, res) {
  await runLibraryWrite(async () => {
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: "Author not found" });
    if (await Book.exists({ author: author._id })) {
      return res.status(409).json({ error: "This author still has books" });
    }

    await author.deleteOne();
    res.status(204).end();
  });
}
