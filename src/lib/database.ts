import {
  computeLevel,
  evaluateAchievements,
  getRankTitle,
  getXpToNextLevel,
} from '../data/badges';
import { getMissionById } from '../data/missions';
import {
  type PlayerRecord,
  type PlayerSettings,
  type PlayerSnapshot,
  SOC_CONSTANTS,
} from '../types/simulator';
import { sha256Hex } from './gameLogic';

const PLAYERS_KEY = 'cyber_sim_soc_players_v2';
const ACTIVE_SESSION_KEY = 'cyber_sim_soc_session_v2';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

let fallbackStorage: StorageLike | null = null;

function getStorage(customStorage?: StorageLike): StorageLike {
  if (customStorage) return customStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore storage access errors
  }
  if (!fallbackStorage) {
    fallbackStorage = createMemoryStorage();
  }
  return fallbackStorage;
}

function readPlayers(storage: StorageLike): PlayerRecord[] {
  try {
    const raw = storage.getItem(PLAYERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PlayerRecord[]) : [];
  } catch {
    return [];
  }
}

function writePlayers(storage: StorageLike, players: PlayerRecord[]): void {
  storage.setItem(PLAYERS_KEY, JSON.stringify(players));
}

function hashPassword(password: string, salt: string): string {
  return `sha256$${salt}$${sha256Hex(`${salt}:${password}`)}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'sha256') return false;
  const candidate = hashPassword(password, parts[1]);
  return candidate === storedHash;
}

function generateSalt(): string {
  const rand = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return sha256Hex(rand).slice(0, 16);
}

export function toPlayerSnapshot(record: PlayerRecord): PlayerSnapshot {
  const level = computeLevel(record.experience);
  const inventory: string[] = [];
  for (const missionId of record.completedMissions) {
    const mission = getMissionById(missionId);
    if (mission?.rewardItem && !inventory.includes(mission.rewardItem)) {
      inventory.push(mission.rewardItem);
    }
  }

  const baseSnapshot: PlayerSnapshot = {
    playerId: record.id,
    username: record.username,
    level,
    rank: getRankTitle(level),
    experience: record.experience,
    xpToNextLevel: getXpToNextLevel(level, record.experience),
    score: record.score,
    completedMissions: [...record.completedMissions],
    inventory,
    achievements: [...record.achievements],
    commandLogCount: record.commandLogCount ?? 0,
    unlockedOrder: Math.min(
      SOC_CONSTANTS.TOTAL_MISSIONS,
      record.completedMissions.length + 1
    ),
    settings: {
      soundEnabled: record.settings?.soundEnabled ?? true,
      trackIndex: record.settings?.trackIndex ?? 0,
    },
  };

  return baseSnapshot;
}

export function loginOrRegister(
  username: string,
  password: string,
  customStorage?: StorageLike
): { ok: boolean; message: string; player: PlayerSnapshot | null } {
  const cleanUser = username.trim();
  if (cleanUser.length < 3 || password.length < 3) {
    return {
      ok: false,
      message: 'Kullanıcı adı ve şifre en az 3 karakter olmalıdır.',
      player: null,
    };
  }

  const storage = getStorage(customStorage);
  const players = readPlayers(storage);
  const existing = players.find(
    (p) => p.username.toLowerCase() === cleanUser.toLowerCase()
  );

  if (!existing) {
    const record: PlayerRecord = {
      id: `plr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      username: cleanUser,
      passwordHash: hashPassword(password, generateSalt()),
      level: 1,
      experience: 0,
      score: 0,
      completedMissions: [],
      achievements: [],
      commandLogCount: 0,
      settings: { soundEnabled: true, trackIndex: 0 },
    };
    players.push(record);
    writePlayers(storage, players);
    storage.setItem(ACTIVE_SESSION_KEY, record.id);
    return {
      ok: true,
      message: 'Yeni analist hesabı oluşturuldu.',
      player: toPlayerSnapshot(record),
    };
  }

  if (!verifyPassword(password, existing.passwordHash)) {
    return {
      ok: false,
      message: 'Hatalı parola! Lütfen tekrar deneyin.',
      player: null,
    };
  }

  // Sync any newly eligible achievements on login
  const snap = toPlayerSnapshot(existing);
  const newlyUnlocked = evaluateAchievements(snap);
  if (newlyUnlocked.length > 0) {
    existing.achievements = [
      ...existing.achievements,
      ...newlyUnlocked.map((a) => a.name),
    ];
    writePlayers(storage, players);
  }

  storage.setItem(ACTIVE_SESSION_KEY, existing.id);
  return {
    ok: true,
    message: 'Giriş başarılı!',
    player: toPlayerSnapshot(existing),
  };
}

