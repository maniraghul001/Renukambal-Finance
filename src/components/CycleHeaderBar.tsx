import { ArrowRightCircle, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { CollectionCycle, CollectionType } from '../types/ledger';
import { TAMIL_DAYS, TAMIL_MONTHS } from '../utils/calculations';

interface CycleHeaderBarProps {
  cycles: CollectionCycle[];
  activeCycle: CollectionCycle;
  collectionType: CollectionType;
  onSelectCycle: (cycleId: string) => void;
  onUpdateCycleMeta: (
    cycleId: string,
    patch: Partial<Pick<CollectionCycle, 'kizhamai' | 'maatham' | 'varudam'>>
  ) => void;
  onOpenCarryForward: () => void;
}

export function CycleHeaderBar({
  cycles,
  activeCycle,
  collectionType,
  onSelectCycle,
  onUpdateCycleMeta,
  onOpenCarryForward,
}: CycleHeaderBarProps) {
  const sortedCycles = [...cycles].sort((a, b) => a.orderIndex - b.orderIndex);
  const currentIdx = sortedCycles.findIndex((c) => c.id === activeCycle.id);
  const prevCycle = currentIdx > 0 ? sortedCycles[currentIdx - 1] : null;
  const nextCycle =
    currentIdx >= 0 && currentIdx < sortedCycles.length - 1
      ? sortedCycles[currentIdx + 1]
      : null;

  const yearOptions = Array.from({ length: 11 }, (_, i) => 2022 + i);

  return (
    <section
      aria-label="வசூல் சுழற்சி தேர்வு"
      className="no-print w-full min-w-0 overflow-hidden rounded-xl border border-[#E8DFD5] bg-[#FFFFFF] p-3.5 shadow-xs"
    >
      <div className="flex w-full min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Cycle Switcher & Traditional Register Header Fields */}
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2.5 lg:w-auto">
          <div className="flex w-full min-w-0 items-center gap-1 rounded-lg border border-[#E8DFD5] bg-[#FAF7F2] p-1 sm:w-auto">
            <button
              type="button"
              disabled={!prevCycle}
              onClick={() => prevCycle && onSelectCycle(prevCycle.id)}
              title="முந்தைய சுழற்சி"
              className="shrink-0 rounded-md p-1.5 text-[#655859] transition hover:bg-white hover:text-[#5B1424] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex shrink-0 items-center gap-1.5 px-1.5 text-xs font-bold text-[#5B1424]">
              <CalendarDays className="h-4 w-4 text-[#C9972C]" />
              <span className="hidden sm:inline">சுழற்சி:</span>
            </div>
            <select
              aria-label="வசூல் சுழற்சி பட்டியல்"
              value={activeCycle.id}
              onChange={(e) => onSelectCycle(e.target.value)}
              className="w-0 min-w-0 flex-1 truncate rounded-md bg-transparent py-1 pr-1 text-xs font-bold text-[#1F1718] focus:outline-none sm:w-auto sm:text-sm"
            >
              {sortedCycles.map((cycle) => (
                <option key={cycle.id} value={cycle.id}>
                  {collectionType === 'monthly'
                    ? `${cycle.maatham} ${cycle.varudam}`
                    : `${cycle.kizhamai} — ${cycle.maatham} ${cycle.varudam}`}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!nextCycle}
              onClick={() => nextCycle && onSelectCycle(nextCycle.id)}
              title="அடுத்த சுழற்சி"
              className="shrink-0 rounded-md p-1.5 text-[#655859] transition hover:bg-white hover:text-[#5B1424] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Direct editable கிழமை / மாதம் / வருடம் register stamps */}
          <div className="flex flex-wrap items-center gap-2">
            {collectionType === 'weekly' ? (
              <label className="flex items-center gap-1.5 rounded-lg border border-[#E8DFD5] bg-[#FAF7F2] px-2.5 py-1.5 text-xs">
                <span className="font-semibold text-[#655859]">கிழமை:</span>
                <select
                  value={activeCycle.kizhamai}
                  onChange={(e) =>
                    onUpdateCycleMeta(activeCycle.id, { kizhamai: e.target.value })
                  }
                  className="bg-transparent font-bold text-[#1F1718] focus:outline-none"
                >
                  {TAMIL_DAYS.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                  {!TAMIL_DAYS.includes(activeCycle.kizhamai as (typeof TAMIL_DAYS)[number]) && (
                    <option value={activeCycle.kizhamai}>{activeCycle.kizhamai}</option>
                  )}
                </select>
              </label>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5C77D] bg-[#FFF9EB] px-2.5 py-1.5 text-xs">
                <span className="font-semibold text-[#655859]">வசூல் முறை:</span>
                <span className="font-bold text-[#5B1424]">மாதாந்திரம்</span>
              </span>
            )}

            <label className="flex items-center gap-1.5 rounded-lg border border-[#E8DFD5] bg-[#FAF7F2] px-2.5 py-1.5 text-xs">
              <span className="font-semibold text-[#655859]">மாதம்:</span>
              <select
                value={activeCycle.maatham}
                onChange={(e) =>
                  onUpdateCycleMeta(activeCycle.id, { maatham: e.target.value })
                }
                className="bg-transparent font-bold text-[#1F1718] focus:outline-none"
              >
                {TAMIL_MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-1.5 rounded-lg border border-[#E8DFD5] bg-[#FAF7F2] px-2.5 py-1.5 text-xs">
              <span className="font-semibold text-[#655859]">வருடம்:</span>
              <select
                value={activeCycle.varudam}
                onChange={(e) =>
                  onUpdateCycleMeta(activeCycle.id, {
                    varudam: Number(e.target.value),
                  })
                }
                className="bg-transparent font-bold text-[#1F1718] tabular-nums focus:outline-none"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Right: Carry Forward Action */}
        <div className="flex w-full min-w-0 items-center gap-2 lg:w-auto">
          <button
            type="button"
            onClick={onOpenCarryForward}
            className="flex w-full min-w-0 items-center justify-center gap-2 rounded-lg border border-[#E5C77D] bg-[#FFF9EB] px-3.5 py-2 text-center text-xs font-bold leading-snug text-[#5B1424] shadow-2xs transition hover:border-[#C9972C] hover:bg-[#FCEFC7] active:scale-[0.99] sm:w-auto sm:whitespace-nowrap"
          >
            <ArrowRightCircle className="h-4 w-4 shrink-0 text-[#C9972C]" />
            <span className="min-w-0">பாக்கியை அடுத்த சுழற்சிக்கு கொண்டு செல்</span>
          </button>
        </div>
      </div>
    </section>
  );
}
