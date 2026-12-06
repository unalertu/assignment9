import mongoose from "mongoose";
import { schemaOptions, yearRules } from "./schemaOptions.js";

export const GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

const bookSchema = new mongoose.Schema({
  title: {
    type: String,
    cast: false,
    trim: true,
    required: true,
    minLength: 1,
    maxLength: 100
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    cast: [value => {
      if (!mongoose.isObjectIdOrHexString(value)) throw new Error("Invalid author id");
      return new mongoose.Types.ObjectId(value);
    }, "author must be a valid author id"],
    ref: "Author",
    required: true
  },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  year: { ...yearRules, required: true },
  genre: { type: String, cast: false, enum: GENRES, default: "other", required: true },
  read: { type: Boolean, cast: false, default: false, required: true },
  rating: {
    type: Number,
    cast: false,
    min: 1,
    max: 5,
    default: null,
    validate: [
      { validator: value => value === null || Number.isInteger(value), message: "rating must be a whole number" },
      {
        validator: function (value) {
          return value === null || this.read === true;
        },
        message: "Only books marked as read can have a rating"
      }
    ]
  },
  tags: {
    type: [{
      type: String,
      cast: false,
      trim: true,
      lowercase: true,
      required: true,
      minLength: 1,
      maxLength: 20
    }],
    castNonArrays: false,
    default: [],
    validate: {
      validator: tags => Array.isArray(tags) && tags.length <= 5,
      message: "Use at most 5 tags"
    }
  }
}, schemaOptions);

bookSchema.index({ owner: 1, title: 1, author: 1 }, {
  name: "unique_owner_title_author",
  unique: true,
  collation: { locale: "en", strength: 2 }
});

export default mongoose.model("Book", bookSchema);
