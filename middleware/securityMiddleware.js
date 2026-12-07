const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { RELEASE_YEAR_MIN, RELEASE_YEAR_MAX } = require('../config/catalogueRules');

function csrfProtection(req, res, next) {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  res.locals.csrfToken = req.session.csrfToken;
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const supplied = req.get('x-csrf-token') || req.body?._csrf;
  const expected = req.session.csrfToken;
  const sameLength = supplied && Buffer.byteLength(String(supplied)) === Buffer.byteLength(expected);
  const matches = sameLength && crypto.timingSafeEqual(Buffer.from(String(supplied)), Buffer.from(expected));
  if (!matches) {
    const apiRequest = req.originalUrl.startsWith('/api/');
    return apiRequest
      ? res.status(403).json({ success: false, message: 'Invalid or missing CSRF token.' })
      : res.status(403).render('errors/403', { pageTitle: 'Request rejected' });
  }
  next();
}

function safeTitleInput({ responseType = 'page' } = {}) {
  return (req, res, next) => {
    const invalid = message => {
      if (responseType === 'json') {
        return res.status(400).json({
          success: false,
          message: 'Invalid title information.',
          errors: [{ message }]
        });
      }
      return res.status(400).render('admin/title-form', {
        pageTitle: 'Check title details',
        titleRecord: req.body || {},
        formError: message,
        editing: Boolean(req.params.id)
      });
    };

    const body = req.body || {};
    const {
      title, type, description, releaseYear, genres, cast, ageRating,
      durationMinutes, seasons, posterPath, trailerVideoId, officialTrailerUrl
    } = body;
    const clean = value => String(value || '').trim();
    const genreList = Array.isArray(genres) ? genres : clean(genres).split(',');
    const castList = Array.isArray(cast) ? cast : clean(cast).split(',');
    const parsed = {
      title: clean(title),
      type: clean(type),
      description: clean(description),
      releaseYear: Number(releaseYear),
      genres: genreList.map(clean).filter(Boolean),
      cast: castList.map(clean).filter(Boolean),
      ageRating: clean(ageRating) || 'NR',
      durationMinutes: clean(durationMinutes) ? Number(durationMinutes) : undefined,
      seasons: clean(seasons) ? Number(seasons) : undefined,
      posterPath: clean(posterPath),
      trailerVideoId: clean(trailerVideoId) || null,
      officialTrailerUrl: clean(officialTrailerUrl) || null,
      trailerVerified: body.trailerVerified === 'on' || body.trailerVerified === true,
      featured: body.featured === 'on' || body.featured === true,
      trending: body.trending === 'on' || body.trending === true
    };

    const invalidBasics = !parsed.title || parsed.title.length > 120
      || !['movie', 'tv'].includes(parsed.type)
      || parsed.description.length < 10 || parsed.description.length > 2000
      || !Number.isInteger(parsed.releaseYear)
      || parsed.releaseYear < RELEASE_YEAR_MIN || parsed.releaseYear > RELEASE_YEAR_MAX
      || !parsed.genres.length || parsed.genres.length > 8
      || !/^\/images\/[a-z0-9_-]+\.jpg$/i.test(parsed.posterPath);
    if (invalidBasics) {
      return invalid('Check required fields, year, genres and poster path. Poster paths must use /images/name.jpg.');
    }

    const posterFile = path.join(__dirname, '../public', parsed.posterPath.slice(1));
    if (!fs.existsSync(posterFile)) return invalid('Choose a poster file that exists in public/images.');
    if (parsed.type === 'movie' && (!Number.isInteger(parsed.durationMinutes) || parsed.durationMinutes < 1 || parsed.seasons)) {
      return invalid('Movies need a valid runtime and cannot have seasons.');
    }
    if (parsed.type === 'tv' && (!Number.isInteger(parsed.seasons) || parsed.seasons < 1 || parsed.durationMinutes)) {
      return invalid('TV titles need a valid season count and cannot have a movie runtime.');
    }
    if (parsed.trailerVideoId && !/^[A-Za-z0-9_-]{11}$/.test(parsed.trailerVideoId)) {
      return invalid('A YouTube video ID must contain exactly 11 valid characters.');
    }
    if (parsed.officialTrailerUrl && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(parsed.officialTrailerUrl)) {
      return invalid('Only HTTPS YouTube trailer links are accepted.');
    }

    req.titleInput = parsed;
    next();
  };
}

module.exports = { csrfProtection, safeTitleInput };
