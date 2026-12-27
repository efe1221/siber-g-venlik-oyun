import { MISSIONS } from '../data/missions';
import type { OperatorProfile } from '../types/simulator';

const DB_STORAGE_KEY = 'cyber_simulator_132_operators_v1';
const SESSION_STORAGE_KEY = 'cyber_simulator_132_active_user_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  profile?: OperatorProfile;
}

/** Deterministic salted hash for local operator profile authentication */
export function hashPassword(username: string, password: string): string {
  const normalized = `${username.trim().toLowerCase()}::CS132::${password}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((i + 1) * 31);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `cs132_${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function createDemoOperator(nowIso: string = new Date().toISOString()): OperatorProfile {
  return {
    username: 'operator132',
    passwordHash: hashPassword('operator132', 'siber132'),
    createdAt: nowIso,
    lastLoginAt: nowIso,
    xp: 285,
    completedMissions: {
      1: {
        missionId: 1,
        completedAt: nowIso,
        score: 100,
        xpEarned: 150,
        mistakes: 0,
        commandsUsed: 4,
      },
      2: {
        missionId: 2,
        completedAt: nowIso,
        score: 85,
        xpEarned: 136,
        mistakes: 1,
        commandsUsed: 5,
      },
    },
    unlockedBadges: {
      ilk_mudahale: nowIso,
      sifir_hata: nowIso,
      terminal_ciragi: nowIso,
    },
    totalCommandsRun: 7,
    terminalCommandsUsed: ['ls', 'scan', 'cat', 'firewall', 'whois'],
    perfectMissions: 1,
    activeMissionId: 3,
  };
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function loadAllOperators(storage: StorageLike | null = getDefaultStorage()): Record<string, OperatorProfile> {
  if (!storage) {
    const demo = createDemoOperator();
    return { [demo.username]: demo };
  }

  try {
    const raw = storage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const demo = createDemoOperator();
      const seeded = { [demo.username]: demo };
      storage.setItem(DB_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Record<string, OperatorProfile>;
    if (!parsed || typeof parsed !== 'object') {
      const demo = createDemoOperator();
      return { [demo.username]: demo };
    }
    return parsed;
  } catch {
    const demo = createDemoOperator();
    return { [demo.username]: demo };
  }
}

export function saveAllOperators(
  operators: Record<string, OperatorProfile>,
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(DB_STORAGE_KEY, JSON.stringify(operators));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export function registerOperator(
  usernameInput: string,
  passwordInput: string,
  storage: StorageLike | null = getDefaultStorage()
): AuthResult {
  const username = usernameInput.trim().toLowerCase();
  const password = passwordInput.trim();

  if (username.length < 3 || username.length > 24) {
    return { ok: false, error: 'Kullanıcı adı 3 ile 24 karakter arasında olmalıdır.' };
  }
  if (!/^[a-z0-9_.-]+$/.test(username)) {
    return {
      ok: false,
      error: 'Kullanıcı adı yalnızca harf, rakam ve (_ . -) karakterlerini içerebilir.',
    };
  }
  if (password.length < 4) {
    return { ok: false, error: 'Şifre en az 4 karakter olmalıdır.' };
  }

  const operators = loadAllOperators(storage);
  if (operators[username]) {
    return { ok: false, error: 'Bu kullanıcı adı zaten kayıtlı. Giriş yapmayı deneyin.' };
  }

  const nowIso = new Date().toISOString();
  const profile: OperatorProfile = {
    username,
    passwordHash: hashPassword(username, password),
    createdAt: nowIso,
    lastLoginAt: nowIso,
    xp: 0,
    completedMissions: {},
    unlockedBadges: {},
    totalCommandsRun: 0,
    terminalCommandsUsed: [],
    perfectMissions: 0,
    activeMissionId: MISSIONS[0].id,
  };

  operators[username] = profile;
  saveAllOperators(operators, storage);
  if (storage) {
    storage.setItem(SESSION_STORAGE_KEY, username);
  }
  return { ok: true, profile };
}

export function loginOperator(
  usernameInput: string,
  passwordInput: string,
  storage: StorageLike | null = getDefaultStorage()
): AuthResult {
  const username = usernameInput.trim().toLowerCase();
  const password = passwordInput.trim();

  if (!username || !password) {
    return { ok: false, error: 'Lütfen kullanıcı adı ve şifrenizi girin.' };
  }

  const operators = loadAllOperators(storage);
  const existing = operators[username];
  if (!existing) {
    return { ok: false, error: 'Kayıtlı kullanıcı bulunamadı. Yeni hesap oluşturabilirsiniz.' };
  }

  const candidateHash = hashPassword(username, password);
  if (existing.passwordHash !== candidateHash) {
    return { ok: false, error: 'Şifre hatalı. Lütfen tekrar deneyin.' };
  }

  const updated: OperatorProfile = {
    ...existing,
    lastLoginAt: new Date().toISOString(),
  };
  operators[username] = updated;
  saveAllOperators(operators, storage);
  if (storage) {
    storage.setItem(SESSION_STORAGE_KEY, username);
  }

  return { ok: true, profile: updated };
}

export function loginDemoOperator(
  storage: StorageLike | null = getDefaultStorage()
): OperatorProfile {
  const operators = loadAllOperators(storage);
  const demo = operators['operator132'] ?? createDemoOperator();
  const updated: OperatorProfile = {
    ...demo,
    lastLoginAt: new Date().toISOString(),
  };
  operators[updated.username] = updated;
  saveAllOperators(operators, storage);
  if (storage) {
    storage.setItem(SESSION_STORAGE_KEY, updated.username);
  }
  return updated;
}

export function restoreActiveSession(
  storage: StorageLike | null = getDefaultStorage()
): OperatorProfile | null {
  if (!storage) return null;
  const activeUsername = storage.getItem(SESSION_STORAGE_KEY);
  if (!activeUsername) return null;
  const operators = loadAllOperators(storage);
  return operators[activeUsername] ?? null;
}

export function saveOperatorProfile(
  profile: OperatorProfile,
  storage: StorageLike | null = getDefaultStorage()
): void {
  const operators = loadAllOperators(storage);
  operators[profile.username] = profile;
  saveAllOperators(operators, storage);
}

export function logoutOperator(storage: StorageLike | null = getDefaultStorage()): void {
  if (!storage) return;
  storage.removeItem(SESSION_STORAGE_KEY);
}

export function resetOperatorProgress(
  profile: OperatorProfile,
  storage: StorageLike | null = getDefaultStorage()
): OperatorProfile {
  const reset: OperatorProfile = {
    ...profile,
    xp: 0,
    completedMissions: {},
    unlockedBadges: {},
    totalCommandsRun: 0,
    terminalCommandsUsed: [],
    perfectMissions: 0,
    activeMissionId: MISSIONS[0].id,
  };
  saveOperatorProfile(reset, storage);
  return reset;
}
