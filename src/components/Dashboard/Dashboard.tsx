// Home page and the project list — the data (saved projects) comes from CargoApp.
import { useRef, useState } from 'react';
import { ArrowRight, ChevronRight, Plus, Search, Truck } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import type { CargoStore } from '../../hooks/useCargoStore';
import type { ProjectSummary } from '../../services/projectService';
import type { VehicleId } from '../../types';
import { ImportDrop } from '../ImportDrop/ImportDrop';
import { NaStykKick, type NaStykKickHandle } from '../NaStykKick';
import { NewProjectModal } from '../NewProjectModal/NewProjectModal';
import { ProjectList } from '../ProjectList/ProjectList';

export interface ProjectsState {
  list: ProjectSummary[];
  loaded: boolean;
  failed: boolean;
}

const card = 'bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden';
const primaryBtn = 'inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors';

function ProjectsBox({ projects, currentId, onOpen, onDelete, limit }: {
  projects: ProjectsState; currentId: string; onOpen: (id: string) => void;
  onDelete?: (p: ProjectSummary) => void; limit?: number;
}) {
  const { t } = useSettings();
  return (
    <>
      {!projects.loaded ? (
        <div className="flex justify-center py-10">
          <span className="w-6 h-6 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
        </div>
      ) : projects.failed ? (
        <p className="px-6 py-8 text-sm text-center text-red-500" role="alert">{t.projects_load_error}</p>
      ) : (
        <ProjectList projects={limit ? projects.list.slice(0, limit) : projects.list} currentId={currentId} onOpen={onOpen} onDelete={onDelete} />
      )}
    </>
  );
}

/** Brand banner: what the app does and the main action; the NaStyk kick plays on arrival, click it to replay. */
function BrandHero({ onNew }: { onNew: () => void }) {
  const { t } = useSettings();
  const kick = useRef<NaStykKickHandle>(null);
  return (
    // Always light: the logo is navy on white, also in dark mode.
    <section className="rounded-2xl border border-gray-200 dark:border-slate-700 bg-[#F5F6F9] dark:bg-slate-100 overflow-hidden flex flex-col-reverse md:flex-row items-center gap-6 px-8 py-5">
      <div className="flex-1 min-w-0 w-full">
        <h2 className="text-2xl xl:text-3xl font-bold text-[#000D38] mb-1.5">{t.dash_hero_title}</h2>
        <p className="text-sm text-slate-600 mb-4">{t.dash_hero_sub}</p>
        <button type="button" onClick={onNew} className={primaryBtn}><Plus size={16} />{t.dash_new_project}</button>
      </div>
      <button type="button" onClick={() => kick.current?.play()} aria-label={t.dash_replay} title={t.dash_replay}
        className="w-full md:w-1/2 max-w-lg rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
        <NaStykKick ref={kick} autoPlay className="w-full h-auto max-h-44" />
      </button>
    </section>
  );
}

function Meter({ label, share, text }: { label: string; share: number; text: string }) {
  return (
    <div className="min-w-0">
      <div className="flex justify-between gap-2 text-xs mb-1">
        <span className="text-gray-600 dark:text-slate-300">{label}</span>
        <span className="tabular-nums text-gray-900 dark:text-gray-100 font-medium truncate">{text}</span>
      </div>
      <div className="h-2 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden">
        <div className={`h-full rounded-full ${share > 1 ? 'bg-amber-500' : 'bg-blue-600'}`} style={{ width: `${Math.min(100, share * 100)}%` }} />
      </div>
    </div>
  );
}

/** The project that is open right now — one click back to work. */
function CurrentProject({ store, projectName, dirty, onContinue }: {
  store: CargoStore; projectName: string; dirty: boolean; onContinue: () => void;
}) {
  const { t } = useSettings();
  const { vehicle, plan, placed, totalItems, totalWeight, cargoVolume, maxVolume } = store;
  return (
    <section className={`${card} p-5 flex flex-col lg:flex-row lg:items-center gap-5`}>
      <div className="flex items-center gap-4 lg:w-2/5 min-w-0">
        <div className="w-24 h-16 flex-shrink-0 rounded-xl bg-gray-100 dark:bg-slate-200 flex items-center justify-center p-1.5">
          {vehicle.images?.side ? <img src={vehicle.images.side} alt="" className="w-full h-full object-contain" /> : <Truck size={26} className="text-gray-500" />}
        </div>
        <div className="min-w-0">
          <div className="text-xs text-gray-500 dark:text-slate-400">{t.dash_continue_title}{dirty && <span className="text-amber-700 dark:text-amber-400"> · {t.header_dirty}</span>}</div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate" title={projectName}>{projectName}</h2>
          <div className="text-xs text-gray-600 dark:text-slate-300 truncate">
            {plan ? t.dash_plan_ready.replace('{p}', String(placed.length)).replace('{n}', String(totalItems)) : `${totalItems} ${t.unit_pcs} · ${t.dash_plan_missing}`}
          </div>
        </div>
      </div>
      <div className="flex-1 grid sm:grid-cols-2 gap-x-6 gap-y-3">
        <Meter label={t.right_volume_short} share={cargoVolume / maxVolume} text={`${cargoVolume.toFixed(1)} / ${maxVolume.toFixed(1)} ${t.unit_m3}`} />
        <Meter label={t.right_mass_short} share={totalWeight / vehicle.maxWeight} text={`${Math.round(totalWeight)} / ${vehicle.maxWeight} ${t.unit_kg}`} />
      </div>
      <button onClick={onContinue}
        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-blue-600 dark:border-blue-500 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 text-sm font-semibold transition-colors flex-shrink-0">
        {t.dash_continue}<ArrowRight size={15} />
      </button>
    </section>
  );
}

