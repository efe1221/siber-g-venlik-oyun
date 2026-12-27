import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loginDemoOperator,
  loginOperator,
  logoutOperator,
  registerOperator,
  resetOperatorProgress,
  restoreActiveSession,
  type StorageLike,
} from './database';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test('registerOperator validates input and persists new operator session', () => {
  const storage = createMemoryStorage();

  const shortUser = registerOperator('ab', '1234', storage);
  assert.equal(shortUser.ok, false);

  const shortPass = registerOperator('ajan01', '12', storage);
  assert.equal(shortPass.ok, false);

  const created = registerOperator('ajan_132', 'gizli123', storage);
  assert.equal(created.ok, true);
  assert.equal(created.profile?.username, 'ajan_132');

  const duplicate = registerOperator('ajan_132', 'baska123', storage);
  assert.equal(duplicate.ok, false);

  const restored = restoreActiveSession(storage);
  assert.equal(restored?.username, 'ajan_132');
});

test('loginOperator verifies password and handles logout cleanly', () => {
  const storage = createMemoryStorage();
  registerOperator('efe_soc', 'parola132', storage);
  logoutOperator(storage);
  assert.equal(restoreActiveSession(storage), null);

  const wrong = loginOperator('efe_soc', 'yanlis', storage);
  assert.equal(wrong.ok, false);

  const empty = loginOperator('', '', storage);
  assert.equal(empty.ok, false);

  const ok = loginOperator('efe_soc', 'parola132', storage);
  assert.equal(ok.ok, true);
  assert.equal(ok.profile?.username, 'efe_soc');
});

test('loginDemoOperator and resetOperatorProgress work deterministically', () => {
  const storage = createMemoryStorage();
  const demo = loginDemoOperator(storage);
  assert.equal(demo.username, 'operator132');
  assert.ok(demo.xp > 0);
  assert.ok(Object.keys(demo.completedMissions).length >= 2);

  const reset = resetOperatorProgress(demo, storage);
  assert.equal(reset.xp, 0);
  assert.equal(Object.keys(reset.completedMissions).length, 0);
  assert.equal(reset.activeMissionId, 1);
});
