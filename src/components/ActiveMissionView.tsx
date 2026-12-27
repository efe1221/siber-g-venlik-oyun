import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  type MissionRuntimeContext,
  type PlayerSnapshot,
  SOC_CONSTANTS,
  type SocMission,
  type TerminalLine,
  type TerminalLineTone,
} from '../types/simulator';
import {
  autocompleteInput,
  buildMissionContext,
  calculateMissionScore,
  runCommand,
  validateMissionStep,
} from '../lib/gameLogic';
import { UtopianBinaryBackground } from './UtopianBinaryBackground';

interface ActiveMissionViewProps {
  player: PlayerSnapshot;
  mission: SocMission;
  onBack: () => void;
  onCommandLogged: () => void;
  onMissionCompleted: (
    mission: SocMission,
    scoreGain: number
  ) => {
    alreadyCompleted: boolean;
    leveledUp: boolean;
    newRank: string;
    newLevel: number;
    unlockedAchievements: Array<{ name: string; description: string }>;
  };
  onPlaySfx: (type: 'command' | 'success' | 'error' | 'complete') => void;
}

const TONE_CLASS: Record<TerminalLineTone, string> = {
  text: 'text-[#F2F9FF]',
  muted: 'text-[#B8D0E6]',
  green: 'text-[#50FFBE]',
  cyan: 'text-[#41E1FF]',
  yellow: 'text-[#FFDB5F]',
  red: 'text-[#FF6987]',
  border: 'text-[#3E6C91]',
};

const QUICK_COMMANDS = ['help', 'ls -a', 'pwd', 'ps', 'netstat', 'status', 'hint', 'clear'];

function createIntroLines(mission: SocMission): TerminalLine[] {
  return [
    {
      id: 1,
      text: `=== ${String(mission.order).padStart(2, '0')}. ${mission.missionName} ===`,
      tone: 'cyan',
    },
    { id: 2, text: `SENARYO: ${mission.description}`, tone: 'text' },
    { id: 3, text: `HEDEF  : ${mission.objective}`, tone: 'yellow' },
    {
      id: 4,
      text: "Yardım için 'help', ipucu için 'hint', otomatik tamamlama için Tab, geri dönmek için ESC.",
      tone: 'muted',
    },
    { id: 5, text: '-'.repeat(86), tone: 'border' },
  ];
}

