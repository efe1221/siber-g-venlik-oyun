import React, { useMemo, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Search } from 'lucide-react';
import { BADGE_DEFINITIONS } from '../data/badges';
import { MISSIONS } from '../data/missions';
import { getRankForXp } from '../lib/gameLogic';
import type { Mission, MissionCategory, OperatorProfile } from '../types/simulator';

interface MissionDirectoryProps {
  profile: OperatorProfile;
  activeMissionId: number;
  onSelectMission: (missionId: number) => void;
}

const CATEGORIES: Array<'Tümü' | MissionCategory> = [
  'Tümü',
  'Ağ Güvenliği',
  'Kayıt Analizi',
  'Uygulama Güvenliği',
  'Olay Müdahalesi',
];

export function MissionDirectory({
  profile,
  activeMissionId,
  onSelectMission,
}: MissionDirectoryProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Tümü' | MissionCategory>('Tümü');
  const [searchQuery, setSearchQuery] = useState('');

  const completedCount = Object.keys(profile.completedMissions).length;
  const badgeCount = Object.keys(profile.unlockedBadges).length;
  const rankInfo = getRankForXp(profile.xp);

  const filteredMissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MISSIONS.filter((m) => {
      if (selectedCategory !== 'Tümü' && m.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.briefing.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const chapters = useMemo(() => {
    const map = new Map<number, { title: string; missions: Mission[] }>();
    for (const m of filteredMissions) {
      const existing = map.get(m.chapter);
      if (existing) {
        existing.missions.push(m);
      } else {
        map.set(m.chapter, { title: m.chapterTitle, missions: [m] });
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filteredMissions]);

  const difficultyTone = (difficulty: Mission['difficulty']) => {
    switch (difficulty) {
      case 'Başlangıç':
        return 'text-emerald-400';
      case 'Orta':
        return 'text-sky-400';
      case 'İleri':
        return 'text-amber-400';
      case 'Kritik':
        return 'text-red-400';
    }
  };

  return (
    <div className="space-y-8">
      {/* Summary Stats Strip */}
      <section aria-label="Operatör özeti" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <p className="text-xs text-slate-400">Tamamlanan Görev</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-50 tabular-nums">
            {completedCount} <span className="text-sm font-normal text-slate-500">/ {MISSIONS.length}</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <p className="text-xs text-slate-400">Toplam Deneyim</p>
          <p className="mt-1.5 text-2xl font-semibold text-sky-400 tabular-nums">
            {profile.xp} <span className="text-sm font-normal text-slate-500">XP</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <p className="text-xs text-slate-400">Mevcut Rütbe</p>
          <p className="mt-1.5 text-base font-semibold text-slate-100 truncate">
            {rankInfo.current.title}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <p className="text-xs text-slate-400">Açılan Rozet</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-50 tabular-nums">
            {badgeCount}{' '}
            <span className="text-sm font-normal text-slate-500">/ {BADGE_DEFINITIONS.length}</span>
          </p>
        </div>
      </section>

      {/* Filters & Search Toolbar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div
          role="tablist"
          aria-label="Görev kategorisi filtresi"
          className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#0B111E] p-1 border border-slate-800"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <label htmlFor="mission-search" className="sr-only">
            Görev ara
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            id="mission-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Görev kodu veya başlık ara..."
            className="w-full rounded-lg border border-slate-800 bg-[#0B111E] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>
      </section>

      {/* Mission Chapters */}
      {chapters.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-10 text-center">
          <p className="text-base font-medium text-slate-200">
            Arama kriterine uygun görev bulunamadı.
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Farklı bir kategori seçebilir veya arama metnini temizleyebilirsin.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Tümü');
              setSearchQuery('');
            }}
            className="mt-4 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:border-sky-500/60 hover:text-sky-300 transition-colors"
          >
            Filtreleri Sıfırla
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {chapters.map(([chapterNum, group]) => (
            <section key={chapterNum} aria-labelledby={`chapter-heading-${chapterNum}`}>
              <div className="flex items-baseline justify-between mb-3">
                <h2
                  id={`chapter-heading-${chapterNum}`}
                  className="text-lg font-semibold text-slate-100"
                >
                  {group.title}
                </h2>
                <span className="text-xs text-slate-400 tabular-nums">
                  {group.missions.filter((m) => Boolean(profile.completedMissions[m.id])).length} /{' '}
                  {group.missions.length} tamamlandı
                </span>
              </div>

              <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#111827] overflow-hidden">
                {group.missions.map((mission) => {
                  const record = profile.completedMissions[mission.id];
                  const isCurrent = mission.id === activeMissionId;
                  return (
                    <div
                      key={mission.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-slate-800/35 ${
                        isCurrent ? 'bg-sky-950/20' : ''
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono text-xs font-medium text-slate-400 tabular-nums">
                            {String(mission.id).padStart(2, '0')}.
                          </span>
                          <h3 className="text-sm sm:text-base font-semibold text-slate-100">
                            {mission.title}
                          </h3>
                          {record && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Tamamlandı ({record.score}%)
                            </span>
                          )}
                          {!record && isCurrent && (
                            <span className="text-xs font-medium text-sky-400">
                              Aktif Seçili
                            </span>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm text-slate-400 line-clamp-2 max-w-2xl">
                          {mission.briefing}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 pt-0.5">
                          <span className="font-mono text-slate-400">{mission.code}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              mission.role === 'Sızma Testi (Red Team)'
                                ? 'text-amber-400'
                                : 'text-sky-300'
                            }
                          >
                            {mission.role}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{mission.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className={difficultyTone(mission.difficulty)}>
                            {mission.difficulty}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums text-slate-300">
                            {mission.objectives.length} CLI Adımı · +{mission.xpReward} XP
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectMission(mission.id)}
                          aria-label={`${mission.title} görevini aç`}
                          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                            record
                              ? 'border border-slate-700 bg-[#0B111E] text-slate-200 hover:border-sky-500/60 hover:text-sky-300'
                              : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                          }`}
                        >
                          {record ? (
                            <>
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              Tekrar Oyna
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              Görevi Başlat
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
