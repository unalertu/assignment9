import { useEffect, useState } from "react";
import * as booksApi from "../api/books.js";
import * as authorsApi from "../api/authors.js";
import AuthorsPanel from "../components/AuthorsPanel.jsx";
import BookForm from "../components/BookForm.jsx";
import BookList from "../components/BookList.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import PageControls from "../components/PageControls.jsx";
import SearchFilter from "../components/SearchFilter.jsx";
import StatsPanel from "../components/StatsPanel.jsx";

import { useAuth } from "../AuthContext.jsx";

const PAGE_SIZE = 10;

export default function BooksPage() {
  const { user, logout, notice } = useAuth();
  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({});
  const [formBook, setFormBook] = useState(undefined);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [listError, setListError] = useState(null);
  const [infoErrors, setInfoErrors] = useState([]);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setListError(null);

    booksApi.getBooks({ ...filters, page, limit: PAGE_SIZE }, signal).then(result => {
      if (signal.aborted) return;
      const lastPage = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
      if (page > lastPage) {
        setPage(lastPage);
        return;
      }
      setBooks(result.books);
      setTotal(result.total);
      setLoading(false);
    }).catch(error => {
      if (signal.aborted) return;
      setListError(error);
      setLoading(false);
    });

    return () => controller.abort();
  }, [filters, page, revision]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setInfoErrors([]);

    Promise.allSettled([authorsApi.getAuthors(signal), booksApi.getStats(signal)]).then(([people, totals]) => {
      if (signal.aborted) return;
      if (people.status === "fulfilled") setAuthors(people.value);
      if (totals.status === "fulfilled") setStats(totals.value);
      setInfoErrors([people.reason, totals.reason].filter(Boolean));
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

  function changeFilters(nextFilters) {
    setLoading(true);
    setFilters(nextFilters);
    setPage(1);
  }

  function changePage(nextPage) {
    setLoading(true);
    setPage(nextPage);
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
      <p>Signed in as {user.email} ({user.role})</p>
      <button type="button" onClick={logout}>Log out</button>
      {notice && <p role="status">{notice}</p>}
      <StatsPanel stats={stats} />
      {infoErrors.map((error, index) => <ErrorMessage key={index} error={error} />)}

      <AuthorsPanel
        authors={authors}
        busy={busy}
        isAdmin={user.role === "admin"}
        onEdit={(id, data) => change(() => authorsApi.updateAuthor(id, data))}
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

      <SearchFilter filters={filters} authors={authors} onChange={changeFilters} />
      <ErrorMessage error={actionError} />
      <ErrorMessage error={listError} />
      {loading && <p role="status">Loading books...</p>}
      {!loading && !listError && (
        <>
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
          <PageControls
            page={page}
            pages={Math.max(1, Math.ceil(total / PAGE_SIZE))}
            busy={busy}
            onChange={changePage}
          />
        </>
      )}
    </main>
  );
}
