import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLeaderboardId,
  createDefaultCompetitiveStats,
  evaluateMilestoneCompetitiveTitles,
  evaluateRankBasedTitles,
  formatPeriodResetCountdown,
  getMonthlyPeriodKey,
  getPeriodKey,
  getWeeklyPeriodKey,
  RANKING_CATEGORIES,
  COMPETITIVE_TITLES,
} from '../data/rankings';
import {
  RunSubmissionDeduplicator,
  validateRankingSubmission,
  type RankingSubmissionPayload,
} from '../../server/rankingValidator';
import { mergeCompetitiveStats } from './accountLogic';
import { createDefaultSave, validateAndMigrateSave } from './saveManager';

function makeLegitimatePayload(
  overrides: Partial<RankingSubmissionPayload> = {}
): RankingSubmissionPayload {
  return {
    uid: 'player_uid_001',
    runId: 'run_legit_001',
    kind: 'run_end',
    classId: 'warrior',
    floor: 12,
    level: 18,
    kills: 185,
    bossesKilled: 1,
    maxCombo: 42,
    goldEarned: 6400,
    highestSingleHit: 480,
    durationSec: 420,
    damageTakenTotal: 320,
    noDamageFloor10: false,
    ascensionLevel: 0,
    isTestMode: false,
    careerTotals: {
      bestFloor: 12,
      bestLevel: 18,
      totalKills: 185,
      totalBossKills: 1,
      highestCombo: 42,
      totalGoldEarned: 6400,
      highestSingleHit: 480,
      ascensionLevel: 0,
      classBestFloors: { warrior: 12 },
    },
    ...overrides,
  };
}

describe('Global Ranking Periods & Board IDs', () => {
  it('defines all 9 competitive ranking categories and 7 exclusive titles', () => {
    assert.equal(RANKING_CATEGORIES.length, 9);
    assert.equal(COMPETITIVE_TITLES.length, 7);
    const ids = new Set(RANKING_CATEGORIES.map((c) => c.id));
    for (const expected of [
      'highest_floor',
      'total_kills',
      'boss_kills',
      'highest_level',
      'highest_combo',
      'total_gold',
      'ascensions',
      'highest_hit',
      'class_master',
    ]) {
      assert.ok(ids.has(expected as never), `Missing category ${expected}`);
    }
  });

  it('rolls weekly ISO buckets cleanly on Monday 00:00 UTC and across year boundaries', () => {
    const sundayLate = new Date(Date.UTC(2026, 10, 29, 23, 59, 59)); // Sun Nov 29, 2026
    const mondayStart = new Date(Date.UTC(2026, 10, 30, 0, 0, 0)); // Mon Nov 30, 2026
    assert.equal(getWeeklyPeriodKey(sundayLate), 'weekly_2026-W48');
    assert.equal(getWeeklyPeriodKey(mondayStart), 'weekly_2026-W49');

    // ISO week year boundary: Jan 1, 2027 is Friday -> belongs to 2026-W53
    const jan1_2027 = new Date(Date.UTC(2027, 0, 1, 12, 0, 0));
    assert.equal(getWeeklyPeriodKey(jan1_2027), 'weekly_2026-W53');
    const jan4_2027 = new Date(Date.UTC(2027, 0, 4, 0, 0, 0)); // Monday -> 2027-W01
    assert.equal(getWeeklyPeriodKey(jan4_2027), 'weekly_2027-W01');
  });

  it('rolls monthly buckets cleanly on the 1st at 00:00 UTC', () => {
    const novEnd = new Date(Date.UTC(2026, 10, 30, 23, 59, 59));
    const decStart = new Date(Date.UTC(2026, 11, 1, 0, 0, 0));
    assert.equal(getMonthlyPeriodKey(novEnd), 'monthly_2026-11');
    assert.equal(getMonthlyPeriodKey(decStart), 'monthly_2026-12');
    assert.equal(getPeriodKey('all_time', decStart), 'all_time');
  });

  it('builds deterministic board IDs matching Firestore security rules', () => {
    assert.equal(buildLeaderboardId('highest_floor', 'weekly_2026-W49'), 'highest_floor__weekly_2026-W49');
    assert.equal(buildLeaderboardId('total_kills', 'monthly_2026-11'), 'total_kills__monthly_2026-11');
    assert.equal(buildLeaderboardId('class_master', 'all_time', 'mage'), 'class_master_mage__all_time');
    assert.equal(buildLeaderboardId('class_master', 'weekly_2026-W49'), 'class_master_warrior__weekly_2026-W49');
  });

  it('formats reset countdown text for all periods', () => {
    const now = new Date(Date.UTC(2026, 10, 30, 12, 0, 0));
    assert.match(formatPeriodResetCountdown('weekly', now), /^Reinicia em /);
    assert.match(formatPeriodResetCountdown('monthly', now), /^Reinicia em /);
    assert.equal(formatPeriodResetCountdown('all_time', now), 'Classificação permanente');
  });
});

