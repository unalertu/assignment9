import request from "./request.js";

export async function getBooks(params = {}, signal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, value);
  }
  const { data, headers } = await request(`/api/books?${query}`, { signal });
  return { books: data, total: Number(headers.get("X-Total-Count") ?? data.length) };
}

export async function getBook(id) {
  const { data } = await request(`/api/books/${id}`);
  return data;
}

export async function createBook(book) {
  const { data } = await request("/api/books", { method: "POST", body: book });
  return data;
}

export async function updateBook(id, book) {
  const { data } = await request(`/api/books/${id}`, { method: "PUT", body: book });
  return data;
}

export async function patchBook(id, changes) {
  const { data } = await request(`/api/books/${id}`, { method: "PATCH", body: changes });
  return data;
}

export async function deleteBook(id) {
  await request(`/api/books/${id}`, { method: "DELETE" });
}

export async function getStats(signal) {
  const { data } = await request("/api/stats", { signal });
  return data;
}
