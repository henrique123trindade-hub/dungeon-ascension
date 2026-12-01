import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
  signInProvider: string;
  aud: string;
  iss: string;
  exp: number;
  iat: number;
}

export type PublicCertMap = Record<string, string>;
export type CertFetcher = () => Promise<{ certs: PublicCertMap; maxAgeSec: number }>;

export interface AdminAuditEntry {
  id: string;
  timestampIso: string;
  uid: string;
  category: string;
  action: string;
  runId: string | null;
  summary: string;
}

const GOOGLE_SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const DEFAULT_ADMIN_OWNER_EMAIL = 'henrique123trindade@gmail.com';
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{3,64}$/;

let cachedCerts: { certs: PublicCertMap; expiresAtMs: number } | null = null;

export function resolveFirebaseProjectId(cwd = process.cwd()): string {
  const fromEnv = process.env.FIREBASE_PROJECT_ID?.trim();
  if (fromEnv) return fromEnv;
  try {
    const configPath = path.resolve(cwd, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { projectId?: string };
      if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
        return parsed.projectId.trim();
      }
    }
  } catch {
    // Ignore read/parse errors and fall back
  }
  return '';
}

function parseMaxAgeSec(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = /max-age=(\d+)/i.exec(cacheControl);
  if (!match) return 3600;
  const parsed = Number.parseInt(match[1], 10);
  if (!Number.isFinite(parsed) || parsed < 60) return 300;
  return Math.min(parsed, 86_400);
}

