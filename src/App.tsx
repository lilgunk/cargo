import { useState, useEffect, useRef } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { useSettings } from './contexts/SettingsContext';
import AuthPage from './pages/AuthPage';
import AdminPage from './pages/AdminPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import { useCargoStore } from './hooks/useCargoStore';
import { NavSidebar } from './components/NavSidebar/NavSidebar';
import { Header } from './components/Header/Header';
import { PlannerLayout } from './components/PlannerLayout/PlannerLayout';
import { DashboardHome, ProjectsView } from './components/Dashboard/Dashboard';
import type { ProjectsState } from './components/Dashboard/Dashboard';
import { NewProjectModal } from './components/NewProjectModal/NewProjectModal';
import { SettingsView } from './components/SettingsView/SettingsView';
import type { DemoScenario } from './data/demoScenarios';
import { buildProject, download, parseProject, planToCsv, projectService, slugify } from './services/projectService';
import type { ProjectSummary, SavedProject } from './services/projectService';
import { vehicleService } from './services/vehicleService';
import type { CargoItem, VehicleId } from './types';

/** What "saved" means: name, vehicle, cargo and whether a plan exists. */
const signature = (name: string, vehicleId: string, cargo: CargoItem[], planned: number | null) =>
  JSON.stringify([name, vehicleId, cargo, planned]);

