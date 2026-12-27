import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS } from '../data/missions';
import {
  applyMissionCompletion,
  autocompleteTerminalInput,
  calculateMissionScore,
  evaluateUnlockedBadges,
  executeTerminalCommand,
  getCategoryProgress,
  getRankForXp,
} from './gameLogic';
import { createDemoOperator } from './database';

test('all 20 missions are pure CLI attack/defense operations with objectives and traps', () => {
  assert.equal(MISSIONS.length, 20);
  const ids = new Set(MISSIONS.map((m) => m.id));
  assert.equal(ids.size, 20);

  const hasRedTeam = MISSIONS.some((m) => m.role === 'Sızma Testi (Red Team)');
  const hasBlueTeam = MISSIONS.some((m) => m.role === 'Savunma (Blue Team)');
  assert.ok(hasRedTeam && hasBlueTeam, 'Must include both Red Team and Blue Team missions');

  for (const mission of MISSIONS) {
    assert.ok(mission.objectives.length >= 3, `Mission ${mission.id} needs >= 3 CLI objectives`);
    assert.ok(mission.traps.length >= 1, `Mission ${mission.id} needs >= 1 wrong-command trap`);
    for (const obj of mission.objectives) {
      // Every objective's first accepted command must actually match via executeTerminalCommand!
      const res = executeTerminalCommand(obj.acceptedCommands[0], mission, 'tester');
      assert.ok(
        res.matchedObjectiveIds.includes(obj.id),
        `Mission ${mission.id} objective ${obj.id} failed to match command "${obj.acceptedCommands[0]}"`
      );
      assert.equal(res.integrityDelta, 0);
    }
  }
});

test('wrong destructive commands trigger real integrity traps', () => {
  const m1 = MISSIONS[0];
  const trapRes = executeTerminalCommand('close-port 443', m1, 'tester');
  assert.equal(trapRes.trapTriggered, true);
  assert.equal(trapRes.integrityDelta, -20);
  assert.equal(trapRes.lines[0].kind, 'error');
  assert.equal(trapRes.matchedObjectiveIds.length, 0);
});

test('autocompleteTerminalInput completes commands, filenames, and attacker IPs', () => {
  const m1 = MISSIONS[0];
  assert.equal(autocompleteTerminalInput('uf', m1), 'ufw ');
  assert.equal(autocompleteTerminalInput('cat au', m1), 'cat auth.log');
  assert.equal(autocompleteTerminalInput('ufw deny 185', m1), 'ufw deny 185.220.101.47');
  assert.equal(autocompleteTerminalInput('kill 22', m1), 'kill 2290');
});

test('start command launches target level cleanly', () => {
  const m1 = MISSIONS[0];
  const res = executeTerminalCommand('start 16', m1, 'tester');
  assert.equal(res.launchMissionId, 16);
});

test('calculateMissionScore and applyMissionCompletion update XP and badges', () => {
  const perf = calculateMissionScore({ baseXp: 150, integrityRemaining: 100, mistakes: 0 });
  assert.equal(perf.score, 100);
  assert.equal(perf.xpEarned, 150);

  const base = createDemoOperator('2026-01-01T00:00:00.000Z');
  base.xp = 0;
  base.completedMissions = {};
  base.unlockedBadges = {};
  base.perfectMissions = 0;

  const { updatedProfile, xpDelta, newlyUnlockedBadges } = applyMissionCompletion(
    base,
    MISSIONS[0],
    { integrityRemaining: 100, mistakes: 0, commandsUsed: 4 },
    '2026-01-02T00:00:00.000Z'
  );

  assert.equal(xpDelta, 150);
  assert.equal(updatedProfile.xp, 150);
  assert.ok(newlyUnlockedBadges.includes('ilk_mudahale'));
  assert.ok(newlyUnlockedBadges.includes('sifir_hata'));
  assert.equal(updatedProfile.activeMissionId, 2);

  const cat = getCategoryProgress(updatedProfile).find((c) => c.category === 'Ağ Güvenliği');
  assert.equal(cat?.completed, 1);

  const rank = getRankForXp(850);
  assert.equal(rank.current.level, 3);

  const badgeCheck = evaluateUnlockedBadges({
    ...updatedProfile,
    totalCommandsRun: 25,
    terminalCommandsUsed: ['nmap', 'cat', 'ufw', 'kill', 'patch', 'isolate'],
  });
  assert.ok(Boolean(badgeCheck.updatedBadges['terminal_ustasi']));
});
