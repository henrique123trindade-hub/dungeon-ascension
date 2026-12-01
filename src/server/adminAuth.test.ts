import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  AdminAuditLog,
  AdminAuthorizer,
  TaintedTestRunRegistry,
  verifyFirebaseIdToken,
} from './adminAuth.ts';
import { RunSubmissionDeduplicator, validateRankingSubmission } from './rankingValidator.ts';

const TEST_PROJECT_ID = 'test-dungeon-project';
const OWNER_EMAIL = 'henrique123trindade@gmail.com';
const OWNER_UID = 'owner_uid_abc123';

// Generate an ephemeral RSA-2048 keypair for real RS256 JWT signature verification tests
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const TEST_KID = 'test-key-id-1';
const mockCertFetcher = async () => ({
  certs: { [TEST_KID]: publicKey },
  maxAgeSec: 3600,
});

function signTestJwt(payload: Record<string, unknown>, kid = TEST_KID, alg = 'RS256'): string {
  const headerSeg = Buffer.from(JSON.stringify({ alg, typ: 'JWT', kid })).toString('base64url');
  const payloadSeg = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .sign('RSA-SHA256', Buffer.from(`${headerSeg}.${payloadSeg}`, 'utf8'), privateKey)
    .toString('base64url');
  return `${headerSeg}.${payloadSeg}.${sig}`;
}