/** Shown to a new user instead of an empty page. */
function HowItWorks() {
  const { t } = useSettings();
  const steps = [[t.dash_step1, t.dash_step1_sub], [t.dash_step2, t.dash_step2_sub], [t.dash_step3, t.dash_step3_sub]];
  return (
    <section className={`${card} p-6`}>
      <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-4">{t.dash_how}</h2>
      <ol className="grid md:grid-cols-3 gap-6">
        {steps.map(([title, sub], i) => (
          <li key={title} className="flex gap-3">
            <span className="w-7 h-7 flex-shrink-0 rounded-full bg-[#000D38] dark:bg-blue-600 text-white text-sm font-semibold flex items-center justify-center">{i + 1}</span>
            <div>
              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{title}</div>
              <p className="text-xs text-gray-600 dark:text-slate-300 mt-0.5">{sub}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function DashboardHome({ store, projects, currentId, projectName, dirty, onContinue, onNewProject, onOpen, onShowAll, onImport }: {
  store: CargoStore;
  projects: ProjectsState;
  currentId: string;
  projectName: string;
  dirty: boolean;
  onContinue: () => void;
  onNewProject: (name: string, vehicleId: VehicleId) => void;
  onOpen: (id: string) => void;
  onShowAll: () => void;
  onImport: (text: string) => boolean;
}) {
  const { t } = useSettings();
  const [showModal, setShowModal] = useState(false);
  const hasWork = store.cargoItems.length > 0;
  return (
    <div className="flex-1 flex flex-col overflow-hidden min-w-0 bg-gray-50 dark:bg-slate-900">
      {showModal && (
        <NewProjectModal
          onConfirm={(name, vid) => { setShowModal(false); onNewProject(name, vid); }}
          onClose={() => setShowModal(false)}
        />
      )}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-5 xl:p-8 space-y-5">
          <h1 className="sr-only">{t.dash_title}</h1>
          <BrandHero onNew={() => setShowModal(true)} />
          {hasWork && <CurrentProject store={store} projectName={projectName} dirty={dirty} onContinue={onContinue} />}
          {!hasWork && projects.loaded && !projects.failed && projects.list.length === 0 && <HowItWorks />}

          <div className="grid lg:grid-cols-3 gap-5 items-start">
            <section className={`${card} lg:col-span-2`}>
              <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">{t.dash_recent}</h2>
                {projects.list.length > 0 && (
                  <button onClick={onShowAll} className="text-xs text-blue-700 dark:text-blue-400 hover:underline font-medium flex items-center gap-1">
                    {t.dash_all} ({projects.list.length}) <ChevronRight size={12} />
                  </button>
                )}
              </div>
              <ProjectsBox projects={projects} currentId={currentId} onOpen={onOpen} limit={5} />
            </section>
            <section className={`${card} p-5`}>
              <h2 className="font-semibold text-gray-900 dark:text-gray-100 text-sm mb-3">{t.projects_import}</h2>
              <ImportDrop onImport={onImport} />
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

export function ProjectsView({ projects, currentId, onOpen, onDelete, onImport }: {
  projects: ProjectsState; currentId: string;
  onOpen: (id: string) => void; onDelete: (p: ProjectSummary) => void; onImport: (text: string) => boolean;
}) {
  const { t } = useSettings();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const found = q ? projects.list.filter(p => `${p.name} ${p.vehicleName}`.toLowerCase().includes(q)) : projects.list;
  return (
    <div className="flex-1 flex flex-col overflow-hidden min-w-0 bg-gray-50 dark:bg-slate-900">
      <header className="h-14 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between gap-4 px-5 xl:px-8 flex-shrink-0">
        <h1 className="font-bold text-gray-900 dark:text-gray-100">{t.nav_projects}</h1>
        {projects.list.length > 0 && (
          <label className="relative w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t.projects_search} aria-label={t.projects_search}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 focus:outline-none focus:border-blue-500" />
          </label>
        )}
      </header>
      <main className="flex-1 overflow-y-auto p-5 xl:p-8 grid lg:grid-cols-3 gap-5 content-start items-start">
        <div className={`${card} lg:col-span-2`}>
          {q && found.length === 0
            ? <p className="px-6 py-8 text-sm text-center text-gray-500 dark:text-slate-400">{t.projects_none_found}</p>
            : <ProjectsBox projects={{ ...projects, list: found }} currentId={currentId} onOpen={onOpen} onDelete={onDelete} />}
        </div>
        <div className={`${card} p-5`}>
          <h2 className="font-semibold text-gray-800 dark:text-gray-200 text-sm mb-4">{t.projects_import}</h2>
          <ImportDrop onImport={onImport} />
        </div>
      </main>
    </div>
  );
}
