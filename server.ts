import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SlidingWindowRateLimiter, validateSecretCodeOnServer } from './src/server/secretCodeRegistry.ts';
import { RunSubmissionDeduplicator, validateRankingSubmission } from './src/server/rankingValidator.ts';
import {
  AdminAuditLog,
  AdminAuthorizer,
  TaintedTestRunRegistry,
} from './src/server/adminAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const codeRateLimiter = new SlidingWindowRateLimiter(20, 60_000);
  const rankingRateLimiter = new SlidingWindowRateLimiter(30, 60_000);
  const adminRateLimiter = new SlidingWindowRateLimiter(120, 60_000);
  const rankingDeduplicator = new RunSubmissionDeduplicator(24 * 60 * 60 * 1000, 10_000);
  const taintedTestRuns = new TaintedTestRunRegistry(24 * 60 * 60 * 1000, 10_000);
  const adminAuditLog = new AdminAuditLog(500);
  const adminAuthorizer = new AdminAuthorizer();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  /**
   * Server-side exclusive owner authentication for Developer/Admin Tools.
   * Cryptographically verifies the caller's Firebase Google ID token and binds the owner's UID.
   */
  app.post('/api/admin/session', async (req, res) => {
    if (req.get('X-Requested-With') !== 'DungeonAscension') {
      return res.status(403).json({ ok: false, authorized: false });
    }
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const limit = adminRateLimiter.check(clientIp);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      return res.status(429).json({ ok: false, authorized: false });
    }

    const authResult = await adminAuthorizer.authorizeBearerToken(req.get('Authorization'));
    if (!authResult.authorized) {
      return res.status(403).json({ ok: false, authorized: false });
    }

    const minted = adminAuthorizer.mintSessionToken(authResult.uid);
    adminAuditLog.record({
      uid: authResult.uid,
      category: 'auth',
      action: 'session_verified',
      summary: 'Sessão administrativa verificada via conta Google proprietária.',
    });

    return res.json({
      ok: true,
      authorized: true,
      uid: authResult.uid,
      sessionToken: minted.token,
      expiresAtIso: minted.expiresAtIso,
    });
  });

  /**
   * Irreversibly marks a runId as a test run on the server so it can never enter global rankings.
   */
  app.post('/api/admin/taint-run', async (req, res) => {
    if (req.get('X-Requested-With') !== 'DungeonAscension') {
      return res.status(403).json({ ok: false });
    }
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const limit = adminRateLimiter.check(clientIp);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      return res.status(429).json({ ok: false });
    }

    const authResult = await adminAuthorizer.authorizeBearerToken(req.get('Authorization'));
    if (
      !authResult.authorized ||
      !adminAuthorizer.verifySessionToken(req.get('X-Admin-Session'), authResult.uid)
    ) {
      return res.status(403).json({ ok: false });
    }

    const runId = typeof req.body?.runId === 'string' ? req.body.runId.trim() : '';
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : 'admin_test_run';
    if (!taintedTestRuns.taintRun(runId, reason)) {
      return res.status(400).json({ ok: false, error: 'runId inválido.' });
    }

    adminAuditLog.record({
      uid: authResult.uid,
      category: 'isolation',
      action: 'taint_run',
      runId,
      summary: `Partida ${runId} isolada como Partida de Teste (${reason}).`,
    });

    return res.json({ ok: true, runId, tainted: true });
  });

  /**
   * Records an owner-verified administrative action in the server audit log
   * and irreversibly taints the associated runId (if any).
   */
  app.post('/api/admin/audit', async (req, res) => {
    if (req.get('X-Requested-With') !== 'DungeonAscension') {
      return res.status(403).json({ ok: false });
    }
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const limit = adminRateLimiter.check(clientIp);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      return res.status(429).json({ ok: false });
    }

    const authResult = await adminAuthorizer.authorizeBearerToken(req.get('Authorization'));
    if (
      !authResult.authorized ||
      !adminAuthorizer.verifySessionToken(req.get('X-Admin-Session'), authResult.uid)
    ) {
      return res.status(403).json({ ok: false });
    }

    const category = typeof req.body?.category === 'string' ? req.body.category : 'general';
    const action = typeof req.body?.action === 'string' ? req.body.action : 'command';
    const summary = typeof req.body?.summary === 'string' ? req.body.summary : action;
    const runId = typeof req.body?.runId === 'string' ? req.body.runId.trim() : null;

    if (runId) {
      taintedTestRuns.taintRun(runId, `${category}:${action}`);
    }

    const entry = adminAuditLog.record({
      uid: authResult.uid,
      category,
      action,
      runId,
      summary,
    });

    return res.json({ ok: true, entry, tainted: Boolean(runId) });
  });

  /**
   * Returns recent server-recorded administrative audit log entries to the verified owner.
   */
  app.get('/api/admin/audit', async (req, res) => {
    if (req.get('X-Requested-With') !== 'DungeonAscension') {
      return res.status(403).json({ ok: false });
    }
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const limit = adminRateLimiter.check(clientIp);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      return res.status(429).json({ ok: false });
    }

    const authResult = await adminAuthorizer.authorizeBearerToken(req.get('Authorization'));
    if (
      !authResult.authorized ||
      !adminAuthorizer.verifySessionToken(req.get('X-Admin-Session'), authResult.uid)
    ) {
      return res.status(403).json({ ok: false });
    }

    const requestedLimit = Number(req.query.limit) || 60;
    return res.json({
      ok: true,
      taintedRunCount: taintedTestRuns.count(),
      entries: adminAuditLog.list(requestedLimit),
    });
  });

  /**
   * Server-side ranking submission anti-cheat validation endpoint.
   * Rejects test/debug runs, server-tainted admin runs, duplicate runIds, impossible progression speeds,
   * and tampered damage/gold/kill multipliers before Firestore leaderboard sync.
   */
  app.post('/api/rankings/validate', (req, res) => {
    if (req.get('X-Requested-With') !== 'DungeonAscension') {
      return res.status(403).json({
        ok: false,
        legitimate: false,
        rejectedReasons: ['Cabeçalho de requisição inválido.'],
      });
    }

    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const limit = rankingRateLimiter.check(clientIp);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      return res.status(429).json({
        ok: false,
        legitimate: false,
        rejectedReasons: [`Muitas validações em sequência. Aguarde ${limit.retryAfterSec}s.`],
      });
    }

    const verdict = validateRankingSubmission(
      req.body,
      rankingDeduplicator,
      Date.now(),
      taintedTestRuns
    );
    if (!verdict.ok) {
      const status = verdict.duplicate ? 409 : 422;
      return res.status(status).json(verdict);
    }

    return res.json(verdict);
  });

  /**
   * Server-side secret code validation endpoint.
   * Keeps secret code strings out of the public client bundle and enforces rate limiting.
   */
  app.post('/api/codes/redeem', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const limit = codeRateLimiter.check(clientIp);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      return res.status(429).json({
        ok: false,
        status: 'rate_limited',
        message: `Muitas tentativas seguidas. Aguarde ${limit.retryAfterSec}s antes de tentar novamente.`,
      });
    }

    const rawCode = typeof req.body?.code === 'string' ? req.body.code : '';
    const trimmed = rawCode.trim();
    if (!trimmed) {
      return res.status(400).json({
        ok: false,
        status: 'empty',
        message: 'Digite um código secreto para resgatar.',
      });
    }
    if (trimmed.length > 48) {
      return res.status(400).json({
        ok: false,
        status: 'invalid',
        message: 'Código inválido. Verifique a grafia e tente novamente.',
      });
    }

    const entry = validateSecretCodeOnServer(trimmed);
    if (!entry) {
      return res.status(404).json({
        ok: false,
        status: 'invalid',
        message: 'Código inválido. Verifique a grafia e tente novamente.',
      });
    }

    return res.json({
      ok: true,
      status: 'valid',
      codeId: entry.id,
      rewardDef: {
        id: entry.id,
        title: entry.title,
        subtitle: entry.subtitle,
        description: entry.description,
        theme: entry.theme,
        reward: entry.reward,
      },
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dungeon Ascension server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
