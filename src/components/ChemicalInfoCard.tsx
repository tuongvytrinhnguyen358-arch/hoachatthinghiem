import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Lock,
  LockOpen,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ChemicalSpec } from '../data/chemicals';

interface ChemicalInfoCardProps {
  chemical: ChemicalSpec;
  isOpen: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onClose: () => void;
  onToggleCap: () => void;
}

export default function ChemicalInfoCard({
  chemical,
  isOpen,
  isCollapsed,
  onToggleCollapse,
  onClose,
  onToggleCap,
}: ChemicalInfoCardProps) {
  const isBromineOpen = chemical.id === 'br2' && isOpen;

  return (
    <aside
      aria-label={`Thông tin hóa chất ${chemical.nameVi}`}
      className="pointer-events-auto fixed top-4 right-4 z-20 w-[min(390px,calc(100vw-2rem))] rounded-2xl border border-slate-700/90 bg-[rgba(15,23,42,0.95)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_22px_50px_-14px_rgba(0,0,0,0.85)] transition-transform duration-200"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm border border-slate-600 shrink-0"
              style={{ backgroundColor: chemical.swatchHex }}
              aria-hidden="true"
            />
            <span>Thể {chemical.stateLabelVi}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-chem tabular-nums text-slate-300">
              M = {chemical.molarMass}
            </span>
            <span aria-hidden="true">·</span>
            <span className={isOpen ? 'text-amber-300 font-semibold' : 'text-slate-400'}>
              {isOpen ? 'Đang mở' : 'Đậy kín'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-2.5 flex-wrap">
            <h2 className="text-lg font-bold tracking-tight text-slate-50">
              {chemical.nameVi}
            </h2>
            <span className="font-mono-chem text-base font-semibold text-sky-400">
              {chemical.formula}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            IUPAC: <span className="font-medium text-slate-200">{chemical.nameIupac}</span>
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Mở rộng thẻ thông tin' : 'Thu gọn thẻ thông tin'}
            aria-label={isCollapsed ? 'Mở rộng thẻ thông tin' : 'Thu gọn thẻ thông tin'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Đóng thẻ thông tin"
            aria-label="Đóng thẻ thông tin"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Live Bromine Open Safety Banner */}
      {isBromineOpen && (
        <div className="mx-4 mt-3 flex items-center gap-2.5 rounded-xl border border-amber-500/50 bg-amber-950/75 px-3.5 py-2.5 text-xs font-semibold text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{chemical.openWarning}</span>
        </div>
      )}

      {!isCollapsed && (
        <div className="chem-scroll max-h-[calc(100vh-14.5rem)] overflow-y-auto px-5 py-4 space-y-4 text-[13px] leading-relaxed text-slate-300">
          {/* Quick Action + Key Specs */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-400">
                Quy cách mẫu (SGK KHTN)
              </div>
              <div className="text-xs font-semibold text-slate-100 tabular-nums">
                {chemical.amountLabel}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleCap}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                isOpen
                  ? 'bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 border border-amber-500/50'
                  : 'bg-sky-600 text-white hover:bg-sky-500'
              }`}
            >
              {isOpen ? (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>{chemical.state === 'liquid' ? 'Đậy nút' : 'Đậy nắp'}</span>
                </>
              ) : (
                <>
                  <LockOpen className="h-3.5 w-3.5" />
                  <span>{chemical.state === 'liquid' ? 'Mở nút' : 'Mở nắp'}</span>
                </>
              )}
            </button>
          </div>

          {/* Color & State */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-[11px] font-medium text-slate-400">Trạng thái</div>
              <div className="mt-0.5 font-semibold text-slate-100">
                Thể {chemical.stateLabelVi}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-400">Màu sắc</div>
              <div className="mt-0.5 font-semibold text-slate-100">
                {chemical.colorDescription}
              </div>
            </div>
          </div>

          <hr className="border-slate-800" />

          {/* Physical Properties */}
          <section>
            <h3 className="text-xs font-bold text-slate-100">Tính chất vật lí</h3>
            <ul className="mt-1.5 space-y-1 text-slate-300">
              {chemical.physicalProperties.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-slate-500 select-none">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Chemical Properties & Equations */}
          <section>
            <h3 className="text-xs font-bold text-slate-100">
              Tính chất hóa học đặc trưng
            </h3>
            <ul className="mt-1.5 space-y-1 text-slate-300">
              {chemical.chemicalProperties.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-slate-500 select-none">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-2.5 space-y-2">
              {chemical.reactions.map((rxn, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2"
                >
                  <div className="flex items-center gap-1.5 font-mono-chem text-xs font-semibold text-sky-300">
                    <FlaskConical className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                    <span>{rxn.equation}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {rxn.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <hr className="border-slate-800" />

          {/* Storage & Safety */}
          <section className="space-y-2">
            <h3 className="text-xs font-bold text-slate-100">
              Bảo quản & An toàn phòng thí nghiệm
            </h3>
            <ul className="space-y-1 text-slate-300">
              {chemical.storageNotes.map((note, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-slate-500 select-none">•</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
            <div
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                chemical.id === 'br2'
                  ? 'border-red-500/45 bg-red-950/55 text-red-100'
                  : chemical.id === 'hcl'
                    ? 'border-amber-500/45 bg-amber-950/45 text-amber-100'
                    : 'border-slate-800 bg-slate-900/90 text-slate-300'
              }`}
            >
              <ShieldAlert
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  chemical.id === 'br2'
                    ? 'text-red-400'
                    : chemical.id === 'hcl'
                      ? 'text-amber-400'
                      : 'text-slate-400'
                }`}
              />
              <span>{chemical.safetyWarning}</span>
            </div>
          </section>
        </div>
      )}
    </aside>
  );
}