export function loadActiveSession(
  customStorage?: StorageLike
): PlayerSnapshot | null {
  const storage = getStorage(customStorage);
  const activeId = storage.getItem(ACTIVE_SESSION_KEY);
  if (!activeId) return null;
  const players = readPlayers(storage);
  const found = players.find((p) => p.id === activeId);
  return found ? toPlayerSnapshot(found) : null;
}

export function logoutSession(customStorage?: StorageLike): void {
  const storage = getStorage(customStorage);
  storage.removeItem(ACTIVE_SESSION_KEY);
}

export function incrementCommandCount(
  playerId: string,
  customStorage?: StorageLike
): PlayerSnapshot | null {
  const storage = getStorage(customStorage);
  const players = readPlayers(storage);
  const found = players.find((p) => p.id === playerId);
  if (!found) return null;
  found.commandLogCount = (found.commandLogCount ?? 0) + 1;
  writePlayers(storage, players);
  return toPlayerSnapshot(found);
}

export function saveMissionProgress(
  playerId: string,
  missionId: string,
  xpReward: number,
  scoreReward: number,
  customStorage?: StorageLike
): {
  player: PlayerSnapshot | null;
  alreadyCompleted: boolean;
  leveledUp: boolean;
  unlockedAchievements: Array<{ name: string; description: string }>;
} {
  const storage = getStorage(customStorage);
  const players = readPlayers(storage);
  const found = players.find((p) => p.id === playerId);
  if (!found) {
    return {
      player: null,
      alreadyCompleted: false,
      leveledUp: false,
      unlockedAchievements: [],
    };
  }

  if (found.completedMissions.includes(missionId)) {
    return {
      player: toPlayerSnapshot(found),
      alreadyCompleted: true,
      leveledUp: false,
      unlockedAchievements: [],
    };
  }

  const oldLevel = computeLevel(found.experience);
  found.completedMissions.push(missionId);
  found.experience += Math.max(0, xpReward);
  found.score += Math.max(0, scoreReward);
  found.level = computeLevel(found.experience);
  const leveledUp = found.level > oldLevel;

  const snap = toPlayerSnapshot(found);
  const newAchievements = evaluateAchievements(snap);
  if (newAchievements.length > 0) {
    found.achievements = [
      ...found.achievements,
      ...newAchievements.map((a) => a.name),
    ];
  }

  writePlayers(storage, players);
  return {
    player: toPlayerSnapshot(found),
    alreadyCompleted: false,
    leveledUp,
    unlockedAchievements: newAchievements.map((a) => ({
      name: a.name,
      description: a.description,
    })),
  };
}

export function savePlayerSettings(
  playerId: string,
  settings: PlayerSettings,
  customStorage?: StorageLike
): PlayerSnapshot | null {
  const storage = getStorage(customStorage);
  const players = readPlayers(storage);
  const found = players.find((p) => p.id === playerId);
  if (!found) return null;
  found.settings = {
    soundEnabled: settings.soundEnabled,
    trackIndex: Math.max(0, settings.trackIndex % SOC_CONSTANTS.TRACK_LABELS.length),
  };
  writePlayers(storage, players);
  return toPlayerSnapshot(found);
}
