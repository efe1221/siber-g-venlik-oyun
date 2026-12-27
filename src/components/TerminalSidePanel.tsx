import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  CornerDownLeft,
  Terminal as TerminalIcon,
  Trash2,
  X,
} from 'lucide-react';
import { autocompleteTerminalInput } from '../lib/gameLogic';
import type { Mission, TerminalLine } from '../types/simulator';

interface TerminalSidePanelProps {
  mission: Mission;
  username: string;
  lines: TerminalLine[];
  completedObjectiveIds: string[];
  onRunCommand: (command: string) => void;
  onClear: () => void;
  onCloseMobile?: () => void;
  variant?: 'sidebar' | 'embedded';
  disabled?: boolean;
}

const QUICK_COMMANDS = ['help', 'ls', 'nmap', 'ps', 'hint'];

export function TerminalSidePanel({
  mission,
  username,
  lines,
  completedObjectiveIds,
  onRunCommand,
  onClear,
  onCloseMobile,
  variant = 'sidebar',
  disabled = false,
}: TerminalSidePanelProps) {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const el = logContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [lines.length]);

  const submitCommand = (cmdText: string) => {
    const trimmed = cmdText.trim();
    if (!trimmed || disabled) return;
    setHistory((prev) => [trimmed, ...prev.slice(0, 49)]);
    setHistoryIndex(-1);
    onRunCommand(trimmed);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCommand(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const completed = autocompleteTerminalInput(input, mission);
      setInput(completed);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = Math.min(history.length - 1, historyIndex + 1);
      setHistoryIndex(nextIdx);
      setInput(history[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setInput('');
      } else {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setInput(history[nextIdx]);
      }
    }
  };

  const completedCount = mission.objectives.filter((o) =>
    completedObjectiveIds.includes(o.id)
  ).length;

  const isEmbedded = variant === 'embedded';

  return (
    <section
      aria-label={isEmbedded ? 'Aktif Komut Satırı Konsolu' : 'Canlı Terminal Yan Paneli'}
      className={`flex flex-col bg-[#0B111E] text-slate-200 ${
        isEmbedded
          ? 'h-[560px] lg:h-[calc(100vh-13.5rem)] min-h-[480px] lg:sticky lg:top-4 rounded-xl border border-slate-800 overflow-hidden'
          : 'h-full border-l border-slate-800'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 bg-[#0E1627]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <TerminalIcon className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100 truncate">
              {isEmbedded ? 'Komut Satırı Operasyon Konsolu' : 'Terminal Yan Paneli'}
            </h2>
          </div>
          <p className="mt-0.5 text-xs font-mono text-slate-400 truncate">
            {mission.code} · {mission.targetHost} ({mission.targetIp})
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline font-mono text-[11px] text-slate-400">
            Tab: Tamamla
          </span>
          <button
            type="button"
            onClick={onClear}
            aria-label="Terminal çıktısını temizle"
            title="Ekranı temizle"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-100 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Terminal panelini kapat"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-100 lg:hidden transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Compact objectives strip only in sidebar mode (embedded mode shows full chain on left) */}
      {!isEmbedded && (
        <div className="border-b border-slate-800/90 bg-[#0E1627]/70 px-4 py-3">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-slate-300">Aktif Seviye Hedefleri</span>
            <span className="font-mono tabular-nums text-sky-400">
              {completedCount}/{mission.objectives.length}
            </span>
          </div>
          <ul className="space-y-1.5">
            {mission.objectives.map((obj) => {
              const done = completedObjectiveIds.includes(obj.id);
              return (
                <li
                  key={obj.id}
                  className={`flex items-start gap-2 text-xs leading-snug ${
                    done ? 'text-emerald-300' : 'text-slate-400'
                  }`}
                >
                  {done ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-600"
                      aria-hidden="true"
                    />
                  )}
                  <span>{obj.label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Quick recon/helper commands */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-800/80 px-4 py-2 bg-[#090D16]">
        <span className="text-[11px] text-slate-500 mr-1 shrink-0">Hızlı:</span>
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            disabled={disabled}
            onClick={() => {
              submitCommand(cmd);
              inputRef.current?.focus();
            }}
            className="rounded border border-slate-800 bg-[#111827] px-2.5 py-1 font-mono text-xs text-slate-300 hover:border-sky-500/60 hover:text-sky-300 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            {cmd}
          </button>
        ))}
        {Object.keys(mission.files).slice(0, 1).map((firstFile) => (
          <button
            key={firstFile}
            type="button"
            disabled={disabled}
            onClick={() => {
              submitCommand(`cat ${firstFile}`);
              inputRef.current?.focus();
            }}
            className="rounded border border-slate-800 bg-[#111827] px-2.5 py-1 font-mono text-xs text-slate-300 hover:border-sky-500/60 hover:text-sky-300 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            cat {firstFile}
          </button>
        ))}
      </div>

      {/* Terminal Output Log */}
      <div
        ref={logContainerRef}
        data-testid="terminal-output"
        className={`flex-1 overflow-y-auto px-4 py-3.5 font-mono leading-relaxed space-y-1.5 ${
          isEmbedded ? 'text-[13px]' : 'text-xs'
        }`}
        onClick={() => inputRef.current?.focus()}
      >
        {lines.map((line) => {
          const colorClass =
            line.kind === 'input'
              ? 'text-sky-300 font-medium'
              : line.kind === 'success'
                ? 'text-emerald-400'
                : line.kind === 'warning'
                  ? 'text-amber-300'
                  : line.kind === 'error'
                    ? 'text-red-400'
                    : line.kind === 'system'
                      ? 'text-slate-400'
                      : 'text-slate-200';
          return (
            <div key={line.id} className={`${colorClass} break-words whitespace-pre-wrap`}>
              {line.text}
            </div>
          );
        })}
      </div>

      {/* Command Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-800 bg-[#090D16] px-3.5 py-3 flex items-center gap-2"
      >
        <label htmlFor="terminal-command-input" className="sr-only">
          Terminal komutu girin
        </label>
        <span className="font-mono text-xs sm:text-[13px] text-sky-400 shrink-0 select-none">
          {username}@{mission.code.toLowerCase()}:~$
        </span>
        <input
          ref={inputRef}
          id="terminal-command-input"
          type="text"
          disabled={disabled}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={disabled ? 'Seviye sona erdi...' : 'Komut yaz (nmap, cat, ufw deny, kill)...'}
          autoComplete="off"
          spellCheck={false}
          className="flex-1 min-w-0 bg-transparent font-mono text-xs sm:text-[13px] text-slate-100 placeholder:text-slate-600 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled}
          aria-label="Komutu çalıştır"
          className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Çalıştır</span>
          <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
