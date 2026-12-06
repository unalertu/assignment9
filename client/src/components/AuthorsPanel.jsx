import { useState } from "react";
import ErrorMessage from "./ErrorMessage.jsx";

export default function AuthorsPanel({ authors, busy, isAdmin, onAdd, onEdit, onDelete }) {
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState(null);

  function resetForm() {
    setEditingId(null);
    setName("");
    setBorn("");
    setError(null);
  }

  function startEditing(author) {
    setEditingId(author.id);
    setName(author.name);
    setBorn(author.born ?? "");
    setError(null);
  }

  async function saveAuthor(event) {
    event.preventDefault();
    setError(null);
    try {
      const author = { name };
      if (born !== "") author.born = Number(born);
      if (editingId) await onEdit(editingId, { born: null, ...author });
      else await onAdd(author);
      resetForm();
    } catch (error) {
      setError(error);
    }
  }

  async function deleteAuthor(author) {
    if (!window.confirm(`Delete ${author.name}?`)) return;
    setError(null);
    try {
      await onDelete(author.id);
      if (editingId === author.id) resetForm();
    } catch (error) {
      setError(error);
    }
  }

  return (
    <section style={{ border: "1px solid #ccc", borderRadius: "8px", padding: "12px", marginBottom: "16px" }}>
      <h2 style={{ marginTop: 0, fontSize: "1.15rem" }}>Authors</h2>
      <form onSubmit={saveAuthor} style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        <label>
          Name{" "}
          <input value={name} onChange={event => setName(event.target.value)} required />
        </label>
        <label>
          Birth year{" "}
          <input type="number" value={born} onChange={event => setBorn(event.target.value)} />
        </label>
        <button type="submit" disabled={busy}>{editingId ? "Save Author" : "Add Author"}</button>
        {editingId && <button type="button" disabled={busy} onClick={resetForm}>Cancel</button>}
      </form>
      <ErrorMessage error={error} />
      {authors.length > 0 && (
        <ul>
          {authors.map(author => (
            <li key={author.id} style={{ margin: "5px 0" }}>
              {author.name}{author.born && ` (${author.born})`}
              {isAdmin && (
                <>
                  {" "}
                  <button type="button" aria-label={`Edit ${author.name}`} disabled={busy}
                    onClick={() => startEditing(author)}>
                    Edit
                  </button>{" "}
                  <button type="button" aria-label={`Delete ${author.name}`} disabled={busy}
                    onClick={() => deleteAuthor(author)}>
                    Delete
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
