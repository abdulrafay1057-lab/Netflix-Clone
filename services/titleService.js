const mongoose = require('mongoose');
const Title = require('../models/Title');
const Watchlist = require('../models/Watchlist');
const slugify = require('../utils/slugify');

async function createTitle(data) {
  return Title.create({ ...data, slug:slugify(data.title) });
}

async function deleteTitleAndWatchlistEntries(titleId) {
  const session = await mongoose.startSession();
  let deleted = false;
  try {
    await session.withTransaction(async () => {
      deleted = false;
      const title = await Title.findById(titleId).session(session);
      if (!title) return;
      await Title.deleteOne({ _id:titleId }, { session });
      await Watchlist.deleteMany({ title:titleId }, { session });
      deleted = true;
    });
    return deleted;
  } finally {
    await session.endSession();
  }
}

function isWatchlistDuplicateKey(error) {
  return error?.code === 11000 && error.keyPattern?.user === 1 && error.keyPattern?.title === 1;
}

async function addTitleToWatchlist(userId, titleId) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = undefined;
      // This write conflicts with title deletion's write to the same Title document.
      // MongoDB retries one transaction, so a save cannot commit after its title was removed.
      const title = await Title.findOneAndUpdate(
        { _id:titleId },
        { $inc:{ __v:1 } },
        { new:true, session }
      );
      if (!title) {
        result = { notFound:true };
        return;
      }
      const existing = await Watchlist.findOne({ user:userId, title:titleId }).session(session);
      if (existing) {
        result = { created:false, entry:existing };
        return;
      }
      const [entry] = await Watchlist.create([{ user:userId, title:titleId }], { session });
      result = { created:true, entry };
    });
    return result;
  } catch (error) {
    if (isWatchlistDuplicateKey(error)) {
      const existing = await Watchlist.findOne({ user:userId, title:titleId });
      if (existing) return { created:false, entry:existing };
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

module.exports = { createTitle, deleteTitleAndWatchlistEntries, addTitleToWatchlist, isWatchlistDuplicateKey };
