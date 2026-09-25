'use client';

import { useState } from 'react';
import { Activity, Lock } from 'lucide-react';

export default function LoginPage() {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
            });

            if (res.ok) {
                window.location.href = '/admin';
            } else {
                setError('Invalid password');
            }
        } catch {
            setError('Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-wrap">
            <div className="login-card glass">
                <div className="logo-mark" style={{ margin: '0 auto' }}>
                    <Activity size={18} />
                </div>
                <h1>Admin access</h1>
                <p className="page-sub" style={{ marginBottom: '1.4rem' }}>
                    Manage monitors, branding, and retention from the control room.
                </p>
                <form onSubmit={handleLogin} style={{ textAlign: 'left' }}>
                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <div className="search-wrap">
                            <Lock size={15} />
                            <input
                                type="password"
                                className="form-input"
                                style={{ paddingLeft: '2.4rem' }}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                autoFocus
                            />
                        </div>
                    </div>
                    {error && <div style={{ color: 'var(--color-error)', marginBottom: '1rem', fontSize: '0.88rem' }}>{error}</div>}
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                        {loading ? 'Verifying…' : 'Enter dashboard'}
                    </button>
                </form>
            </div>
        </div>
    );
}
