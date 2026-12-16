import express from 'express';

const MINUTE = 60_000;

const HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  // The portfolio preview inherits this policy, so it allows inline CSS and the embedded font.
  'Content-Security-Policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-src blob:; frame-ancestors 'none'; base-uri 'none'",
};

/** Serve the built frontend. Used when the app runs without nginx in front. */
export function website(directory) {
  const router = express.Router();
  router.use((req, res, next) => {
    res.set(HEADERS);
    next();
  });
  router.use(express.static(directory));
  return router;
}

/**
 * Allow a number of uploads a minute for the whole site. Hosts differ in how
 * they pass on a visitor's address, so this does not depend on it.
 */
export function limitUploads(perMinute, onLimit) {
  let recent = [];
  return (req, res, next) => {
    const now = Date.now();
    recent = recent.filter((time) => now - time < MINUTE);
    if (recent.length >= perMinute) throw onLimit();
    recent.push(now);
    next();
  };
}
