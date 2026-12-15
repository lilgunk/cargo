import { useState } from 'react';
import { AlertCircle, Check, ChevronDown, Download, FileJson, FileSpreadsheet, Save } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';

export interface HeaderProps {
  projectName: string;
  onRename: (name: string) => void;
  /** changed since the last save */
  dirty: boolean;
  lastSaved: Date | null;
  saveState: 'idle' | 'saving' | 'error';
  canExportPlan: boolean;
  onSave: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
}

/** Inline planner project controls rendered inside the unified 60px top bar. */
export function Header({
  projectName, onRename, dirty, lastSaved, saveState, canExportPlan, onSave, onExportJson, onExportCsv,
}: HeaderProps) {
  const { t, lang } = useSettings();
  const [menu, setMenu] = useState(false);
  const locale = lang === 'pl' ? 'pl-PL' : lang === 'ru' ? 'ru-RU' : 'en-GB';
  const btn = 'inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-control text-[13px] sm:text-[14px] font-medium text-ink bg-field hover:bg-accent-soft transition-colors flex-shrink-0 whitespace-nowrap';

  return (
    <div className="flex-1 min-w-0 flex items-center gap-2 sm:gap-3">
      <div className="flex flex-col flex-1 min-w-0">
        <input
          key={projectName}
          defaultValue={projectName}
          maxLength={120}
          aria-label={t.modal_name}
          title={t.header_rename}
          onBlur={e => { const v = e.target.value.trim(); if (v) onRename(v); else e.target.value = projectName; }}
          onKeyDown={e => {
            if (e.key === 'Enter') e.currentTarget.blur();
            if (e.key === 'Escape') { e.currentTarget.value = projectName; e.currentTarget.blur(); }
          }}
          className="w-full sm:max-w-xs -ml-1.5 px-1.5 py-0.5 rounded-lg text-[14px] sm:text-[15px] font-semibold truncate bg-transparent text-ink border border-transparent hover:border-line focus:border-accent focus:bg-field focus:outline-none"
        />
        <span
          className={`text-[12px] sm:text-[13px] leading-tight truncate ${
            saveState === 'error' ? 'text-danger' : dirty && saveState === 'idle' ? 'text-accent font-medium' : 'text-muted'
          }`}
          role="status"
        >
          {saveState === 'saving' ? t.header_saving
            : saveState === 'error' ? t.header_save_error
            : dirty ? t.header_dirty
            : lastSaved
              ? `${t.header_last_save} ${lastSaved.toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
              : t.header_not_saved}
        </span>
      </div>

      <button
        type="button"
        onClick={onSave}
        disabled={saveState === 'saving'}
        title={`${t.header_save} (Ctrl+S)`}
        aria-label={t.header_save}
        className={`${btn} disabled:opacity-50`}
      >
        {saveState === 'error' ? <AlertCircle size={15} className="text-danger" />
          : lastSaved && !dirty ? <Check size={15} className="text-ok" /> : <Save size={15} />}
        <span className="hidden lg:inline">{t.header_save}</span>
      </button>

      <div
        className="relative"
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setTimeout(() => setMenu(false), 150); }}
        onKeyDown={e => { if (e.key === 'Escape') setMenu(false); }}
      >
        <button
          type="button"
          onClick={() => setMenu(m => !m)}
          aria-expanded={menu}
          aria-label={t.header_export}
          title={t.header_export}
          className={btn}
        >
          <Download size={15} />
          <span className="hidden lg:inline">{t.header_export}</span>
          <ChevronDown size={14} className="text-muted hidden sm:inline" />
        </button>
        {menu && (
          <div className="absolute right-0 top-full mt-2 w-56 bg-panel border border-line/80 rounded-panel shadow-float z-40 p-1.5 animate-fade-in">
            <button
              type="button"
              onClick={() => { setMenu(false); onExportJson(); }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-control text-[14px] text-ink hover:bg-field transition-colors text-left"
            >
              <FileJson size={16} className="text-muted" /> {t.header_export_json}
            </button>
            <button
              type="button"
              onClick={() => { setMenu(false); onExportCsv(); }}
              disabled={!canExportPlan}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-control text-[14px] text-ink hover:bg-field disabled:opacity-40 transition-colors text-left"
            >
              <FileSpreadsheet size={16} className="text-muted" /> {t.header_export_csv}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
