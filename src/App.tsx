/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { MissionDirectory } from './components/MissionDirectory';
import { ActiveMissionView } from './components/ActiveMissionView';
import { ProfileBadgesView } from './components/ProfileBadgesView';
import { SOC_MISSIONS, getMissionById } from './data/missions';
import { cyberAudio, MUSIC_TRACKS } from './lib/audio';
import {
  incrementCommandCount,
  loadActiveSession,
  loginOrRegister,
  logoutSession,
  saveMissionProgress,
  savePlayerSettings,
} from './lib/database';
import {
  type GameScene,
  type PlayerSnapshot,
  type SocMission,
} from './types/simulator';

export default function App() {
  const [scene, setScene] = useState<GameScene>('login');
  const [player, setPlayer] = useState<PlayerSnapshot | null>(null);
  const [activeMissionId, setActiveMissionId] = useState<string>('M01');
  const [loginMessage, setLoginMessage] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [trackIndex, setTrackIndex] = useState<number>(0);

  // Restore existing session or support ?autostart=1 for quick preview
  useEffect(() => {
    const restored = loadActiveSession();
    if (restored) {
      setPlayer(restored);
      setSoundEnabled(restored.settings.soundEnabled);
      setTrackIndex(restored.settings.trackIndex % MUSIC_TRACKS.length);
      setScene('operations');
      return;
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const demo = loginOrRegister('Analyst_01', 'siber132');
      if (demo.ok && demo.player) {
        setPlayer(demo.player);
        setSoundEnabled(demo.player.settings.soundEnabled);
        setTrackIndex(demo.player.settings.trackIndex % MUSIC_TRACKS.length);
        setScene('operations');
      }
    }
  }, []);

  const applyAudioSelection = useCallback(
    (nextEnabled: boolean, nextTrackIdx: number) => {
      const safeIdx = ((nextTrackIdx % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
      const trackId = MUSIC_TRACKS[safeIdx].id;
      if (nextEnabled) {
        cyberAudio.setTrack(trackId, true);
      } else {
        cyberAudio.stopMusic();
      }
    },
    []
  );

  const handleLoginOrRegister = useCallback(
    (username: string, password: string): { ok: boolean; message: string } => {
      const result = loginOrRegister(username, password);
      if (!result.ok || !result.player) {
        return { ok: false, message: result.message };
      }
      setPlayer(result.player);
      const nextSound = result.player.settings.soundEnabled;
      const nextTrack = result.player.settings.trackIndex % MUSIC_TRACKS.length;
      setSoundEnabled(nextSound);
      setTrackIndex(nextTrack);
      applyAudioSelection(nextSound, nextTrack);
      setLoginMessage('');
      setScene('operations');
      return { ok: true, message: result.message };
    },
    [applyAudioSelection]
  );

  const handleLogout = useCallback(() => {
    cyberAudio.stopMusic();
    logoutSession();
    setPlayer(null);
    setLoginMessage('Oturum kapatıldı.');
    setScene('login');
  }, []);

  const handleToggleMute = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      applyAudioSelection(next, trackIndex);
      if (player) {
        const updated = savePlayerSettings(player.playerId, {
          soundEnabled: next,
          trackIndex,
        });
        if (updated) setPlayer(updated);
      }
      return next;
    });
  }, [applyAudioSelection, player, trackIndex]);

  const handleSelectTrack = useCallback(
    (idx: number) => {
      const safeIdx = ((idx % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
      setTrackIndex(safeIdx);
      setSoundEnabled(true);
      applyAudioSelection(true, safeIdx);
      if (player) {
        const updated = savePlayerSettings(player.playerId, {
          soundEnabled: true,
          trackIndex: safeIdx,
        });
        if (updated) setPlayer(updated);
      }
    },
    [applyAudioSelection, player]
  );

  const handleNextTrack = useCallback(() => {
    handleSelectTrack((trackIndex + 1) % MUSIC_TRACKS.length);
  }, [handleSelectTrack, trackIndex]);

  const handleSelectMission = useCallback((missionId: string) => {
    setActiveMissionId(missionId);
    setScene('terminal');
  }, []);

  const handleCommandLogged = useCallback(() => {
    setPlayer((prev) => {
      if (!prev) return prev;
      return incrementCommandCount(prev.playerId) ?? prev;
    });
  }, []);

  const handleMissionCompleted = useCallback(
    (mission: SocMission, scoreGain: number) => {
      if (!player) {
        return {
          alreadyCompleted: true,
          leveledUp: false,
          newRank: '',
          newLevel: 1,
          unlockedAchievements: [],
        };
      }
      const res = saveMissionProgress(
        player.playerId,
        mission.missionId,
        mission.rewardXp,
        scoreGain
      );
      if (res.player) {
        setPlayer(res.player);
      }
      return {
        alreadyCompleted: res.alreadyCompleted,
        leveledUp: res.leveledUp,
        newRank: res.player?.rank ?? player.rank,
        newLevel: res.player?.level ?? player.level,
        unlockedAchievements: res.unlockedAchievements,
      };
    },
    [player]
  );

  const handlePlaySfx = useCallback(
    (type: 'command' | 'success' | 'error' | 'complete') => {
      if (soundEnabled) {
        cyberAudio.playTone(type);
      }
    },
    [soundEnabled]
  );

  const activeMission = getMissionById(activeMissionId) ?? SOC_MISSIONS[0];

  if (scene === 'login' || !player) {
    return (
      <AuthScreen
        initialMessage={loginMessage}
        onLoginOrRegister={handleLoginOrRegister}
      />
    );
  }

  if (scene === 'terminal') {
    return (
      <ActiveMissionView
        player={player}
        mission={activeMission}
        onBack={() => setScene('operations')}
        onCommandLogged={handleCommandLogged}
        onMissionCompleted={handleMissionCompleted}
        onPlaySfx={handlePlaySfx}
      />
    );
  }

  if (scene === 'profile') {
    return (
      <ProfileBadgesView
        player={player}
        onBack={() => setScene('operations')}
      />
    );
  }

  return (
    <MissionDirectory
      player={player}
      missions={SOC_MISSIONS}
      soundEnabled={soundEnabled}
      trackIndex={trackIndex}
      onSelectMission={handleSelectMission}
      onOpenProfile={() => setScene('profile')}
      onLogout={handleLogout}
      onToggleMute={handleToggleMute}
      onSelectTrack={handleSelectTrack}
      onNextTrack={handleNextTrack}
    />
  );
}
