import { BADGE_DEFINITIONS, RANK_TIERS } from '../data/badges';
import { MISSIONS } from '../data/missions';
import type {
  Mission,
  MissionCategory,
  MissionRecord,
  OperatorProfile,
  RankTier,
  TerminalCommandResult,
  TerminalLine,
} from '../types/simulator';

export const CLI_COMMANDS = [
  'help',
  'ls',
  'cat',
  'grep',
  'nmap',
  'scan',
  'ps',
  'netstat',
  'whois',
  'trace',
  'ufw',
  'firewall',
  'block',
  'close-port',
  'kill',
  'isolate',
  'patch',
  'revoke',
  'rotate-key',
  'sinkhole',
  'rate-limit',
  'decrypt',
  'bruteforce',
  'exploit',
  'status',
  'hint',
  'start',
  'clear',
];

export function getRankForXp(xp: number): {
  current: RankTier;
  next: RankTier | null;
  progressPercent: number;
} {
  let current = RANK_TIERS[0];
  let next: RankTier | null = null;

  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (xp >= RANK_TIERS[i].minXp) {
      current = RANK_TIERS[i];
      next = RANK_TIERS[i + 1] ?? null;
    }
  }

  if (!next) {
    return { current, next: null, progressPercent: 100 };
  }

  const span = next.minXp - current.minXp;
  const gained = xp - current.minXp;
  const progressPercent = Math.max(0, Math.min(100, Math.round((gained / span) * 100)));

  return { current, next, progressPercent };
}

export function calculateMissionScore(params: {
  baseXp: number;
  integrityRemaining: number;
  mistakes: number;
}): { score: number; xpEarned: number } {
  const score = Math.max(40, Math.min(100, Math.round(params.integrityRemaining)));
  const xpEarned = Math.round(params.baseXp * (score / 100));
  return { score, xpEarned };
}

export function evaluateUnlockedBadges(
  profile: OperatorProfile,
  missions: Mission[] = MISSIONS,
  nowIso: string = new Date().toISOString()
): { updatedBadges: Record<string, string>; newlyUnlocked: string[] } {
  const completedList = Object.values(profile.completedMissions);
  const completedIds = new Set(completedList.map((r) => r.missionId));
  const completedCount = completedList.length;

  const countByCategory = (category: MissionCategory): number =>
    missions.filter((m) => m.category === category && completedIds.has(m.id)).length;

  const rules: Record<string, boolean> = {
    ilk_mudahale: completedCount >= 1,
    terminal_ciragi: profile.totalCommandsRun >= 5,
    terminal_ustasi: profile.totalCommandsRun >= 20 && profile.terminalCommandsUsed.length >= 6,
    sifir_hata: profile.perfectMissions >= 1,
    kusursuz_seri: profile.perfectMissions >= 5,
    ag_kalkani: countByCategory('Ağ Güvenliği') >= 5,
    iz_surucu: countByCategory('Kayıt Analizi') >= 5,
    kod_muhafizi: countByCategory('Uygulama Güvenliği') >= 5,
    kriz_yoneticisi: countByCategory('Olay Müdahalesi') >= 5,
    yari_yol: completedCount >= 10,
    siber_dedektif: completedCount >= 3 && profile.totalCommandsRun >= 12,
    tam_yetki: completedCount >= missions.length,
  };

  const updatedBadges: Record<string, string> = { ...profile.unlockedBadges };
  const newlyUnlocked: string[] = [];

  for (const badge of BADGE_DEFINITIONS) {
    if (rules[badge.id] && !updatedBadges[badge.id]) {
      updatedBadges[badge.id] = nowIso;
      newlyUnlocked.push(badge.id);
    }
  }

  return { updatedBadges, newlyUnlocked };
}

