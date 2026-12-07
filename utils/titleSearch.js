function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTitleSearchFilter(query = {}) {
  const q = String(query.q || '').trim().slice(0, 80);
  const genre = String(query.genre || '').trim().slice(0, 40);
  const filter = {};

  if (['movie', 'tv'].includes(query.type)) filter.type = query.type;
  if (genre) filter.genres = genre;
  if (q) {
    const pattern = { $regex:escapeRegExp(q), $options:'i' };
    filter.$or = [{ title:pattern }, { genres:pattern }];
  }
  return filter;
}

module.exports = { buildTitleSearchFilter, escapeRegExp };
