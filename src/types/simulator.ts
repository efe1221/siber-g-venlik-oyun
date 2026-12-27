export type MissionCategory =
  | 'Ağ Güvenliği'
  | 'Kayıt Analizi'
  | 'Uygulama Güvenliği'
  | 'Olay Müdahalesi';

export type MissionDifficulty = 'Başlangıç' | 'Orta' | 'İleri' | 'Kritik';

export type MissionRole = 'Savunma (Blue Team)' | 'Sızma Testi (Red Team)';

export type ActiveTab = 'missions' | 'operation' | 'profile';

export interface MissionPort {
  port: number;
  service: string;
  state: 'open' | 'filtered' | 'vulnerable';
  banner: string;
}

export interface MissionProcess {
  pid: number;
  user: string;
  name: string;
  suspicious?: boolean;
  detail: string;
}

export interface CliObjective {
  id: string;
  phase: 'Keşif' | 'Analiz' | 'Müdahale' | 'Sızma';
  label: string;
  hint: string;
  /** Exact canonical command patterns (e.g. "ufw deny 185.220.101.47", "close-port 23", "scan") */
  acceptedCommands: string[];
}

export interface CommandTrap {
  /** Command prefixes/patterns that cause real system integrity damage if executed */
  matchPatterns: string[];
  damage: number;
  reason: string;
}

export interface Mission {
  id: number;
  code: string;
  chapter: number;
  chapterTitle: string;
  title: string;
  role: MissionRole;
  category: MissionCategory;
  difficulty: MissionDifficulty;
  xpReward: number;
  estimatedMinutes: number;
  briefing: string;
  targetHost: string;
  targetIp: string;
  attackerIp: string;
  threatLabel: string;
  ports: MissionPort[];
  processes: MissionProcess[];
  files: Record<string, string>;
  whoisInfo: string;
  decryptedMessage?: string;
  objectives: CliObjective[];
  traps: CommandTrap[];
}

export interface MissionRecord {
  missionId: number;
  completedAt: string;
  score: number;
  xpEarned: number;
  mistakes: number;
  commandsUsed: number;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  criteriaText: string;
  category: 'Başlangıç' | 'Terminal' | 'Savunma' | 'Ustalık';
  iconName:
    | 'shield'
    | 'terminal'
    | 'target'
    | 'award'
    | 'cpu'
    | 'lock'
    | 'radar'
    | 'zap'
    | 'file-search'
    | 'crown'
    | 'flame'
    | 'check-circle';
}

export interface RankTier {
  level: number;
  title: string;
  minXp: number;
}

export interface OperatorProfile {
  username: string;
  passwordHash: string;
  createdAt: string;
  lastLoginAt: string;
  xp: number;
  completedMissions: Record<number, MissionRecord>;
  unlockedBadges: Record<string, string>;
  totalCommandsRun: number;
  terminalCommandsUsed: string[];
  perfectMissions: number;
  activeMissionId: number;
}

export interface TerminalLine {
  id: string;
  kind: 'input' | 'output' | 'success' | 'warning' | 'error' | 'system';
  text: string;
  timestamp: string;
}

export interface TerminalCommandResult {
  lines: Array<{ kind: TerminalLine['kind']; text: string }>;
  matchedObjectiveIds: string[];
  integrityDelta: number;
  trapTriggered?: boolean;
  clearScreen?: boolean;
  launchMissionId?: number;
  canonicalCommand: string;
}
