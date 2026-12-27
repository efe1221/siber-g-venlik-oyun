import { useEffect, useState } from 'react';
import { Lock, Award, LogOut, Volume2, VolumeX, Play, CheckCircle2 } from 'lucide-react';
import {
  type PlayerSnapshot,
  SOC_CONSTANTS,
  type SocMission,
} from '../types/simulator';
import { isMissionUnlocked } from '../lib/gameLogic';
import { UtopianBinaryBackground } from './UtopianBinaryBackground';

interface MissionDirectoryProps {
  player: PlayerSnapshot;
  missions: SocMission[];
  soundEnabled: boolean;
  trackIndex: number;
  onSelectMission: (missionId: string) => void;
  onOpenProfile: () => void;
  onLogout: () => void;
  onToggleMute: () => void;
  onSelectTrack: (index: number) => void;
  onNextTrack: () => void;
}

export function MissionDirectory({
  player,
  missions,
  soundEnabled,
  trackIndex,
  onSelectMission,
  onOpenProfile,
  onLogout,
  onToggleMute,
  onSelectTrack,
  onNextTrack,
}: MissionDirectoryProps) {
  const [page, setPage] = useState<number>(() =>
    player.unlockedOrder > SOC_CONSTANTS.MISSIONS_PER_PAGE ? 1 : 0
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        onToggleMute();
      } else if (e.key === 'n' || e.key === 'N') {
        onNextTrack();
      } else if (e.key === 'p' || e.key === 'P') {
        onOpenProfile();
      } else if (e.key === '2' || e.key === 'ArrowRight' || e.key === 'PageDown') {
        setPage(1);
      } else if (e.key === '1' || e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setPage(0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onNextTrack, onOpenProfile, onToggleMute]);

  const start = page * SOC_CONSTANTS.MISSIONS_PER_PAGE;
  const visibleMissions = missions.slice(
    start,
    start + SOC_CONSTANTS.MISSIONS_PER_PAGE
  );

  const xpRatio = Math.min(
    100,
    Math.max(0, (player.experience / SOC_CONSTANTS.MAX_XP_DISPLAY) * 100)
  );

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden px-4 py-5 sm:px-6 lg:px-8">
      <UtopianBinaryBackground intensity="workspace" />

      <div className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-col gap-4">
        {/* Top Analyst Bar — matches OperationsScene header_rect */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#3E6C91] bg-[#0B2642]/94 px-5 py-3 shadow-lg">
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-wide text-[#41E1FF]">
              ANALİST: {player.username}
            </span>
            <span className="text-xs text-[#B8D0E6]">
              RÜTBE: {player.rank}
            </span>
          </div>

          <div className="text-sm font-medium text-[#F2F9FF] tabular-nums">
            XP: <span className="text-[#41E1FF]">{player.experience}</span>
            <span className="mx-3 text-[#3E6C91]">|</span>
            PUAN: <span className="text-[#50FFBE]">{player.score}</span>
            <span className="mx-3 text-[#3E6C91]">|</span>
            TAMAMLANAN:{' '}
            <span className="text-[#FFDB5F]">
              {player.completedMissions.length}/{SOC_CONSTANTS.TOTAL_MISSIONS}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenProfile}
              className="flex h-9 items-center gap-1.5 rounded-md border border-[#41E1FF] bg-[#1A242E] px-4 text-xs font-semibold tracking-wide text-[#41E1FF] transition-colors hover:bg-[#243848]"
            >
              <Award className="h-3.5 w-3.5" />
              PROFİL &amp; ROZET
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="flex h-9 items-center gap-1.5 rounded-md border border-transparent bg-[#55243B] px-4 text-xs font-semibold tracking-wide text-white transition-colors hover:border-white/70 hover:bg-[#943049]"
            >
              <LogOut className="h-3.5 w-3.5" />
              OTURUMU KAPAT
            </button>
          </div>
        </header>

        {/* Sub-toolbar: Title, Page Tabs, Track Buttons */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <h1 className="text-[20px] font-bold tracking-[0.04em] text-[#F2F9FF]">
                OPERASYON MERKEZİ
              </h1>

              <div className="flex items-center gap-2" role="tablist" aria-label="Görev sayfaları">
                <button
                  type="button"
                  role="tab"
                  aria-selected={page === 0}
                  onClick={() => setPage(0)}
                  className={`h-8 rounded-md border px-3.5 text-xs font-semibold tracking-wide transition-colors ${
                    page === 0
                      ? 'border-[#41E1FF] bg-[#113D54] text-[#41E1FF]'
                      : 'border-[#3E6C91] bg-[#0D2238] text-[#B8D0E6] hover:bg-[#153552]'
                  }`}
                >
                  01-10 TEMEL
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={page === 1}
                  onClick={() => setPage(1)}
                  className={`h-8 rounded-md border px-3.5 text-xs font-semibold tracking-wide transition-colors ${
                    page === 1
                      ? 'border-[#FFDB5F] bg-[#113D54] text-[#FFDB5F]'
                      : 'border-[#3E6C91] bg-[#0D2238] text-[#B8D0E6] hover:bg-[#153552]'
                  }`}
                >
                  11-20 ZOR
                </button>
              </div>
            </div>

            {/* 3 Audio Track Buttons matching AudioController.TRACK_LABELS */}
            <div className="flex flex-wrap items-center gap-2">
              {SOC_CONSTANTS.TRACK_LABELS.map((label, idx) => {
                const active = trackIndex === idx;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onSelectTrack(idx)}
                    aria-pressed={active}
                    className={`h-8 rounded-md border px-3 text-[11px] font-semibold tracking-wide transition-colors ${
                      active
                        ? 'border-[#41E1FF] bg-[#22303A] text-[#41E1FF]'
                        : 'border-[#3E6C91] bg-[#0D2238] text-[#B8D0E6] hover:bg-[#153552]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* XP Progress Bar + Mute Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="w-full max-w-[640px]">
              <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#41E1FF] tabular-nums">
                <span>
                  XP İLERLEMESİ&nbsp;&nbsp;{player.experience} /{' '}
                  {SOC_CONSTANTS.MAX_XP_DISPLAY}
                </span>
                <span className="text-[#B8D0E6]">{Math.round(xpRatio)}%</span>
              </div>
              <div className="h-[7px] w-full overflow-hidden rounded-full bg-[#262D36]">
                <div
                  className="h-full rounded-full bg-[#41E1FF] transition-all duration-500"
                  style={{ width: `${xpRatio}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={soundEnabled ? 'Sesi kapat' : 'Sesi aç'}
              className="flex items-center gap-2 rounded-md border border-[#3E6C91]/60 bg-[#0B2642]/80 px-3 py-1.5 text-xs font-medium text-[#B8D0E6] transition-colors hover:border-[#41E1FF] hover:text-[#F2F9FF]"
            >
              <span>{soundEnabled ? 'SES (M):' : 'SESSİZ (M):'}</span>
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full ${
                  soundEnabled
                    ? 'bg-[#50FFBE] text-[#030C1E]'
                    : 'bg-[#FF6987] text-[#030C1E]'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="h-3 w-3" />
                ) : (
                  <VolumeX className="h-3 w-3" />
                )}
              </span>
            </button>
          </div>
        </section>

        {/* 2-Column Mission Card Grid (10 per page) */}
        <main className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visibleMissions.map((mission) => {
            const isCompleted = player.completedMissions.includes(mission.missionId);
            const isUnlocked = isMissionUnlocked(
              mission.order,
              player.unlockedOrder,
              isCompleted
            );
            const isHardTier = mission.order > 10;

            const accentColor = isCompleted
              ? '#50FFBE'
              : isUnlocked
                ? isHardTier
                  ? '#FFDB5F'
                  : '#41E1FF'
                : '#2D4B6A';

            const statusBadge = isCompleted
              ? 'TAMAMLANDI'
              : isUnlocked
                ? 'AÇIK - OYNA'
                : 'KİLİTLİ';

            const cardClasses = isCompleted
              ? 'border-2 border-[#50FFBE] bg-[#0B2642]/93 hover:bg-[#184868]'
              : isUnlocked
                ? isHardTier
                  ? 'border-2 border-[#FFDB5F] bg-[#0B2642]/93 hover:border-[#FFE88F] hover:bg-[#184868]'
                  : 'border-2 border-[#41E1FF] bg-[#0B2642]/93 hover:border-[#69D7FF] hover:bg-[#184868]'
                : 'border border-[#2D4B6A] bg-[#0C203A]/84 opacity-90';

            return (
              <button
                key={mission.missionId}
                type="button"
                disabled={!isUnlocked}
                onClick={() => isUnlocked && onSelectMission(mission.missionId)}
                className={`group relative flex min-h-[108px] w-full items-start gap-3.5 rounded-lg p-3.5 text-left transition-all duration-150 ${cardClasses} ${
                  isUnlocked ? 'hover:-translate-y-0.5 hover:shadow-[0_0_20px_rgba(65,225,255,0.16)]' : ''
                }`}
              >
                {/* Hover left highlight bar matching OperationsScene */}
                {isUnlocked && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2 left-1.5 top-2 w-[4px] rounded-full bg-[#B4EBFF] opacity-0 transition-opacity group-hover:opacity-100"
                  />
                )}

                {/* Order Number Box */}
                <div
                  className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-lg border text-[20px] font-bold tabular-nums"
                  style={{
                    borderColor: accentColor,
                    backgroundColor: isUnlocked ? '#0F3850' : '#12283F',
                    color: isUnlocked
                      ? isHardTier
                        ? '#FFDB5F'
                        : '#41E1FF'
                      : '#8FAAC8',
                  }}
                >
                  {String(mission.order).padStart(2, '0')}
                </div>

                {/* Card Copy */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      className={`truncate text-[16px] font-bold ${
                        isUnlocked ? 'text-[#F2F9FF]' : 'text-[#B8D0E6]'
                      }`}
                    >
                      {mission.missionName}
                    </h2>
                    {isCompleted ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#50FFBE]" />
                    ) : isUnlocked ? (
                      <Play
                        className="h-4 w-4 shrink-0 opacity-75 transition-opacity group-hover:opacity-100"
                        style={{ color: accentColor }}
                      />
                    ) : (
                      <Lock className="h-4 w-4 shrink-0 text-[#8FAAC8]" />
                    )}
                  </div>

                  <p
                    className="mt-0.5 text-xs font-semibold tabular-nums"
                    style={{
                      color: isCompleted
                        ? '#50FFBE'
                        : isUnlocked
                          ? isHardTier
                            ? '#FFDB5F'
                            : '#41E1FF'
                          : '#A1B7CF',
                    }}
                  >
                    {statusBadge}&nbsp;&nbsp;|&nbsp;&nbsp;+{mission.rewardXp}{' '}
                    XP&nbsp;&nbsp;|&nbsp;&nbsp;Zorluk {mission.difficulty}/5
                  </p>

                  <div className="my-2 h-px w-full bg-[#2B455D]" />

                  <p className="line-clamp-1 text-xs text-[#B8D0E6]">
                    {mission.description}
                  </p>
                </div>
              </button>
            );
          })}
        </main>
      </div>
    </div>
  );
}