describe('Server-Side Anti-Cheat Ranking Validator', () => {
  it('accepts a legitimate expedition and returns a hex HMAC validationToken', () => {
    const deduper = new RunSubmissionDeduplicator();
    const verdict = validateRankingSubmission(makeLegitimatePayload(), deduper, 1000);
    assert.equal(verdict.ok, true);
    assert.equal(verdict.legitimate, true);
    assert.equal(verdict.rejectedReasons.length, 0);
    assert.ok(verdict.validationToken && /^[a-f0-9]{48}$/.test(verdict.validationToken));
    assert.equal(verdict.sanitized?.floor, 12);
    assert.equal(verdict.sanitized?.careerTotals.classBestFloors.warrior, 12);
  });

  it('rejects test/debug runs cleanly', () => {
    const verdict = validateRankingSubmission(makeLegitimatePayload({ isTestMode: true }));
    assert.equal(verdict.ok, false);
    assert.equal(verdict.legitimate, false);
    assert.ok(verdict.rejectedReasons.some((r) => r.includes('teste')));
  });

  it('blocks duplicate runId replays via RunSubmissionDeduplicator', () => {
    const deduper = new RunSubmissionDeduplicator(60_000, 100);
    const payload = makeLegitimatePayload({ runId: 'run_dup_check_01' });
    const first = validateRankingSubmission(payload, deduper, 5000);
    assert.equal(first.ok, true);

    const second = validateRankingSubmission(payload, deduper, 5500);
    assert.equal(second.ok, false);
    assert.equal(second.duplicate, true);
  });

  it('rejects impossible floor speed (speedhack / floor teleport)', () => {
    const verdict = validateRankingSubmission(
      makeLegitimatePayload({ floor: 50, durationSec: 12 })
    );
    assert.equal(verdict.ok, false);
    assert.ok(verdict.rejectedReasons.some((r) => r.includes('tempo de partida')));
  });

  it('rejects impossible boss count for reached floor', () => {
    const verdict = validateRankingSubmission(
      makeLegitimatePayload({ floor: 10, bossesKilled: 12 })
    );
    assert.equal(verdict.ok, false);
    assert.ok(verdict.rejectedReasons.some((r) => r.includes('chefes')));
  });

  it('rejects impossible kill rates (>20 kills/sec)', () => {
    const verdict = validateRankingSubmission(
      makeLegitimatePayload({ floor: 15, kills: 600, durationSec: 20 })
    );
    assert.equal(verdict.ok, false);
    assert.ok(verdict.rejectedReasons.some((r) => r.includes('eliminações')));
  });

  it('rejects injected single-hit damage and impossible gold', () => {
    const highHit = validateRankingSubmission(
      makeLegitimatePayload({ floor: 5, level: 8, highestSingleHit: 49_000_000 })
    );
    assert.equal(highHit.ok, false);
    assert.ok(highHit.rejectedReasons.some((r) => r.includes('golpe único')));

    const highGold = validateRankingSubmission(
      makeLegitimatePayload({ floor: 2, kills: 15, goldEarned: 25_000_000 })
    );
    assert.equal(highGold.ok, false);
    assert.ok(highGold.rejectedReasons.some((r) => r.includes('Ouro')));
  });

  it('verifies noDamageFloor10 consistency (O Intocável)', () => {
    const valid = validateRankingSubmission(
      makeLegitimatePayload({
        floor: 10,
        damageTakenTotal: 0,
        durationSec: 180,
        noDamageFloor10: true,
      })
    );
    assert.equal(valid.ok, true);
    assert.equal(valid.sanitized?.noDamageFloor10, true);

    const tampered = validateRankingSubmission(
      makeLegitimatePayload({
        floor: 10,
        damageTakenTotal: 45,
        durationSec: 180,
        noDamageFloor10: true,
      })
    );
    assert.equal(tampered.ok, false);
    assert.ok(tampered.rejectedReasons.some((r) => r.includes('invulnerabilidade')));

    const tooLowFloor = validateRankingSubmission(
      makeLegitimatePayload({
        floor: 7,
        damageTakenTotal: 0,
        durationSec: 120,
        noDamageFloor10: true,
      })
    );
    assert.equal(tooLowFloor.ok, false);
  });

  it('rejects career totals where bosses exceed total kills', () => {
    const verdict = validateRankingSubmission(
      makeLegitimatePayload({
        careerTotals: {
          bestFloor: 12,
          bestLevel: 18,
          totalKills: 10,
          totalBossKills: 500,
          highestCombo: 40,
          totalGoldEarned: 6000,
          highestSingleHit: 400,
          ascensionLevel: 0,
          classBestFloors: { warrior: 12 },
        },
      })
    );
    assert.equal(verdict.ok, false);
    assert.ok(verdict.rejectedReasons.some((r) => r.includes('chefes excedem')));
  });
});

