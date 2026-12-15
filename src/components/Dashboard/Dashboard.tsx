// Home page and the project list — the data (saved projects) comes from CargoApp.
import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Box,
  ChevronRight,
  Clock,
  FileText,
  FileUp,
  ListOrdered,
  Package,
  Play,
  Plus,
  Save,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { weightDistribution } from '../../algorithm/weightDistribution';
import { useSettings } from '../../contexts/SettingsContext';
import { DEMO_SCENARIOS, scenarioStats, type DemoScenario } from '../../data/demoScenarios';
import type { CargoStore } from '../../hooks/useCargoStore';
import { projectNeedsAttention, type ProjectSummary } from '../../services/projectService';
import { openReport } from '../../services/reportService';
import { vehicleService } from '../../services/vehicleService';
import type { Vehicle, VehicleId } from '../../types';
import { ImportDrop } from '../ImportDrop/ImportDrop';
import { NaStykKick, type NaStykKickHandle } from '../NaStykKick';
import { NewProjectModal } from '../NewProjectModal/NewProjectModal';
import { ProjectList } from '../ProjectList/ProjectList';
import { VanLoadPreview } from './VanLoadPreview';

export interface ProjectsState {
  list: ProjectSummary[];
  loaded: boolean;
  failed: boolean;
}

type ProjectFilter = 'all' | 'attention' | 'draft';

const shortVanName = (v: Vehicle) =>
  v.name.replace(/^Mercedes\s+/i, '').replace(/\s+311 CDI/i, '');

const fmtMeters = (mm: number) => (mm / 1000).toFixed(2).replace(/\.?0+$/, '');

function ProjectsBox({ projects, currentId, onOpen, onDuplicate, onDelete, limit, variant = 'cards' }: {
  projects: ProjectsState;
  currentId: string;
  onOpen: (id: string) => void;
  onDuplicate?: (p: ProjectSummary) => void;
  onDelete?: (p: ProjectSummary) => void;
  limit?: number;
  variant?: 'cards' | 'rows';
}) {
  const { t } = useSettings();
  if (!projects.loaded) {
    return (
      <div className="ns-panel flex justify-center py-10">
        <span className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      </div>
    );
  }
  if (projects.failed) {
    return (
      <div className="ns-panel px-6 py-8 text-center">
        <p className="text-[14px] text-danger font-medium" role="alert">{t.projects_load_error}</p>
      </div>
    );
  }
  return (
    <ProjectList
      projects={limit ? projects.list.slice(0, limit) : projects.list}
      currentId={currentId}
      onOpen={onOpen}
      onDuplicate={onDuplicate}
      onDelete={onDelete}
      variant={variant}
    />
  );
}

/**
 * Compact Brand Hero (#000D38): slogan, primary actions ("Nowy projekt", "Importuj",
 * "Przykład w 3D"), 1-click van quick-start chips, and the editorial kick illustration
 * (clickable to replay NaStykKick).
 */
