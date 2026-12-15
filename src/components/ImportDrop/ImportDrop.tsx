import { useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { FileUp } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';

/** Drop zone + file picker for an exported project (.nastyk.json; older .loadopti.json files work too). */
export function ImportDrop({ onImport }: { onImport: (text: string) => boolean }) {
  const { t } = useSettings();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState(false);

  async function read(file: File | undefined) {
    if (!file) return;
    setError(!onImport(await file.text()));
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    void read(e.dataTransfer.files[0]);
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click(); } }}
        onDragOver={e => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`border-2 border-dashed rounded-control p-6 text-center transition-colors cursor-pointer ${
          over
            ? 'border-accent bg-accent-soft/60'
            : 'border-line bg-field/50 hover:border-accent/60 hover:bg-accent-soft/30'
        }`}
      >
        <div className="w-11 h-11 bg-panel rounded-control shadow-panel flex items-center justify-center mx-auto mb-3 text-accent">
          <FileUp size={20} />
        </div>
        <p className="text-[14px] text-ink font-medium">{t.dash_drag}</p>
        <p className="text-[13px] text-accent font-semibold mt-1">{t.dash_or_file}</p>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          className="hidden"
          aria-label={t.projects_import}
          onChange={e => { void read(e.target.files?.[0]); e.target.value = ''; }}
        />
      </div>
      {error && <p className="mt-2.5 text-[13px] font-medium text-danger" role="alert">{t.import_error}</p>}
    </div>
  );
}