describe('Competitive Titles & Save Migration', () => {
  it('unlocks milestone titles accurately (Floor 100, Floor 250, O Intocável)', () => {
    const save = createDefaultSave();
    save.bestFloor = 100;
    save.competitive = {
      ...createDefaultCompetitiveStats(),
      noDamageFloor10: true,
    };

    const titles100 = evaluateMilestoneCompetitiveTitles(save);
    assert.ok(titles100.includes('alem_limites'));
    assert.ok(titles100.includes('o_intocavel'));
    assert.ok(!titles100.includes('ascendente_infinito'));

    save.bestFloor = 250;
    const titles250 = evaluateMilestoneCompetitiveTitles(save);
    assert.ok(titles250.includes('ascendente_infinito'));
  });

  it('unlocks rank-based competitive titles without false positives', () => {
    const top1 = evaluateRankBasedTitles([
      { category: 'highest_floor', rank: 1 },
      { category: 'total_kills', rank: 8 },
      { category: 'boss_kills', rank: 10 },
    ]);
    assert.ok(top1.includes('soberano_torre'));
    assert.ok(top1.includes('lenda_abismo'));
    assert.ok(top1.includes('exterminador_supremo'));
    assert.ok(top1.includes('matador_deuses'));

    const outsideTop10 = evaluateRankBasedTitles([
      { category: 'highest_floor', rank: 15 },
      { category: 'total_kills', rank: 42 },
      { category: 'boss_kills', rank: 99 },
    ]);
    assert.deepEqual(outsideTop10, []);
  });

  it('merges competitive stats monotonically and derives legacy classBestFloors on save migration', () => {
    const merged = mergeCompetitiveStats(
      {
        highestCombo: 45,
        totalGoldEarned: 12_000,
        highestSingleHit: 1_500,
        noDamageFloor10: false,
        classBestFloors: { warrior: 24, mage: 15 },
        unlockedTitles: ['alem_limites'],
      },
      {
        highestCombo: 80,
        totalGoldEarned: 9_000,
        highestSingleHit: 2_300,
        noDamageFloor10: true,
        classBestFloors: { warrior: 18, assassin: 31 },
        unlockedTitles: ['o_intocavel', 'alem_limites'],
      }
    );

    assert.equal(merged.highestCombo, 80);
    assert.equal(merged.totalGoldEarned, 12_000);
    assert.equal(merged.highestSingleHit, 2_300);
    assert.equal(merged.noDamageFloor10, true);
    assert.equal(merged.classBestFloors.warrior, 24);
    assert.equal(merged.classBestFloors.mage, 15);
    assert.equal(merged.classBestFloors.assassin, 31);
    assert.deepEqual(merged.unlockedTitles.sort(), ['alem_limites', 'o_intocavel']);

    // Legacy save migration derives classBestFloors from historical run records
    const migrated = validateAndMigrateSave({
      bestFloor: 110,
      records: [
        {
          id: 'old_run_1',
          date: '2026-10-01T00:00:00.000Z',
          classId: 'necromancer',
          floor: 44,
          level: 50,
          kills: 300,
          bossesKilled: 4,
          durationSec: 900,
          crystalsEarned: 120,
          ascensionLevel: 1,
        },
      ],
    });
    assert.equal(migrated.competitive?.classBestFloors.necromancer, 44);
    assert.ok(migrated.competitive?.unlockedTitles.includes('alem_limites'));
  });

  it('provides distinct prestige particle and aura configurations for Top 3 ranks', async () => {
    const { getPodiumAuraConfig } = await import('../../components/PodiumAvatarAura');
    const r1 = getPodiumAuraConfig(1);
    const r2 = getPodiumAuraConfig(2);
    const r3 = getPodiumAuraConfig(3);

    assert.notEqual(r1.ringPrimary, r2.ringPrimary);
    assert.notEqual(r2.ringPrimary, r3.ringPrimary);
    assert.notEqual(r1.haloGradient, r2.haloGradient);
    assert.ok(r1.particles.length >= 6, '1st place should emit rich golden particles');
    assert.ok(r2.particles.length >= 5, '2nd place should emit arcane violet particles');
    assert.ok(r3.particles.length >= 4, '3rd place should emit bronze ember particles');

    for (const cfg of [r1, r2, r3]) {
      for (const p of cfg.particles) {
        assert.ok(p.durationSec > 0 && p.durationSec <= 6);
        assert.ok(p.peakOpacity > 0 && p.peakOpacity <= 1);
        assert.ok(p.sizePx >= 2 && p.sizePx <= 10);
      }
    }
  });
});
