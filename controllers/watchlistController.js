const Watchlist = require('../models/Watchlist');
const Title = require('../models/Title');
const titleService = require('../services/titleService');

exports.list = async (req, res, next) => {
  try {
    const items = await Watchlist.find({ user: req.user._id }).populate('title').sort({ addedAt: -1 });
    res.json({ success: true, data: items.filter(item => item.title) });
  } catch (error) {
    next(error);
  }
};

exports.add = async (req, res, next) => {
  try {
    const titleId = String(req.body.titleId || '');
    if (!Title.db.base.isValidObjectId(titleId)) {
      return res.status(400).json({ success: false, message: 'Invalid title identifier.' });
    }

    const result = await titleService.addTitleToWatchlist(req.user._id, titleId);
    if (result.notFound) return res.status(404).json({ success: false, message: 'Title not found.' });

    const status = result.created ? 201 : 200;
    const message = result.created ? 'Saved to My List.' : 'Title is already in My List.';
    return res.status(status).json({
      success: true,
      message,
      data: { id: titleId, addedAt: result.entry.addedAt }
    });
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const titleId = req.params.titleId;
    if (!Title.db.base.isValidObjectId(titleId)) {
      return res.status(400).json({ success: false, message: 'Invalid title identifier.' });
    }
    await Watchlist.deleteOne({ user: req.user._id, title: titleId });
    res.json({ success: true, message: 'Removed from My List.' });
  } catch (error) {
    next(error);
  }
};