function CargoApp() {
  const store = useCargoStore();
  const { t } = useSettings();
  const [activeTab, setActiveTab] = useState('home');
  const [projectName, setProjectName] = useState('');
  const [projectId, setProjectId] = useState<string>(() => crypto.randomUUID());
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [savedSig, setSavedSig] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'error'>('idle');
  const [projects, setProjects] = useState<ProjectsState>({ list: [], loaded: false, failed: false });
  const [reload, setReload] = useState(0);
  const [showQuickModal, setShowQuickModal] = useState(false);
  const pendingOptimizeRef = useRef(false);
  const refreshProjects = () => setReload(n => n + 1);

  const { loadProject } = store;
  function openProject(p: SavedProject, saved: boolean) {
    loadProject(p);
    setProjectName(p.name);
    setProjectId(saved ? p.id : crypto.randomUUID()); // an imported file becomes a new project
    setLastSaved(saved ? new Date(p.savedAt) : null);
    setSavedSig(saved ? signature(p.name, p.vehicle.id, p.cargoItems, p.plan?.placed.length ?? null) : null);
    setSaveState('idle');
  }

  const name = projectName || t.modal_title;
  const currentSig = signature(name, store.vehicleId, store.cargoItems, store.plan?.placed.length ?? null);
  const dirty = currentSig !== savedSig && (store.cargoItems.length > 0 || savedSig !== null);
  const mayLeave = () => !dirty || confirm(t.unsaved_confirm);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // The user's projects; the newest one is opened once, on start.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    let active = true;
    projectService.list()
      .then(list => { if (active) setProjects({ list, loaded: true, failed: false }); })
      .catch(() => { if (active) setProjects(p => ({ ...p, loaded: true, failed: true })); });
    return () => { active = false; };
  }, [reload]);
  useEffect(() => {
    if (restored || !projects.loaded) return;
    let active = true;
    const newest = projects.list[0];
    if (newest) {
      projectService.get(newest.id)
        .then(p => { if (active && p) openProject(p, true); })
        .catch(() => { /* offline: start with an empty project */ })
        .finally(() => { if (active) setRestored(true); });
    } else {
      queueMicrotask(() => { if (active) setRestored(true); });
    }
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, after the first list
  }, [projects.loaded]);

  async function handleOpen(id: string) {
    if (id === projectId) { setActiveTab('optimization'); return; }
    if (!mayLeave()) return;
    try {
      const p = await projectService.get(id);
      if (!p) return;
      openProject(p, true);
      setActiveTab('optimization');
    } catch {
      setProjects(s => ({ ...s, failed: true }));
    }
  }

  async function handleDelete(p: ProjectSummary) {
    if (!confirm(t.projects_confirm_delete.replace('{name}', p.name))) return;
    try {
      await projectService.remove(p.id);
      if (p.id === projectId) { setLastSaved(null); setSavedSig(null); } // the open project is now unsaved
      refreshProjects();
    } catch {
      setProjects(s => ({ ...s, failed: true }));
    }
  }

  async function handleDuplicate(p: ProjectSummary) {
    try {
      const full = await projectService.get(p.id);
      if (!full) return;
      const copyName = `${full.name} ${t.projects_copy_suffix}`.slice(0, 120);
      const copy: SavedProject = {
        ...full,
        id: crypto.randomUUID(),
        name: copyName,
        savedAt: new Date().toISOString(),
      };
      await projectService.save(copy);
      refreshProjects();
    } catch {
      setProjects(s => ({ ...s, failed: true }));
    }
  }

  function handleLoadDemo(scenario: DemoScenario) {
    if (!mayLeave()) return;
    const v = vehicleService.getById(scenario.vehicleId) ?? vehicleService.getDefault();
    const demoName = t[scenario.titleKey];
    const demoProject = buildProject(crypto.randomUUID(), demoName, v, scenario.cargoItems, null);
    pendingOptimizeRef.current = true;
    openProject(demoProject, false);
    setActiveTab('optimization');
  }

  useEffect(() => {
    if (!pendingOptimizeRef.current || store.cargoItems.length === 0) return;
    pendingOptimizeRef.current = false;
    void store.optimize();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once right after demo load
  }, [store.cargoItems, store.vehicleId]);

  function handleOpenSteps() {
    if (store.plan && store.placed.length > 0) store.setStep(1);
    setActiveTab('optimization');
  }

  function handleImport(text: string): boolean {
    try {
      const p = parseProject(text);
      if (!mayLeave()) return true; // a valid file, the user decided to stay
      openProject(p, false);
      setActiveTab('optimization');
      return true;
    } catch {
      return false;
    }
  }

  function handleNewProject(name: string, vehicleId: VehicleId) {
    if (!mayLeave()) return;
    store.clearAll(vehicleId);
    setProjectName(name);
    setProjectId(crypto.randomUUID());
    setLastSaved(null);
    setSavedSig(null);
    setSaveState('idle');
    setActiveTab('optimization');
  }

  async function handleSave() {
    const now = new Date();
    setSaveState('saving');
    try {
      await projectService.save(buildProject(projectId, name, store.vehicle, store.cargoItems, store.plan, now));
      setLastSaved(now);
      setSavedSig(currentSig);
      setProjectName(name);
      setSaveState('idle');
      refreshProjects();
    } catch {
      setSaveState('error');
    }
  }

  function handleExportJson() {
    const project = buildProject(projectId, name, store.vehicle, store.cargoItems, store.plan);
    download(`${slugify(name)}.nastyk.json`, JSON.stringify(project, null, 2), 'application/json');
  }

  function handleExportCsv() {
    if (store.plan) download(`${slugify(name)}-plan.csv`, planToCsv(store.plan), 'text/csv;charset=utf-8');
  }

  // Ctrl/Cmd + S saves the project while the planner is open
  useEffect(() => {
    if (activeTab !== 'optimization') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { e.preventDefault(); if (saveState !== 'saving') void handleSave(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const plannerHeader = activeTab === 'optimization' ? (
    <Header
      projectName={name}
      onRename={setProjectName}
      dirty={dirty}
      lastSaved={lastSaved}
      saveState={saveState}
      canExportPlan={!!store.plan}
      onSave={handleSave}
      onExportJson={handleExportJson}
      onExportCsv={handleExportCsv}
    />
  ) : undefined;

  return (
    <div className={`h-dvh flex flex-col ${activeTab === 'optimization' ? 'bg-scene' : 'bg-page'} text-ink overflow-hidden`}>
      {showQuickModal && (
        <NewProjectModal
          onConfirm={(n, vid) => { setShowQuickModal(false); handleNewProject(n, vid); }}
          onClose={() => setShowQuickModal(false)}
        />
      )}
      <NavSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        mayLeave={mayLeave}
        plannerSlot={plannerHeader}
        onNewProject={() => setShowQuickModal(true)}
      />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <div key={activeTab} className="flex-1 flex flex-col overflow-hidden min-w-0 animate-fade-in">
          {activeTab === 'settings' ? (
            <SettingsView />
          ) : activeTab === 'projects' ? (
            <ProjectsView
              projects={projects}
              currentId={projectId}
              onOpen={handleOpen}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onImport={handleImport}
            />
          ) : activeTab === 'optimization' ? (
            <PlannerLayout store={store} projectName={name} />
          ) : (
            <DashboardHome
              store={store}
              projects={projects}
              currentId={projectId}
              projectName={name}
              dirty={dirty}
              saveState={saveState}
              onContinue={() => setActiveTab('optimization')}
              onOpenSteps={handleOpenSteps}
              onSave={handleSave}
              onNewProject={handleNewProject}
              onLoadDemo={handleLoadDemo}
              onOpen={handleOpen}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onShowAll={() => setActiveTab('projects')}
              onImport={handleImport}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <div className="min-h-screen bg-page flex items-center justify-center">
      <span className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/app" replace />;
  return <>{children}</>;
}

export default function App() {
  const { user, loading, passwordRecovery } = useAuth();
  if (loading) return <Spinner />;
  // Opened a password-reset link: the only thing to do is to set a new password.
  if (passwordRecovery) return <ResetPasswordPage />;

  return (
    <Routes>
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/login" element={user ? <Navigate to="/app" replace /> : <AuthPage />} />
      <Route path="/dashboard" element={<Navigate to="/app" replace />} />
      <Route path="/app" element={<ProtectedRoute><CargoApp /></ProtectedRoute>} />
      <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
      <Route path="*" element={<Navigate to={user ? '/app' : '/login'} replace />} />
    </Routes>
  );
}
