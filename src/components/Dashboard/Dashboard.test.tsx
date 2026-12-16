// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SettingsProvider } from '../../contexts/SettingsContext';
import { useCargoStore } from '../../hooks/useCargoStore';
import type { ProjectSummary } from '../../services/projectService';
import { DashboardHome } from './Dashboard';

vi.mock('../../lib/supabase', () => ({ supabase: {} }));

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const project = (id: string, looseCount: number): ProjectSummary => ({
  id, name: id, savedAt: '2026-12-16T08:30:00Z', vehicleName: 'Furgon S', units: 4, planned: true,
  summary: { volPct: 74, massPct: 40, placedCount: 4, unplacedCount: 0, looseCount, stopsCount: 1 },
});

function Home({ list }: { list: ProjectSummary[] }) {
  const store = useCargoStore();
  return (
    <SettingsProvider>
      <DashboardHome
        store={store} projects={{ list, loaded: true, failed: false }} currentId="" projectName="" dirty={false}
        onContinue={() => {}} onNewProject={() => {}} onOpen={() => {}} onShowAll={() => {}} onImport={() => true}
      />
    </SettingsProvider>
  );
}

it('shows all projects again when the chosen filter loses its last one', () => {
  const calm = [project('Meble', 0), project('Biuro', 0)];
  const { rerender } = render(<Home list={[...calm, project('AGD', 2)]} />);
  fireEvent.click(screen.getByRole('button', { name: 'Wymaga uwagi (1)' }));
  expect(screen.getByText('AGD')).toBeTruthy();
  expect(screen.queryByText('Meble')).toBeNull();

  rerender(<Home list={calm} />);
  expect(screen.getByText('Meble')).toBeTruthy();
  expect(screen.getByText('Biuro')).toBeTruthy();
});

it('names the straps and the save date of a calculated project', () => {
  render(<Home list={[project('AGD', 2)]} />);
  expect(screen.getByText('pasy: 2 szt.')).toBeTruthy();
  expect(document.querySelector('time')?.textContent).toContain('16.12.2026');
});
