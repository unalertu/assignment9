import { useState } from "react";
import ErrorMessage from "./ErrorMessage.jsx";

const GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

export default function BookForm({ bookToEdit, authors, busy, onSubmit, onCancel }) {
  const [title, setTitle] = useState(bookToEdit?.title ?? "");
  const [author, setAuthor] = useState(bookToEdit?.author?.id ?? "");
  const [year, setYear] = useState(bookToEdit?.year ?? "");
  const [genre, setGenre] = useState(bookToEdit?.genre ?? "other");
  const [read, setRead] = useState(bookToEdit?.read ?? false);
  const [rating, setRating] = useState(bookToEdit?.rating ?? "");
  const [tags, setTags] = useState(bookToEdit?.tags.join(", ") ?? "");
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);

    try {
      await onSubmit({
        title,
        author,
        year: Number(year),
        genre,
        read,
        rating: read && rating !== "" ? Number(rating) : null,
        tags: tags.split(",").map(tag => tag.trim()).filter(Boolean)
      });
    } catch (error) {
      setError(error);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ border: "1px solid #ccc", padding: "16px", borderRadius: "8px", marginBottom: "16px", background: "#fafafa" }}>
      <h3>{bookToEdit ? "Edit Book" : "Add New Book"}</h3>
      <ErrorMessage error={error} />

      <p>
        <label>
          Title{" "}
          <input value={title} onChange={event => setTitle(event.target.value)} required />
        </label>
      </p>
      <p>
        <label>
          Author{" "}
          <select value={author} onChange={event => setAuthor(event.target.value)} required>
            <option value="">Select an author</option>
            {authors.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
          </select>
        </label>
      </p>
      <p>
        <label>
          Year{" "}
          <input type="number" value={year} onChange={event => setYear(event.target.value)} required />
        </label>
      </p>
      <p>
        <label>
          Genre{" "}
          <select value={genre} onChange={event => setGenre(event.target.value)}>
            {GENRES.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      </p>
      <p>
        <label>
          Tags (comma-separated){" "}
          <input value={tags} onChange={event => setTags(event.target.value)} />
        </label>
      </p>
      <p>
        <label>
          <input type="checkbox" checked={read} onChange={event => setRead(event.target.checked)} />
          {" "}Read
        </label>
      </p>
      {read && (
        <p>
          <label>
            Rating{" "}
            <select value={rating} onChange={event => setRating(event.target.value)}>
              <option value="">No rating</option>
              {[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
        </p>
      )}
      <button type="submit" disabled={busy || authors.length === 0}>
        {busy ? "Saving..." : bookToEdit ? "Update" : "Add Book"}
      </button>{" "}
      <button type="button" onClick={onCancel} disabled={busy}>Cancel</button>
    </form>
  );
}
