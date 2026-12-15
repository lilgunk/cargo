import { useState } from 'react';
import { AlertCircle, Check, Download, FileJson, FileSpreadsheet, Save } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';

interface HeaderProps {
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

export function Header({ projectName, onRename, dirty, lastSaved, saveState, canExportPlan, onSave, onExportJson, onExportCsv }: HeaderProps) {
  const { t, lang } = useSettings();
  const [menu, setMenu] = useState(false);
  const locale = lang === 'pl' ? 'pl-PL' : lang === 'ru' ? 'ru-RU' : 'en-GB';
  const btn = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-slate-600 hover:border-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors flex-shrink-0';

  return (
    <header className="h-14 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700 flex items-center px-5 gap-4 flex-shrink-0">
      <div className="flex flex-col min-w-0">
        <input key={projectName} defaultValue={projectName} maxLength={120} aria-label={t.modal_name} title={t.header_rename}
          onBlur={e => { const v = e.target.value.trim(); if (v) onRename(v); else e.target.value = projectName; }}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.currentTarget.value = projectName; e.currentTarget.blur(); } }}
          className="w-64 max-w-full -ml-1.5 px-1.5 rounded text-sm font-semibold truncate bg-transparent text-gray-900 dark:text-gray-100 border border-transparent hover:border-gray-300 dark:hover:border-slate-600 focus:border-blue-500 focus:outline-none" />
        <span className={`text-[11px] ${saveState === 'error' ? 'text-red-600' : dirty && saveState === 'idle' ? 'text-amber-700 dark:text-amber-400' : 'text-gray-500 dark:text-slate-400'}`} role="status">
          {saveState === 'saving' ? t.header_saving
            : saveState === 'error' ? t.header_save_error
            : dirty ? t.header_dirty
            : lastSaved
              ? `${t.header_last_save} ${lastSaved.toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
              : t.header_not_saved}
        </span>
      </div>

      <div className="flex-1" />

      <button onClick={onSave} disabled={saveState === 'saving'} title="Ctrl+S" className={`${btn} disabled:opacity-50`}>
        {saveState === 'error' ? <AlertCircle size={13} className="text-red-500" />
          : lastSaved && !dirty ? <Check size={13} className="text-green-600" /> : <Save size={13} />}
        {t.header_save}
      </button>
      <div className="relative">
        <button onClick={() => setMenu(m => !m)} onBlur={() => setTimeout(() => setMenu(false), 150)} className={btn}>
          <Download size={13} />
          {t.header_export}
          <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 ml-0.5 fill-current text-gray-400">
            <path d="M6 8L1 3h10L6 8z" />
          </svg>
        </button>
        {menu && (
          <div className="absolute right-0 top-full mt-1 w-56 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 rounded-lg shadow-lg z-30 p-1">
            <button onClick={onExportJson} className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700">
              <FileJson size={14} /> {t.header_export_json}
            </button>
            <button onClick={onExportCsv} disabled={!canExportPlan} className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-40">
              <FileSpreadsheet size={14} /> {t.header_export_csv}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
