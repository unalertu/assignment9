import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { connectDatabase } from "./db.js";
import { handleError } from "./errors.js";
import { checkJwtSettings } from "./jwtConfig.js";
import { login, prepareLogin, register } from "./routes/auth.js";
import authors from "./routes/authors.js";
import books from "./routes/books.js";
import { getStats } from "./routes/stats.js";

const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: CLIENT_ORIGIN, exposedHeaders: ["X-Total-Count"] }));
app.use(express.json());
app.post("/api/auth/register", register);
app.post("/api/auth/login", login);
app.use("/api/authors", authors);
app.use("/api/books", books);
app.get("/api/stats", getStats);

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Not found" });
});
app.use(handleError);

try {
  checkJwtSettings();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

try {
  await connectDatabase();
  await prepareLogin();
  app.listen(PORT, async error => {
    if (error) {
      console.error("Could not listen on port", PORT, error.message);
      process.exitCode = 1;
      await mongoose.disconnect();
      return;
    }
    console.log(`Server running on http://localhost:${PORT}`);
  });
} catch (error) {
  console.error("Could not connect to MongoDB or prepare the server:", error.name);
  process.exitCode = 1;
  await mongoose.disconnect();
}
