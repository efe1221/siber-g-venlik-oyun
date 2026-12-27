/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Music, PanelRightClose, PanelRightOpen, Volume2, VolumeX } from 'lucide-react';
import { ActiveMissionView, type LevelCompletionSummary } from './components/ActiveMissionView';
import { AuthScreen } from './components/AuthScreen';
import { MissionDirectory } from './components/MissionDirectory';
import { ProfileBadgesView } from './components/ProfileBadgesView';
import { TerminalSidePanel } from './components/TerminalSidePanel';
import { MISSIONS } from './data/missions';
import { cyberAudio } from './lib/audio';
import {
  loginDemoOperator,
  logoutOperator,
  resetOperatorProgress,
  restoreActiveSession,
  saveOperatorProfile,
} from './lib/database';
import {
  applyMissionCompletion,
  calculateMissionScore,
  evaluateUnlockedBadges,
  executeTerminalCommand,
} from './lib/gameLogic';
import type { ActiveTab, Mission, OperatorProfile, TerminalLine } from './types/simulator';

interface MissionSessionState {
  integrity: number;
  mistakes: number;
  commandsUsed: number;
  completedObjectiveIds: string[];
  completionSummary: LevelCompletionSummary | null;
}

const DEFAULT_SESSION: MissionSessionState = {
  integrity: 100,
  mistakes: 0,
  commandsUsed: 0,
  completedObjectiveIds: [],
  completionSummary: null,
};

function makeInitialTerminalLines(mission: Mission, username: string): TerminalLine[] {
  const ts = new Date().toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  return [
    {
      id: `init-1-${mission.id}`,
      kind: 'system',
      text: `CYBER SIMULATOR 132 · ${mission.code} (${mission.role}) · Operatör: ${username}`,
      timestamp: ts,
    },
    {
      id: `init-2-${mission.id}`,
      kind: 'warning',
      text: `ALARM: ${mission.threatLabel} -> Hedef: ${mission.targetHost} (${mission.targetIp})`,
      timestamp: ts,
    },
    {
      id: `init-3-${mission.id}`,
      kind: 'output',
      text: `Komut satırından müdahale et: 'nmap', 'ls', 'ps', 'help' veya ipucu için 'hint' yazın. (Tab ile otomatik tamamla)`,
      timestamp: ts,
    },
  ];
}

