'use client';
import Link from 'next/link';
import { Activity, Settings, LayoutDashboard, LogIn, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useTheme } from './ThemeProvider';
import { useEffect, useState } from 'react';

export default function Navbar() {
    const { isLoggedIn, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        setImgError(false); // Reset error when fetching new settings
        fetch('/api/settings', { cache: 'no-store' })
            .then(res => res.json())
            .then(data => {
                setLogoUrl(data.logoUrl);
            })
            .catch(() => { });
    }, []);

    return (
        <nav className="header" style={{ marginBottom: '2rem', padding: '1rem 0' }}>
            <div className="logo" style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {logoUrl && !imgError ? (
                    <img
                        src={logoUrl}
                        alt="Logo"
                        style={{ height: '32px', maxWidth: '150px', objectFit: 'contain' }}
                        onError={() => setImgError(true)}
                    />
                ) : (
                    <>
                        <span style={{ color: 'var(--color-primary)' }}>⚡</span> Uptime HC
                    </>
                )}
            </div>
            <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                <button onClick={toggleTheme} className="nav-link" style={{ background: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontWeight: 500, transition: 'color 0.2s' }} title="Toggle Theme">
                    {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </button>

                <Link href="/" className="nav-link" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontWeight: 500, transition: 'color 0.2s' }}>
                    <LayoutDashboard size={18} />
                    <span>Dashboard</span>
                </Link>
                {isLoggedIn && (
                    <Link href="/admin" className="nav-link" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontWeight: 500, transition: 'color 0.2s' }}>
                        <Settings size={18} />
                        <span>Admin</span>
                    </Link>
                )}
                {isLoggedIn ? (
                    <button onClick={logout} className="nav-link" style={{ background: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontWeight: 500, transition: 'color 0.2s' }}>
                        <LogOut size={18} />
                        <span>Logout</span>
                    </button>
                ) : (
                    <Link href="/login" className="nav-link" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontWeight: 500, transition: 'color 0.2s' }}>
                        <LogIn size={18} />
                        <span>Login</span>
                    </Link>
                )}
            </div>
            <style jsx global>{`
        .nav-link:hover {
            color: var(--text-main) !important;
        }
      `}</style>
        </nav>
    );
}
