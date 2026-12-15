import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { User } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import { supabase } from '../lib/supabase';
import { ArrowLeft, RefreshCw, Shield, ShieldOff, Trash2 } from 'lucide-react';

// Row Level Security returns every profile only to admins; role changes and account
// deletion are checked again in the database (see supabase/migrations).
async function fetchProfiles(): Promise<User[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, email, role, created_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(p => ({
    id: p.id, name: p.name, email: p.email,
    role: p.role === 'admin' ? 'admin' : 'user',
    createdAt: p.created_at,
  }));
}

export default function AdminPage() {
  const { user, logout } = useAuth();
  const { t, lang } = useSettings();
  const navigate = useNavigate();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [loadedAt, setLoadedAt] = useState(0);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    fetchProfiles()
      .then(list => { if (active) { setUsers(list); setFailed(false); setLoadedAt(Date.now()); } })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  function refresh() {
    setLoading(true);
    setReload(n => n + 1);
  }

  async function deleteUser(u: User) {
    if (!confirm(`${t.admin_confirm_delete}\n${u.email}`)) return;
    const { error } = await supabase.rpc('admin_delete_user', { target: u.id });
    if (error) { setFailed(true); return; }
    setUsers(prev => prev.filter(x => x.id !== u.id));
  }

  async function toggleRole(u: User) {
    const role = u.role === 'admin' ? 'user' : 'admin';
    if (!confirm(`${role === 'admin' ? t.admin_make_admin : t.admin_remove_admin}?\n${u.email}`)) return;
    const { error } = await supabase.from('profiles').update({ role }).eq('id', u.id);
    if (error) { setFailed(true); return; }
    setUsers(prev => prev.map(x => x.id === u.id ? { ...x, role } : x));
  }

  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const total = users.length;
  const admins = users.filter(u => u.role === 'admin').length;
  const recent = users.filter(u => loadedAt - new Date(u.createdAt).getTime() < WEEK_MS).length;

  const locale = lang === 'pl' ? 'pl-PL' : lang === 'ru' ? 'ru-RU' : 'en-GB';
  function formatDate(s: string) {
    return new Date(s).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  return (
    <div className="h-dvh overflow-y-auto bg-page text-ink">
      <header className="bg-panel shadow-panel sticky top-0 z-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-[60px] flex items-center gap-4">
          <img src="/brand/nastyk-logo.webp" alt="NaStyk" className="h-8 w-auto rounded-lg dark:bg-white dark:px-1.5 dark:py-0.5" />
          <button type="button" onClick={() => navigate('/app')} className="inline-flex items-center gap-2 h-10 px-3 rounded-control text-[15px] font-medium text-muted hover:text-ink hover:bg-field transition-colors">
            <ArrowLeft size={17} />{t.admin_back}
          </button>
          <span className="hidden sm:block ml-auto text-[15px] text-muted truncate">{user?.name}</span>
          <button type="button" onClick={logout} className="ml-auto sm:ml-0 h-10 px-3 rounded-control text-[15px] font-medium text-muted hover:text-danger hover:bg-danger-soft transition-colors">{t.nav_logout}</button>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <h1 className="text-[24px] font-bold">{t.admin_title}</h1>

        <dl className="ns-panel grid grid-cols-2 lg:grid-cols-4 gap-y-5 px-5 sm:px-6 py-5">
          {([[t.admin_total, total], [t.admin_admins, admins], [t.admin_regular, total - admins], [t.admin_recent, recent]] as const).map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-[14px] text-muted mt-1">{label}</dt>
              <dd className="text-[32px] font-bold leading-none tabular-nums">{loading || failed ? '—' : value}</dd>
            </div>
          ))}
        </dl>

        {failed && (
          <div className="bg-danger-soft text-danger rounded-control px-4 py-3 text-[15px] font-medium" role="alert">{t.admin_error}</div>
        )}

        <div className="ns-panel overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-line/70 flex items-center justify-between">
            <h2 className="text-[18px] font-bold">{t.admin_users}</h2>
            <button type="button" onClick={refresh} className="h-10 px-4 ns-btn-secondary"><RefreshCw size={15} />{t.admin_refresh}</button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <span className="w-6 h-6 border-2 border-accent/25 border-t-accent rounded-full animate-spin" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-16 text-muted text-[15px]">{t.admin_empty}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[15px]">
                <thead>
                  <tr className="text-muted text-[13px] border-b border-line/70">
                    <th className="text-left px-6 py-3 font-medium">{t.admin_col_name}</th>
                    <th className="text-left px-6 py-3 font-medium">Email</th>
                    <th className="text-left px-6 py-3 font-medium">{t.admin_col_role}</th>
                    <th className="text-left px-6 py-3 font-medium">{t.admin_col_created}</th>
                    <th className="px-6 py-3"><span className="sr-only">{t.admin_col_actions}</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-field/60 transition-colors">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-accent-soft flex items-center justify-center flex-shrink-0">
                            <span className="text-[13px] text-accent font-semibold">{(u.name || u.email).slice(0, 2).toUpperCase()}</span>
                          </div>
                          <span className="font-semibold whitespace-nowrap">{u.name || '—'}</span>
                          {u.id === user?.id && <span className="text-[13px] bg-field text-muted px-2 py-0.5 rounded-lg">{t.admin_you}</span>}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-muted">{u.email}</td>
                      <td className="px-6 py-3.5">
                        <span className={`inline-flex text-[13px] px-2.5 py-1 rounded-lg font-medium whitespace-nowrap ${u.role === 'admin' ? 'bg-accent-soft text-accent' : 'bg-field text-muted'}`}>
                          {u.role === 'admin' ? t.admin_role_admin : t.admin_role_user}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-muted tabular-nums whitespace-nowrap">{formatDate(u.createdAt)}</td>
                      <td className="px-6 py-3.5">
                        {u.id !== user?.id && (
                          <div className="flex items-center gap-2 justify-end">
                            <button onClick={() => void toggleRole(u)} aria-label={`${u.role === 'admin' ? t.admin_remove_admin : t.admin_make_admin}: ${u.email}`} title={u.role === 'admin' ? t.admin_remove_admin : t.admin_make_admin}
                              className="p-2.5 rounded-control text-muted hover:text-accent hover:bg-accent-soft transition-colors">
                              {u.role === 'admin' ? <ShieldOff size={17} /> : <Shield size={17} />}
                            </button>
                            <button onClick={() => void deleteUser(u)} aria-label={`${t.admin_delete}: ${u.email}`} title={t.admin_delete}
                              className="p-2.5 rounded-control text-muted hover:text-danger hover:bg-danger-soft transition-colors">
                              <Trash2 size={17} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
