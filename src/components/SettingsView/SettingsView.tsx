import { Check, Moon, Sun } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import type { Theme } from '../../contexts/SettingsContext';
import type { Lang } from '../../i18n/translations';

const LANGS: { id: Lang; native: string }[] = [
  { id: 'pl', native: 'Polski' },
  { id: 'ru', native: 'Русский' },
  { id: 'en', native: 'English' },
];

/** Miniature of the planner in the given theme: top bar, two panels, the van between them. */
function ThemePreview({ dark }: { dark: boolean }) {
  const [page, panel, line] = dark ? ['#070D22', '#18234A', '#A3B0D6'] : ['#E6EEFF', '#FFFFFF', '#000D38'];
  const accent = dark ? '#4C86FF' : '#0052FF';
  return (
    <svg viewBox="0 0 240 104" className="w-full h-auto block rounded-lg" aria-hidden="true">
      <rect width="240" height="104" fill={page} />
      <rect width="240" height="14" fill={panel} />
      <rect x="8" y="22" width="54" height="74" rx="5" fill={panel} />
      <rect x="184" y="22" width="48" height="74" rx="5" fill={panel} />
      <rect x="14" y="82" width="42" height="9" rx="3" fill={accent} />
      <path d="M78 78V46h66l14 14v18z" fill="none" stroke={line} strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="82" y="62" width="20" height="14" fill="#34D399" />
      <rect x="103" y="56" width="18" height="20" fill="#818CF8" />
      <rect x="122" y="64" width="14" height="12" fill="#FBBF24" />
      <circle cx="94" cy="79" r="5" fill={line} />
      <circle cx="144" cy="79" r="5" fill={line} />
    </svg>
  );
}

const option = (active: boolean) =>
  `rounded-control border-2 text-left transition-colors ${active ? 'border-accent bg-accent-soft' : 'border-transparent bg-field hover:border-line'}`;

function Tick() {
  return (
    <span className="w-5 h-5 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
      <Check size={12} className="text-white" />
    </span>
  );
}

export function SettingsView() {
  const { lang, setLang, theme, setTheme, t } = useSettings();

  const themes: { id: Theme; icon: typeof Sun; label: string; desc: string }[] = [
    { id: 'light', icon: Sun, label: t.settings_light, desc: t.settings_light_desc },
    { id: 'dark', icon: Moon, label: t.settings_dark, desc: t.settings_dark_desc },
  ];

  return (
    <main className="flex-1 overflow-y-auto min-w-0 bg-page">
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div>
          <h1 className="text-[24px] font-bold text-ink">{t.settings_title}</h1>
          <p className="text-[15px] text-muted mt-1">{t.settings_saved}</p>
        </div>

        <section className="ns-panel p-5 sm:p-6">
          <h2 className="text-[18px] font-bold text-ink mb-4">{t.settings_lang}</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            {LANGS.map(l => (
              <button key={l.id} type="button" onClick={() => setLang(l.id)} aria-pressed={lang === l.id} lang={l.id}
                className={`${option(lang === l.id)} h-14 px-4 flex items-center justify-between gap-2 text-[15px] font-semibold text-ink`}>
                {l.native}
                {lang === l.id && <Tick />}
              </button>
            ))}
          </div>
        </section>

        <section className="ns-panel p-5 sm:p-6">
          <h2 className="text-[18px] font-bold text-ink mb-4">{t.settings_theme}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {themes.map(({ id, icon: Icon, label, desc }) => (
              <button key={id} type="button" onClick={() => setTheme(id)} aria-pressed={theme === id} className={`${option(theme === id)} p-3`}>
                <ThemePreview dark={id === 'dark'} />
                <span className="flex items-center gap-2 mt-3 px-1">
                  <Icon size={17} className="text-muted flex-shrink-0" />
                  <span className="flex-1 text-[15px] font-semibold text-ink">{label}</span>
                  {theme === id && <Tick />}
                </span>
                <span className="block px-1 mt-1 text-[13px] text-muted">{desc}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
