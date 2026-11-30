export default function BookList({ books, busy, onEdit, onDelete, onToggleRead, onRate }) {
  if (books.length === 0) return <p>No books found.</p>;

  return (
    <div>
      {books.map(book => (
        <article key={book.id} style={{
          border: "1px solid #ddd",
          borderRadius: "8px",
          padding: "12px",
          marginBottom: "10px",
          background: book.read ? "#f0f9f0" : "#fff"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
            <div>
              <strong>{book.title}</strong> by {book.author?.name ?? "Unknown author"}
              <br />
              <small>
                {book.year} &middot; {book.genre} &middot; {book.read ? "Read" : "Unread"}
                {book.rating && ` · ${book.rating}/5`}
              </small>
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              <button type="button" disabled={busy} onClick={() => onToggleRead(book)}>
                {book.read ? "Mark Unread" : "Mark Read"}
              </button>
              <button type="button" disabled={busy} onClick={() => onEdit(book)}>Edit</button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Delete this book?")) onDelete(book.id);
                }}
              >
                Delete
              </button>
            </div>
          </div>
          {book.tags.length > 0 && <p style={{ margin: "6px 0" }}>Tags: {book.tags.join(", ")}</p>}
          {book.read && (
            <label style={{ display: "inline-block", marginTop: "6px" }}>
              Rate{" "}
              <select
                value={book.rating ?? ""}
                disabled={busy}
                onChange={event => onRate(book.id, event.target.value === "" ? null : Number(event.target.value))}
              >
                <option value="">No rating</option>
                {[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
          )}
        </article>
      ))}
    </div>
  );
}
