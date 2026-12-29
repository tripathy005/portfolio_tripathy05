import express from 'express';
import { receiveAsset, checkAsset, createAssetUploader, createAssetDestroyer } from './assets.js';
import { createAssetCleanup } from './assetCleanup.js';
import { contactEmail } from './emailTemplate.js';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Resend } from 'resend';
import mongoose from 'mongoose';
import { Message, Project, Profile, AssetCleanup } from './models.js';
import {
  contactSchema,
  loginSchema,
  projectSchema,
  profileSchema,
  statusSchema,
} from './validation.js';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const seed = JSON.parse(
  fs.readFileSync(new URL('../../shared/portfolio.json', import.meta.url), 'utf8'),
);
const cookie = 'portfolio_admin';
const plainProject = (project) => project.toObject ? project.toObject() : project;
export function createApp({
  env = process.env,
  models = { Message, Project, Profile, AssetCleanup },
  mailer,
  assetUploader,
  assetDestroyer,
} = {}) {
  const app = express(),
    production = env.NODE_ENV === 'production';
  const apiOnly = env.API_ONLY === 'true';
  const proxySecret = env.API_PROXY_SECRET;
  if ((apiOnly || proxySecret) && (!proxySecret || proxySecret.length < 32)) {
    throw Error('API-only hosting requires API_PROXY_SECRET (at least 32 characters)');
  }
  const proxyRateLimit = proxySecret ? {
    keyGenerator: (req) => ipKeyGenerator(req.portfolioClientIp || req.ip),
  } : {};
  if (proxySecret) {
    app.use('/api', (req, res, next) => {
      res.set('Cache-Control', 'no-store');
      // Render must be able to probe health before the frontend is deployed.
      if (req.path === '/health' && ['GET', 'HEAD'].includes(req.method)) return next();
      const expected = Buffer.from(proxySecret);
      const provided = Buffer.from(req.get('x-portfolio-proxy-secret') || '');
      if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
        return res.status(403).json({ error: 'API access requires the configured frontend proxy' });
      }
      const clientIp = req.get('x-portfolio-client-ip');
      // Only the authenticated proxy can provide an IP for rate limiting.
      if (clientIp && isIP(clientIp)) req.portfolioClientIp = clientIp;
      next();
    });
  }
  const db = models;
  const uploadAsset = assetUploader || createAssetUploader(env);
  const cleanup = createAssetCleanup({
    db,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    destroyAsset: assetDestroyer || createAssetDestroyer(env),
  });
  async function finishCleanup(res) {
    if (await cleanup.flush()) res.set('X-Asset-Cleanup-Pending', 'true');
  }
  const origins = new Set([env.FRONTEND_ORIGIN || 'http://localhost:5173']);
  const opts = {
    httpOnly: true,
    secure: production,
    sameSite: 'lax',
    path: '/api',
    maxAge: 8 * 60 * 60 * 1000,
  };
  const sendEmail =
    mailer ||
    (async (message) => {
      if (!env.RESEND_API_KEY || !env.CONTACT_TO || !env.RESEND_FROM)
        throw Error('Email delivery not configured');
      const { data, error } = await new Resend(env.RESEND_API_KEY).emails.send({
        from: env.RESEND_FROM,
        to: [env.CONTACT_TO],
        replyTo: message.email,
        ...contactEmail(message),
      });
      if (error) throw Error('Email provider rejected message');
      return data.id;
    });
  async function deliver(message) {
    try {
      const id = await sendEmail(message);
      await db.Message.updateOne(
        { _id: message._id },
        { $set: { delivery: 'sent', resendId: id } },
      );
      return 'sent';
    } catch {
      await db.Message.updateOne({ _id: message._id }, { $set: { delivery: 'failed' } });
      return 'failed';
    }
  }
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          imgSrc: ["'self'", 'data:', 'https:'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          connectSrc: ["'self'", 'https://api.open-meteo.com', 'https://api.bigdatacloud.net'],
        },
      },
    }),
  );
  app.use(
    cors({ origin: (origin, cb) => cb(null, !origin || origins.has(origin)), credentials: true }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use('/api', (req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.get('origin');
      if (origin && !origins.has(origin) && origin !== req.protocol + '://' + req.get('host'))
        return res.status(403).json({ error: 'Origin not allowed' });
      if (
        !(
          req.method === 'POST' &&
          /^\/admin\/assets\/(screenshots|logos|resume)$/.test(req.path) &&
          req.is('multipart/form-data')
        ) &&
        !req.is('application/json')
      )
        return res.status(415).json({ error: 'JSON required' });
    }
    next();
  });
  const parse = (schema, body) => {
    const r = schema.safeParse(body);
    if (!r.success) {
      const e = Error(r.error.issues[0]?.message || 'Invalid input');
      e.status = 400;
      throw e;
    }
    return r.data;
  };
  function requireAdmin(req, res, next) {
    try {
      if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) throw Error();
      const token = jwt.verify(req.cookies[cookie], env.JWT_SECRET, {
        algorithms: ['HS256'],
        issuer: 'portfolio',
        audience: 'admin',
      });
      if (token.role !== 'admin' || token.sub !== env.ADMIN_EMAIL?.toLowerCase()) throw Error();
      next();
    } catch {
      res.status(401).json({ error: 'Authentication required' });
    }
  }
  function validId(req, res, next) {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(400).json({ error: 'Invalid ID' });
    next();
  }
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/api/profile', async (_req, res) => {
    const p = await db.Profile.findOne({ key: 'main' });
    res.json(p?.data || seed.profile);
  });
  app.get('/api/resume', async (_req, res) => {
    const profile = (await db.Profile.findOne({ key: 'main' }))?.data || seed.profile;
    if (!profile.resumeAsset?.url) return res.status(404).json({ error: 'Resume not uploaded' });
    const url = new URL(profile.resumeAsset.url);
    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'res.cloudinary.com' ||
      !url.pathname.startsWith('/' + env.CLOUDINARY_CLOUD_NAME + '/raw/upload/')
    )
      return res.status(404).json({ error: 'Resume unavailable' });
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (!response.ok)
      return res
        .status(502)
        .json({ error: 'Resume delivery failed. Check Cloudinary PDF delivery settings.' });
    const content = Buffer.from(await response.arrayBuffer());
    if (content.length > 8 * 1024 * 1024 || content.subarray(0, 5).toString() !== '%PDF-')
      return res.status(502).json({ error: 'Invalid resume' });
    res.attachment('Satyaprakash-Tripathy-Resume.pdf').type('application/pdf').send(content);
  });
  app.get('/api/projects', async (_req, res) =>
    res.json(await db.Project.find().sort({ featured: -1, createdAt: 1 })),
  );
  app.post(
    '/api/contact',
    rateLimit({
      ...proxyRateLimit,
      windowMs: 60 * 60 * 1000,
      limit: 5,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Please try again later.' },
    }),
    async (req, res) => {
      const { website, ...data } = parse(contactSchema, req.body);
      if (website) return res.status(202).json({ message: 'Message received' });
      const saved = await db.Message.create(data);
      const delivery = await deliver(saved);
      res.status(201).json({ message: 'Your message has been received.', delivery });
    },
  );
  app.post(
    '/api/admin/login',
    rateLimit({
      ...proxyRateLimit,
      windowMs: 15 * 60 * 1000,
      limit: 10,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Too many login attempts' },
    }),
    async (req, res) => {
      const { email, password } = parse(loginSchema, req.body);
      if (
        !env.ADMIN_EMAIL ||
        !env.ADMIN_PASSWORD_HASH ||
        !env.JWT_SECRET ||
        env.JWT_SECRET.length < 32
      )
        return res.status(503).json({ error: 'Admin authentication is not configured.' });
      const matches = await bcrypt.compare(password, env.ADMIN_PASSWORD_HASH);
      if (email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase() || !matches)
        return res.status(401).json({ error: 'Invalid email or password' });
      const token = jwt.sign({ role: 'admin' }, env.JWT_SECRET, {
        subject: env.ADMIN_EMAIL.toLowerCase(),
        issuer: 'portfolio',
        audience: 'admin',
        expiresIn: '8h',
        algorithm: 'HS256',
      });
      res.cookie(cookie, token, opts).json({ ok: true });
    },
  );
  app.post('/api/admin/logout', requireAdmin, (req, res) => {
    const { maxAge, ...clear } = opts;
    res.clearCookie(cookie, clear).json({ ok: true });
  });
  app.use('/api/admin', requireAdmin);
  app.post('/api/admin/assets/:kind', receiveAsset, async (req, res) => {
    checkAsset(req.params.kind, req.file);
    res.status(201).json(await uploadAsset(req.params.kind, req.file));
  });
  app.get('/api/admin/session', (_req, res) => res.json({ ok: true }));
  app.get('/api/admin/messages', async (_req, res) =>
    res.json(await db.Message.find().sort({ createdAt: -1 }).limit(500)),
  );
  app.patch('/api/admin/messages/:id', validId, async (req, res) => {
    const x = await db.Message.findByIdAndUpdate(
      req.params.id,
      { $set: parse(statusSchema, req.body) },
      { new: true },
    );
    if (!x) return res.status(404).json({ error: 'Message not found' });
    res.json(x);
  });
  app.delete('/api/admin/messages/:id', validId, async (req, res) => {
    if (!(await db.Message.findByIdAndDelete(req.params.id)))
      return res.status(404).json({ error: 'Message not found' });
    res.json({ ok: true });
  });
  app.post('/api/admin/messages/:id/retry', validId, async (req, res) => {
    const x = await db.Message.findOneAndUpdate(
      { _id: req.params.id, delivery: 'failed' },
      { $set: { delivery: 'pending' } },
      { new: true },
    );
    if (!x) return res.status(409).json({ error: 'Only failed deliveries can be retried' });
    res.json({ delivery: await deliver(x) });
  });
  app.post('/api/admin/projects', async (req, res) => cleanup.serialize(async () => {
    const project = await db.Project.create(parse(projectSchema, req.body));
    await finishCleanup(res);
    res.status(201).json(project);
  }));
  app.put('/api/admin/projects/:id', validId, async (req, res) => cleanup.serialize(async () => {
    const data = parse(projectSchema, req.body);
    const old = await db.Project.findById(req.params.id);
    if (!old) return res.status(404).json({ error: 'Project not found' });
    await cleanup.enqueue(old, { ...plainProject(old), ...data });
    const x = await db.Project.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true, runValidators: true },
    );
    if (!x) return res.status(404).json({ error: 'Project not found' });
    await finishCleanup(res);
    res.json(x);
  }));
  app.delete('/api/admin/projects/:id', validId, async (req, res) => cleanup.serialize(async () => {
    const old = await db.Project.findById(req.params.id);
    if (!old) return res.status(404).json({ error: 'Project not found' });
    await cleanup.enqueue(old, null);
    if (!(await db.Project.findByIdAndDelete(req.params.id)))
      return res.status(404).json({ error: 'Project not found' });
    await finishCleanup(res);
    res.json({ ok: true });
  }));
  app.put('/api/admin/profile', async (req, res) => cleanup.serialize(async () => {
    const data = parse(profileSchema, req.body);
    const old = await db.Profile.findOne({ key: 'main' });
    await cleanup.enqueue(old?.data, data);
    await db.Profile.findOneAndUpdate(
      { key: 'main' },
      { $set: { data } },
      { upsert: true, new: true },
    );
    await finishCleanup(res);
    res.json(data);
  }));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
  if (production && !apiOnly) {
    const dir = fileURLToPath(new URL('../../client/dist/', import.meta.url));
    app.use(express.static(dir));
    app.get(/.*/, (_req, res) => res.sendFile(path.join(dir, 'index.html')));
  }
  app.use((err, _req, res, _next) => {
    const status =
      err.code === 'LIMIT_FILE_SIZE'
        ? 413
        : err.name === 'MulterError'
          ? 400
          : err.code === 11000
            ? 409
            : err.status || 500;
    res.status(status).json({
      error:
        status === 500
          ? 'Server error'
          : err.code === 11000
            ? 'That project slug already exists'
            : err.message,
    });
  });
  return app;
}
