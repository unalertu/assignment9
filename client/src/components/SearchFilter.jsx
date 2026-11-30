const GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];
const SORT_OPTIONS = [
  { value: "createdAt", label: "Date added" },
  { value: "title", label: "Title" },
  { value: "year", label: "Year" },
  { value: "rating", label: "Rating" }
];

export default function SearchFilter({ filters, authors, onChange }) {
  const update = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <div style={{
      display: "flex", flexWrap: "wrap", gap: "12px",
      padding: "12px", background: "#f5f5f5", borderRadius: "8px", marginBottom: "16px"
    }}>
      <label>
        Search{" "}
        <input
          type="search"
          placeholder="Book title"
          value={filters.q ?? ""}
          onChange={event => update("q", event.target.value)}
        />
      </label>
      <label>
        Genre{" "}
        <select value={filters.genre ?? ""} onChange={event => update("genre", event.target.value)}>
          <option value="">All genres</option>
          {GENRES.map(genre => <option key={genre} value={genre}>{genre}</option>)}
        </select>
      </label>
      <label>
        Author{" "}
        <select value={filters.author ?? ""} onChange={event => update("author", event.target.value)}>
          <option value="">All authors</option>
          {authors.map(author => <option key={author.id} value={author.id}>{author.name}</option>)}
        </select>
      </label>
      <label>
        Status{" "}
        <select value={filters.read ?? ""} onChange={event => update("read", event.target.value)}>
          <option value="">All</option>
          <option value="true">Read</option>
          <option value="false">Unread</option>
        </select>
      </label>
      <label>
        Sort by{" "}
        <select value={filters.sort ?? "createdAt"} onChange={event => update("sort", event.target.value)}>
          {SORT_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      <label>
        Order{" "}
        <select value={filters.order ?? "asc"} onChange={event => update("order", event.target.value)}>
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>
      </label>
    </div>
  );
}
