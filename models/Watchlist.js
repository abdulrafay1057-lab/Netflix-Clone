const mongoose = require('mongoose');
const watchlistSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: mongoose.Schema.Types.ObjectId, ref: 'Title', required: true },
  addedAt: { type: Date, default: Date.now }
});
watchlistSchema.index({ user: 1, title: 1 }, { unique: true });
module.exports = mongoose.model('Watchlist', watchlistSchema);
