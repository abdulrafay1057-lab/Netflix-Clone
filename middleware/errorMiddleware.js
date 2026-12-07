function isApiRequest(req) {
  return req.originalUrl.startsWith('/api/');
}

function notFound(req, res) {
  if (isApiRequest(req)) return res.status(404).json({ success:false, message:'Resource not found.', errors:[] });
  res.status(404).render('errors/404', { pageTitle:'Page not found' });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = 500;
  let message = 'Something went wrong. Please try again.';
  if (error?.code === 11000) {
    status = 409;
    message = 'That email address or title slug is already in use.';
  } else if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    status = 400;
    message = 'Submitted data is invalid.';
  } else if (error?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body contains invalid JSON.';
  } else if (error?.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large.';
  } else if (status === 500) {
    // Log the server-side exception, but never return its message or stack to a client.
    console.error(error);
  }

  if (isApiRequest(req)) return res.status(status).json({ success:false, message, errors:[] });
  return res.status(status).render('errors/500', {
    pageTitle:status === 500 ? 'Server error' : 'Invalid request',
    message
  });
}

module.exports = { notFound, errorHandler, isApiRequest };
