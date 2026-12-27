import React from 'react';
import type { Mission } from '../types/simulator';

interface NetworkTopologyCardProps {
  mission: Mission;
  completedCount: number;
  totalCount: number;
  isCompleted: boolean;
  isFailed: boolean;
}

export function NetworkTopologyCard({
  mission,
  completedCount,
  totalCount,
  isCompleted,
  isFailed,
}: NetworkTopologyCardProps) {
  const isRedTeam = mission.role === 'Sızma Testi (Red Team)';
  const statusText = isFailed
    ? 'SİSTEM İHLALİ'
    : isCompleted
      ? isRedTeam
        ? 'DENETİM TAMAMLANDI'
        : 'TEHDİT ENGELLENDİ'
      : completedCount > 0
        ? 'MÜDAHALE SÜRÜYOR'
        : isRedTeam
          ? 'SIZMA TESTİ AKTİF'
          : 'SALDIRI ALTINDA';

  const accentStroke = isFailed
    ? '#EF4444'
    : isCompleted
      ? '#10B981'
      : completedCount > 0
        ? '#F59E0B'
        : '#EF4444';

  const statusTextClass = isFailed
    ? 'text-red-400'
    : isCompleted
      ? 'text-emerald-400'
      : completedCount > 0
        ? 'text-amber-400'
        : 'text-red-400';

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0B111E] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-slate-300">Canlı Ağ Topolojisi</span>
        <span className={`font-mono font-semibold ${statusTextClass}`}>{statusText}</span>
      </div>

      <svg
        viewBox="0 0 540 132"
        className="w-full h-auto block"
        role="img"
        aria-label={`Ağ topolojisi: ${mission.attackerIp} ile ${mission.targetHost} bağlantısı, durum ${statusText}`}
      >
        <defs>
          <linearGradient id="linkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={accentStroke} stopOpacity="0.9" />
            <stop offset="100%" stopColor={isCompleted ? '#10B981' : '#38BDF8'} stopOpacity="0.9" />
          </linearGradient>
        </defs>

        {/* Link lines */}
        <line
          x1="150"
          y1="62"
          x2="232"
          y2="62"
          stroke={accentStroke}
          strokeWidth="2.5"
          strokeDasharray={isCompleted ? 'none' : '6 5'}
        />
        <line
          x1="308"
          y1="62"
          x2="390"
          y2="62"
          stroke="url(#linkGrad)"
          strokeWidth="2.5"
          strokeDasharray={isCompleted ? 'none' : '6 5'}
        />

        {/* Animated packet dot when operation is active */}
        {!isCompleted && !isFailed && (
          <circle r="4" cy="62" fill={accentStroke}>
            <animate attributeName="cx" values="154;386" dur="2.2s" repeatCount="indefinite" />
          </circle>
        )}

        {/* Left Node: Attacker / Red Team Console */}
        <g transform="translate(12, 22)">
          <rect
            width="138"
            height="80"
            rx="8"
            fill="#111827"
            stroke={isCompleted ? '#334155' : accentStroke}
            strokeWidth="1.5"
          />
          <text x="12" y="24" fill="#94A3B8" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
            {isRedTeam ? 'Red Team Konsolu' : 'Şüpheli Kaynak'}
          </text>
          <text
            x="12"
            y="45"
            fill={isCompleted ? '#94A3B8' : '#F8FAFC'}
            fontSize="12"
            fontWeight="600"
            fontFamily="IBM Plex Mono, monospace"
          >
            {mission.attackerIp}
          </text>
          <text
            x="12"
            y="65"
            fill={isCompleted ? '#10B981' : accentStroke}
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
          >
            {isCompleted ? 'ETKİSİZ' : isRedTeam ? 'TEST AKTİF' : 'TEHDİT KAYNAĞI'}
          </text>
        </g>

        {/* Center Node: Firewall / Control Gate */}
        <g transform="translate(232, 26)">
          <rect
            width="76"
            height="72"
            rx="8"
            fill="#0F172A"
            stroke={isCompleted ? '#10B981' : '#38BDF8'}
            strokeWidth="1.5"
          />
          <path
            d="M38 14L52 19.5V29.5C52 37.5 46.2 43.8 38 46C29.8 43.8 24 37.5 24 29.5V19.5L38 14Z"
            fill="none"
            stroke={isCompleted ? '#10B981' : '#38BDF8'}
            strokeWidth="1.8"
          />
          <text
            x="38"
            y="61"
            textAnchor="middle"
            fill="#CBD5E1"
            fontSize="9.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            {completedCount}/{totalCount} ADIM
          </text>
        </g>

        {/* Right Node: Target Host */}
        <g transform="translate(390, 22)">
          <rect
            width="138"
            height="80"
            rx="8"
            fill="#111827"
            stroke={isCompleted ? '#10B981' : '#334155'}
            strokeWidth="1.5"
          />
          <text x="12" y="24" fill="#94A3B8" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
            Hedef Sistem
          </text>
          <text
            x="12"
            y="45"
            fill="#F8FAFC"
            fontSize="12"
            fontWeight="600"
            fontFamily="IBM Plex Mono, monospace"
          >
            {mission.targetIp}
          </text>
          <text
            x="12"
            y="65"
            fill={isCompleted ? '#10B981' : '#38BDF8'}
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
          >
            {isCompleted ? 'GÜVENDE' : `${mission.ports.length} PORT İZLENİYOR`}
          </text>
        </g>
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 border-t border-slate-800/80 pt-2.5">
        <span className="truncate">{mission.targetHost}</span>
        <span className="text-amber-300 truncate">{mission.threatLabel}</span>
      </div>
    </div>
  );
}