export default function App() {
  const [profile, setProfile] = useState<OperatorProfile | null>(() => {
    const existing = restoreActiveSession();
    if (existing) return existing;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return loginDemoOperator();
      }
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('missions');
  const [activeMissionId, setActiveMissionId] = useState<number>(() => {
    const existing = restoreActiveSession();
    return existing?.activeMissionId ?? MISSIONS[0].id;
  });
  const [terminalVisible, setTerminalVisible] = useState(true);
  const [mobileTerminalOpen, setMobileTerminalOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);

  const activeMission = useMemo(
    () => MISSIONS.find((m) => m.id === activeMissionId) ?? MISSIONS[0],
    [activeMissionId]
  );

  const [terminalLinesByMission, setTerminalLinesByMission] = useState<
    Record<number, TerminalLine[]>
  >({});

  const [sessionByMission, setSessionByMission] = useState<Record<number, MissionSessionState>>({});

  useEffect(() => {
    document.body.dataset.state = profile ? 'playing' : 'title';
  }, [profile]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab, activeMissionId]);

  useEffect(() => {
    return () => {
      cyberAudio.stopMusic();
    };
  }, []);

  const currentTerminalLines = useMemo(() => {
    if (!profile) return [];
    return (
      terminalLinesByMission[activeMission.id] ??
      makeInitialTerminalLines(activeMission, profile.username)
    );
  }, [terminalLinesByMission, activeMission, profile]);

  const currentSession: MissionSessionState =
    sessionByMission[activeMission.id] ?? DEFAULT_SESSION;

  const handleAuthenticated = useCallback((loggedInProfile: OperatorProfile) => {
    setProfile(loggedInProfile);
    setActiveMissionId(loggedInProfile.activeMissionId || MISSIONS[0].id);
    setActiveTab('missions');
    cyberAudio.playTone('success');
  }, []);

  const handleLogout = useCallback(() => {
    cyberAudio.stopMusic();
    setMusicOn(false);
    logoutOperator();
    setProfile(null);
    setActiveTab('missions');
  }, []);

  const handleSelectMission = useCallback(
    (missionId: number) => {
      setActiveMissionId(missionId);
      setActiveTab('operation');
      setSessionByMission((prev) => ({
        ...prev,
        [missionId]: prev[missionId]?.completionSummary ? { ...DEFAULT_SESSION } : prev[missionId] ?? { ...DEFAULT_SESSION },
      }));
      if (profile) {
        const updated = { ...profile, activeMissionId: missionId };
        setProfile(updated);
        saveOperatorProfile(updated);
      }
      cyberAudio.playTone('command');
    },
    [profile]
  );

  const handleRetryMission = useCallback(() => {
    if (!profile) return;
    setSessionByMission((prev) => ({
      ...prev,
      [activeMission.id]: { ...DEFAULT_SESSION },
    }));
    setTerminalLinesByMission((prev) => ({
      ...prev,
      [activeMission.id]: makeInitialTerminalLines(activeMission, profile.username),
    }));
    cyberAudio.playTone('command');
  }, [profile, activeMission]);

  const handleRunTerminalCommand = useCallback(
    (rawCommand: string) => {
      if (!profile) return;
      const mission = activeMission;
      const prevSession = sessionByMission[mission.id] ?? DEFAULT_SESSION;
      const ts = new Date().toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      const result = executeTerminalCommand(rawCommand, mission, profile.username);

      if (result.launchMissionId) {
        handleSelectMission(result.launchMissionId);
        return;
      }

      const nextIntegrity = Math.max(0, Math.min(100, prevSession.integrity + result.integrityDelta));
      const nextMistakes = prevSession.mistakes + (result.trapTriggered ? 1 : 0);
      const nextCommandsUsed = prevSession.commandsUsed + 1;
      const nextCompletedIds = Array.from(
        new Set([...prevSession.completedObjectiveIds, ...result.matchedObjectiveIds])
      );

      const newlyCompletedObjectiveCount =
        nextCompletedIds.length - prevSession.completedObjectiveIds.length;

      const allObjectivesDone =
        !prevSession.completionSummary &&
        nextIntegrity > 0 &&
        mission.objectives.every((obj) => nextCompletedIds.includes(obj.id));

      const extraSystemLines: Array<{ kind: TerminalLine['kind']; text: string }> = [];

      if (newlyCompletedObjectiveCount > 0) {
        extraSystemLines.push({
          kind: 'success',
          text: `[HEDEF TAMAMLANDI] İlerleme: ${nextCompletedIds.length}/${mission.objectives.length}`,
        });
      }

      if (nextIntegrity <= 0) {
        extraSystemLines.push({
          kind: 'error',
          text: '[SİSTEM İHLALİ] Sistem bütünlüğü %0 seviyesine düştü. Seviyeyi yeniden başlatın.',
        });
      }

      let nextProfile = profile;
      const nextUsedCommands =
        result.canonicalCommand && !profile.terminalCommandsUsed.includes(result.canonicalCommand)
          ? [...profile.terminalCommandsUsed, result.canonicalCommand]
          : profile.terminalCommandsUsed;

      let nextSummary = prevSession.completionSummary;

      if (allObjectivesDone) {
        const draftWithCmd: OperatorProfile = {
          ...profile,
          totalCommandsRun: profile.totalCommandsRun + 1,
          terminalCommandsUsed: nextUsedCommands,
        };
        const runScore = calculateMissionScore({
          baseXp: mission.xpReward,
          integrityRemaining: nextIntegrity,
          mistakes: nextMistakes,
        });
        const completion = applyMissionCompletion(draftWithCmd, mission, {
          integrityRemaining: nextIntegrity,
          mistakes: nextMistakes,
          commandsUsed: nextCommandsUsed,
        });
        nextProfile = completion.updatedProfile;
        nextSummary = {
          score: nextIntegrity,
          xpEarned: runScore.xpEarned,
          xpDelta: completion.xpDelta,
          mistakes: nextMistakes,
          commandsUsed: nextCommandsUsed,
          newlyUnlockedBadges: completion.newlyUnlockedBadges,
        };
        extraSystemLines.push({
          kind: 'success',
          text: `[OPERASYON BAŞARILI] ${mission.code} tamamlandı! (+${runScore.xpEarned} XP · Bütünlük %${nextIntegrity})`,
        });
        cyberAudio.playTone('complete');
      } else {
        const draft: OperatorProfile = {
          ...profile,
          totalCommandsRun: profile.totalCommandsRun + 1,
          terminalCommandsUsed: nextUsedCommands,
        };
        const { updatedBadges } = evaluateUnlockedBadges(draft);
        nextProfile = { ...draft, unlockedBadges: updatedBadges };

        if (result.trapTriggered || result.lines[0]?.kind === 'error') {
          cyberAudio.playTone('error');
        } else if (newlyCompletedObjectiveCount > 0) {
          cyberAudio.playTone('success');
        } else {
          cyberAudio.playTone('command');
        }
      }

      setProfile(nextProfile);
      saveOperatorProfile(nextProfile);

      setSessionByMission((prev) => ({
        ...prev,
        [mission.id]: {
          integrity: nextIntegrity,
          mistakes: nextMistakes,
          commandsUsed: nextCommandsUsed,
          completedObjectiveIds: nextCompletedIds,
          completionSummary: nextSummary,
        },
      }));

      if (result.clearScreen) {
        setTerminalLinesByMission((prev) => ({
          ...prev,
          [mission.id]: makeInitialTerminalLines(mission, profile.username),
        }));
      } else {
        const inputLine: TerminalLine = {
          id: `in-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'input',
          text: `${profile.username}@${mission.code.toLowerCase()}:~$ ${rawCommand.trim()}`,
          timestamp: ts,
        };
        const outputLines: TerminalLine[] = [...result.lines, ...extraSystemLines].map(
          (l, idx) => ({
            id: `out-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            kind: l.kind,
            text: l.text,
            timestamp: ts,
          })
        );

        setTerminalLinesByMission((prev) => {
          const base = prev[mission.id] ?? makeInitialTerminalLines(mission, profile.username);
          return {
            ...prev,
            [mission.id]: [...base, inputLine, ...outputLines],
          };
        });
      }
    },
    [profile, activeMission, sessionByMission, handleSelectMission]
  );

  const handleClearTerminal = useCallback(() => {
    if (!profile) return;
    setTerminalLinesByMission((prev) => ({
      ...prev,
      [activeMission.id]: makeInitialTerminalLines(activeMission, profile.username),
    }));
  }, [profile, activeMission]);

  const handleResetProgress = useCallback(() => {
    if (!profile) return;
    const reset = resetOperatorProgress(profile);
    setProfile(reset);
    setActiveMissionId(MISSIONS[0].id);
    setSessionByMission({});
    setTerminalLinesByMission({});
    cyberAudio.playTone('command');
  }, [profile]);

  const handleToggleMusic = () => {
    const playing = cyberAudio.toggleMusic();
    setMusicOn(playing);
  };

  const handleToggleSfx = () => {
    const enabled = cyberAudio.toggleSfx();
    setSfxOn(enabled);
  };

  if (!profile) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  // On Active Operation tab, the expanded primary CLI Console is embedded on stage;
  // on Missions and Profile tabs, the docked Terminal Side Panel stays ready on the right.
  const showDockedSidebar = activeTab !== 'operation' && terminalVisible;

  return (
    <div className="min-h-screen flex flex-col bg-[#090D16] text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 sm:gap-8 border-b border-slate-800 bg-[#090D16]/95 px-4 sm:px-6 h-14">
        <button
          type="button"
          onClick={() => setActiveTab('missions')}
          className="text-sm sm:text-base font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 hover:text-sky-300 transition-colors"
        >
          CYBER SIMULATOR 132
        </button>

        <nav aria-label="Ana gezinme" className="hidden md:flex items-center gap-7 text-sm font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('missions')}
            aria-current={activeTab === 'missions' ? 'page' : undefined}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'missions'
                ? 'border-sky-400 text-slate-50'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Görevler
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('operation')}
            aria-current={activeTab === 'operation' ? 'page' : undefined}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'operation'
                ? 'border-sky-400 text-slate-50'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Aktif Operasyon
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            aria-current={activeTab === 'profile' ? 'page' : undefined}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'profile'
                ? 'border-sky-400 text-slate-50'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Profil ve Rozetler
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-slate-700 bg-[#111827] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Çıkış Yap
          </button>
        </div>
      </header>

      {/* Non-sticky Mobile Navigation Bar */}
      <nav
        aria-label="Mobil gezinme"
        className="grid grid-cols-3 border-b border-slate-800 bg-[#0B111E] md:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveTab('missions')}
          aria-current={activeTab === 'missions' ? 'page' : undefined}
          className={`min-h-[44px] px-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'missions'
              ? 'border-sky-400 text-slate-50 bg-slate-900/50'
              : 'border-transparent text-slate-400'
          }`}
        >
          Görevler
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('operation')}
          aria-current={activeTab === 'operation' ? 'page' : undefined}
          className={`min-h-[44px] px-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'operation'
              ? 'border-sky-400 text-slate-50 bg-slate-900/50'
              : 'border-transparent text-slate-400'
          }`}
        >
          Operasyon
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          className={`min-h-[44px] px-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'profile'
              ? 'border-sky-400 text-slate-50 bg-slate-900/50'
              : 'border-transparent text-slate-400'
          }`}
        >
          Profil & Rozet
        </button>
      </nav>

      {/* Main Split Workspace + Docked Terminal Side Panel */}
      <div className="flex-1 flex min-h-0">
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Compact Workspace Utility Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/70 bg-[#0B111E] px-4 sm:px-6 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-400 min-w-0">
              <span>Operatör:</span>
              <span className="font-mono font-medium text-slate-200 truncate">
                {profile.username}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-sky-400 tabular-nums shrink-0">{profile.xp} XP</span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline truncate text-slate-400">
                Aktif: {activeMission.code} {activeMission.title}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleMusic}
                aria-pressed={musicOn}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  musicOn
                    ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                    : 'border-slate-800 bg-[#111827] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Music className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{musicOn ? 'Müzik Açık' : 'Müzik Kapalı'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleSfx}
                aria-pressed={sfxOn}
                aria-label={sfxOn ? 'Efekt seslerini kapat' : 'Efekt seslerini aç'}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  sfxOn
                    ? 'border-slate-700 bg-[#111827] text-slate-200'
                    : 'border-slate-800 bg-[#111827] text-slate-500'
                }`}
              >
                {sfxOn ? (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Ses</span>
              </button>

              {activeTab !== 'operation' && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.innerWidth < 1024) {
                      setMobileTerminalOpen((v) => !v);
                    } else {
                      setTerminalVisible((v) => !v);
                    }
                  }}
                  aria-expanded={terminalVisible}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#111827] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-sky-500/50 hover:text-sky-300 transition-colors whitespace-nowrap"
                >
                  {terminalVisible ? (
                    <PanelRightClose className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <PanelRightOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Terminal Paneli</span>
                </button>
              )}
            </div>
          </div>

          {/* Primary Scrollable Viewport */}
          <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
            <div
              className={`mx-auto w-full ${
                activeTab === 'operation' ? 'max-w-[1400px]' : 'max-w-5xl'
              }`}
            >
              {activeTab === 'missions' && (
                <MissionDirectory
                  profile={profile}
                  activeMissionId={activeMission.id}
                  onSelectMission={handleSelectMission}
                />
              )}

              {activeTab === 'operation' && (
                <ActiveMissionView
                  key={activeMission.id}
                  mission={activeMission}
                  username={profile.username}
                  terminalLines={currentTerminalLines}
                  completedObjectiveIds={currentSession.completedObjectiveIds}
                  integrity={currentSession.integrity}
                  mistakes={currentSession.mistakes}
                  completionSummary={currentSession.completionSummary}
                  onRunCommand={handleRunTerminalCommand}
                  onClearTerminal={handleClearTerminal}
                  onBackToMissions={() => setActiveTab('missions')}
                  onSelectMission={handleSelectMission}
                  onRetryMission={handleRetryMission}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileBadgesView profile={profile} onResetProgress={handleResetProgress} />
              )}
            </div>
          </main>
        </div>

        {/* Desktop Docked Terminal Side Panel (shown on Missions & Profile tabs) */}
        {showDockedSidebar && (
          <div className="hidden lg:block lg:w-[390px] xl:w-[430px] shrink-0 h-[calc(100vh-3.5rem)] sticky top-14">
            <TerminalSidePanel
              variant="sidebar"
              mission={activeMission}
              username={profile.username}
              lines={currentTerminalLines}
              completedObjectiveIds={currentSession.completedObjectiveIds}
              onRunCommand={handleRunTerminalCommand}
              onClear={handleClearTerminal}
            />
          </div>
        )}
      </div>

      {/* Mobile / Tablet Slide-over Terminal Drawer */}
      {mobileTerminalOpen && activeTab !== 'operation' && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end bg-black/60"
          role="dialog"
          aria-modal="true"
          aria-label="Terminal Yan Paneli"
        >
          <div className="w-full max-w-md h-full">
            <TerminalSidePanel
              variant="sidebar"
              mission={activeMission}
              username={profile.username}
              lines={currentTerminalLines}
              completedObjectiveIds={currentSession.completedObjectiveIds}
              onRunCommand={handleRunTerminalCommand}
              onClear={handleClearTerminal}
              onCloseMobile={() => setMobileTerminalOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