export function applyMissionCompletion(
  profile: OperatorProfile,
  mission: Mission,
  outcome: {
    integrityRemaining: number;
    mistakes: number;
    commandsUsed: number;
  },
  nowIso: string = new Date().toISOString()
): {
  updatedProfile: OperatorProfile;
  record: MissionRecord;
  xpDelta: number;
  newlyUnlockedBadges: string[];
} {
  const { score, xpEarned } = calculateMissionScore({
    baseXp: mission.xpReward,
    integrityRemaining: outcome.integrityRemaining,
    mistakes: outcome.mistakes,
  });

  const existing = profile.completedMissions[mission.id];
  const previousXp = existing ? existing.xpEarned : 0;
  const bestXp = Math.max(previousXp, xpEarned);
  const xpDelta = Math.max(0, bestXp - previousXp);

  const record: MissionRecord = {
    missionId: mission.id,
    completedAt: nowIso,
    score: existing ? Math.max(existing.score, score) : score,
    xpEarned: bestXp,
    mistakes: existing ? Math.min(existing.mistakes, outcome.mistakes) : outcome.mistakes,
    commandsUsed: existing ? Math.min(existing.commandsUsed, outcome.commandsUsed) : outcome.commandsUsed,
  };

  const updatedCompleted = {
    ...profile.completedMissions,
    [mission.id]: record,
  };

  const perfectMissions = Object.values(updatedCompleted).filter((r) => r.mistakes === 0).length;
  const nextMissionId = Math.min(MISSIONS.length, mission.id + 1);

  const draftProfile: OperatorProfile = {
    ...profile,
    xp: profile.xp + xpDelta,
    completedMissions: updatedCompleted,
    perfectMissions,
    activeMissionId: nextMissionId,
  };

  const { updatedBadges, newlyUnlocked } = evaluateUnlockedBadges(draftProfile, MISSIONS, nowIso);

  return {
    updatedProfile: {
      ...draftProfile,
      unlockedBadges: updatedBadges,
    },
    record,
    xpDelta,
    newlyUnlockedBadges: newlyUnlocked,
  };
}

