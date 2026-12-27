import test from 'node:test';
import assert from 'node:assert/strict';
import {
  incrementCommandCount,
  loginOrRegister,
  saveMissionProgress,
  savePlayerSettings,
} from './database';

function makeMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
    removeItem: (k: string) => {
      data.delete(k);
    },
  };
}

test('auto loginOrRegister validates length, creates account, and rejects wrong password', () => {
  const storage = makeMemoryStorage();

  const shortRes = loginOrRegister('ab', '123', storage);
  assert.equal(shortRes.ok, false);

  const created = loginOrRegister('analist01', 'siber123', storage);
  assert.equal(created.ok, true);
  assert.equal(created.player?.username, 'analist01');
  assert.equal(created.player?.rank, 'Stajyer Analist');
  assert.equal(created.player?.unlockedOrder, 1);

  const wrongPw = loginOrRegister('analist01', 'yanlis', storage);
  assert.equal(wrongPw.ok, false);

  const okLogin = loginOrRegister('analist01', 'siber123', storage);
  assert.equal(okLogin.ok, true);
  assert.equal(okLogin.player?.playerId, created.player?.playerId);
});

test('progress, rank promotion, inventory, achievements, command count, and settings persist', () => {
  const storage = makeMemoryStorage();
  const { player } = loginOrRegister('cyber_pro', 'pass999', storage);
  assert.ok(player);

  const afterCmd = incrementCommandCount(player.playerId, storage);
  assert.equal(afterCmd?.commandLogCount, 1);

  const m01Res = saveMissionProgress(player.playerId, 'M01', 100, 125, storage);
  assert.equal(m01Res.alreadyCompleted, false);
  assert.equal(m01Res.leveledUp, false);
  assert.ok(m01Res.unlockedAchievements.some((a) => a.name === 'İlk Operasyon'));
  assert.equal(m01Res.player?.unlockedOrder, 2);
  assert.ok(m01Res.player?.inventory.includes('SOC Erişim Kartı'));

  // Completing M02 (+150 XP -> total 250 XP) should promote to level 2 (Junior SOC Analisti)
  const m02Res = saveMissionProgress(player.playerId, 'M02', 150, 150, storage);
  assert.equal(m02Res.leveledUp, true);
  assert.equal(m02Res.player?.level, 2);
  assert.equal(m02Res.player?.rank, 'Junior SOC Analisti');
  assert.ok(m02Res.unlockedAchievements.some((a) => a.name === 'Gizli Dosya Avcısı'));

  // Audio settings persist
  const savedSettings = savePlayerSettings(
    player.playerId,
    { soundEnabled: false, trackIndex: 2 },
    storage
  );
  assert.equal(savedSettings?.settings.soundEnabled, false);
  assert.equal(savedSettings?.settings.trackIndex, 2);
});