export function ActiveMissionView({
  player,
  mission,
  onBack,
  onCommandLogged,
  onMissionCompleted,
  onPlaySfx,
}: ActiveMissionViewProps) {
  const contextRef = useRef<MissionRuntimeContext>(
    buildMissionContext(mission, player)
  );
  const lineIdRef = useRef<number>(10);
  const attemptsRef = useRef<number>(0);
  const solvedRef = useRef<boolean>(false);
  const historyRef = useRef<string[]>([]);
  const historyIdxRef = useRef<number>(0);
  const outputRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [lines, setLines] = useState<TerminalLine[]>(() =>
    createIntroLines(mission)
  );
  const [pwd, setPwd] = useState<string>(() => contextRef.current.vfs.pwd);
  const [input, setInput] = useState<string>('');
  const [solved, setSolved] = useState<boolean>(false);

  // Sync latest player snapshot into context for `profile` / `inventory` commands
  useEffect(() => {
    contextRef.current.player = player;
  }, [player]);

  // Reset terminal cleanly if mission changes
  useEffect(() => {
    contextRef.current = buildMissionContext(mission, player);
    lineIdRef.current = 10;
    attemptsRef.current = 0;
    solvedRef.current = false;
    historyRef.current = [];
    historyIdxRef.current = 0;
    setLines(createIntroLines(mission));
    setPwd(contextRef.current.vfs.pwd);
    setInput('');
    setSolved(false);
    inputRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mission.missionId]);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [lines]);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onBack();
      } else if (e.key === 'PageUp' && outputRef.current) {
        outputRef.current.scrollTop -= 240;
      } else if (e.key === 'PageDown' && outputRef.current) {
        outputRef.current.scrollTop += 240;
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [onBack]);

  const appendLines = (text: string, tone: TerminalLineTone) => {
    const split = text.split(/\r?\n/);
    setLines((prev) => {
      const additions: TerminalLine[] = split.map((ln) => ({
        id: lineIdRef.current++,
        text: ln,
        tone,
      }));
      const next = [...prev, ...additions];
      return next.length > SOC_CONSTANTS.MAX_BUFFER_LINES
        ? next.slice(next.length - SOC_CONSTANTS.MAX_BUFFER_LINES)
        : next;
    });
  };

  const executeRawCommand = (rawValue: string) => {
    const cleaned = rawValue.trim();
    setInput('');
    if (!cleaned) return;

    const ctx = contextRef.current;
    attemptsRef.current += 1;
    historyRef.current.push(cleaned);
    historyIdxRef.current = historyRef.current.length;
    onCommandLogged();

    const currentPwd = ctx.vfs.pwd;
    appendLines(`${player.username}@soc:${currentPwd}$ ${cleaned}`, 'green');

    const { cmd, output } = runCommand(cleaned, ctx);
    setPwd(ctx.vfs.pwd);

    if (output === '__CLEAR__') {
      setLines([]);
      onPlaySfx('command');
      return;
    }

    if (output) {
      const isError =
        output.startsWith('Hata:') ||
        output.startsWith('Tanınmayan komut') ||
        output.includes('bulunamadı') ||
        output.includes('Böyle bir');
      appendLines(output, isError ? 'red' : 'text');
      onPlaySfx(isError ? 'error' : 'command');
    }

    if (cmd && !solvedRef.current && validateMissionStep(mission, cmd, output, ctx)) {
      solvedRef.current = true;
      setSolved(true);
      const scoreGain = calculateMissionScore(mission, attemptsRef.current);
      const result = onMissionCompleted(mission, scoreGain);
      onPlaySfx('complete');

      if (!result.alreadyCompleted) {
        appendLines('', 'text');
        appendLines(
          `[GÖREV TAMAMLANDI] +${mission.rewardXp} XP | +${scoreGain} Puan kazandınız!`,
          'green'
        );
        if (mission.rewardItem) {
          appendLines(
            `[ENVANTER] Kazanılan Araç: ${mission.rewardItem}`,
            'cyan'
          );
        }
        if (result.leveledUp) {
          appendLines(
            `[TERFİ] Yeni Rütbeniz: ${result.newRank} (Seviye ${result.newLevel})`,
            'cyan'
          );
        }
        for (const ach of result.unlockedAchievements) {
          appendLines(
            `[ROZET AÇILDI] ${ach.name} — ${ach.description}`,
            'yellow'
          );
        }
      } else {
        appendLines(
          '[TEKRAR TAMAMLANDI] Bu görevi daha önce tamamlamıştınız.',
          'cyan'
        );
      }

      appendLines(
        "Görev listesine dönmek için sağ üstteki butona tıklayın veya ESC'ye basın.",
        'yellow'
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeRawCommand(input);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyRef.current.length === 0) return;
      historyIdxRef.current = Math.max(0, historyIdxRef.current - 1);
      setInput(historyRef.current[historyIdxRef.current] ?? '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyRef.current.length === 0) return;
      historyIdxRef.current = Math.min(
        historyRef.current.length,
        historyIdxRef.current + 1
      );
      setInput(historyRef.current[historyIdxRef.current] ?? '');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const completed = autocompleteInput(input, contextRef.current);
      setInput(completed);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden px-4 py-4 sm:px-5">
      <UtopianBinaryBackground intensity="workspace" />

      <div className="relative z-10 mx-auto flex h-[calc(100vh-32px)] min-h-[580px] w-full max-w-[1200px] flex-col gap-3">
        {/* Top Bar matching TerminalScene top_bar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-lg border border-[#3E6C91] bg-[#0B2642]/92 px-4 py-2.5 shadow-lg">
          <div className="min-w-0">
            <h1 className="truncate text-[17px] font-bold text-[#41E1FF] sm:text-[19px]">
              {String(mission.order).padStart(2, '0')}. {mission.missionName}
              <span className="mx-2 text-[#3E6C91]">|</span>
              <span className="font-semibold text-[#F2F9FF] tabular-nums">
                {player.rank} ({player.experience} XP • {player.score} Puan)
              </span>
            </h1>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-[#3E6C91] bg-[#3E6C91] px-4 text-xs font-semibold tracking-wide text-[#F2F9FF] transition-colors hover:bg-[#4F7EA3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            GÖREV LİSTESİNE DÖN
          </button>
        </header>

        {/* Main Terminal Container matching TerminalScene _term_rect */}
        <main
          className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border-2 border-[#3E6C91] bg-[#030E1E]/95 p-3 shadow-2xl sm:p-4"
          onClick={() => {
            const selection = window.getSelection();
            if (!selection || selection.toString().length === 0) {
              inputRef.current?.focus();
            }
          }}
        >
          {/* Output Buffer */}
          <div
            ref={outputRef}
            data-testid="terminal-output"
            className="min-h-0 flex-1 overflow-y-auto pr-2 font-mono text-[14px] leading-[1.65] sm:text-[15px]"
          >
            {lines.map((line) => (
              <div
                key={line.id}
                className={`whitespace-pre-wrap break-words ${TONE_CLASS[line.tone]}`}
              >
                {line.text || '\u00A0'}
              </div>
            ))}
          </div>

          {/* Subtle Quick Helper Bar */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#1A3550] pt-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_COMMANDS.map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    executeRawCommand(quick);
                    inputRef.current?.focus();
                  }}
                  className="rounded border border-[#2D4B6A] bg-[#0B2642]/75 px-2 py-0.5 font-mono text-[11px] text-[#B8D0E6] transition-colors hover:border-[#41E1FF] hover:text-[#41E1FF]"
                >
                  {quick}
                </button>
              ))}
            </div>

            {solved && (
              <span className="text-xs font-semibold text-[#50FFBE]">
                Görev çözüldü ✓
              </span>
            )}
          </div>

          {/* Prompt Bar matching TerminalScene prompt input */}
          <form
            onSubmit={handleSubmit}
            className="mt-2.5 flex h-10 shrink-0 items-center rounded-md border-l-[3px] border-[#50FFBE] bg-[#0B283C] px-3 font-mono text-[14px] sm:text-[15px]"
          >
            <label
              htmlFor="soc-terminal-input"
              className="mr-2 shrink-0 select-none font-semibold text-[#50FFBE]"
            >
              {player.username}@soc:{pwd}$
            </label>
            <input
              ref={inputRef}
              id="soc-terminal-input"
              type="text"
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="Komut yazın (ör: help, ls, cat welcome.txt)"
              className="w-full min-w-0 bg-transparent font-mono text-[#50FFBE] placeholder-[#3E6C91] outline-none caret-[#50FFBE]"
            />
          </form>
        </main>
      </div>
    </div>
  );
}