function makeOwnerClaims(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  const nowSec = Math.floor(Date.now() / 1000);
  return {
    aud: TEST_PROJECT_ID,
    iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`,
    sub: OWNER_UID,
    exp: nowSec + 3600,
    iat: nowSec - 60,
    auth_time: nowSec - 60,
    email: OWNER_EMAIL,
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
    ...overrides,
  };
}

test('verifyFirebaseIdToken accepts valid RS256 Firebase ID token and rejects tampered/expired tokens', async () => {
  const validJwt = signTestJwt(makeOwnerClaims());
  const verified = await verifyFirebaseIdToken(validJwt, TEST_PROJECT_ID, {
    certFetcher: mockCertFetcher,
    skipCertCache: true,
  });
  assert.ok(verified);
  assert.equal(verified.uid, OWNER_UID);
  assert.equal(verified.email, OWNER_EMAIL);
  assert.equal(verified.emailVerified, true);
  assert.equal(verified.signInProvider, 'google.com');

  // Tamper with payload without re-signing
  const parts = validJwt.split('.');
  const fakePayload = Buffer.from(JSON.stringify(makeOwnerClaims({ sub: 'attacker_uid' }))).toString(
    'base64url'
  );
  const tampered = `${parts[0]}.${fakePayload}.${parts[2]}`;
  assert.equal(
    await verifyFirebaseIdToken(tampered, TEST_PROJECT_ID, {
      certFetcher: mockCertFetcher,
      skipCertCache: true,
    }),
    null
  );

  // Expired token
  const expiredJwt = signTestJwt(makeOwnerClaims({ exp: Math.floor(Date.now() / 1000) - 30 }));
  assert.equal(
    await verifyFirebaseIdToken(expiredJwt, TEST_PROJECT_ID, {
      certFetcher: mockCertFetcher,
      skipCertCache: true,
    }),
    null
  );

  // Wrong audience
  const wrongAud = signTestJwt(makeOwnerClaims({ aud: 'other-project' }));
  assert.equal(
    await verifyFirebaseIdToken(wrongAud, TEST_PROJECT_ID, {
      certFetcher: mockCertFetcher,
      skipCertCache: true,
    }),
    null
  );
});

test('AdminAuthorizer allows ONLY verified owner Google account and binds owner UID', async () => {
  const authorizer = new AdminAuthorizer({
    ownerEmail: OWNER_EMAIL,
    projectId: TEST_PROJECT_ID,
    sessionSecret: 'unit-test-secret-key',
    certFetcher: mockCertFetcher,
  });

  // 1. Rejects other email
  const otherUserJwt = signTestJwt(makeOwnerClaims({ email: 'player@example.com', sub: 'other_uid' }));
  const r1 = await authorizer.authorizeBearerToken(`Bearer ${otherUserJwt}`);
  assert.equal(r1.authorized, false);

  // 2. Rejects unverified owner email
  const unverifiedJwt = signTestJwt(makeOwnerClaims({ email_verified: false }));
  const r2 = await authorizer.authorizeBearerToken(`Bearer ${unverifiedJwt}`);
  assert.equal(r2.authorized, false);

  // 3. Rejects password sign-in provider (must be Google account)
  const passwordJwt = signTestJwt(makeOwnerClaims({ firebase: { sign_in_provider: 'password' } }));
  const r3 = await authorizer.authorizeBearerToken(`Bearer ${passwordJwt}`);
  assert.equal(r3.authorized, false);

  // 4. Accepts verified owner Google sign-in and binds UID
  const ownerJwt = signTestJwt(makeOwnerClaims());
  const r4 = await authorizer.authorizeBearerToken(`Bearer ${ownerJwt}`);
  assert.equal(r4.authorized, true);
  assert.equal(authorizer.getOwnerUid(), OWNER_UID);

  // 5. Rejects different UID even if same email after UID binding
  const spoofedUidJwt = signTestJwt(makeOwnerClaims({ sub: 'different_uid_999' }));
  const r5 = await authorizer.authorizeBearerToken(`Bearer ${spoofedUidJwt}`);
  assert.equal(r5.authorized, false);

  // 6. Session token verification is bound to UID and expiry
  const now = Date.now();
  const session = authorizer.mintSessionToken(OWNER_UID, now);
  assert.equal(authorizer.verifySessionToken(session.token, OWNER_UID, now + 1000), true);
  assert.equal(authorizer.verifySessionToken(session.token, 'wrong_uid', now + 1000), false);
  assert.equal(authorizer.verifySessionToken(session.token + 'x', OWNER_UID, now + 1000), false);
  assert.equal(
    authorizer.verifySessionToken(session.token, OWNER_UID, now + 3 * 60 * 60 * 1000),
    false
  );
});

test('TaintedTestRunRegistry irreversibly blocks tainted runs from global rankings even if isTestMode=false', () => {
  const registry = new TaintedTestRunRegistry();
  const deduper = new RunSubmissionDeduplicator();
  const runId = 'run_admin_test_001';

  assert.equal(registry.taintRun(runId, 'character:god_mode'), true);
  assert.equal(registry.isTainted(runId), true);

  const verdict = validateRankingSubmission(
    {
      uid: OWNER_UID,
      runId,
      kind: 'run_end',
      classId: 'warrior',
      floor: 15,
      level: 18,
      kills: 140,
      bossesKilled: 1,
      maxCombo: 28,
      goldEarned: 1200,
      highestSingleHit: 640,
      durationSec: 420,
      damageTakenTotal: 150,
      noDamageFloor10: false,
      ascensionLevel: 0,
      isTestMode: false, // Even if tampered to false on client, server must reject!
    },
    deduper,
    Date.now(),
    registry
  );

  assert.equal(verdict.ok, false);
  assert.equal(verdict.legitimate, false);
  assert.ok(verdict.rejectedReasons.some((r) => r.includes('Partida de Teste')));

  // Clean owner run with a different runId passes normally
  const cleanVerdict = validateRankingSubmission(
    {
      uid: OWNER_UID,
      runId: 'run_clean_legit_002',
      kind: 'run_end',
      classId: 'warrior',
      floor: 15,
      level: 18,
      kills: 140,
      bossesKilled: 1,
      maxCombo: 28,
      goldEarned: 1200,
      highestSingleHit: 640,
      durationSec: 420,
      damageTakenTotal: 150,
      noDamageFloor10: false,
      ascensionLevel: 0,
      isTestMode: false,
    },
    deduper,
    Date.now(),
    registry
  );
  assert.equal(cleanVerdict.ok, true);
  assert.equal(cleanVerdict.legitimate, true);
});

test('AdminAuditLog records bounded entries newest-first', () => {
  const log = new AdminAuditLog(3);
  log.record({ uid: OWNER_UID, category: 'character', action: 'set_level', summary: 'Nível -> 50' });
  log.record({ uid: OWNER_UID, category: 'dungeon', action: 'teleport', runId: 'run_1', summary: 'Andar 100' });
  log.record({ uid: OWNER_UID, category: 'boss', action: 'spawn', runId: 'run_1', summary: 'Deus da Masmorra' });
  log.record({ uid: OWNER_UID, category: 'economy', action: 'gold', runId: 'run_1', summary: '+10000 ouro' });

  const entries = log.list(10);
  assert.equal(entries.length, 3);
  assert.equal(entries[0].action, 'gold');
  assert.equal(entries[2].action, 'teleport');
});
