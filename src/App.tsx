import { AlertTriangle, Lock } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import BottomControlBar from './components/BottomControlBar';
import ChemicalInfoCard from './components/ChemicalInfoCard';
import LabViewport, { HoverOverlayInfo } from './components/LabViewport';
import { CHEMICALS, ChemicalId, MatterState } from './data/chemicals';

const INITIAL_OPEN_MAP: Record<ChemicalId, boolean> = {
  zn: false,
  s: false,
  caco3: false,
  cuso4: false,
  br2: false,
  hcl: false,
};

export default function App() {
  const [selectedId, setSelectedId] = useState<ChemicalId | null>(null);
  const [filterState, setFilterState] = useState<MatterState | 'all'>('all');
  const [openMap, setOpenMap] = useState<Record<ChemicalId, boolean>>(INITIAL_OPEN_MAP);
  const [hoverInfo, setHoverInfo] = useState<HoverOverlayInfo | null>(null);
  const [cardCollapsed, setCardCollapsed] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [cameraResetNonce, setCameraResetNonce] = useState<number>(0);

  const selectedChemical = useMemo(
    () => CHEMICALS.find((c) => c.id === selectedId) ?? null,
    [selectedId],
  );

  const handleSelectChemical = useCallback((id: ChemicalId | null) => {
    setSelectedId(id);
    if (id !== null) {
      setCardCollapsed(false);
    }
  }, []);

  const handleToggleCap = useCallback((id: ChemicalId) => {
    setOpenMap((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const handleFilterChange = useCallback(
    (nextFilter: MatterState | 'all') => {
      setFilterState(nextFilter);
      if (
        selectedId &&
        nextFilter !== 'all' &&
        CHEMICALS.find((c) => c.id === selectedId)?.state !== nextFilter
      ) {
        setSelectedId(null);
      }
    },
    [selectedId],
  );

  const handleResetOverview = useCallback(() => {
    setFilterState('all');
    setSelectedId(null);
    setCameraResetNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedId(null);
        setCameraResetNonce((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isBromineOpenBannerVisible =
    openMap.br2 && (selectedId !== 'br2' || cardCollapsed);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0b111b] select-none">
      {/* Full-viewport 3D PBR Laboratory Scene */}
      <LabViewport
        selectedId={selectedId}
        filterState={filterState}
        openMap={openMap}
        cameraResetNonce={cameraResetNonce}
        onSelectChemical={handleSelectChemical}
        onToggleCap={handleToggleCap}
        onHoverChange={setHoverInfo}
      />

      {/* Minimal Top-Left Title */}
      <header className="pointer-events-none fixed top-4 left-5 z-10 max-w-[min(480px,calc(100vw-3rem))]">
        <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-100 text-balance">
          6 Lọ Hóa Chất Thí Nghiệm · SGK KHTN (Hình 1.6)
        </h1>
        <p className="mt-0.5 text-xs text-slate-400">
          Bấm vào lọ để xem tính chất · Nhấp đúp nắp/nút để mở · Kéo chuột xoay góc nhìn
        </p>
      </header>

      {/* Global Bromine Safety Alert when Br2 is left open */}
      {isBromineOpenBannerVisible && (
        <div
          role="alert"
          className="pointer-events-auto fixed top-16 left-5 z-20 flex items-center gap-3 rounded-xl border border-amber-500/50 bg-[rgba(69,26,3,0.92)] px-3.5 py-2.5 text-xs font-semibold text-amber-100 shadow-lg"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>Br₂: Độc &amp; dễ bay hơi — cần đậy kín ngay!</span>
          <button
            type="button"
            onClick={() => handleToggleCap('br2')}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Lock className="h-3 w-3" />
            <span>Đậy nắp</span>
          </button>
        </div>
      )}

      {/* Hover Quick Label projected over 3D Vessel */}
      {hoverInfo && (
        <div
          className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-full rounded-xl border border-slate-700/80 bg-[rgba(15,23,42,0.95)] px-3 py-2 shadow-xl transition-opacity duration-100"
          style={{
            left: Math.max(110, Math.min(window.innerWidth - 110, hoverInfo.screenX)),
            top: Math.max(72, hoverInfo.screenY - 10),
          }}
        >
          <div className="flex items-center gap-2 text-xs font-bold text-slate-100 whitespace-nowrap">
            <span>{hoverInfo.spec.nameVi}</span>
            <span className="font-mono-chem font-semibold text-sky-400">
              {hoverInfo.spec.formula}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400 whitespace-nowrap">
            <span>Thể {hoverInfo.spec.stateLabelVi}</span>
            <span aria-hidden="true">·</span>
            <span>
              {hoverInfo.part === 'cap'
                ? 'Nhấp đúp để mở / đậy nắp'
                : 'Bấm để xem thông tin'}
            </span>
          </div>
        </div>
      )}

      {/* Top-Right Chemical Detail Card */}
      {selectedChemical && (
        <ChemicalInfoCard
          chemical={selectedChemical}
          isOpen={openMap[selectedChemical.id]}
          isCollapsed={cardCollapsed}
          onToggleCollapse={() => setCardCollapsed((c) => !c)}
          onClose={() => setSelectedId(null)}
          onToggleCap={() => handleToggleCap(selectedChemical.id)}
        />
      )}

      {/* Compact Bottom Control Bar */}
      <BottomControlBar
        filterState={filterState}
        onFilterChange={handleFilterChange}
        selectedChemical={selectedChemical}
        isSelectedOpen={selectedId ? openMap[selectedId] : false}
        onToggleSelectedCap={() => {
          if (selectedId) handleToggleCap(selectedId);
        }}
        onResetOverview={handleResetOverview}
        isCollapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((c) => !c)}
      />
    </main>
  );
}
