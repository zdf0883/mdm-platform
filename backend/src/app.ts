import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';

import { env } from './env';
import { openapiSpec } from './openapi';
import { notFound, errorHandler } from './middleware/error';
import { ok } from './utils/http';

import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import roleRoutes from './routes/roles';
import deviceRoutes from './routes/devices';
import policyRoutes from './routes/policies';
import configRoutes from './routes/configs';
import keywordRoutes from './routes/keywords';
import hitRoutes from './routes/hits';
import logRoutes from './routes/logs';
import dashboardRoutes from './routes/dashboard';
import appVersionRoutes from './routes/appVersions';
import clientRoutes from './routes/client';

export function createApp(): Application {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(','),
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan(env.nodeEnv === 'development' ? 'dev' : 'combined'));
  }

  // Rate limiting for auth to slow brute-force.
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Health check.
  app.get('/health', (_req: Request, res: Response) => {
    ok(res, { status: 'up', time: new Date().toISOString() });
  });

  // API docs.
  app.get('/api/openapi.json', (_req: Request, res: Response) => {
    res.json(openapiSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));

  // Routes.
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/roles', roleRoutes);
  app.use('/api/devices', deviceRoutes);
  app.use('/api/policies', policyRoutes);
  app.use('/api/configs', configRoutes);
  app.use('/api/keywords', keywordRoutes);
  app.use('/api/hits', hitRoutes);
  app.use('/api/logs', logRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/app-versions', appVersionRoutes);
  app.use('/api/client', clientRoutes);

  // Fallbacks.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
