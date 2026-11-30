export default function PageControls({ page, pages, busy, onChange }) {
  return (
    <nav aria-label="Book pages" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <button type="button" disabled={busy || page === 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span>Page {page} of {pages}</span>
      <button type="button" disabled={busy || page === pages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}
