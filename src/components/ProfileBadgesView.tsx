import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Cpu,
  Crown,
  Download,
  FileSearch,
  Flame,
  Lock,
  Radar,
  RotateCcw,
  Shield,
  Target,
  Terminal,
  Zap,
} from 'lucide-react';
import { BADGE_DEFINITIONS } from '../data/badges';
import { MISSIONS } from '../data/missions';
import { getCategoryProgress, getRankForXp } from '../lib/gameLogic';
import type { BadgeDefinition, OperatorProfile } from '../types/simulator';

interface ProfileBadgesViewProps {
  profile: OperatorProfile;
  onResetProgress: () => void;
}

function BadgeIcon({ name, unlocked }: { name: BadgeDefinition['iconName']; unlocked: boolean }) {
  const cls = `h-5 w-5 ${unlocked ? 'text-sky-400' : 'text-slate-600'}`;
  switch (name) {
    case 'shield':
      return <Shield className={cls} aria-hidden="true" />;
    case 'terminal':
      return <Terminal className={cls} aria-hidden="true" />;
    case 'target':
      return <Target className={cls} aria-hidden="true" />;
    case 'award':
      return <Award className={cls} aria-hidden="true" />;
    case 'cpu':
      return <Cpu className={cls} aria-hidden="true" />;
    case 'lock':
      return <Lock className={cls} aria-hidden="true" />;
    case 'radar':
      return <Radar className={cls} aria-hidden="true" />;
    case 'zap':
      return <Zap className={cls} aria-hidden="true" />;
    case 'file-search':
      return <FileSearch className={cls} aria-hidden="true" />;
    case 'crown':
      return <Crown className={cls} aria-hidden="true" />;
    case 'flame':
      return <Flame className={cls} aria-hidden="true" />;
    case 'check-circle':
      return <CheckCircle2 className={cls} aria-hidden="true" />;
  }
}

export function ProfileBadgesView({ profile, onResetProgress }: ProfileBadgesViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const rankInfo = getRankForXp(profile.xp);
  const categoryStats = getCategoryProgress(profile, MISSIONS);
  const completedCount = Object.keys(profile.completedMissions).length;
  const unlockedCount = Object.keys(profile.unlockedBadges).length;

  const avgScore =
    completedCount > 0
      ? Math.round(
          Object.values(profile.completedMissions).reduce((sum, r) => sum + r.score, 0) /
            completedCount
        )
      : 0;

  const handleExportProfile = () => {
    const payload = JSON.stringify(profile, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cyber_simulator_132_${profile.username}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <div className="space-y-8">
      {/* Operator Dossier Header */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">
              Operatör Profili · Kayıt: {formatDate(profile.createdAt)}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-50 font-mono">
              {profile.username}
            </h1>
            <p className="mt-1 text-sm text-sky-400 font-medium">
              Seviye {rankInfo.current.level} · {rankInfo.current.title}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportProfile}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0B111E] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-sky-500/60 hover:text-sky-300 transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Profili Dışa Aktar
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-400 hover:border-red-500/40 hover:text-red-300 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                İlerlemeyi Sıfırla
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-950/30 px-3 py-1.5">
                <span className="text-xs text-red-200">Emin misin?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="rounded bg-red-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-400"
                >
                  Evet, Sıfırla
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-xs text-slate-300 hover:text-white px-1.5"
                >
                  Vazgeç
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Rank Progress Bar */}
        <div className="space-y-2 pt-2 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">
              {rankInfo.next
                ? `Sonraki Rütbe: ${rankInfo.next.title} (${rankInfo.next.minXp} XP)`
                : 'En yüksek rütbeye ulaştın'}
            </span>
            <span className="font-mono tabular-nums text-sky-400">
              {profile.xp} XP ({rankInfo.progressPercent}%)
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-500 transition-all duration-300"
              style={{ width: `${rankInfo.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="rounded-lg border border-slate-800 bg-[#0B111E] p-3.5">
            <p className="text-xs text-slate-400">Görev Tamamlama</p>
            <p className="mt-1 text-lg font-semibold text-slate-100 tabular-nums">
              {completedCount} / {MISSIONS.length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0B111E] p-3.5">
            <p className="text-xs text-slate-400">Ortalama Doğruluk</p>
            <p className="mt-1 text-lg font-semibold text-emerald-400 tabular-nums">
              %{avgScore}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0B111E] p-3.5">
            <p className="text-xs text-slate-400">Hatasız Operasyon</p>
            <p className="mt-1 text-lg font-semibold text-slate-100 tabular-nums">
              {profile.perfectMissions}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0B111E] p-3.5">
            <p className="text-xs text-slate-400">Terminal Komutu</p>
            <p className="mt-1 text-lg font-semibold text-slate-100 tabular-nums">
              {profile.totalCommandsRun}
            </p>
          </div>
        </div>
      </section>

      {/* Category Mastery Breakdown */}
      <section aria-labelledby="mastery-heading" className="space-y-3">
        <h2 id="mastery-heading" className="text-lg font-semibold text-slate-100">
          Alan Yetkinliği
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {categoryStats.map((cat) => (
            <div
              key={cat.category}
              className="rounded-xl border border-slate-800 bg-[#111827] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-200">{cat.category}</span>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {cat.completed}/{cat.total} (%{cat.percent})
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-500 transition-all duration-300"
                  style={{ width: `${cat.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Badges Showcase */}
      <section aria-labelledby="badges-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 id="badges-heading" className="text-lg font-semibold text-slate-100">
            Rozet Koleksiyonu
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">
            {unlockedCount} / {BADGE_DEFINITIONS.length} rozet açıldı
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlockedAt = profile.unlockedBadges[badge.id];
            const unlocked = Boolean(unlockedAt);
            return (
              <article
                key={badge.id}
                className={`rounded-xl border p-4 transition-colors ${
                  unlocked
                    ? 'border-sky-500/35 bg-[#111827]'
                    : 'border-slate-800/80 bg-[#0D1322] opacity-75'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
                      unlocked
                        ? 'border-sky-500/30 bg-sky-500/10'
                        : 'border-slate-800 bg-[#090D16]'
                    }`}
                  >
                    <BadgeIcon name={badge.iconName} unlocked={unlocked} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3
                        className={`text-sm font-semibold ${
                          unlocked ? 'text-slate-100' : 'text-slate-400'
                        }`}
                      >
                        {badge.name}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{badge.description}</p>
                    <p className="text-[11px] pt-1 text-slate-500">
                      {unlocked ? (
                        <span className="text-emerald-400">
                          Kazanıldı · {formatDate(unlockedAt)}
                        </span>
                      ) : (
                        <span>Koşul: {badge.criteriaText}</span>
                      )}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
