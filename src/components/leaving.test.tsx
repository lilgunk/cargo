// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SettingsProvider } from '../contexts/SettingsContext';
import { NavSidebar } from './NavSidebar/NavSidebar';
import { NewProjectModal } from './NewProjectModal/NewProjectModal';

const logout = vi.hoisted(() => vi.fn());
const navigate = vi.hoisted(() => vi.fn());
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1', name: 'Jan Test', email: 'jan@example.com', role: 'admin' }, logout }),
}));
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('leaving with unsaved changes', () => {
  const open = (mayLeave: () => boolean) =>
    render(<SettingsProvider><NavSidebar activeTab="home" onTabChange={() => {}} mayLeave={mayLeave} /></SettingsProvider>);

  it('stays when the user does not want to lose the project', () => {
    open(() => false);
    fireEvent.click(screen.getByRole('button', { name: 'Menu profilu' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Wyloguj' }));
    fireEvent.click(screen.getByRole('button', { name: 'Menu profilu' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Admin' }));
    expect(logout).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('signs out and opens the admin panel otherwise', () => {
    open(() => true);
    fireEvent.click(screen.getByRole('button', { name: 'Menu profilu' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Wyloguj' }));
    fireEvent.click(screen.getByRole('button', { name: 'Menu profilu' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Admin' }));
    expect(logout).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/admin');
  });
});

describe('new project dialog', () => {
  it('Enter creates the project, picking a vehicle does not, Esc closes', () => {
    const onConfirm = vi.fn(); const onClose = vi.fn();
    render(<SettingsProvider><NewProjectModal onConfirm={onConfirm} onClose={onClose} /></SettingsProvider>);
    fireEvent.click(screen.getByRole('button', { name: /L2H2/ }));
    expect(onConfirm).not.toHaveBeenCalled();
    const name = screen.getByLabelText('Nazwa projektu');
    fireEvent.change(name, { target: { value: 'Meble' } });
    fireEvent.submit(name);
    expect(onConfirm).toHaveBeenCalledWith('Meble', expect.any(String));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
