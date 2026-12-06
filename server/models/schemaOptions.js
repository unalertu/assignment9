function toJSON(_document, result) {
  result.id = result._id.toString();
  delete result._id;
  delete result.__v;
  delete result.passwordHash;
  return result;
}

export const schemaOptions = {
  strict: true,
  timestamps: true,
  toJSON: { transform: toJSON }
};

export const yearRules = {
  type: Number,
  cast: false,
  min: 1000,
  max: new Date().getFullYear(),
  validate: { validator: Number.isInteger, message: "{PATH} must be a whole year" }
};
