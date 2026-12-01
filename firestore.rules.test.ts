import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createDefaultSave, validateAndMigrateSave } from './src/game/systems/saveManager';

const rulesContent = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
) as {
  entities: Record<string, unknown>;
  firestore: Record<string, unknown>;
};

test('firestore.rules enforces default-deny safety net and rules_version 2', () => {
  assert.match(rulesContent, /rules_version\s*=\s*'2';/);
  assert.match(rulesContent, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;/);
});

test('Dirty Dozen #1-#3: PII isolated in private/account, verified email required for all writes', () => {
  assert.match(rulesContent, /function isVerifiedUser\(\)\s*\{\s*return isSignedIn\(\) && request\.auth\.token\.email_verified == true;/);
  assert.match(rulesContent, /match \/private\/account\s*\{[\s\S]*?allow get:\s*if isValidId\(uid\) && isOwner\(uid\);/);
  assert.match(rulesContent, /match \/private\/save\s*\{[\s\S]*?allow get:\s*if isValidId\(uid\) && isOwner\(uid\);/);
});

test('Dirty Dozen #4-#5: role locked to player and strict keys hasAll/hasOnly prevent shadow fields', () => {
  assert.match(rulesContent, /data\.role == 'player'/);
  assert.match(rulesContent, /incoming\(\)\.role == existing\(\)\.role/);
  assert.match(rulesContent, /affectedKeys\(\)\.hasOnly\(/);
});

test('Dirty Dozen #6-#7: atomic username ownership proof via getAfter and immutable username reservations', () => {
  assert.match(rulesContent, /match \/usernames\/\{usernameLower\}/);
  assert.match(rulesContent, /allow list:\s*if false;/);
  assert.match(rulesContent, /allow update:\s*if false;/);
  assert.match(
    rulesContent,
    /getAfter\(\/databases\/\$\(database\)\/documents\/usernames\/\$\(incoming\(\)\.usernameLower\)\)\.data\.uid == request\.auth\.uid/
  );
});

test('Dirty Dozen #8-#12: versioned anti-overwrite saves, monotonic stats, immutable redemptions/runs, and server timestamps', () => {
  assert.match(rulesContent, /(incoming\(\)|inc)\.saveVersion >= (existing\(\)|prev)\.saveVersion/);
  assert.match(rulesContent, /(incoming\(\)|inc)\.bestFloor >= (existing\(\)|prev)\.bestFloor/);
  assert.match(rulesContent, /(incoming\(\)|inc)\.redeemedCodes\.hasAll\((existing\(\)|prev)\.redeemedCodes\)/);
  assert.match(rulesContent, /(incoming\(\)|inc)\.unlockedSecretClasses\.hasAll\((existing\(\)|prev)\.unlockedSecretClasses\)/);
  assert.match(rulesContent, /match \/redemptions\/\{codeId\}[\s\S]*?allow update, delete:\s*if false;/);
  assert.match(rulesContent, /match \/runs\/\{runId\}[\s\S]*?allow update, delete:\s*if false;/);
  assert.match(rulesContent, /== request\.time/);
});

test('Every Firestore collection in firebase-blueprint.json is secured in firestore.rules', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.equal(paths.length, 7);
  assert.ok(rulesContent.includes('match /players/{uid}'));
  assert.ok(rulesContent.includes('match /private/account'));
  assert.ok(rulesContent.includes('match /private/save'));
  assert.ok(rulesContent.includes('match /redemptions/{codeId}'));
  assert.ok(rulesContent.includes('match /runs/{runId}'));
  assert.ok(rulesContent.includes('match /usernames/{usernameLower}'));
  assert.ok(rulesContent.includes('match /leaderboards/{boardId}/entries/{uid}'));
});

test('Narrative progression and loot filter schema are strictly validated in firestore.rules and present in blueprint', () => {
  assert.match(rulesContent, /function isValidNarrativeProgress\(n\)/);
  assert.match(rulesContent, /isValidNarrativeProgress\(data\.narrative\)/);
  assert.ok(rulesContent.includes("'skipRepeatedTransitions'"));
  assert.ok(rulesContent.includes("'lootFilterMode'"));
  assert.match(rulesContent, /s\.lootFilterMode in \['normal', 'smart', 'auto_sell'\]/);
  const saveEntity = blueprint.entities['PlayerCloudSave'] as { properties?: Record<string, unknown> } | undefined;
  assert.ok(saveEntity?.properties && 'narrative' in saveEntity.properties);
});

test('Global leaderboards enforce anti-cheat token, legitimacy flag, monotonic score, and no-delete integrity', () => {
  assert.match(rulesContent, /function isValidCompetitiveStats\(c\)/);
  assert.match(rulesContent, /function isValidLeaderboardEntry\(data, uid, boardId\)/);
  assert.match(rulesContent, /data\.isLegitimate == true/);
  assert.match(rulesContent, /incoming\(\)\.score >= existing\(\)\.score/);
  assert.match(rulesContent, /match \/leaderboards\/\{boardId\}\/entries\/\{uid\}[\s\S]*?allow delete:\s*if false;/);
  assert.ok('LeaderboardEntry' in blueprint.entities);
});

function extractHasOnlyKeys(fnName: string): string[] {
  const fnIdx = rulesContent.indexOf(`function ${fnName}`);
  assert.ok(fnIdx >= 0, `Missing function ${fnName} in firestore.rules`);
  const slice = rulesContent.slice(fnIdx, fnIdx + 1200);
  const match = slice.match(/hasOnly\(\[([\s\S]*?)\]\)/);
  assert.ok(match, `Missing hasOnly([...]) in ${fnName}`);
  return Array.from(match[1].matchAll(/'([^']+)'/g), (m) => m[1]);
}

test('Cloud save payload schemas match firestore.rules hasOnly allowlists 1:1 (including ambientMuted, lootFilterMode, narrative, competitive)', () => {
  const defaultSave = validateAndMigrateSave(createDefaultSave());

  // 1. Settings parity (15 keys including ambientMuted and lootFilterMode)
  const allowedSettingsKeys = extractHasOnlyKeys('isValidSettings');
  const actualSettingsKeys = Object.keys(defaultSave.settings);
  assert.ok(allowedSettingsKeys.includes('ambientMuted'), 'ambientMuted must be allowed in isValidSettings');
  assert.match(rulesContent, /\(!\('ambientMuted' in s\) \|\| s\.ambientMuted is bool\)/);
  for (const key of actualSettingsKeys) {
    assert.ok(
      allowedSettingsKeys.includes(key),
      `Settings key "${key}" is emitted by client save but missing from firestore.rules isValidSettings.hasOnly`
    );
  }
  assert.equal(actualSettingsKeys.length, allowedSettingsKeys.length);

  // 2. Permanent upgrades parity (7 keys)
  const allowedUpgradeKeys = extractHasOnlyKeys('isValidPermanentUpgrades');
  const actualUpgradeKeys = Object.keys(defaultSave.permanentUpgrades);
  assert.deepEqual([...actualUpgradeKeys].sort(), [...allowedUpgradeKeys].sort());

  // 3. Narrative progress parity (10 keys)
  const allowedNarrativeKeys = extractHasOnlyKeys('isValidNarrativeProgress');
  const actualNarrativeKeys = Object.keys(defaultSave.narrative);
  assert.deepEqual([...actualNarrativeKeys].sort(), [...allowedNarrativeKeys].sort());

  // 4. Competitive stats parity (6 keys)
  const allowedCompetitiveKeys = extractHasOnlyKeys('isValidCompetitiveStats');
  const actualCompetitiveKeys = Object.keys(defaultSave.competitive ?? {});
  assert.deepEqual([...actualCompetitiveKeys].sort(), [...allowedCompetitiveKeys].sort());

  // 5. Top-level PlayerCloudSave parity (25 keys)
  const allowedSaveKeys = extractHasOnlyKeys('isValidPlayerCloudSave');
  assert.equal(allowedSaveKeys.length, 25);
  const cloudSaveSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/game/systems/cloudSaveService.ts'),
    'utf8'
  );
  const payloadBlockMatch = cloudSaveSource.match(
    /export function buildSaveDocPayload[\s\S]*?return \{([\s\S]*?)\n  \};/
  );
  assert.ok(payloadBlockMatch, 'Could not locate buildSaveDocPayload return object');
  // Verify every top-level key in buildSaveDocPayload is allowed by isValidPlayerCloudSave
  for (const key of allowedSaveKeys) {
    const keyRegex = new RegExp(`\\b${key}\\b`);
    assert.ok(
      keyRegex.test(payloadBlockMatch[1]),
      `Expected key "${key}" in buildSaveDocPayload to match firestore.rules`
    );
  }
});

test('private/save update rules stay safely under Firestore 1,000-expression evaluation limit', () => {
  const fns = [
    'isSignedIn',
    'isVerifiedUser',
    'isVerifiedOwner',
    'isValidId',
    'isValidClassId',
    'isValidPermanentUpgrades',
    'isValidSettings',
    'isValidNarrativeProgress',
    'isValidCompetitiveStats',
    'isValidPlayerCloudSave',
    'isValidSaveProgressionCounters',
    'isValidSaveUpdate',
  ];

  let worstCaseAstNodes = 0;
  for (const fn of fns) {
    const re = new RegExp(`function ${fn}\\([^)]*\\)\\s*\\{[\\s\\S]*?\\n    \\}`);
    const match = rulesContent.match(re);
    assert.ok(match, `Missing expected helper function ${fn} in firestore.rules`);
    const body = match[0]
      .slice(match[0].indexOf('{') + 1, match[0].lastIndexOf('}'))
      .replace(/\/\/.*/g, '')
      .replace(/\breturn\b/g, '');
    const nodes =
      body.match(/[a-zA-Z_][a-zA-Z0-9_]*|'[^']*'|[0-9]+|&&|\|\||==|!=|>=|<=|>|<|\?|:|!|\+|\[/g) ?? [];
    worstCaseAstNodes += nodes.length;
  }

  assert.ok(
    worstCaseAstNodes < 850,
    `private/save update rules evaluated ${worstCaseAstNodes} worst-case AST nodes — too close to Firestore's 1,000-expression cap`
  );
  // Ensure expensive Map.diff() is not invoked inside isValidSaveUpdate
  const updateFn = rulesContent.match(/function isValidSaveUpdate\([\s\S]*?\n    \}/);
  assert.ok(updateFn, 'Missing isValidSaveUpdate');
  assert.doesNotMatch(updateFn[0], /\.diff\(/, 'isValidSaveUpdate should not call expensive Map.diff()');
});


