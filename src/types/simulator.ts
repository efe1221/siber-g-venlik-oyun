export type GameScene = 'login' | 'operations' | 'terminal' | 'profile';

export type VfsNode = string | { [name: string]: VfsNode };

export interface ProcessInfo {
  user: string;
  cmd: string;
}

export interface MissionSolution {
  blocked?: string[];
  killed?: string[];
  quarantined?: string[];
  answer?: string;
}

export type MissionClass =
  | 'TerminalBasicsMission'
  | 'HiddenConfigMission'
  | 'AuthLogAnalysisMission'
  | 'PortDiscoveryMission'
  | 'ServiceAuditMission'
  | 'PayloadDecodeMission'
  | 'BruteForceBlockMission'
  | 'MalwareIoCMission'
  | 'LateralMovementMission'
  | 'C2TakedownMission'
  | 'TopAttackerMission'
  | 'ExfiltrationMission'
  | 'LayeredEncodingMission'
  | 'FileIntegrityMission'
  | 'TimelineForensicsMission'
  | 'RansomwareResponseMission'
  | 'SqlInjectionTraceMission'
  | 'PersistenceHuntMission'
  | 'PivotChainMission'
  | 'KillChainMission';

export interface SocScenarioData {
  fileTree: { '/': { [name: string]: VfsNode } };
  startPath: string[];
  networkMap?: Record<string, string>;
  processes?: Record<string, ProcessInfo>;
  connections?: string[];
  whois?: Record<string, string>;
  solution?: MissionSolution;
}

export interface SocMission {
  missionId: string;
  order: number;
  missionClass: MissionClass;
  missionName: string;
  description: string;
  objective: string;
  hint: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  rewardXp: number;
  rewardScore: number;
  rewardItem: string;
  scenarioData: SocScenarioData;
}

export interface AchievementDefinition {
  achievementId: string;
  name: string;
  description: string;
  check: (player: PlayerSnapshot) => boolean;
}

export interface PlayerSettings {
  soundEnabled: boolean;
  trackIndex: number;
}

export interface PlayerRecord {
  id: string;
  username: string;
  passwordHash: string;
  level: number;
  experience: number;
  score: number;
  completedMissions: string[];
  achievements: string[];
  commandLogCount: number;
  settings: PlayerSettings;
}

export interface PlayerSnapshot {
  playerId: string;
  username: string;
  level: number;
  rank: string;
  experience: number;
  xpToNextLevel: number;
  score: number;
  completedMissions: string[];
  inventory: string[];
  achievements: string[];
  commandLogCount: number;
  unlockedOrder: number;
  settings: PlayerSettings;
}

export type TerminalLineTone =
  | 'text'
  | 'muted'
  | 'green'
  | 'cyan'
  | 'yellow'
  | 'red'
  | 'border';

export interface TerminalLine {
  id: number;
  text: string;
  tone: TerminalLineTone;
}

export interface MissionRuntimeContext {
  mission: SocMission;
  vfs: VirtualFileSystemLike;
  networkMap: Record<string, string>;
  processes: Record<string, ProcessInfo>;
  connections: string[];
  whois: Record<string, string>;
  blockedIps: Set<string>;
  killedPids: Set<string>;
  quarantined: Set<string>;
  submitted: string[];
  inPipeline: boolean;
  stdin: string | null;
  player: PlayerSnapshot | null;
}

export interface VirtualFileSystemLike {
  readonly pwd: string;
  absolutePath(target: string): string;
  listDir(showHidden?: boolean, target?: string | null): string[] | null;
  changeDir(target: string): [boolean, string];
  readFile(filename: string): [boolean, string];
  removeFile(filename: string): boolean;
  find(pattern: string, target?: string | null): string[];
  listEntriesForAutocomplete(prefix?: string): string[];
}

export const SOC_CONSTANTS = {
  APP_TITLE: 'CYBER SIMULATOR // SOC Eğitim Platformu',
  TOTAL_MISSIONS: 20,
  MAX_XP_DISPLAY: 9050,
  MISSIONS_PER_PAGE: 10,
  MAX_BUFFER_LINES: 1000,
  TRACK_LABELS: ['01 CYBER PULSE', '02 NEON MATRIX', '03 DATA STREAM'] as const,
} as const;

export const LEVEL_THRESHOLDS: Record<number, number> = {
  1: 0,
  2: 200,
  3: 500,
  4: 900,
  5: 1400,
  6: 2000,
  7: 3500,
  8: 6500,
};

export const LEVEL_TITLES: Record<number, string> = {
  1: 'Stajyer Analist',
  2: 'Junior SOC Analisti',
  3: 'Siber Tehdit Avcısı',
  4: 'Kıdemli Güvenlik Uzmanı',
  5: 'Olay Müdahale Lideri',
  6: 'Baş Analist',
  7: 'Tehdit İstihbarat Lideri',
  8: 'SOC Direktörü',
};
