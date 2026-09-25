'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, Settings, LayoutDashboard, LogIn, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useTheme } from './ThemeProvider';
import { useEffect, useState } from 'react';

export default function Navbar() {
    const { isLoggedIn, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const pathname = usePathname();
    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        setImgError(false);
        fetch('/api/settings', { cache: 'no-store' })
            .then((res) => res.json())
            .then((data) => setLogoUrl(data.logoUrl))
            .catch(() => {});
    }, []);

    return (
        <nav className="topbar">
            <Link href="/" className="logo" aria-label="Uptime HC">
                {logoUrl && !imgError ? (
                    <img
                        src={logoUrl}
                        alt="Logo"
                        style={{ height: 32, maxWidth: 150, objectFit: 'contain' }}
                        onError={() => setImgError(true)}
                    />
                ) : (
                    <>
                        <span className="logo-mark">
                            <Activity size={16} />
                        </span>
                        Uptime HC
                    </>
                )}
            </Link>

            <div className="nav-links">
                <span className="nav-link" style={{ pointerEvents: 'none' }}>
                    <span className="live-dot" />
                    <span>Live</span>
                </span>
                <button onClick={toggleTheme} className="nav-link" title="Toggle theme">
                    {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                </button>
                <Link href="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>
                    <LayoutDashboard size={16} />
                    <span>Dashboard</span>
                </Link>
                {isLoggedIn && (
                    <Link href="/admin" className={`nav-link ${pathname === '/admin' ? 'active' : ''}`}>
                        <Settings size={16} />
                        <span>Admin</span>
                    </Link>
                )}
                {isLoggedIn ? (
                    <button onClick={logout} className="nav-link">
                        <LogOut size={16} />
                        <span>Logout</span>
                    </button>
                ) : (
                    <Link href="/login" className={`nav-link ${pathname === '/login' ? 'active' : ''}`}>
                        <LogIn size={16} />
                        <span>Login</span>
                    </Link>
                )}
            </div>
        </nav>
    );
}
