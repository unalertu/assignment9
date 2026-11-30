import { Router } from "express";
import Author from "../models/Author.js";
import Book from "../models/Book.js";
import { runLibraryWrite } from "../libraryWrites.js";
import { checkId, pickFields } from "./inputs.js";

const router = Router();
const authorFields = ["name", "born"];

router.param("id", checkId);

router.get("/", async (req, res) => {
  const authors = await Author.find().sort({ name: 1 });
  res.json(authors);
});

router.get("/:id", async (req, res) => {
  const author = await Author.findById(req.params.id);
  if (!author) return res.status(404).json({ error: "Author not found" });
  res.json(author);
});

router.post("/", async (req, res) => {
  const author = await Author.create(pickFields(req.body, authorFields));
  res.status(201).location(`/api/authors/${author.id}`).json(author);
});

router.patch("/:id", async (req, res) => {
  await runLibraryWrite(async () => {
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: "Author not found" });

    author.set(pickFields(req.body, authorFields));
    await author.save();
    res.json(author);
  });
});

router.delete("/:id", async (req, res) => {
  await runLibraryWrite(async () => {
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: "Author not found" });
    if (await Book.exists({ author: author._id })) {
      return res.status(409).json({ error: "This author still has books" });
    }

    await author.deleteOne();
    res.status(204).end();
  });
});

export default router;
