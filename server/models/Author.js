import mongoose from "mongoose";
import { schemaOptions, yearRules } from "./schemaOptions.js";

const authorSchema = new mongoose.Schema({
  name: {
    type: String,
    cast: false,
    trim: true,
    required: true,
    minLength: 1,
    maxLength: 100,
    unique: true
  },
  born: yearRules
}, schemaOptions);

export default mongoose.model("Author", authorSchema);
