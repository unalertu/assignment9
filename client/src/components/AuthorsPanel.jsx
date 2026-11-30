import { useState } from "react";
import ErrorMessage from "./ErrorMessage.jsx";

export default function AuthorsPanel({ authors, busy, onAdd, onDelete }) {
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [error, setError] = useState(null);

  async function addAuthor(event) {
    event.preventDefault();
    setError(null);
    try {
      const author = { name };
      if (born !== "") author.born = Number(born);
      await onAdd(author);
      setName("");
      setBorn("");
    } catch (error) {
      setError(error);
    }
  }

  async function deleteAuthor(author) {
    if (!window.confirm(`Delete ${author.name}?`)) return;
    setError(null);
    try {
      await onDelete(author.id);
    } catch (error) {
      setError(error);
    }
  }

  return (
    <section style={{ border: "1px solid #ccc", borderRadius: "8px", padding: "12px", marginBottom: "16px" }}>
      <h2 style={{ marginTop: 0, fontSize: "1.15rem" }}>Authors</h2>
      <form onSubmit={addAuthor} style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        <label>
          Name{" "}
          <input value={name} onChange={event => setName(event.target.value)} required />
        </label>
        <label>
          Birth year{" "}
          <input type="number" value={born} onChange={event => setBorn(event.target.value)} />
        </label>
        <button type="submit" disabled={busy}>Add Author</button>
      </form>
      <ErrorMessage error={error} />
      {authors.length > 0 && (
        <ul>
          {authors.map(author => (
            <li key={author.id} style={{ margin: "5px 0" }}>
              {author.name}{author.born && ` (${author.born})`}{" "}
              <button
                type="button"
                aria-label={`Delete ${author.name}`}
                disabled={busy}
                onClick={() => deleteAuthor(author)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