export function getCategoryProgress(
  profile: OperatorProfile,
  missions: Mission[] = MISSIONS
): Array<{ category: MissionCategory; completed: number; total: number; percent: number }> {
  const categories: MissionCategory[] = [
    'Ağ Güvenliği',
    'Kayıt Analizi',
    'Uygulama Güvenliği',
    'Olay Müdahalesi',
  ];

  return categories.map((category) => {
    const inCategory = missions.filter((m) => m.category === category);
    const completed = inCategory.filter((m) => Boolean(profile.completedMissions[m.id])).length;
    const total = inCategory.length;
    return {
      category,
      completed,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });
}

function normalizeCmd(input: string): string {
  return input.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function autocompleteTerminalInput(rawInput: string, mission: Mission): string {
  const trimmedStart = rawInput.trimStart();
  if (!trimmedStart) return rawInput;

  const endsWithSpace = rawInput.endsWith(' ');
  const parts = trimmedStart.split(/\s+/);

  if (parts.length === 1 && !endsWithSpace) {
    const prefix = parts[0].toLowerCase();
    const match = CLI_COMMANDS.find((c) => c.startsWith(prefix));
    return match ? `${match} ` : rawInput;
  }

  const cmd = parts[0].toLowerCase();
  const lastToken = endsWithSpace ? '' : parts[parts.length - 1].toLowerCase();
  const prefixTokens = endsWithSpace ? parts : parts.slice(0, -1);

  let candidates: string[] = [];
  if (cmd === 'cat' || cmd === 'grep' || cmd === 'decrypt') {
    candidates = Object.keys(mission.files);
  } else if (cmd === 'ufw' && prefixTokens.length === 1) {
    candidates = ['deny'];
  } else if (cmd === 'firewall' && prefixTokens.length === 1) {
    candidates = ['block'];
  } else if (cmd === 'ufw' || cmd === 'firewall' || cmd === 'block' || cmd === 'isolate' || cmd === 'whois' || cmd === 'trace') {
    candidates = [mission.attackerIp, mission.targetIp];
  } else if (cmd === 'nmap') {
    candidates = [mission.targetIp, mission.targetHost];
  } else if (cmd === 'close-port') {
    candidates = mission.ports.map((p) => String(p.port));
  } else if (cmd === 'kill') {
    candidates = mission.processes.map((p) => String(p.pid));
  }

  const found = candidates.find((c) => c.toLowerCase().startsWith(lastToken));
  if (!found) return rawInput;

  return `${prefixTokens.join(' ')} ${found}`;
}

export function executeTerminalCommand(
  rawInput: string,
  mission: Mission,
  username: string
): TerminalCommandResult {
  const normalized = normalizeCmd(rawInput);
  if (!normalized) {
    return { lines: [], matchedObjectiveIds: [], integrityDelta: 0, canonicalCommand: '' };
  }

  const parts = normalized.split(' ');
  const cmd = parts[0];
  const args = parts.slice(1);

  // Check destructive/wrong traps first!
  for (const trap of mission.traps) {
    const hit = trap.matchPatterns.some((pattern) => {
      const p = normalizeCmd(pattern);
      return normalized === p || normalized.startsWith(`${p} `);
    });
    if (hit) {
      return {
        canonicalCommand: cmd,
        matchedObjectiveIds: [],
        integrityDelta: -trap.damage,
        trapTriggered: true,
        lines: [
          { kind: 'error', text: `[KRİTİK HATA] ${trap.reason}` },
        ],
      };
    }
  }

  // Match real CLI objectives
  const matchedObjectiveIds = mission.objectives
    .filter((obj) =>
      obj.acceptedCommands.some((pattern) => {
        const p = normalizeCmd(pattern);
        return normalized === p;
      })
    )
    .map((obj) => obj.id);

  switch (cmd) {
    case 'clear':
      return {
        lines: [],
        matchedObjectiveIds,
        integrityDelta: 0,
        clearScreen: true,
        canonicalCommand: 'clear',
      };

    case 'start': {
      const levelNum = Number(args[0]);
      if (!Number.isInteger(levelNum) || levelNum < 1 || levelNum > MISSIONS.length) {
        return {
          canonicalCommand: 'start',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: `Kullanım: start <1-${MISSIONS.length}> (ör. start 2)` }],
        };
      }
      const next = MISSIONS.find((m) => m.id === levelNum)!;
      return {
        canonicalCommand: 'start',
        matchedObjectiveIds: [],
        integrityDelta: 0,
        launchMissionId: next.id,
        lines: [
          { kind: 'success', text: `Operasyon yükleniyor: ${next.code} — ${next.title}` },
        ],
      };
    }

    case 'help':
      return {
        canonicalCommand: 'help',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          { kind: 'system', text: 'CYBER SIMULATOR 132 — Siber Saldırı & Savunma Komutları:' },
          { kind: 'output', text: '  nmap [ip] / scan       Açık ve zafiyetli portları tara' },
          { kind: 'output', text: '  ls / cat <dosya>       Kanıt ve log dosyalarını listele / oku' },
          { kind: 'output', text: '  grep <kelime> <dosya>  Log içinde anahtar kelime ara' },
          { kind: 'output', text: '  ps / netstat           Çalışan süreçleri (PID) ve ağ bağlantılarını gör' },
          { kind: 'output', text: '  whois <ip> / trace <ip> Saldırgan istihbaratı ve yönlendirme izi' },
          { kind: 'output', text: '  ufw deny <ip>          Güvenlik duvarında IP/alt ağ engelle (veya block <ip>)' },
          { kind: 'output', text: '  close-port <port>      Zafiyetli servis portunu kapat' },
          { kind: 'output', text: '  kill <pid>             Zararlı çalışan süreci sonlandır' },
          { kind: 'output', text: '  isolate <ip>           Enfekte veya yetkisiz makineyi karantinaya al' },
          { kind: 'output', text: '  revoke <hesap/token>   Ele geçirilen kullanıcı veya anahtarı iptal et' },
          { kind: 'output', text: '  sinkhole <domain>      Zararlı alan adını DNS sinkhole ile kes' },
          { kind: 'output', text: '  rate-limit <yol>       DDoS altındaki uç noktaya oran sınırlama uygula' },
          { kind: 'output', text: '  patch <hedef>          Zafiyet yaması uygula (sqli, xss, dnssec, zeroday...)' },
          { kind: 'output', text: '  decrypt [dosya]        Şifreli/hex yükü veya IOC imzasını çöz' },
          { kind: 'output', text: '  bruteforce / exploit   Red Team yetkili sızma testi çalıştır' },
          { kind: 'output', text: '  hint / status / clear  Sıradaki komut ipucu, durum veya ekran temizle' },
        ],
      };

    case 'whoami':
      return {
        canonicalCommand: 'whoami',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [{ kind: 'output', text: `${username}@${mission.code.toLowerCase()} (${mission.role})` }],
      };

    case 'status':
      return {
        canonicalCommand: 'status',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          { kind: 'system', text: `Aktif Seviye: ${mission.code} — ${mission.title} (${mission.role})` },
          { kind: 'output', text: `Hedef: ${mission.targetHost} (${mission.targetIp})` },
          { kind: 'output', text: `Tehdit: ${mission.threatLabel}` },
          { kind: 'output', text: `Şüpheli Kaynak: ${mission.attackerIp}` },
        ],
      };

    case 'hint':
      return {
        canonicalCommand: 'hint',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          { kind: 'system', text: `${mission.code} Operasyon Komut İpuçları:` },
          ...mission.objectives.map((obj, idx) => ({
            kind: 'warning' as const,
            text: `  ${idx + 1}. [${obj.phase}] ${obj.label}  ->  ${obj.hint}`,
          })),
        ],
      };

    case 'ls': {
      const fileNames = Object.keys(mission.files);
      return {
        canonicalCommand: 'ls',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          { kind: 'system', text: `/var/ops/${mission.code.toLowerCase()}/` },
          { kind: 'output', text: fileNames.join('   ') },
        ],
      };
    }

    case 'cat': {
      const targetFile = args[0];
      if (!targetFile) {
        return {
          canonicalCommand: 'cat',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [
            {
              kind: 'error',
              text: `Kullanım: cat <dosya>. Mevcut dosyalar: ${Object.keys(mission.files).join(', ')}`,
            },
          ],
        };
      }
      const matchedKey = Object.keys(mission.files).find(
        (f) => f.toLowerCase() === targetFile.toLowerCase()
      );
      if (!matchedKey) {
        return {
          canonicalCommand: 'cat',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [
            {
              kind: 'error',
              text: `cat: '${targetFile}' bulunamadı. Mevcut dosyalar: ${Object.keys(mission.files).join(', ')}`,
            },
          ],
        };
      }
      return {
        canonicalCommand: 'cat',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          { kind: 'system', text: `--- ${matchedKey} ---` },
          ...mission.files[matchedKey].split('\n').map((line) => ({
            kind: 'output' as const,
            text: line,
          })),
        ],
      };
    }

    case 'grep': {
      if (args.length < 1) {
        return {
          canonicalCommand: 'grep',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: 'Kullanım: grep <kelime> [dosya]' }],
        };
      }
      const needle = args[0].toLowerCase();
      const targetFile = args[1];
      const filesToSearch = targetFile
        ? Object.entries(mission.files).filter(
            ([k]) => k.toLowerCase() === targetFile.toLowerCase()
          )
        : Object.entries(mission.files);

      if (filesToSearch.length === 0) {
        return {
          canonicalCommand: 'grep',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: `grep: '${targetFile}' bulunamadı.` }],
        };
      }

      const matches: Array<{ kind: TerminalLine['kind']; text: string }> = [];
      for (const [fname, content] of filesToSearch) {
        for (const line of content.split('\n')) {
          if (line.toLowerCase().includes(needle)) {
            matches.push({ kind: 'success', text: `${fname}: ${line}` });
          }
        }
      }

      if (matches.length === 0) {
        return {
          canonicalCommand: 'grep',
          matchedObjectiveIds,
          integrityDelta: 0,
          lines: [{ kind: 'warning', text: `'${args[0]}' için eşleşen satır yok.` }],
        };
      }
      return { canonicalCommand: 'grep', matchedObjectiveIds, integrityDelta: 0, lines: matches };
    }

    case 'scan':
    case 'nmap':
      return {
        canonicalCommand: 'nmap',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          { kind: 'system', text: `Nmap taraması: ${mission.targetHost} (${mission.targetIp})` },
          ...mission.ports.map((p) => ({
            kind: (p.state === 'vulnerable' ? 'warning' : 'output') as TerminalLine['kind'],
            text: `  ${String(p.port).padEnd(6, ' ')} ${p.service.padEnd(14, ' ')} [${p.state.toUpperCase()}]  ${p.banner}`,
          })),
        ],
      };

    case 'ps':
      return {
        canonicalCommand: 'ps',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          { kind: 'system', text: `PID    USER        PROCESS          DETAY` },
          ...mission.processes.map((proc) => ({
            kind: (proc.suspicious ? 'warning' : 'output') as TerminalLine['kind'],
            text: `${String(proc.pid).padEnd(6, ' ')} ${proc.user.padEnd(11, ' ')} ${proc.name.padEnd(16, ' ')} ${proc.detail}${proc.suspicious ? ' [ŞÜPHELİ]' : ''}`,
          })),
        ],
      };

    case 'netstat':
      return {
        canonicalCommand: 'netstat',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          { kind: 'system', text: `Aktif Ağ Soketleri (${mission.targetHost}):` },
          ...mission.ports.map((p) => ({
            kind: (p.state === 'vulnerable' ? 'warning' : 'output') as TerminalLine['kind'],
            text: `  TCP ${mission.targetIp}:${p.port}  STATE=${p.state.toUpperCase()}  (${p.service})`,
          })),
          {
            kind: 'warning',
            text: `  ESTAB ${mission.attackerIp} <-> ${mission.targetIp}  [${mission.threatLabel}]`,
          },
        ],
      };

    case 'whois': {
      const target = args[0] || mission.attackerIp;
      return {
        canonicalCommand: 'whois',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          { kind: 'system', text: `WHOIS Raporu: ${target}` },
          { kind: 'output', text: `  ${mission.whoisInfo}` },
        ],
      };
    }

    case 'trace': {
      const target = args[0] || mission.attackerIp;
      return {
        canonicalCommand: 'trace',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          { kind: 'system', text: `Traceroute -> ${target}` },
          { kind: 'output', text: `  1  10.132.0.1      corp-core-gw     1.1 ms` },
          { kind: 'output', text: `  2  10.132.255.2    edge-firewall    3.4 ms` },
          { kind: 'warning', text: `  3  ${target.padEnd(15, ' ')} hedef-düğüm      27.8 ms` },
        ],
      };
    }

    case 'ufw':
    case 'firewall':
    case 'block': {
      const target =
        cmd === 'block'
          ? args[0]
          : args[0] === 'deny' || args[0] === 'block'
            ? args[1]
            : args[0];

      if (!target) {
        return {
          canonicalCommand: 'ufw',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: 'Kullanım: ufw deny <ip_veya_port> veya block <ip>' }],
        };
      }

      if (matchedObjectiveIds.length > 0) {
        return {
          canonicalCommand: 'ufw',
          matchedObjectiveIds,
          integrityDelta: 0,
          lines: [
            { kind: 'success', text: `[UFW] Kural aktif: DENY IN/OUT ${target}` },
            { kind: 'success', text: 'Saldırı trafiği kenar güvenlik duvarında kesildi.' },
          ],
        };
      }

      return {
        canonicalCommand: 'ufw',
        matchedObjectiveIds: [],
        integrityDelta: 0,
        lines: [
          {
            kind: 'warning',
            text: `[UFW] ${target} için kural eklendi ancak aktif tehdit kaynağı henüz engellenmedi. Logları kontrol et.`,
          },
        ],
      };
    }

    case 'close-port': {
      const portStr = args[0];
      if (!portStr || Number.isNaN(Number(portStr))) {
        return {
          canonicalCommand: 'close-port',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: 'Kullanım: close-port <port_numarası> (ör. close-port 23)' }],
        };
      }
      if (matchedObjectiveIds.length > 0) {
        return {
          canonicalCommand: 'close-port',
          matchedObjectiveIds,
          integrityDelta: 0,
          lines: [
            { kind: 'success', text: `[PORT KAPATILDI] TCP/${portStr} servisi durduruldu ve girişe kapatıldı.` },
          ],
        };
      }
      return {
        canonicalCommand: 'close-port',
        matchedObjectiveIds: [],
        integrityDelta: 0,
        lines: [
          { kind: 'warning', text: `TCP/${portStr} bu görevde kapatılması gereken zafiyetli port değil.` },
        ],
      };
    }

    case 'kill': {
      const pid = Number(args[0]);
      if (!Number.isInteger(pid)) {
        return {
          canonicalCommand: 'kill',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: 'Kullanım: kill <PID> (PID görmek için `ps` yazın)' }],
        };
      }
      const proc = mission.processes.find((p) => p.pid === pid);
      if (!proc) {
        return {
          canonicalCommand: 'kill',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: `kill: PID ${pid} bulunamadı. Aktif süreçler için 'ps' yazın.` }],
        };
      }
      return {
        canonicalCommand: 'kill',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          {
            kind: matchedObjectiveIds.length > 0 ? 'success' : 'warning',
            text: `[SIGKILL] PID ${pid} (${proc.name}) başarıyla sonlandırıldı.`,
          },
        ],
      };
    }

    case 'isolate': {
      const target = args[0];
      if (!target) {
        return {
          canonicalCommand: 'isolate',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: 'Kullanım: isolate <ip_adresi>' }],
        };
      }
      return {
        canonicalCommand: 'isolate',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          {
            kind: matchedObjectiveIds.length > 0 ? 'success' : 'warning',
            text:
              matchedObjectiveIds.length > 0
                ? `[KARANTİNA] ${target} düğümü VLAN-ISOLATED ağına ayrıldı; yatay yayılım durduruldu.`
                : `[UYARI] ${target} izole edildi ancak asıl tehdit kaynağı bu IP değil.`,
          },
        ],
      };
    }

    case 'revoke':
    case 'rotate-key': {
      const target = args[0];
      if (!target) {
        return {
          canonicalCommand: 'revoke',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: 'Kullanım: revoke <kullanıcı_veya_anahtar>' }],
        };
      }
      return {
        canonicalCommand: 'revoke',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          {
            kind: matchedObjectiveIds.length > 0 ? 'success' : 'warning',
            text:
              matchedObjectiveIds.length > 0
                ? `[YETKİ İPTAL] '${target}' oturumları ve kimlik anahtarları geçersiz kılındı.`
                : `[BİLGİ] '${target}' için iptal isteği işlendi ancak hedef kimlik bu değil.`,
          },
        ],
      };
    }

    case 'sinkhole': {
      const domain = args[0];
      if (!domain) {
        return {
          canonicalCommand: 'sinkhole',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: 'Kullanım: sinkhole <zararlı_alan_adı>' }],
        };
      }
      return {
        canonicalCommand: 'sinkhole',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          {
            kind: matchedObjectiveIds.length > 0 ? 'success' : 'warning',
            text:
              matchedObjectiveIds.length > 0
                ? `[DNS SINKHOLE] ${domain} -> 0.0.0.0 yönlendirildi. Veri çıkışı kesildi.`
                : `[DNS] ${domain} kaydedildi ancak görevdeki zararlı alan adı farklı.`,
          },
        ],
      };
    }

    case 'rate-limit': {
      const route = args[0];
      if (!route) {
        return {
          canonicalCommand: 'rate-limit',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: 'Kullanım: rate-limit <uç_nokta> (ör. rate-limit /api/search)' }],
        };
      }
      return {
        canonicalCommand: 'rate-limit',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          {
            kind: matchedObjectiveIds.length > 0 ? 'success' : 'warning',
            text:
              matchedObjectiveIds.length > 0
                ? `[WAF/LB] ${route} için 30 req/dk oran sınırlaması etkinleştirildi. CPU %18 seviyesine indi.`
                : `[WAF/LB] ${route} sınırlandı ancak DDoS altındaki uç nokta bu değil.`,
          },
        ],
      };
    }

    case 'patch':
    case 'chmod-suid': {
      const target = args[0];
      if (!target) {
        return {
          canonicalCommand: 'patch',
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: 'Kullanım: patch <bileşen> (ör. patch sqli, patch dnssec, patch zeroday)' }],
        };
      }
      return {
        canonicalCommand: 'patch',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          {
            kind: matchedObjectiveIds.length > 0 ? 'success' : 'warning',
            text:
              matchedObjectiveIds.length > 0
                ? `[YAMA UYGULANDI] '${target}' sertleştirme paketi başarıyla kuruldu ve doğrulandı.`
                : `[YAMA] '${target}' için eşleşen zafiyet bulunamadı. Doğru hedef için 'hint' yazın.`,
          },
        ],
      };
    }

    case 'decrypt': {
      return {
        canonicalCommand: 'decrypt',
        matchedObjectiveIds,
        integrityDelta: 0,
        lines: [
          { kind: 'system', text: 'Kripto/Hex çözümleme motoru çalıştırıldı...' },
          {
            kind: 'success',
            text:
              mission.decryptedMessage ??
              `Analiz tamamlandı: ${mission.targetHost} üzerinde çözümlenecek ek veri bulunmadı.`,
          },
        ],
      };
    }

    case 'bruteforce':
    case 'exploit': {
      const target = args[0];
      if (!target) {
        return {
          canonicalCommand: cmd,
          matchedObjectiveIds: [],
          integrityDelta: 0,
          lines: [{ kind: 'error', text: `Kullanım: ${cmd} <hedef> (ör. bruteforce staging_user, exploit suid, exploit jwt)` }],
        };
      }
      if (matchedObjectiveIds.length > 0) {
        return {
          canonicalCommand: cmd,
          matchedObjectiveIds,
          integrityDelta: 0,
          lines: [
            { kind: 'system', text: `[RED TEAM] Yetkili ${cmd} modülü çalıştırılıyor -> ${target}...` },
            { kind: 'success', text: `[BAŞARILI] Zafiyet kanıtlandı (PoC doğrulandı): '${target}' üzerinde yetkisiz erişim yolu tespit edildi.` },
          ],
        };
      }
      return {
        canonicalCommand: cmd,
        matchedObjectiveIds: [],
        integrityDelta: 0,
        lines: [
          { kind: 'warning', text: `[RED TEAM] '${target}' üzerinde sömürülebilir bir vektör bulunamadı.` },
        ],
      };
    }

    default:
      return {
        canonicalCommand: cmd,
        matchedObjectiveIds: [],
        integrityDelta: 0,
        lines: [
          {
            kind: 'error',
            text: `Bilinmeyen komut: '${cmd}'. Komut listesi için 'help', seviye ipucu için 'hint' yazın.`,
          },
        ],
      };
  }
}
