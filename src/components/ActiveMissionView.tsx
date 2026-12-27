import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { BADGE_DEFINITIONS } from '../data/badges';
import { MISSIONS } from '../data/missions';
import type { Mission, TerminalLine } from '../types/simulator';
import { NetworkTopologyCard } from './NetworkTopologyCard';
import { TerminalSidePanel } from './TerminalSidePanel';

export interface LevelCompletionSummary {
  score: number;
  xpEarned: number;
  xpDelta: number;
  mistakes: number;
  commandsUsed: number;
  newlyUnlockedBadges: string[];
}

interface ActiveMissionViewProps {
  mission: Mission;
  username: string;
  terminalLines: TerminalLine[];
  completedObjectiveIds: string[];
  integrity: number;
  mistakes: number;
  completionSummary: LevelCompletionSummary | null;
  onRunCommand: (command: string) => void;
  onClearTerminal: () => void;
  onBackToMissions: () => void;
  onSelectMission: (missionId: number) => void;
  onRetryMission: () => void;
}

export function ActiveMissionView({
  mission,
  username,
  terminalLines,
  completedObjectiveIds,
  integrity,
  mistakes,
  completionSummary,
  onRunCommand,
  onClearTerminal,
  onBackToMissions,
  onSelectMission,
  onRetryMission,
}: ActiveMissionViewProps) {
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});
  const [showCheatsheet, setShowCheatsheet] = useState(false);

  const isFailed = integrity <= 0 && !completionSummary;
  const isCompleted = Boolean(completionSummary);
  const completedCount = mission.objectives.filter((o) =>
    completedObjectiveIds.includes(o.id)
  ).length;

  const integrityState =
    integrity >= 80
      ? { label: 'Nominal', tone: 'text-emerald-400', bar: 'bg-emerald-500' }
      : integrity >= 45
        ? { label: 'Uyarı', tone: 'text-amber-400', bar: 'bg-amber-500' }
        : { label: 'Kritik', tone: 'text-red-400', bar: 'bg-red-500' };

  const nextMission = MISSIONS.find((m) => m.id === mission.id + 1);

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToMissions}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Tüm Seviyeler
          </button>
          <span className="text-xs text-slate-400 truncate">
            {mission.chapterTitle} / <span className="font-mono text-slate-200">{mission.code}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowCheatsheet((v) => !v)}
            aria-expanded={showCheatsheet}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-sky-500/50 hover:text-sky-300 transition-colors whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Komut Rehberi</span>
          </button>
          <button
            type="button"
            onClick={onRetryMission}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-slate-100 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sıfırla</span>
          </button>
        </div>
      </div>

      {/* Collapsible CLI Command Reference Drawer */}
      {showCheatsheet && (
        <section
          aria-label="Komut Rehberi"
          className="rounded-xl border border-slate-800 bg-[#111827] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono"
        >
          <div>
            <p className="font-sans font-semibold text-slate-200 mb-1">Keşif ve Analiz</p>
            <p className="text-slate-400">nmap [ip] · ls · cat &lt;dosya&gt;</p>
            <p className="text-slate-400">grep &lt;kelime&gt; &lt;dosya&gt; · ps · netstat</p>
          </div>
          <div>
            <p className="font-sans font-semibold text-slate-200 mb-1">Ağ Savunması</p>
            <p className="text-slate-400">ufw deny &lt;ip&gt; · close-port &lt;port&gt;</p>
            <p className="text-slate-400">isolate &lt;ip&gt; · sinkhole &lt;domain&gt;</p>
          </div>
          <div>
            <p className="font-sans font-semibold text-slate-200 mb-1">Sistem & Yama</p>
            <p className="text-slate-400">kill &lt;pid&gt; · revoke &lt;hesap/key&gt;</p>
            <p className="text-slate-400">patch &lt;hedef&gt; · rate-limit &lt;yol&gt;</p>
          </div>
          <div>
            <p className="font-sans font-semibold text-slate-200 mb-1">Sızma Testi & Kripto</p>
            <p className="text-slate-400">bruteforce &lt;kullanıcı&gt; · exploit &lt;hedef&gt;</p>
            <p className="text-slate-400">decrypt [dosya] · whois / trace &lt;ip&gt;</p>
          </div>
        </section>
      )}

      {/* Main Two-Column Cyber CLI Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Mission Brief, Integrity, Live Network Topology & CLI Objective Chain */}
        <div className="lg:col-span-5 space-y-4">
          {/* Brief & Integrity */}
          <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                <span className="font-mono text-sky-400">{mission.code}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    mission.role === 'Sızma Testi (Red Team)'
                      ? 'text-amber-400 font-medium'
                      : 'text-sky-300 font-medium'
                  }
                >
                  {mission.role}
                </span>
                <span aria-hidden="true">·</span>
                <span>{mission.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">+{mission.xpReward} XP</span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-50 tracking-tight">
                {String(mission.id).padStart(2, '0')}. {mission.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {mission.briefing}
              </p>
            </div>

            {/* Integrity Meter */}
            <div className="rounded-lg border border-slate-800 bg-[#0B111E] p-3">
              <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                <span className="text-slate-400 whitespace-nowrap">Sistem Bütünlüğü</span>
                <span className={`font-semibold tabular-nums whitespace-nowrap ${integrityState.tone}`}>
                  %{integrity} · {integrityState.label}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${integrityState.bar}`}
                  style={{ width: `${Math.max(0, integrity)}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                Hedefler: {completedCount}/{mission.objectives.length} · Kritik Hata: {mistakes}
              </p>
            </div>

            {/* Live Network Topology */}
            <NetworkTopologyCard
              mission={mission}
              completedCount={completedCount}
              totalCount={mission.objectives.length}
              isCompleted={isCompleted}
              isFailed={isFailed}
            />
          </section>

          {/* Completion / Failure Status Banner OR CLI Objectives Checklist */}
          {isFailed ? (
            <section
              aria-label="Görev Başarısız"
              className="rounded-xl border border-red-500/40 bg-[#111827] p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-6 w-6 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-bold text-red-300">
                    Sistem Bütünlüğü Çöktü — Operasyon Başarısız
                  </h2>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    Yanlış kritik servislere yapılan müdahaleler üretim altyapısını devre dışı
                    bıraktı. Seviyeyi yeniden başlatıp kayıtları inceleyerek tekrar dene.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onRetryMission}
                className="w-full rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-400 transition-colors"
              >
                Seviyeyi Yeniden Başlat
              </button>
            </section>
          ) : completionSummary ? (
            <section
              aria-label="Görev Tamamlandı Özeti"
              className="rounded-xl border border-emerald-500/40 bg-[#111827] p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shrink-0">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-50">
                    Operasyon Başarıyla Tamamlandı
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Tüm komut satırı hedefleri doğrulandı ve ilerleme kaydedildi.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-slate-800 bg-[#0B111E] p-3">
                  <p className="text-[11px] text-slate-400">Bütünlük</p>
                  <p className="mt-0.5 text-base font-bold text-emerald-400 tabular-nums">
                    %{completionSummary.score}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0B111E] p-3">
                  <p className="text-[11px] text-slate-400">Kazanılan</p>
                  <p className="mt-0.5 text-base font-bold text-sky-400 tabular-nums">
                    +{completionSummary.xpEarned} XP
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0B111E] p-3">
                  <p className="text-[11px] text-slate-400">Hata</p>
                  <p className="mt-0.5 text-base font-bold text-slate-100 tabular-nums">
                    {completionSummary.mistakes}
                  </p>
                </div>
              </div>

              {completionSummary.newlyUnlockedBadges.length > 0 && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    Yeni Rozet Açıldı
                  </div>
                  <p className="text-xs text-slate-200">
                    {completionSummary.newlyUnlockedBadges
                      .map((id) => BADGE_DEFINITIONS.find((b) => b.id === id)?.name ?? id)
                      .join(', ')}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2.5 pt-1">
                {nextMission && (
                  <button
                    type="button"
                    onClick={() => onSelectMission(nextMission.id)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap"
                  >
                    <span>Sonraki Seviye: {nextMission.code}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onBackToMissions}
                  className="rounded-lg border border-slate-700 bg-[#0B111E] px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-slate-600 transition-colors whitespace-nowrap"
                >
                  Seviye Listesi
                </button>
              </div>
            </section>
          ) : null}

          {/* Active CLI Objectives List */}
          <section
            aria-label="Komut Satırı Operasyon Hedefleri"
            className="rounded-xl border border-slate-800 bg-[#111827] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">
                Komut Satırı Görev Zinciri
              </h2>
              <span className="font-mono text-xs text-sky-400 tabular-nums">
                {completedCount}/{mission.objectives.length}
              </span>
            </div>

            <ol className="space-y-2.5">
              {mission.objectives.map((obj, idx) => {
                const done = completedObjectiveIds.includes(obj.id);
                const hintOpen = Boolean(revealedHints[obj.id]);
                return (
                  <li
                    key={obj.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      done
                        ? 'border-emerald-500/30 bg-emerald-950/15'
                        : 'border-slate-800 bg-[#0B111E]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {done ? (
                          <CheckCircle2
                            className="h-4 w-4 mt-0.5 text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="h-4 w-4 mt-0.5 text-slate-600 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[11px] font-mono text-slate-500">
                            {idx + 1}. {obj.phase}
                          </p>
                          <p
                            className={`text-xs leading-snug ${
                              done ? 'text-emerald-200 line-through decoration-emerald-500/50' : 'text-slate-200'
                            }`}
                          >
                            {obj.label}
                          </p>
                        </div>
                      </div>

                      {!done && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedHints((prev) => ({
                              ...prev,
                              [obj.id]: !prev[obj.id],
                            }))
                          }
                          aria-label={`${idx + 1}. hedef komut ipucunu ${hintOpen ? 'gizle' : 'göster'}`}
                          className="inline-flex items-center gap-1 rounded border border-slate-800 px-2 py-1 text-[11px] text-slate-400 hover:border-sky-500/50 hover:text-sky-300 shrink-0 whitespace-nowrap"
                        >
                          {hintOpen ? (
                            <EyeOff className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Eye className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>İpucu</span>
                        </button>
                      )}
                    </div>

                    {hintOpen && !done && (
                      <div className="mt-2 rounded bg-[#090D16] border border-slate-800/80 px-2.5 py-1.5 font-mono text-[11px] text-amber-300">
                        Örnek komut: {obj.hint}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        {/* Right Column: Primary Interactive Command-Line Console */}
        <div className="lg:col-span-7">
          <TerminalSidePanel
            variant="embedded"
            mission={mission}
            username={username}
            lines={terminalLines}
            completedObjectiveIds={completedObjectiveIds}
            onRunCommand={onRunCommand}
            onClear={onClearTerminal}
            disabled={isFailed}
          />
        </div>
      </div>
    </div>
  );
}
