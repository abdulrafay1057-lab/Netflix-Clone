const mongoose = require('mongoose');
const { RELEASE_YEAR_MIN, RELEASE_YEAR_MAX } = require('../config/catalogueRules');

const titleSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  type: { type: String, enum: ['movie', 'tv'], required: true },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
  releaseYear: { type: Number, required: true, min: RELEASE_YEAR_MIN, max: RELEASE_YEAR_MAX },
  genres: { type: [{ type: String, trim: true, maxlength: 40 }], required: true, validate: v => v.length > 0 && v.length <= 8 },
  cast: { type: [{ type: String, trim: true, maxlength: 80 }], default: [], validate: v => v.length <= 20 },
  ageRating: { type: String, enum: ['G','PG','PG-13','R','TV-Y','TV-PG','TV-14','TV-MA','NR'], default: 'NR' },
  durationMinutes: { type: Number, min: 1, max: 600 }, seasons: { type: Number, min: 1, max: 100 },
  posterPath: { type: String, required: true, match: /^\/images\/[a-z0-9_-]+\.jpg$/i },
  backdropPath: { type: String, match: /^\/images\/[a-z0-9_-]+\.jpg$/i },
  trailerVideoId: { type: String, default: null, validate: v => v == null || /^[A-Za-z0-9_-]{11}$/.test(v) },
  officialTrailerUrl: { type: String, default: null, validate: v => v == null || /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(v) },
  trailerVerified: { type: Boolean, default: false }, featured: { type: Boolean, default: false }, trending: { type: Boolean, default: false }
}, { timestamps: true });

titleSchema.pre('validate', function(next) {
  if (this.type === 'movie' && this.seasons != null) this.invalidate('seasons', 'Movies cannot have a season count.');
  if (this.type === 'tv' && this.durationMinutes != null) this.invalidate('durationMinutes', 'TV titles do not use movie runtime.');
  if (this.type === 'movie' && !this.durationMinutes) this.invalidate('durationMinutes', 'Movies require a runtime in minutes.');
  if (this.type === 'tv' && !this.seasons) this.invalidate('seasons', 'TV titles require a season count.');
  if (this.trailerVerified && !this.trailerVideoId && !this.officialTrailerUrl) this.invalidate('trailerVerified', 'A verified trailer reference is required.');
  next();
});
titleSchema.index({ title: 'text', genres: 'text' });
titleSchema.index({ type: 1, releaseYear: -1 });
module.exports = mongoose.model('Title', titleSchema);
