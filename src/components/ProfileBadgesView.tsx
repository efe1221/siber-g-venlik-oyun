import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/badges';
import { type PlayerSnapshot, SOC_CONSTANTS } from '../types/simulator';
import { UtopianBinaryBackground } from './UtopianBinaryBackground';

interface ProfileBadgesViewProps {
  player: PlayerSnapshot;
  onBack: () => void;
}

export function ProfileBadgesView({ player, onBack }: ProfileBadgesViewProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack]);

  const unlockedSet = new Set(player.achievements);

  const statRows = [
    ['Analist', player.username],
    ['Rütbe / Seviye', `${player.rank} (Sv.${player.level})`],
    ['Toplam Deneyim', `${player.experience} XP`],
    ['Sonraki Rütbe', `${player.xpToNextLevel} XP`],
    ['Toplam Puan', `${player.score} Puan`],
    [
      'Tamamlanan Görev',
      `${player.completedMissions.length} / ${SOC_CONSTANTS.TOTAL_MISSIONS}`,
    ],
    ['Kayıtlı Komut', `${player.commandLogCount} komut`],
  ];

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden px-4 py-4 sm:px-6">
      <UtopianBinaryBackground intensity="workspace" />

      <div className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-col gap-4">
        {/* Top Bar matching ProfileScene */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#3E6C91] bg-[#0B2642]/92 px-5 py-3 shadow-lg">
          <h1 className="text-[18px] font-bold tracking-[0.03em] text-[#41E1FF] sm:text-[20px]">
            ANALİST PROFİLİ, ENVANTER &amp; BAŞARI ROZETLERİ
          </h1>

          <button
            type="button"
            onClick={onBack}
            className="flex h-9 items-center gap-1.5 rounded-md bg-[#3E6C91] px-4 text-xs font-semibold tracking-wide text-[#F2F9FF] transition-colors hover:bg-[#4F7EA3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            GÖREV LİSTESİNE DÖN
          </button>
        </header>

        {/* Exact 2-Column Profile Layout */}
        <main className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Left Column: Stats + Inventory */}
          <div className="flex flex-col gap-4">
            <section className="rounded-lg border border-[#41E1FF] bg-[#0B2642]/92 p-5 shadow-lg">
              <h2 className="text-[18px] font-bold tracking-wide text-[#41E1FF]">
                OTURUM &amp; İSTATİSTİKLER
              </h2>

              <dl className="mt-4 divide-y divide-[#26303A]">
                {statRows.map(([label, value]) => (
                  <div
                    key={label}
                    className="grid grid-cols-[126px_1fr] items-center gap-2.5 py-2 text-sm sm:grid-cols-[165px_1fr] sm:gap-3"
                  >
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#B8D0E6]">
                      {label}
                    </dt>
                    <dd className="break-words font-mono text-[14px] text-[#F2F9FF] tabular-nums sm:text-[15px]">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="flex-1 rounded-lg border border-[#50FFBE] bg-[#0B2642]/92 p-5 shadow-lg">
              <h2 className="text-[18px] font-bold tracking-wide text-[#50FFBE]">
                ENVANTER — KAZANILAN ARAÇLAR
              </h2>

              {player.inventory.length === 0 ? (
                <p className="mt-5 text-sm text-[#B8D0E6]">
                  Henüz araç kazanılmadı.
                </p>
              ) : (
                <ul className="mt-4 grid grid-cols-1 gap-x-5 gap-y-2 sm:grid-cols-2">
                  {player.inventory.slice(0, 20).map((item) => (
                    <li
                      key={item}
                      className="truncate text-sm text-[#F2F9FF]"
                    >
                      <span className="mr-1.5 text-[#50FFBE]">▸</span>
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Right Column: 8 Achievements */}
          <section className="rounded-lg border border-[#FFDB5F] bg-[#0B2642]/92 p-5 shadow-lg">
            <h2 className="text-[18px] font-bold tracking-wide text-[#FFDB5F]">
              BAŞARI ROZETLERİ
            </h2>

            <div className="mt-4 flex flex-col gap-2.5">
              {ACHIEVEMENTS.map((ach) => {
                const isUnlocked = unlockedSet.has(ach.name);
                return (
                  <div
                    key={ach.achievementId}
                    className={`rounded-lg px-4 py-2.5 transition-colors ${
                      isUnlocked
                        ? 'border-2 border-[#50FFBE] bg-[#093338]'
                        : 'border border-[#3E6C91] bg-[#05122A]'
                    }`}
                  >
                    <p
                      className={`text-sm font-bold ${
                        isUnlocked ? 'text-[#50FFBE]' : 'text-[#B8D0E6]'
                      }`}
                    >
                      {isUnlocked ? '[AÇIK]' : '[KİLİTLİ]'}&nbsp;&nbsp;{ach.name}
                    </p>
                    <p className="mt-1 text-xs text-[#B8D0E6]">
                      {ach.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
