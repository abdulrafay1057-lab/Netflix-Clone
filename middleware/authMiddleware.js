const User = require('../models/User');

async function attachUser(req, res, next) {
  try {
    req.user = req.session.userId ? await User.findById(req.session.userId).select('name email role createdAt') : null;
    if (req.session.userId && !req.user) delete req.session.userId;
    res.locals.currentUser = req.user;
    next();
  } catch (error) { next(error); }
}
function requireAuth(req, res, next) {
  if (!req.user) return req.originalUrl.startsWith('/api/') ? res.status(401).json({ success:false, message:'Authentication required.' }) : res.redirect('/login?notice=Sign+in+to+continue');
  next();
}
function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ success:false, message:'Authentication required.' });
  if (req.user.role !== 'admin') return req.originalUrl.startsWith('/api/') ? res.status(403).json({ success:false, message:'Administrator access required.' }) : res.status(403).render('errors/403', { pageTitle:'Forbidden' });
  next();
}
module.exports = { attachUser, requireAuth, requireAdmin };
