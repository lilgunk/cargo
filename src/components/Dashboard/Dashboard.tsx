// Home page and the project list — the data (saved projects) comes from CargoApp.
import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  Clock,
  FileText,
  FileUp,
  ListOrdered,
  Package,
  Plus,
  Save,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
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
 * Brand Hero (#000D38): clean, bold slogan, two real actions ("Nowy projekt" + "Importuj"),
 * and the editorial kick illustration (clickable to replay NaStykKick).
 */
function BrandHero({
  onNew,
  onImport,
}: {
  onNew: () => void;
  onImport: (text: string) => boolean;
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
    <section className="relative rounded-panel overflow-hidden bg-navy text-white shadow-panel md:min-h-[256px] lg:min-h-[272px] flex flex-col md:flex-row">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(circle at 78% 54%, rgba(0, 82, 255, 0.22), transparent 52%)',
        }}
      />

      <div className="relative z-10 flex-1 md:max-w-[54%] flex flex-col justify-center px-6 sm:px-9 lg:px-11 py-7 sm:py-8">
        <h1 className="text-[clamp(30px,3.6vw,48px)] font-bold leading-[1.06] tracking-[-0.02em] text-white">
          {(t.dash_hero_title.match(/[^.]+\./g) ?? [t.dash_hero_title]).map(s => (
            <span key={s} className="block">{s.trim()}</span>
          ))}
        </h1>
        <p className="text-[14px] sm:text-[15px] text-[#C2D0F5] mt-2.5 max-w-[440px] leading-relaxed">
          {t.dash_hero_sub}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onNew}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-control bg-[#0052FF] hover:bg-[#1964FF] text-white text-[15px] font-semibold transition-colors"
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

          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            aria-label={t.projects_import}
            onChange={e => { void handleFile(e.target.files?.[0]); e.target.value = ''; }}
          />
        </div>

        {importError && (
          <p className="mt-2.5 text-[13px] font-medium text-[#FF8A8E]" role="alert">
            {t.import_error}
          </p>
        )}
      </div>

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
 * Active project panel modeled directly on the approved reference:
 * Clean typographic metrics without nested boxes, real van cutaway on the left,
 * single volume bar below, and calm operational actions in the header.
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
  const wd = useMemo(
    () => (plan && placed.length > 0 ? weightDistribution(placed, vehicle) : null),
    [plan, placed, vehicle],
  );

  function handleOpenReport() {
    if (!plan) return;
    const stops: Record<string, number> = {};
    for (const c of store.cargoItems) if (c.stop) stops[c.id] = c.stop;
    openReport({ projectName, vehicle, plan, totalUnits: totalItems, stops, t, locale });
  }

  return (
    <section className="ns-panel p-5 sm:p-7">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[19px] font-bold text-ink leading-snug break-words sm:truncate" title={projectName}>
            <span className="text-muted font-medium">{t.dash_continue_title}: </span>
            {projectName}
          </h2>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[13px] text-muted tabular-nums">
            <span className="text-ink/85 font-medium">{vehicle.name}</span>
            <span>· {fmtMeters(vehicle.length)} × {fmtMeters(vehicle.width)} × {fmtMeters(vehicle.height)} {t.modal_m}</span>
            {wd?.lateralImbalance && (
              <span className="text-warn font-medium">· {t.dash_balance_label}: {Math.round(wd.leftShare * 100)}/{Math.round((1 - wd.leftShare) * 100)}</span>
            )}
            {dirty && <span className="text-accent font-medium">· {t.header_dirty}</span>}
          </div>
        </div>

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
            className="ns-btn-primary h-10 px-4 text-[14px] order-first w-full sm:order-none sm:w-auto"
          >
            {plan ? t.dash_open_3d : t.dash_continue}
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      <div className="mt-5 grid md:grid-cols-[minmax(260px,380px)_1fr] gap-6 lg:gap-9 items-center">
        <div className="rounded-control bg-field px-4 py-3.5 flex items-center justify-center min-h-[168px]">
          <VanLoadPreview vehicle={vehicle} placed={plan ? placed : []} />
        </div>

        {/* Clean open metrics — no nested cards or borders */}
        <div className="min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {/* Mass */}
            <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2">
              <div className={`w-10 h-10 rounded-control flex items-center justify-center flex-shrink-0 ${massOver ? 'bg-danger text-white' : 'bg-field text-ink'}`}>
                <Scale size={19} />
              </div>
              <div className="min-w-0">
                <div className={`text-[21px] font-bold leading-tight tabular-nums ${massOver ? 'text-danger' : 'text-ink'}`}>
                  {massPct}% <span className="text-[15px] font-semibold">{t.dash_mass_pct}</span>
                </div>
                <div className="text-[13px] text-muted tabular-nums mt-0.5">
                  {Math.round(activeWeight)} / {vehicle.maxWeight} {t.unit_kg}
                </div>
              </div>
            </div>

            {/* Units / Unplaced */}
            <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2">
              <div className={`w-10 h-10 rounded-control flex items-center justify-center flex-shrink-0 ${unplacedCount > 0 ? 'bg-danger text-white' : 'bg-field text-ink'}`}>
                {unplacedCount > 0 ? <AlertTriangle size={19} /> : <Package size={19} />}
              </div>
              <div className="min-w-0">
                <div className={`text-[21px] font-bold leading-tight tabular-nums ${unplacedCount > 0 ? 'text-danger' : 'text-ink'}`}>
                  {plan ? `${placed.length}/${totalItems}` : totalItems}{' '}
                  <span className="text-[15px] font-semibold">{t.unit_pcs}</span>
                </div>
                <div className={`text-[13px] mt-0.5 ${unplacedCount > 0 ? 'text-danger font-medium' : 'text-muted'}`}>
                  {unplacedCount > 0
                    ? `${unplacedCount} ${t.dash_unplaced_short}`
                    : plan ? t.dash_units_placed : t.dash_units_list}
                </div>
              </div>
            </div>

            {/* Straps */}
            <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2">
              {plan ? (
                looseCount > 0 ? (
                  <>
                    <div className="w-10 h-10 rounded-control bg-danger text-white flex items-center justify-center flex-shrink-0">
                      <ShieldAlert size={19} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[21px] font-bold leading-tight tabular-nums text-danger">
                        {looseCount} <span className="text-[15px] font-semibold">{t.unit_pcs}</span>
                      </div>
                      <div className="text-[13px] text-muted mt-0.5">{t.dash_straps_sub}</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-control bg-ok-soft text-ok flex items-center justify-center flex-shrink-0">
                      <ShieldCheck size={19} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[21px] font-bold leading-tight tabular-nums text-ink">
                        0 <span className="text-[15px] font-semibold">{t.unit_pcs}</span>
                      </div>
                      <div className="text-[13px] text-muted mt-0.5">{t.dash_straps_ok}</div>
                    </div>
                  </>
                )
              ) : (
                <>
                  <div className="w-10 h-10 rounded-control bg-field text-muted flex items-center justify-center flex-shrink-0">
                    <Clock size={19} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[21px] font-bold leading-tight text-ink">—</div>
                    <div className="text-[13px] text-muted mt-0.5">{t.dash_plan_missing}</div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Volume bar */}
          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <span className="text-[14px] font-semibold text-ink tabular-nums">
                {volPct}% {t.dash_volume_pct}
              </span>
              <span className="text-[13px] text-muted tabular-nums">
                {activeVolume.toFixed(1)} / {maxVolume.toFixed(1)} {t.unit_m3}
              </span>
            </div>
            <div className="h-2 rounded-full bg-field overflow-hidden">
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
 * Clean, single-panel start workspace when no cargo is loaded yet.
 * No 3-column card grids, no nested boxes: left side lets you pick a van and open
 * the planner in 1 click; right side is a crisp 3-row list of ready-made 3D examples.
 */
function EmptyStartPanel({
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
  const selected = vehicles.find(v => v.id === selectedId) ?? vehicles[0];
  const arch = selected.wheelArches?.[0];
  const betweenArches = arch ? selected.width - arch.intrusionPerSide * 2 : null;
  const vol = ((selected.length * selected.width * selected.height) / 1e9).toFixed(1);

  return (
    <section className="ns-panel p-5 sm:p-7">
      <div className="grid lg:grid-cols-[minmax(300px,420px)_1fr] gap-7 lg:gap-10 items-start">
        {/* Left: pick a vehicle & open planner */}
        <div>
          <div className="flex items-center gap-1 border-b border-line/70 pb-3" role="radiogroup" aria-label={t.modal_vehicle}>
            {vehicles.map(v => {
              const active = v.id === selected.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedId(v.id)}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${
                    active
                      ? 'bg-accent text-white'
                      : 'text-muted hover:text-ink hover:bg-field'
                  }`}
                >
                  {shortVanName(v)}
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-control bg-field px-4 py-3 flex items-center justify-center h-[160px]">
            <VanLoadPreview vehicle={selected} placed={[]} />
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-2">
            <h2 className="text-[16px] font-bold text-ink">{selected.name}</h2>
            <span className="text-[14px] font-semibold text-ink tabular-nums">{vol} {t.unit_m3}</span>
          </div>
          <p className="text-[13px] text-muted tabular-nums mt-1">
            {fmtMeters(selected.length)} × {fmtMeters(selected.width)} × {fmtMeters(selected.height)} {t.modal_m}
            {' · '}{t.modal_up_to} {selected.maxWeight} {t.unit_kg}
            {' · '}{betweenArches ? `${t.van_between_arches} ${fmtMeters(betweenArches)} ${t.modal_m}` : t.dash_fleet_flat}
          </p>

          <button
            type="button"
            onClick={() => onStartEmpty(selected.id)}
            className="ns-btn-primary mt-4 h-10 px-5 text-[14px]"
          >
            {t.dash_open_empty}
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Right: calm, borderless 3-row list of ready-made 3D examples */}
        <div className="min-w-0 lg:border-l lg:border-line/60 lg:pl-10">
          <h2 className="text-[16px] font-bold text-ink">{t.dash_demos_title}</h2>
          <p className="text-[13px] text-muted mt-1">{t.dash_first_sub}</p>

          <ul className="mt-4 divide-y divide-line/60 border-t border-b border-line/60">
            {DEMO_SCENARIOS.map(scenario => {
              const stats = scenarioStats(scenario);
              const van = vehicles.find(v => v.id === scenario.vehicleId);
              return (
                <li key={scenario.id}>
                  <button
                    type="button"
                    onClick={() => onLoadDemo?.(scenario)}
                    className="group w-full py-3.5 text-left flex items-center justify-between gap-4 hover:bg-field/45 -mx-2 px-2 rounded-control transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-ink group-hover:text-accent transition-colors">
                        {t[scenario.titleKey]}
                      </div>
                      <div className="text-[13px] text-muted mt-0.5 tabular-nums">
                        {van ? `${shortVanName(van)} · ` : ''}
                        {stats.units} {t.unit_pcs} · {stats.weightKg} {t.unit_kg}
                        {stats.stops > 1 ? ` · ${stats.stops} ${t.dash_stops_label}` : ''}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent flex-shrink-0">
                      {t.dash_demo_run}
                      <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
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

  const attention = useMemo(() => projects.list.filter(projectNeedsAttention), [projects.list]);
  const drafts = useMemo(() => projects.list.filter(p => !p.planned), [projects.list]);
  const filters = ([
    ['all', t.dash_filter_all, projects.list],
    ['attention', t.dash_filter_attention, attention],
    ['draft', t.dash_filter_draft, drafts],
  ] as [ProjectFilter, string, ProjectSummary[]][]).filter(([key, , list]) => key === 'all' || list.length > 0);
  // The chosen filter can lose its last project (deleted, recalculated): fall back to all of them.
  const [activeFilter, , filteredProjects] = filters.find(([key]) => key === filter) ?? filters[0];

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
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6">
          <BrandHero
            onNew={() => setShowModal(true)}
            onImport={onImport}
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
            <EmptyStartPanel
              vehicles={vehicles}
              initialVehicleId={store.vehicleId}
              onStartEmpty={handleQuickStartVan}
              onLoadDemo={onLoadDemo}
            />
          )}

          {showRecent && (
            <section aria-labelledby="recent-projects-heading" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 id="recent-projects-heading" className="text-[18px] font-bold text-ink">
                    {t.dash_recent}
                  </h2>

                  {projects.list.length > 1 && filters.length > 1 && (
                    <div className="flex items-center gap-1" role="group" aria-label={t.dash_recent}>
                      {filters.map(([key, label, list]) => (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={activeFilter === key}
                          onClick={() => setFilter(key)}
                          className={`px-2.5 py-1 rounded-lg text-[13px] font-medium transition-colors tabular-nums ${
                            activeFilter === key
                              ? 'bg-accent-soft text-accent font-semibold'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          {label} ({list.length})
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
