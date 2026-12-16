import express from 'express';
import multer from 'multer';
import { AppError } from './errors.js';
import { buildPortfolio } from './services/pipeline.js';
import { limitUploads, website } from './website.js';

export function createApp({ config, llmParser, logger = console }) {
  const app = express();
  app.disable('x-powered-by');

  // Files stay in memory. Nothing is written to disk.
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: config.maxFileBytes, files: 1 },
  }).single('file');

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', parser: llmParser ? 'llm' : 'rules' });
  });

  if (config.websiteDir) {
    app.use(website(config.websiteDir));
    app.post(
      '/api/portfolios',
      limitUploads(config.websiteUploadsPerMinute, () => new AppError('TOO_MANY_REQUESTS')),
    );
  }

  app.post('/api/portfolios', upload, async (req, res) => {
    if (!req.file) throw new AppError('NO_FILE');
    res.json(await buildPortfolio(req.file.buffer, { config, llmParser, logger }));
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Unknown API address.' } });
  });

  // Express recognises an error handler by its four parameters.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    const appError = toAppError(error);
    if (appError.status >= 500) logger.error(error);
    res.status(appError.status).json({ error: { code: appError.code, message: appError.message } });
  });

  return app;
}

function toAppError(error) {
  if (error instanceof AppError) return error;
  if (error.code === 'LIMIT_FILE_SIZE') return new AppError('FILE_TOO_LARGE');
  // Any other upload error means the form was malformed.
  if (error instanceof multer.MulterError) return new AppError('NO_FILE');
  return new AppError('INTERNAL_ERROR');
}
