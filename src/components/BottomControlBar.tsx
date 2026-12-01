import {
  ChevronDown,
  ChevronUp,
  Lock,
  LockOpen,
  RotateCcw,
} from 'lucide-react';
import { ChemicalSpec, MatterState } from '../data/chemicals';

interface BottomControlBarProps {
  filterState: MatterState | 'all';
  onFilterChange: (state: MatterState | 'all') => void;
  selectedChemical: ChemicalSpec | null;
  isSelectedOpen: boolean;
  onToggleSelectedCap: () => void;
  onResetOverview: () => void;
  isCollapsed: boolean;
  onToggleCollapsed: () => void;
}

const FILTER_OPTIONS: Array<{ value: MatterState | 'all'; label: string }> = [
  { value: 'all', label: 'Tất cả (6)' },
  { value: 'solid', label: 'Chất rắn (3)' },
  { value: 'liquid', label: 'Chất lỏng (3)' },
];

export default function BottomControlBar({
  filterState,
  onFilterChange,
  selectedChemical,
  isSelectedOpen,
  onToggleSelectedCap,
  onResetOverview,
  isCollapsed,
  onToggleCollapsed,
}: BottomControlBarProps) {
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 -translate-x-1/2 max-w-[95vw] flex flex-col items-center">
      {/* Collapse/Expand Dock Handle */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-[rgba(15,23,42,0.92)] px-3 py-1 text-[11px] font-semibold text-slate-300 shadow-md hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
      >
        {isCollapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Hiện điều khiển</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span>Thu gọn</span>
          </>
        )}
      </button>

      {!isCollapsed && (
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-[rgba(15,23,42,0.94)] p-1.5 shadow-[0_18px_45px_-12px_rgba(0,0,0,0.75)]">
          {/* State Filter Tabs */}
          <div
            role="group"
            aria-label="Lọc theo thể chất"
            className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/70 p-1"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = filterState === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onFilterChange(opt.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    active
                      ? 'bg-slate-700 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:block h-6 w-px bg-slate-800" aria-hidden="true" />

          {/* Open/Close Cap Button */}
          <button
            type="button"
            disabled={!selectedChemical}
            onClick={onToggleSelectedCap}
            title={
              selectedChemical
                ? `${isSelectedOpen ? 'Đậy nắp' : 'Mở nắp'} ${selectedChemical.nameVi}`
                : 'Bấm vào một lọ hóa chất trên bàn để chọn trước'
            }
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
              !selectedChemical
                ? 'cursor-not-allowed border border-slate-800 bg-slate-900/60 text-slate-500'
                : isSelectedOpen
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-500/50 hover:bg-amber-500/30'
                  : 'bg-sky-600 text-white hover:bg-sky-500'
            }`}
          >
            {isSelectedOpen ? (
              <Lock className="h-3.5 w-3.5" />
            ) : (
              <LockOpen className="h-3.5 w-3.5" />
            )}
            <span>
              {selectedChemical
                ? `${isSelectedOpen ? (selectedChemical.state === 'liquid' ? 'Đậy nút' : 'Đậy nắp') : (selectedChemical.state === 'liquid' ? 'Mở nút' : 'Mở nắp')} (${selectedChemical.formula})`
                : 'Mở / Đậy nắp · nút'}
            </span>
          </button>

          {/* Reset Overview */}
          <button
            type="button"
            onClick={onResetOverview}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Toàn cảnh (Reset)</span>
          </button>
        </div>
      )}
    </div>
  );
}
