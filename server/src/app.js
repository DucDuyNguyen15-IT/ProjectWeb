// The Express app: JSON body, sign-in, one router per resource under /api (docs/api/), one error handler.
// No CORS middleware: the front end reaches /api through the Vite proxy, so no origin is ever allowed (S3).
import express from 'express';
import { authenticate } from './middleware/auth.js';
import { validation, notFoundRoute, errorHandler } from './middleware/errors.js';
import auth from './routes/auth.js';
import catalog from './routes/catalog.js';
import files from './routes/files.js';
import { optionalRouters } from './routes/index.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // req.ip is the caller, not the Vite proxy on this machine. X-Forwarded-For from anywhere else is ignored.
  app.set('trust proxy', 'loopback');
  app.set('query parser', 'simple'); // ?a[b]=1 stays a string, never an object
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(express.json({ limit: '100kb' }));
  // A JSON body must be an object (not an array, a number or a string).
  app.use((req, res, next) => {
    if (
      req.is('application/json') &&
      req.body !== undefined &&
      (req.body === null || typeof req.body !== 'object' || Array.isArray(req.body))
    ) {
      return next(validation({ body: 'Body phải là một object JSON.' }));
    }
    if (req.body === undefined) req.body = {};
    next();
  });
  app.use('/api', authenticate);
  app.use('/api', auth, catalog, files, ...optionalRouters);
  app.use(notFoundRoute);
  app.use(errorHandler);
  return app;
}
