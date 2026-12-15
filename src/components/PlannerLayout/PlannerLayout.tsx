import type { CargoStore } from '../../hooks/useCargoStore';
import { ContainerView } from '../ContainerView/ContainerView';
import { LeftPanel } from '../LeftPanel/LeftPanel';
import { RightPanel } from '../RightPanel/RightPanel';

/** Three columns on a desktop; on narrow screens the 3D view comes first and the panels below it. */
export function PlannerLayout({ store, projectName }: { store: CargoStore; projectName: string }) {
  return (
    <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <LeftPanel store={store} />
      <ContainerView store={store} />
      <RightPanel store={store} projectName={projectName} />
    </div>
  );
}
