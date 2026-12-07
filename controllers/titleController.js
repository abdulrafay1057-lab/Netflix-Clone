const Title = require('../models/Title');
const titleService = require('../services/titleService');
const { buildTitleSearchFilter } = require('../utils/titleSearch');

exports.list = async (req, res, next) => {
  try {
    const filter = {};
    if (['movie', 'tv'].includes(req.query.type)) filter.type = req.query.type;
    if (req.query.genre) filter.genres = String(req.query.genre).slice(0, 40);
    const sort = req.query.sort === 'title' ? { title: 1 } : { releaseYear: -1 };
    const titles = await Title.find(filter).sort(sort).limit(100);
    res.json({ success: true, data: titles });
  } catch (error) {
    next(error);
  }
};

exports.search = async (req, res, next) => {
  try {
    const filter = buildTitleSearchFilter(req.query);
    const titles = await Title.find(filter)
      .select('title type releaseYear genres posterPath')
      .sort({ title: 1 })
      .limit(30);
    res.json({ success: true, data: titles });
  } catch (error) {
    next(error);
  }
};

exports.get = async (req, res, next) => {
  try {
    if (!Title.db.base.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid title identifier.' });
    }
    const title = await Title.findById(req.params.id);
    if (!title) return res.status(404).json({ success: false, message: 'Title not found.' });
    res.json({ success: true, data: title });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const title = await titleService.createTitle(req.titleInput);
    res.status(201).json({ success: true, message: 'Title created.', data: title });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    if (!Title.db.base.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid title identifier.' });
    }
    const unset = req.titleInput.type === 'movie' ? { seasons: 1 } : { durationMinutes: 1 };
    const title = await Title.findByIdAndUpdate(
      req.params.id,
      { $set: req.titleInput, $unset: unset },
      { new: true, runValidators: true }
    );
    if (!title) return res.status(404).json({ success: false, message: 'Title not found.' });
    res.json({ success: true, message: 'Title updated.', data: title });
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    if (!Title.db.base.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid title identifier.' });
    }
    const deleted = await titleService.deleteTitleAndWatchlistEntries(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Title not found.' });
    res.json({ success: true, message: 'Title and related watchlist entries deleted.' });
  } catch (error) {
    next(error);
  }
};
