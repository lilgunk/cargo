import { useEffect, useMemo, useState } from 'react';
import type { CargoStore } from '../../hooks/useCargoStore';
import { useSettings } from '../../contexts/SettingsContext';
import { ContainerView } from '../ContainerView/ContainerView';
import { LeftPanel } from '../LeftPanel/LeftPanel';
import { RightPanel } from '../RightPanel/RightPanel';
import type { ViewInsets } from '../Van3D/vanScene';

function useBreakpoint(): 'mobile' | 'lg' | 'xl' {
  const get = () => {
    if (typeof window === 'undefined') return 'xl';
    if (window.innerWidth >= 1280) return 'xl';
    if (window.innerWidth >= 1024) return 'lg';
    return 'mobile';
  };
  const [bp, setBp] = useState<'mobile' | 'lg' | 'xl'>(get);
  useEffect(() => {
    const onResize = () => setBp(get());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return bp;
}

/**
 * Desktop: full-viewport 3D scene with floating Left (344px) and Right (296px) panels.
 * Tablet & Phone: 3D scene on top, StepBar & 1-line Legend directly below, then Cargo/Result tabs
 * in normal vertical flow with zero overlap of the 3D scene.
 */
export function PlannerLayout({ store, projectName }: { store: CargoStore; projectName: string }) {
  const { t } = useSettings();
  const bp = useBreakpoint();
  const [mobileTab, setMobileTab] = useState<'cargo' | 'result'>('cargo');

  const hasPlan = !!store.plan;
  const hasAlert = hasPlan && (store.loose.size > 0 || store.unplaced.length > 0);

  // Safe area insets so the 3D Sprinter sits centered and 100% visible between floating panels
  const insets = useMemo<ViewInsets>(() => {
    if (bp === 'mobile') return { left: 0, right: 0, top: 0, bottom: 0 };
    if (bp === 'lg') return { left: 328, right: 288, top: 68, bottom: hasPlan ? 156 : 96 };
    return { left: 372, right: 324, top: 68, bottom: hasPlan ? 156 : 96 };
  }, [bp, hasPlan]);

  return (
    <div className="relative flex-1 min-h-0 min-w-0 flex flex-col overflow-y-auto lg:overflow-hidden bg-page lg:bg-scene">
      {/* 3D scene (full-bleed behind floating panels on desktop; clean top stack on mobile/tablet) */}
      <ContainerView store={store} floatingDesktop insets={insets} />

      {/* Desktop floating Left & Right panels */}
      {bp !== 'mobile' && <LeftPanel
        store={store}
        className="lg:w-[304px] xl:w-[344px] absolute left-4 top-4 bottom-4 z-20"
      />}
      {bp !== 'mobile' && <RightPanel
        store={store}
        projectName={projectName}
        className="lg:w-[264px] xl:w-[296px] absolute right-4 top-4 bottom-4 z-20"
      />}

      {/* Mobile & Tablet normal vertical flow below StepBar: Cargo / Result tabs */}
      {bp === 'mobile' && <div className="px-3 pt-3 pb-6 space-y-3 bg-page">
        <div
          className="bg-panel rounded-control shadow-panel p-1 grid grid-cols-2 gap-1"
          role="tablist"
          aria-label={t.nav_optimization}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'cargo'}
            onClick={() => setMobileTab('cargo')}
            className={`h-11 rounded-[9px] text-[15px] font-semibold transition-colors inline-flex items-center justify-center gap-2 ${
              mobileTab === 'cargo'
                ? 'bg-accent text-white'
                : 'text-muted hover:text-ink hover:bg-field'
            }`}
          >
            <span>{t.planner_tab_cargo}</span>
            <span
              className={`px-2 py-0.5 rounded-lg text-[13px] tabular-nums ${
                mobileTab === 'cargo' ? 'bg-white/20 text-white' : 'bg-field text-ink'
              }`}
            >
              {store.totalItems}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'result'}
            onClick={() => setMobileTab('result')}
            className={`h-11 rounded-[9px] text-[15px] font-semibold transition-colors inline-flex items-center justify-center gap-2 ${
              mobileTab === 'result'
                ? 'bg-accent text-white'
                : 'text-muted hover:text-ink hover:bg-field'
            }`}
          >
            <span>{t.planner_tab_result}</span>
            {hasAlert && (
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  mobileTab === 'result' ? 'bg-white' : 'bg-danger'
                }`}
                aria-hidden="true"
              />
            )}
          </button>
        </div>

        {mobileTab === 'cargo' ? (
          <LeftPanel store={store} className="w-full" />
        ) : (
          <RightPanel store={store} projectName={projectName} className="w-full" />
        )}
      </div>}
    </div>
  );
}
