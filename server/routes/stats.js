import Book from "../models/Book.js";

export async function getStats(req, res) {
  const [result] = await Book.aggregate([
    { $match: { owner: req.user._id } },
    {
      $facet: {
        summary: [{
          $group: {
            _id: null,
            total: { $sum: 1 },
            read: { $sum: { $cond: ["$read", 1, 0] } },
            averageRating: { $avg: "$rating" }
          }
        }],
        genres: [{ $group: { _id: "$genre", count: { $sum: 1 } } }]
      }
    }
  ]);

  const { total = 0, read = 0, averageRating = null } = result.summary[0] ?? {};
  res.json({
    total,
    read,
    unread: total - read,
    averageRating: averageRating === null ? null : Math.round(averageRating * 10) / 10,
    byGenre: Object.fromEntries(result.genres.map(genre => [genre._id, genre.count]))
  });
}