function BrandHero({
  vehicles,
  onNew,
  onQuickStartVan,
  onImport,
  onTryDemo,
}: {
  vehicles: Vehicle[];
  onNew: () => void;
  onQuickStartVan: (vehicleId: VehicleId) => void;
  onImport: (text: string) => boolean;
  onTryDemo?: () => void;
}) {
  const { t } = useSettings();
  const kick = useRef<NaStykKickHandle>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [showKick, setShowKick] = useState(false);
  const [importError, setImportError] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setImportError(!onImport(await file.text()));
  }

  return (
    <section className="relative rounded-panel overflow-hidden bg-navy text-white shadow-panel md:min-h-[258px] lg:min-h-[272px] flex flex-col md:flex-row">
      {/* Soft radial light behind the right-side illustration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(circle at 78% 54%, rgba(0, 82, 255, 0.22), transparent 52%)',
        }}
      />

      {/* Left: copy, actions, 1-click van start */}
      <div className="relative z-10 flex-1 md:max-w-[58%] flex flex-col justify-center px-6 sm:px-9 lg:px-10 py-6 sm:py-7">
        <h1 className="text-[clamp(28px,3.4vw,46px)] font-bold leading-[1.06] tracking-[-0.02em] text-white">
          {(t.dash_hero_title.match(/[^.]+\./g) ?? [t.dash_hero_title]).map(s => (
            <span key={s} className="block">{s.trim()}</span>
          ))}
        </h1>
        <p className="text-[14px] sm:text-[15px] text-[#C2D0F5] mt-2.5 max-w-[460px] leading-relaxed">
          {t.dash_hero_sub}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onNew}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-control bg-[#0052FF] hover:bg-[#1964FF] text-white text-[14px] sm:text-[15px] font-semibold transition-colors"
          >
            <Plus size={17} />
            {t.dash_new_project}
          </button>

          <button
            type="button"
            onClick={() => { setImportError(false); fileRef.current?.click(); }}
            className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-control bg-white/10 hover:bg-white/15 border border-white/20 text-white text-[14px] font-semibold transition-colors"
          >
            <FileUp size={16} />
            {t.dash_import}
          </button>

          {onTryDemo && (
            <button
              type="button"
              onClick={onTryDemo}
              className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-control bg-white/5 hover:bg-white/15 border border-white/15 text-[#DCE6FF] text-[14px] font-medium transition-colors"
            >
              <Play size={14} className="fill-current" />
              {t.dash_try_demo}
            </button>
          )}

          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            aria-label={t.projects_import}
            onChange={e => { void handleFile(e.target.files?.[0]); e.target.value = ''; }}
          />
        </div>

        {/* 1-click van quick-start strip */}
        <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-medium text-[#9DB2E6] mr-0.5">{t.dash_quick_van}</span>
          {vehicles.map(v => (
            <button
              key={v.id}
              type="button"
              onClick={() => onQuickStartVan(v.id)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#0052FF] text-white text-[12px] font-medium transition-colors tabular-nums"
            >
              <Truck size={12} />
              <span>{shortVanName(v)}</span>
              <span className="text-[#B8CAFA] text-[11px]">{v.maxWeight} {t.unit_kg}</span>
            </button>
          ))}
        </div>

        {importError && (
          <p className="mt-2.5 text-[13px] font-medium text-[#FF8A8E]" role="alert">
            {t.import_error}
          </p>
        )}
      </div>

      {/* Right: editorial illustration cropped cleanly to right edge, or live NaStykKick replay */}
      <div className="relative md:flex-1 min-h-[180px] sm:min-h-[210px] md:min-h-0 flex items-center justify-end overflow-hidden">
        {showKick ? (
          <div className="relative z-10 w-full px-5 py-4 sm:px-7 flex items-center justify-center">
            <div className="relative w-full max-w-[400px] bg-white rounded-panel shadow-float p-3.5">
              <button
                type="button"
                onClick={() => setShowKick(false)}
                aria-label={t.common_close}
                className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg bg-[#F1F5FE] hover:bg-[#E2EBFF] text-[#000D38] flex items-center justify-center transition-colors z-10"
              >
                <X size={16} />
              </button>
              <button
                type="button"
                onClick={() => kick.current?.play()}
                aria-label={t.dash_replay}
                title={t.dash_replay}
                className="w-full block rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <NaStykKick ref={kick} autoPlay className="w-full h-auto max-h-[196px]" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowKick(true)}
            aria-label={t.dash_replay}
            title={t.dash_replay}
            className="group relative w-full h-full flex items-center justify-end overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <img
              src="/brand/hero-kick.webp"
              alt=""
              className="hidden md:block w-full h-full object-cover object-left scale-[1.04] group-hover:scale-[1.06] transition-transform duration-300 select-none"
              style={{
                maskImage: 'linear-gradient(to right, transparent 0%, black 22%, black 100%)',
                WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 22%, black 100%)',
              }}
            />
            <img
              src="/brand/hero-kick.webp"
              alt=""
              className="md:hidden w-full h-full object-cover object-center select-none"
              style={{
                maskImage: 'linear-gradient(to bottom, transparent 0%, black 24%, black 100%)',
                WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 24%, black 100%)',
              }}
            />
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * Active project card: shown when the user has cargo in the current workspace.
 * Surfaces real operational status (unplaced, straps, weight balance, mass/volume)
 * and 1-click actions (3D, Steps, PDF Report, Save).
 */
function CurrentProject({
  store,
  projectName,
  dirty,
  saveState = 'idle',
  onContinue,
  onOpenSteps,
  onSave,
}: {
  store: CargoStore;
  projectName: string;
  dirty: boolean;
  saveState?: 'idle' | 'saving' | 'error';
  onContinue: () => void;
  onOpenSteps?: () => void;
  onSave?: () => void;
}) {
  const { t, lang } = useSettings();
  const locale = lang === 'pl' ? 'pl-PL' : lang === 'ru' ? 'ru-RU' : 'en-GB';
  const { vehicle, plan, placed, unplaced, loose, totalItems, placedWeight, totalWeight, usedVolume, cargoVolume, maxVolume } = store;

  const activeWeight = plan ? placedWeight : totalWeight;
  const activeVolume = plan ? usedVolume : cargoVolume;
  const massPct = vehicle.maxWeight > 0 ? Math.round((activeWeight / vehicle.maxWeight) * 100) : 0;
  const volPct = maxVolume > 0 ? Math.round((activeVolume / maxVolume) * 100) : 0;
  const massOver = activeWeight > vehicle.maxWeight;
  const volOver = activeVolume > maxVolume;
  const looseCount = loose.size;
  const unplacedCount = unplaced.length;
  const stopsCount = useMemo(
    () => new Set(store.cargoItems.map(c => c.stop ?? 1)).size,
    [store.cargoItems],
  );
  const wd = useMemo(
    () => (plan && placed.length > 0 ? weightDistribution(placed, vehicle) : null),
    [plan, placed, vehicle],
  );

  const needsAttention = !!plan && (unplacedCount > 0 || massOver || volOver || looseCount > 0 || !!wd?.lateralImbalance);

  function handleOpenReport() {
    if (!plan) return;
    const stops: Record<string, number> = {};
    for (const c of store.cargoItems) if (c.stop) stops[c.id] = c.stop;
    openReport({
      projectName,
      vehicle,
      plan,
      totalUnits: totalItems,
      stops,
      t,
      locale,
    });
  }

  return (
    <section className="ns-panel p-5 sm:p-6">
      {/* Header row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[18px] sm:text-[19px] font-bold text-ink leading-snug break-words sm:truncate" title={projectName}>
              <span className="text-muted font-medium">{t.dash_continue_title}: </span>
              {projectName}
            </h2>

            {plan ? (
              needsAttention ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-danger-soft text-danger text-[12px] font-semibold">
                  <AlertTriangle size={13} />
                  {t.dash_status_attention}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-ok-soft text-ok text-[12px] font-semibold">
                  <ShieldCheck size={13} />
                  {t.dash_status_ready}
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-field text-muted text-[12px] font-semibold">
                <Clock size={13} />
                {t.dash_status_draft}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-[13px] text-muted tabular-nums">
            <span className="font-medium text-ink">{vehicle.name}</span>
            <span>· {fmtMeters(vehicle.length)} × {fmtMeters(vehicle.width)} × {fmtMeters(vehicle.height)} {t.modal_m}</span>
            {vehicle.rearDoor && (
              <span>· {t.dash_door_label} {fmtMeters(vehicle.rearDoor.width)} × {fmtMeters(vehicle.rearDoor.height)} {t.modal_m}</span>
            )}
            {stopsCount > 1 && (
              <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent font-medium text-[12px]">
                {stopsCount} {t.dash_stops_label}
              </span>
            )}
            {dirty && <span className="text-accent font-medium">· {t.header_dirty}</span>}
          </div>
        </div>

        {/* Direct operational actions */}
        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          {dirty && onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={saveState === 'saving'}
              className="ns-btn-secondary h-10 px-3.5 text-[13px]"
            >
              <Save size={15} />
              {saveState === 'saving' ? t.header_saving : t.dash_save_now}
            </button>
          )}
          {plan && onOpenSteps && placed.length > 0 && (
            <button
              type="button"
              onClick={onOpenSteps}
              className="ns-btn-secondary h-10 px-3.5 text-[13px]"
            >
              <ListOrdered size={15} />
              {t.dash_open_steps}
            </button>
          )}
          {plan && (
            <button
              type="button"
              onClick={handleOpenReport}
              className="ns-btn-secondary h-10 px-3.5 text-[13px]"
            >
              <FileText size={15} />
              {t.dash_report_pdf}
            </button>
          )}
          <button
            type="button"
            onClick={onContinue}
            className="ns-btn-primary h-10 px-4 text-[14px]"
          >
            {plan ? t.dash_open_3d : t.dash_continue}
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* Body: cutaway + 4 operational metrics + volume bar */}
      <div className="mt-4 grid md:grid-cols-[minmax(250px,360px)_1fr] gap-5 lg:gap-7 items-center">
        <div className="rounded-control bg-field border border-line/60 px-4 py-3 flex flex-col items-center justify-center min-h-[168px]">
          <VanLoadPreview vehicle={vehicle} placed={plan ? placed : []} />
        </div>

        <div className="min-w-0">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* 1. Mass */}
            <div className="rounded-control bg-field/65 border border-line/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-muted">{t.right_mass_short}</span>
                <Scale size={16} className={massOver ? 'text-danger' : 'text-muted'} />
              </div>
              <div className={`mt-1.5 text-[20px] font-bold leading-tight tabular-nums ${massOver ? 'text-danger' : 'text-ink'}`}>
                {massPct}%
              </div>
              <div className="text-[12px] text-muted tabular-nums mt-0.5 truncate">
                {Math.round(activeWeight)} / {vehicle.maxWeight} {t.unit_kg}
              </div>
            </div>

            {/* 2. Placed / Unplaced */}
            <div className={`rounded-control border p-3 ${unplacedCount > 0 ? 'bg-danger-soft/50 border-danger/35' : 'bg-field/65 border-line/60'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-muted">{t.dash_units_placed}</span>
                {unplacedCount > 0 ? <AlertTriangle size={16} className="text-danger" /> : <Package size={16} className="text-muted" />}
              </div>
              <div className={`mt-1.5 text-[20px] font-bold leading-tight tabular-nums ${unplacedCount > 0 ? 'text-danger' : 'text-ink'}`}>
                {plan ? `${placed.length}/${totalItems}` : totalItems}
                <span className="text-[13px] font-semibold ml-1">{t.unit_pcs}</span>
              </div>
              <div className={`text-[12px] mt-0.5 truncate ${unplacedCount > 0 ? 'text-danger font-semibold' : 'text-muted'}`}>
                {unplacedCount > 0
                  ? `${unplacedCount} ${t.dash_unplaced_short}`
                  : plan ? t.right_all_placed : t.dash_units_list}
              </div>
            </div>

            {/* 3. Straps */}
            <div className={`rounded-control border p-3 ${plan && looseCount > 0 ? 'bg-danger-soft/50 border-danger/35' : 'bg-field/65 border-line/60'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-muted">{t.report_strap}</span>
                {plan ? (
                  looseCount > 0 ? <ShieldAlert size={16} className="text-danger" /> : <ShieldCheck size={16} className="text-ok" />
                ) : (
                  <Clock size={16} className="text-muted" />
                )}
              </div>
              <div className={`mt-1.5 text-[20px] font-bold leading-tight tabular-nums ${plan && looseCount > 0 ? 'text-danger' : 'text-ink'}`}>
                {plan ? (
                  <>
                    {looseCount}
                    <span className="text-[13px] font-semibold ml-1">{t.unit_pcs}</span>
                  </>
                ) : '—'}
              </div>
              <div className="text-[12px] text-muted mt-0.5 truncate">
                {plan ? (looseCount > 0 ? t.dash_straps_sub : t.dash_straps_ok) : t.dash_plan_missing}
              </div>
            </div>

            {/* 4. Weight distribution (L/R) */}
            <div className={`rounded-control border p-3 ${wd?.lateralImbalance ? 'bg-warn-soft/60 border-warn/35' : 'bg-field/65 border-line/60'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-muted truncate">{t.dash_balance_label}</span>
                <Box size={16} className={wd?.lateralImbalance ? 'text-warn' : 'text-muted'} />
              </div>
              <div className={`mt-1.5 text-[20px] font-bold leading-tight tabular-nums ${wd?.lateralImbalance ? 'text-warn' : 'text-ink'}`}>
                {wd ? `${Math.round(wd.leftShare * 100)}/${Math.round((1 - wd.leftShare) * 100)}` : '—'}
              </div>
              <div className={`text-[12px] mt-0.5 truncate ${wd?.lateralImbalance ? 'text-warn font-semibold' : 'text-muted'}`}>
                {wd ? (wd.lateralImbalance ? t.dash_balance_warn : t.dash_balance_ok) : t.dash_plan_missing}
              </div>
            </div>
          </div>

          {/* Volume bar */}
          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <span className="text-[13px] font-semibold text-ink tabular-nums">
                {volPct}% {t.dash_volume_pct}
              </span>
              <span className="text-[13px] text-muted tabular-nums">
                {activeVolume.toFixed(1)} / {maxVolume.toFixed(1)} {t.unit_m3}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-field overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${volOver ? 'bg-danger' : 'bg-accent'}`}
                style={{ width: `${Math.min(100, Math.max(0, volPct))}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Cold-start hub (when no cargo is loaded yet): replaces the empty "Nowy projekt" card
 * with an interactive 3-van preview + 3 clickable realistic 3D demo scenarios.
 */
function FirstLoadHub({
  vehicles,
  initialVehicleId,
  onStartEmpty,
  onLoadDemo,
}: {
  vehicles: Vehicle[];
  initialVehicleId: VehicleId;
  onStartEmpty: (vehicleId: VehicleId) => void;
  onLoadDemo?: (scenario: DemoScenario) => void;
}) {
  const { t } = useSettings();
  const [selectedId, setSelectedId] = useState<VehicleId>(initialVehicleId);
  const selectedVehicle = vehicles.find(v => v.id === selectedId) ?? vehicles[0];

  const steps = [
    [t.dash_step1, t.dash_step1_sub],
    [t.dash_step2, t.dash_step2_sub],
    [t.dash_step3, t.dash_step3_sub],
  ];

  return (
    <section className="ns-panel p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-[19px] font-bold text-ink">{t.dash_first_title}</h2>
          <p className="text-[14px] text-muted mt-0.5">{t.dash_first_sub}</p>
        </div>
      </div>

      <div className="mt-5 grid lg:grid-cols-[minmax(300px,420px)_1fr] gap-5 lg:gap-7 items-stretch">
        {/* Left: live van switcher + cutaway + open empty planner */}
        <div className="rounded-control bg-field/70 border border-line/70 p-4 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t.modal_vehicle}>
            {vehicles.map(v => {
              const active = v.id === selectedVehicle.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedId(v.id)}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${
                    active
                      ? 'bg-navy dark:bg-accent text-white'
                      : 'bg-panel text-ink hover:bg-accent-soft border border-line/70'
                  }`}
                >
                  {shortVanName(v)}
                </button>
              );
            })}
          </div>

          <div className="py-1 flex items-center justify-center min-h-[146px]">
            <VanLoadPreview vehicle={selectedVehicle} placed={[]} />
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted tabular-nums">
              <span className="font-semibold text-ink">{selectedVehicle.name}</span>
              <span>
                {fmtMeters(selectedVehicle.length)} × {fmtMeters(selectedVehicle.width)} × {fmtMeters(selectedVehicle.height)} {t.modal_m}
                {' · '}
                {selectedVehicle.maxWeight} {t.unit_kg}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onStartEmpty(selectedVehicle.id)}
              className="ns-btn-primary w-full h-10 text-[14px]"
            >
              {t.dash_open_empty}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {/* Right: 3 realistic clickable 3D demo scenarios */}
        <div className="flex flex-col justify-between gap-3">
          <div className="text-[13px] font-semibold text-muted">{t.dash_demos_title}</div>
          <div className="grid sm:grid-cols-3 lg:grid-cols-1 gap-3 flex-1">
            {DEMO_SCENARIOS.map(scenario => {
              const stats = scenarioStats(scenario);
              const van = vehicles.find(v => v.id === scenario.vehicleId);
              return (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => onLoadDemo?.(scenario)}
                  className="group text-left rounded-control bg-panel hover:bg-field/70 border border-line/80 hover:border-accent/50 p-3.5 sm:p-4 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold text-ink group-hover:text-accent transition-colors">
                      {t[scenario.titleKey]}
                    </div>
                    <p className="text-[13px] text-muted mt-0.5 leading-snug">
                      {t[scenario.subKey]}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-2 text-[12px] font-medium text-muted tabular-nums">
                      {van && <span className="px-2 py-0.5 rounded-md bg-field text-ink">{shortVanName(van)}</span>}
                      <span>{stats.units} {t.unit_pcs}</span>
                      <span>· {stats.weightKg} {t.unit_kg}</span>
                      {stats.stops > 1 && (
                        <span className="text-accent font-semibold">· {stats.stops} {t.dash_stops_label}</span>
                      )}
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent flex-shrink-0">
                    <Play size={13} className="fill-current" />
                    {t.dash_demo_run}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact 1-row how-it-works guide */}
      <ol className="mt-5 pt-4 border-t border-line/70 grid sm:grid-cols-3 gap-3.5">
        {steps.map(([title, sub], i) => (
          <li key={title} className="flex items-start gap-2.5">
            <span className="w-6 h-6 flex-shrink-0 rounded-full bg-navy dark:bg-accent text-white text-[12px] font-bold flex items-center justify-center tabular-nums mt-0.5">
              {i + 1}
            </span>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-ink leading-snug">{title}</div>
              <p className="text-[12px] text-muted mt-0.5 leading-snug">{sub}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * Vehicle fleet strip: real catalog vans with key specs and 1-click "Start load".
 */
function FleetSection({
  vehicles,
  onStartVan,
}: {
  vehicles: Vehicle[];
  onStartVan: (vehicleId: VehicleId) => void;
}) {
  const { t } = useSettings();
  return (
    <section aria-labelledby="fleet-heading" className="space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 px-1">
        <h2 id="fleet-heading" className="text-[18px] font-bold text-ink">
          {t.dash_fleet_title}
        </h2>
        <p className="text-[13px] text-muted">{t.dash_fleet_sub}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {vehicles.map(v => {
          const arch = v.wheelArches?.[0];
          const betweenArches = arch ? v.width - arch.intrusionPerSide * 2 : null;
          const vol = v.cargoVolume ?? Number(((v.length * v.width * v.height) / 1e9).toFixed(1));
          return (
            <div
              key={v.id}
              className="ns-panel p-4 flex flex-col justify-between gap-3 hover:shadow-float transition-shadow"
            >
              <div>
                <div className="rounded-control bg-field/70 border border-line/60 px-3 py-2 flex items-center justify-center h-[112px]">
                  <VanLoadPreview vehicle={v} placed={[]} />
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <h3 className="text-[15px] font-bold text-ink truncate">{v.name}</h3>
                  <span className="text-[13px] font-semibold text-accent tabular-nums flex-shrink-0">
                    {vol} {t.unit_m3}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted tabular-nums">
                  <span>{fmtMeters(v.length)} × {fmtMeters(v.width)} × {fmtMeters(v.height)} {t.modal_m}</span>
                  <span>· {t.modal_up_to} {v.maxWeight} {t.unit_kg}</span>
                  <span>
                    · {betweenArches ? `${t.van_between_arches} ${fmtMeters(betweenArches)} ${t.modal_m}` : t.dash_fleet_flat}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartVan(v.id)}
                className="ns-btn-secondary w-full h-9 text-[13px] justify-between px-3.5"
              >
                <span>{t.dash_fleet_start}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function DashboardHome({
  store,
  projects,
  currentId,
  projectName,
  dirty,
  saveState,
  onContinue,
  onOpenSteps,
  onSave,
  onNewProject,
  onLoadDemo,
  onOpen,
  onDuplicate,
  onDelete,
  onShowAll,
  onImport,
}: {
  store: CargoStore;
  projects: ProjectsState;
  currentId: string;
  projectName: string;
  dirty: boolean;
  saveState?: 'idle' | 'saving' | 'error';
  onContinue: () => void;
  onOpenSteps?: () => void;
  onSave?: () => void;
  onNewProject: (name: string, vehicleId: VehicleId) => void;
  onLoadDemo?: (scenario: DemoScenario) => void;
  onOpen: (id: string) => void;
  onDuplicate?: (p: ProjectSummary) => void;
  onDelete?: (p: ProjectSummary) => void;
  onShowAll: () => void;
  onImport: (text: string) => boolean;
}) {
  const { t } = useSettings();
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState<ProjectFilter>('all');
  const vehicles = useMemo(() => vehicleService.getAll(), []);

  const hasCargo = store.cargoItems.length > 0;
  const showRecent = !projects.loaded || projects.failed || projects.list.length > 0;

  const filteredProjects = useMemo(() => {
    if (filter === 'attention') return projects.list.filter(projectNeedsAttention);
    if (filter === 'draft') return projects.list.filter(p => !p.planned);
    return projects.list;
  }, [projects.list, filter]);

  const attentionCount = useMemo(() => projects.list.filter(projectNeedsAttention).length, [projects.list]);
  const draftCount = useMemo(() => projects.list.filter(p => !p.planned).length, [projects.list]);

  function handleQuickStartVan(vehicleId: VehicleId) {
    onNewProject('', vehicleId);
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden min-w-0 bg-page">
      {showModal && (
        <NewProjectModal
          onConfirm={(name, vid) => { setShowModal(false); onNewProject(name, vid); }}
          onClose={() => setShowModal(false)}
        />
      )}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5 sm:space-y-6">
          <BrandHero
            vehicles={vehicles}
            onNew={() => setShowModal(true)}
            onQuickStartVan={handleQuickStartVan}
            onImport={onImport}
            onTryDemo={onLoadDemo ? () => onLoadDemo(DEMO_SCENARIOS[0]) : undefined}
          />

          {hasCargo ? (
            <CurrentProject
              store={store}
              projectName={projectName}
              dirty={dirty}
              saveState={saveState}
              onContinue={onContinue}
              onOpenSteps={onOpenSteps}
              onSave={onSave}
            />
          ) : (
            <FirstLoadHub
              vehicles={vehicles}
              initialVehicleId={store.vehicleId}
              onStartEmpty={handleQuickStartVan}
              onLoadDemo={onLoadDemo}
            />
          )}

          {showRecent && (
            <section aria-labelledby="recent-projects-heading" className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 id="recent-projects-heading" className="text-[18px] font-bold text-ink">
                    {t.dash_recent}
                  </h2>

                  {projects.list.length > 1 && (attentionCount > 0 || draftCount > 0) && (
                    <div className="flex items-center gap-1" role="group" aria-label={t.dash_recent}>
                      {([
                        ['all', t.dash_filter_all, projects.list.length],
                        ...(attentionCount > 0 ? [['attention', t.dash_filter_attention, attentionCount]] : []),
                        ...(draftCount > 0 ? [['draft', t.dash_filter_draft, draftCount]] : []),
                      ] as [ProjectFilter, string, number][]).map(([key, label, count]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setFilter(key)}
                          className={`px-2.5 py-1 rounded-lg text-[12px] font-semibold transition-colors tabular-nums ${
                            filter === key
                              ? 'bg-navy dark:bg-accent text-white'
                              : 'bg-panel text-muted hover:text-ink border border-line/70'
                          }`}
                        >
                          {label} ({count})
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {projects.list.length > 0 && (
                  <button
                    type="button"
                    onClick={onShowAll}
                    className="text-[14px] text-accent hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    {t.dash_all} ({projects.list.length})
                    <ChevronRight size={15} />
                  </button>
                )}
              </div>

              <ProjectsBox
                projects={{ ...projects, list: filteredProjects }}
                currentId={currentId}
                onOpen={onOpen}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
                limit={5}
                variant="cards"
              />
            </section>
          )}

          <FleetSection vehicles={vehicles} onStartVan={handleQuickStartVan} />
        </div>
      </main>
    </div>
  );
}

export function ProjectsView({ projects, currentId, onOpen, onDuplicate, onDelete, onImport }: {
  projects: ProjectsState;
  currentId: string;
  onOpen: (id: string) => void;
  onDuplicate?: (p: ProjectSummary) => void;
  onDelete: (p: ProjectSummary) => void;
  onImport: (text: string) => boolean;
}) {
  const { t } = useSettings();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const found = q ? projects.list.filter(p => `${p.name} ${p.vehicleName}`.toLowerCase().includes(q)) : projects.list;

  return (
    <div className="flex-1 flex flex-col overflow-hidden min-w-0 bg-page">
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h1 className="text-[24px] font-bold text-ink">{t.nav_projects}</h1>
            {projects.list.length > 0 && (
              <label className="relative w-full sm:w-80">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={t.projects_search}
                  aria-label={t.projects_search}
                  className="ns-input pl-10 pr-4 bg-panel"
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 min-w-0">
              {q && found.length === 0 ? (
                <div className="ns-panel px-6 py-10 text-center">
                  <p className="text-[15px] text-muted">{t.projects_none_found}</p>
                </div>
              ) : (
                <ProjectsBox
                  projects={{ ...projects, list: found }}
                  currentId={currentId}
                  onOpen={onOpen}
                  onDuplicate={onDuplicate}
                  onDelete={onDelete}
                  variant="rows"
                />
              )}
            </div>

            <div className="ns-panel p-5 sm:p-6 min-w-0">
              <h2 className="text-[18px] font-bold text-ink mb-4">{t.projects_import}</h2>
              <ImportDrop onImport={onImport} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