async function fetchGoogleSecureTokenCerts(): Promise<{ certs: PublicCertMap; maxAgeSec: number }> {
  const res = await fetch(GOOGLE_SECURETOKEN_CERTS_URL, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Google Firebase certs (HTTP ${res.status}).`);
  }
  const certs = (await res.json()) as PublicCertMap;
  const maxAgeSec = parseMaxAgeSec(res.headers.get('cache-control'));
  return { certs, maxAgeSec };
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const buf = Buffer.from(segment, 'base64url');
    return JSON.parse(buf.toString('utf8')) as T;
  } catch {
    return null;
  }
}

/**
 * Cryptographically verifies a Firebase Authentication ID token (RS256 JWT)
 * against Google's official SecureToken public X.509 certificates.
 * Works without any service account IAM roles.
 */
export async function verifyFirebaseIdToken(
  token: string,
  projectId: string,
  options?: {
    nowMs?: number;
    certFetcher?: CertFetcher;
    skipCertCache?: boolean;
  }
): Promise<VerifiedFirebaseToken | null> {
  if (!token || typeof token !== 'string' || !projectId) return null;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;

  const [headerSeg, payloadSeg, sigSeg] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerSeg);
  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
    firebase?: { sign_in_provider?: string };
  }>(payloadSeg);

  if (!header || !payload) return null;
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }

  const nowMs = options?.nowMs ?? Date.now();
  const nowSec = Math.floor(nowMs / 1000);

  if (payload.aud !== projectId) return null;
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
  if (typeof payload.sub !== 'string' || payload.sub.length < 3 || payload.sub.length > 128) {
    return null;
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
  if (typeof payload.auth_time === 'number' && payload.auth_time > nowSec + 300) return null;

  const fetcher = options?.certFetcher ?? fetchGoogleSecureTokenCerts;
  let certs: PublicCertMap | null = null;

  if (!options?.skipCertCache && !options?.certFetcher && cachedCerts && nowMs < cachedCerts.expiresAtMs) {
    certs = cachedCerts.certs;
  } else {
    try {
      const fetched = await fetcher();
      certs = fetched.certs;
      if (!options?.certFetcher) {
        cachedCerts = {
          certs: fetched.certs,
          expiresAtMs: nowMs + fetched.maxAgeSec * 1000,
        };
      }
    } catch {
      return null;
    }
  }

  let pem = certs?.[header.kid];
  // If key rotated before cache expiry, refresh once
  if (!pem && !options?.certFetcher) {
    try {
      const refreshed = await fetcher();
      cachedCerts = {
        certs: refreshed.certs,
        expiresAtMs: nowMs + refreshed.maxAgeSec * 1000,
      };
      pem = refreshed.certs[header.kid];
    } catch {
      return null;
    }
  }

  if (!pem) return null;

  try {
    const signingInput = Buffer.from(`${headerSeg}.${payloadSeg}`, 'utf8');
    const signature = Buffer.from(sigSeg, 'base64url');
    const validSig = crypto.verify('RSA-SHA256', signingInput, pem, signature);
    if (!validSig) return null;
  } catch {
    return null;
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '',
    emailVerified: payload.email_verified === true,
    signInProvider: payload.firebase?.sign_in_provider ?? '',
    aud: payload.aud,
    iss: payload.iss,
    exp: payload.exp,
    iat: payload.iat,
  };
}

/**
 * Tracks all runIds that used ANY admin tool or started in admin test mode.
 * Server-side ranking validation permanently rejects tainted runIds regardless
 * of client-side flags.
 */
export class TaintedTestRunRegistry {
  private readonly entries = new Map<string, { expiresAtMs: number; reason: string }>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;

  constructor(ttlMs = 24 * 60 * 60 * 1000, maxEntries = 10_000) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
  }

  public taintRun(runId: string, reason = 'admin_tool', now = Date.now()): boolean {
    const clean = runId.trim();
    if (!SAFE_ID_RE.test(clean)) return false;
    if (this.entries.size >= this.maxEntries) {
      for (const [k, v] of this.entries.entries()) {
        if (now > v.expiresAtMs) this.entries.delete(k);
        if (this.entries.size < this.maxEntries * 0.85) break;
      }
      if (this.entries.size >= this.maxEntries) {
        const oldest = this.entries.keys().next().value;
        if (oldest) this.entries.delete(oldest);
      }
    }
    this.entries.set(clean, { expiresAtMs: now + this.ttlMs, reason: reason.slice(0, 80) });
    return true;
  }

  public isTainted(runId: string, now = Date.now()): boolean {
    const clean = runId.trim();
    const hit = this.entries.get(clean);
    if (!hit) return false;
    if (now > hit.expiresAtMs) {
      this.entries.delete(clean);
      return false;
    }
    return true;
  }

  public count(now = Date.now()): number {
    let active = 0;
    for (const [k, v] of this.entries.entries()) {
      if (now > v.expiresAtMs) {
        this.entries.delete(k);
      } else {
        active++;
      }
    }
    return active;
  }
}

/**
 * Bounded server-side audit log of all administrative actions.
 */
export class AdminAuditLog {
  private readonly entries: AdminAuditEntry[] = [];
  private readonly maxEntries: number;

  constructor(maxEntries = 500) {
    this.maxEntries = maxEntries;
  }

  public record(input: {
    uid: string;
    category: string;
    action: string;
    runId?: string | null;
    summary: string;
  }): AdminAuditEntry {
    const entry: AdminAuditEntry = {
      id: `adm_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      timestampIso: new Date().toISOString(),
      uid: input.uid.slice(0, 128),
      category: input.category.trim().slice(0, 48) || 'general',
      action: input.action.trim().slice(0, 80) || 'unknown',
      runId: input.runId && SAFE_ID_RE.test(input.runId.trim()) ? input.runId.trim() : null,
      summary: input.summary.trim().slice(0, 220),
    };
    this.entries.unshift(entry);
    if (this.entries.length > this.maxEntries) {
      this.entries.length = this.maxEntries;
    }
    return entry;
  }

  public list(limit = 80): AdminAuditEntry[] {
    const safeLimit = Math.max(1, Math.min(this.maxEntries, Math.floor(limit)));
    return this.entries.slice(0, safeLimit);
  }
}

/**
 * Exclusive owner authorization & ephemeral HMAC session token manager.
 * Binds admin access strictly to the owner's verified Google account email and UID.
 */
