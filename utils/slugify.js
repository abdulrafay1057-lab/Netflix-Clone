const crypto = require('node:crypto');

function slugify(value) {
  const base = String(value).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100) || 'title';
  return `${base}-${crypto.randomBytes(4).toString('hex')}`;
}

module.exports = slugify;
