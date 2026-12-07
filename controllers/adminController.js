const Title = require('../models/Title');
const User = require('../models/User');
const titleService = require('../services/titleService');

exports.dashboard = async (req, res, next) => {
  try {
    const [movies, shows, users, titles] = await Promise.all([
      Title.countDocuments({ type: 'movie' }),
      Title.countDocuments({ type: 'tv' }),
      User.countDocuments(),
      Title.find().sort({ updatedAt: -1 }).limit(100)
    ]);
    res.render('admin/dashboard', {
      pageTitle: 'Admin dashboard',
      stats: { movies, shows, users },
      titles
    });
  } catch (error) {
    next(error);
  }
};

exports.newForm = (req, res) => res.render('admin/title-form', {
  pageTitle: 'Add a title',
  editing: false,
  titleRecord: { type: 'movie', ageRating: 'NR', genres: [], cast: [] }
});

exports.editForm = async (req, res, next) => {
  try {
    if (!Title.db.base.isValidObjectId(req.params.id)) {
      return res.status(400).render('errors/404', { pageTitle: 'Invalid title' });
    }
    const titleRecord = await Title.findById(req.params.id);
    if (!titleRecord) return res.status(404).render('errors/404', { pageTitle: 'Title not found' });
    res.render('admin/title-form', { pageTitle: `Edit ${titleRecord.title}`, editing: true, titleRecord });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    await titleService.createTitle(req.titleInput);
    res.redirect('/admin?notice=Title+created.');
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    if (!Title.db.base.isValidObjectId(req.params.id)) {
      return res.status(400).render('errors/404', { pageTitle: 'Invalid title' });
    }
    const unset = req.titleInput.type === 'movie' ? { seasons: 1 } : { durationMinutes: 1 };
    const updated = await Title.findByIdAndUpdate(
      req.params.id,
      { $set: req.titleInput, $unset: unset },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).render('errors/404', { pageTitle: 'Title not found' });
    res.redirect('/admin?notice=Title+updated.');
  } catch (error) {
    next(error);
  }
};
