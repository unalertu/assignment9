import { useEffect, useState } from "react";
import * as booksApi from "./api/books.js";
import * as authorsApi from "./api/authors.js";
import AuthorsPanel from "./components/AuthorsPanel.jsx";
import BookForm from "./components/BookForm.jsx";
import BookList from "./components/BookList.jsx";
import ErrorMessage from "./components/ErrorMessage.jsx";
import SearchFilter from "./components/SearchFilter.jsx";
import StatsPanel from "./components/StatsPanel.jsx";

export default function App() {
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({});
  const [formBook, setFormBook] = useState(undefined);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [listError, setListError] = useState(null);
  const [infoError, setInfoError] = useState(null);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setListError(null);

    booksApi.getBooks(filters, signal).then(data => {
      if (!signal.aborted) setBooks(data);
    }).catch(error => {
      if (!signal.aborted) setListError(error);
    }).finally(() => {
      if (!signal.aborted) setLoading(false);
    });

    return () => controller.abort();
  }, [filters, revision]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setInfoError(null);

    Promise.allSettled([authorsApi.getAuthors(signal), booksApi.getStats(signal)]).then(([people, totals]) => {
      if (signal.aborted) return;
      if (people.status === "fulfilled") setAuthors(people.value);
      if (totals.status === "fulfilled") setStats(totals.value);
      setInfoError(people.reason ?? totals.reason ?? null);
    });

    return () => controller.abort();
  }, [revision]);

  async function change(action, afterSuccess) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      afterSuccess?.();
      setRevision(value => value + 1);
    } finally {
      setBusy(false);
    }
  }

  async function listAction(action) {
    try {
      await change(action);
    } catch (error) {
      setActionError(error);
    }
  }

  function deleteAuthor(id) {
    return change(() => authorsApi.deleteAuthor(id), () => {
      setFilters(current => current.author === id ? { ...current, author: "" } : current);
    });
  }

  function saveBook(data) {
    return change(
      () => formBook ? booksApi.updateBook(formBook.id, data) : booksApi.createBook(data),
      () => setFormBook(undefined)
    );
  }

  return (
    <main style={{ maxWidth: "800px", margin: "0 auto", padding: "20px", fontFamily: "sans-serif" }}>
      <h1>Reading List</h1>
      <StatsPanel stats={stats} />
      <ErrorMessage error={infoError} />

      <AuthorsPanel
        authors={authors}
        busy={busy}
        onAdd={data => change(() => authorsApi.createAuthor(data))}
        onDelete={deleteAuthor}
      />

      {formBook === undefined ? (
        <button type="button" disabled={busy} onClick={() => setFormBook(null)} style={{ marginBottom: "16px" }}>
          + Add Book
        </button>
      ) : (
        <BookForm
          key={formBook?.id ?? "new"}
          bookToEdit={formBook}
          authors={authors}
          busy={busy}
          onSubmit={saveBook}
          onCancel={() => setFormBook(undefined)}
        />
      )}

      <SearchFilter filters={filters} authors={authors} onChange={setFilters} />
      <ErrorMessage error={actionError} />
      <ErrorMessage error={listError} />
      {loading && <p role="status">Loading books...</p>}
      {!loading && !listError && (
        <BookList
          books={books}
          busy={busy}
          onEdit={setFormBook}
          onDelete={id => listAction(() => booksApi.deleteBook(id))}
          onToggleRead={book => listAction(() => booksApi.patchBook(book.id, {
            read: !book.read,
            rating: book.read ? null : book.rating
          }))}
          onRate={(id, rating) => listAction(() => booksApi.patchBook(id, { rating }))}
        />
      )}
    </main>
  );
}