export class AdminAuthorizer {
  private readonly ownerEmail: string;
  private boundOwnerUid: string | null;
  private readonly projectId: string;
  private readonly sessionSecret: Buffer;
  private readonly certFetcher?: CertFetcher;

  constructor(options?: {
    ownerEmail?: string;
    ownerUid?: string | null;
    projectId?: string;
    sessionSecret?: string;
    certFetcher?: CertFetcher;
  }) {
    this.ownerEmail = (
      options?.ownerEmail ||
      process.env.ADMIN_OWNER_EMAIL ||
      DEFAULT_ADMIN_OWNER_EMAIL
    )
      .trim()
      .toLowerCase();
    const envUid = (options?.ownerUid ?? process.env.ADMIN_OWNER_UID ?? '').trim();
    this.boundOwnerUid = envUid || null;
    this.projectId = options?.projectId ?? resolveFirebaseProjectId();
    this.sessionSecret = options?.sessionSecret
      ? Buffer.from(options.sessionSecret, 'utf8')
      : crypto.randomBytes(32);
    this.certFetcher = options?.certFetcher;
  }

  public getOwnerUid(): string | null {
    return this.boundOwnerUid;
  }

  public async authorizeBearerToken(
    authHeader: string | undefined,
    nowMs = Date.now()
  ): Promise<{ authorized: true; uid: string; email: string } | { authorized: false; reason: string }> {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { authorized: false, reason: 'missing_token' };
    }
    const rawToken = authHeader.slice(7).trim();
    if (!rawToken || rawToken.length > 8192) {
      return { authorized: false, reason: 'malformed_token' };
    }
    if (!this.projectId) {
      return { authorized: false, reason: 'missing_project_config' };
    }

    const decoded = await verifyFirebaseIdToken(rawToken, this.projectId, {
      nowMs,
      certFetcher: this.certFetcher,
      skipCertCache: Boolean(this.certFetcher),
    });
    if (!decoded) {
      return { authorized: false, reason: 'invalid_token' };
    }

    if (!decoded.emailVerified) {
      return { authorized: false, reason: 'email_unverified' };
    }
    if (decoded.signInProvider !== 'google.com') {
      return { authorized: false, reason: 'provider_not_google' };
    }
    if (decoded.email !== this.ownerEmail) {
      return { authorized: false, reason: 'not_owner' };
    }

    if (this.boundOwnerUid && this.boundOwnerUid !== decoded.uid) {
      return { authorized: false, reason: 'uid_mismatch' };
    }
    if (!this.boundOwnerUid) {
      this.boundOwnerUid = decoded.uid;
    }

    return { authorized: true, uid: decoded.uid, email: decoded.email };
  }

  public mintSessionToken(uid: string, nowMs = Date.now()): { token: string; expiresAtIso: string } {
    const expMs = nowMs + SESSION_TTL_MS;
    const nonce = crypto.randomBytes(12).toString('hex');
    const payload = `${uid}.${expMs}.${nonce}`;
    const sig = crypto
      .createHmac('sha256', this.sessionSecret)
      .update(payload)
      .digest('hex');
    return {
      token: `${payload}.${sig}`,
      expiresAtIso: new Date(expMs).toISOString(),
    };
  }

  public verifySessionToken(sessionToken: string | undefined, expectedUid: string, nowMs = Date.now()): boolean {
    if (!sessionToken || typeof sessionToken !== 'string') return false;
    const parts = sessionToken.trim().split('.');
    if (parts.length !== 4) return false;

    const [uid, expStr, nonce, providedSig] = parts;
    if (!uid || uid !== expectedUid || !nonce || !providedSig) return false;

    const expMs = Number.parseInt(expStr, 10);
    if (!Number.isFinite(expMs) || expMs <= nowMs) return false;

    const payload = `${uid}.${expStr}.${nonce}`;
    const expectedSig = crypto
      .createHmac('sha256', this.sessionSecret)
      .update(payload)
      .digest('hex');

    const a = Buffer.from(providedSig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
}
