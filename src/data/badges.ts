import {
  type AchievementDefinition,
  LEVEL_THRESHOLDS,
  LEVEL_TITLES,
  type PlayerSnapshot,
} from '../types/simulator';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    achievementId: 'ACH_01',
    name: 'İlk Operasyon',
    description: 'M01 SOC Terminaline Giriş görevini tamamla.',
    check: (p) => p.completedMissions.includes('M01'),
  },
  {
    achievementId: 'ACH_02',
    name: 'Gizli Dosya Avcısı',
    description: 'M02 Gizli Yapılandırma Dosyası görevini çöz.',
    check: (p) => p.completedMissions.includes('M02'),
  },
  {
    achievementId: 'ACH_03',
    name: 'Tehdit Avcısı',
    description: 'En az 5 siber güvenlik görevini başarıyla tamamla.',
    check: (p) => p.completedMissions.length >= 5,
  },
  {
    achievementId: 'ACH_04',
    name: 'Güvenlik Duvarı Kalkanı',
    description: 'M07 Brute-Force Saldırısını Engelleme görevini tamamla.',
    check: (p) => p.completedMissions.includes('M07'),
  },
  {
    achievementId: 'ACH_05',
    name: 'Temel Eğitim Sertifikası',
    description: 'İlk 10 temel görevin tamamını bitir.',
    check: (p) => p.completedMissions.length >= 10,
  },
  {
    achievementId: 'ACH_06',
    name: 'Boru Hattı Ustası',
    description: 'M11 Log Havuzunda Saldırgan Avı görevini çöz.',
    check: (p) => p.completedMissions.includes('M11'),
  },
  {
    achievementId: 'ACH_07',
    name: 'Adli Zaman Çizelgesi Uzmanı',
    description: 'M15 Adli Zaman Çizelgesi Analizini tamamla.',
    check: (p) => p.completedMissions.includes('M15'),
  },
  {
    achievementId: 'ACH_08',
    name: 'Kill-Chain Kırıcı',
    description: 'M20 Tam Kill-Chain Operasyonunu tamamla.',
    check: (p) => p.completedMissions.includes('M20'),
  },
];

export function computeLevel(experience: number): number {
  let calculated = 1;
  const levels = Object.keys(LEVEL_THRESHOLDS)
    .map(Number)
    .sort((a, b) => a - b);
  for (const lvl of levels) {
    if (experience >= LEVEL_THRESHOLDS[lvl]) {
      calculated = lvl;
    }
  }
  return calculated;
}

export function getRankTitle(level: number): string {
  return LEVEL_TITLES[level] ?? 'Baş Analist';
}

export function getXpToNextLevel(level: number, experience: number): number {
  const maxLevel = Math.max(...Object.keys(LEVEL_THRESHOLDS).map(Number));
  if (level >= maxLevel) return 0;
  return Math.max(0, (LEVEL_THRESHOLDS[level + 1] ?? experience) - experience);
}

export function evaluateAchievements(
  player: PlayerSnapshot
): AchievementDefinition[] {
  const already = new Set(player.achievements);
  return ACHIEVEMENTS.filter(
    (ach) => !already.has(ach.name) && ach.check(player)
  );
}
