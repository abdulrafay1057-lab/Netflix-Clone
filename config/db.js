const mongoose = require('mongoose');
const EXPECTED_ATLAS_DATABASE = 'netflix_clone_db';
const EXPECTED_ATLAS_HOST = 'netflix-clone-cluster.6aqw5kt.mongodb.net';
const EXPECTED_ATLAS_USERNAME = 'netflix_db_user';
const EXPECTED_ATLAS_AUTH_DATABASE = 'admin';

function parseDatabaseTarget(uri) {
  if (!uri || uri.includes('<')) throw new Error('Set MONGODB_URI in .env before starting the application.');
  let parsed;
  try { parsed = new URL(uri); } catch { throw new Error('MONGODB_URI must be a valid MongoDB URL.'); }
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  if (!['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) || !databaseName || !/^[-a-z0-9_]+$/i.test(databaseName)) {
    throw new Error('MONGODB_URI must name one MongoDB database.');
  }
  return { parsed, databaseName };
}

function isLoopbackHost(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return host === 'localhost' || host === '::1' || /^127(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/.test(host);
}

function validateDatabaseTarget(uri = process.env.MONGODB_URI) {
  const { parsed, databaseName } = parseDatabaseTarget(uri);
  if (!isLoopbackHost(parsed.hostname)) {
    if (!parsed.hostname.toLowerCase().endsWith('.mongodb.net')) {
      throw new Error('Refusing remote database host. Use local MongoDB or the approved Netflix Clone Atlas cluster.');
    }
    if (parsed.hostname.toLowerCase() !== EXPECTED_ATLAS_HOST) {
      throw new Error('Refusing Atlas cluster host. Use only netflix-clone-cluster for remote connections.');
    }
    if (databaseName !== EXPECTED_ATLAS_DATABASE) {
      throw new Error(`Refusing Atlas database '${databaseName}'. This application may connect remotely only to ${EXPECTED_ATLAS_DATABASE}.`);
    }
    if (decodeURIComponent(parsed.username) !== EXPECTED_ATLAS_USERNAME) {
      throw new Error(`Refusing Atlas database user. Use only ${EXPECTED_ATLAS_USERNAME} for remote connections.`);
    }
    const authDatabase = parsed.searchParams.get('authSource');
    if (authDatabase && authDatabase !== EXPECTED_ATLAS_AUTH_DATABASE) {
      throw new Error(`Refusing Atlas authentication database. Use only ${EXPECTED_ATLAS_AUTH_DATABASE}.`);
    }
  }
  return { parsed, databaseName };
}

async function connectDatabase(uri = process.env.MONGODB_URI) {
  validateDatabaseTarget(uri);
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  return mongoose.connection;
}
module.exports = { connectDatabase, isLoopbackHost, validateDatabaseTarget };
