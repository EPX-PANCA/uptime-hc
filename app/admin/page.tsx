'use client';
import { useState, useEffect } from 'react';
import { Monitor } from '@/app/types';
import MonitorModal from '@/app/components/MonitorModal';
import { Trash2, Edit, Save, Database, Play, X } from 'lucide-react';

export default function AdminPage() {
    const [monitors, setMonitors] = useState<Monitor[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingMonitor, setEditingMonitor] = useState<Monitor | undefined>(undefined);
    const [retentionDays, setRetentionDays] = useState(30);
    const [logoUrl, setLogoUrl] = useState(''); // New State
    const [adminPassword, setAdminPassword] = useState('');
    const [timezone, setTimezone] = useState('UTC');
    const [timeFormat, setTimeFormat] = useState('24h');
    const [savingSettings, setSavingSettings] = useState(false);
    const [cleaning, setCleaning] = useState(false);
    const [cleanupResult, setCleanupResult] = useState<string | null>(null);

    // Get supported timezones or fallback
    const [timezones, setTimezones] = useState<string[]>([
        'UTC', 'Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'Asia/Singapore', 'America/New_York', 'Europe/London'
    ]);

    useEffect(() => {
        if (typeof Intl !== 'undefined' && (Intl as any).supportedValuesOf) {
            try {
                const supported = (Intl as any).supportedValuesOf('timeZone');
                setTimezones(supported);
            } catch (e) {
                console.error('Timezone API not supported', e);
            }
        }
    }, []);

    const fetchMonitors = async () => {
        const res = await fetch('/api/monitors');
        if (res.ok) {
            setMonitors(await res.json());
        }
    };

    const fetchSettings = async () => {
        const res = await fetch('/api/settings', { cache: 'no-store' });
        if (res.ok) {
            const data = await res.json();
            setRetentionDays(data.retentionDays);
            setLogoUrl(data.logoUrl || '');
            setTimezone(data.timezone || 'UTC');
            setTimeFormat(data.timeFormat || '24h');
        }
    };

    const saveSettings = async () => {
        setSavingSettings(true);
        try {
            await fetch('/api/settings', {
                method: 'POST',
                body: JSON.stringify({ retentionDays, logoUrl, adminPassword, timezone, timeFormat })
            });
            alert('Settings saved!');
            window.location.reload();
        } finally {
            setSavingSettings(false);
        }
    };

    const runCleanup = async () => {
        setCleaning(true);
        setCleanupResult(null);
        try {
            const res = await fetch('/api/admin/cleanup', { method: 'POST' });
            const data = await res.json();
            setCleanupResult(`Deleted ${data.deletedCount} old records.`);
        } catch {
            setCleanupResult('Failed to run cleanup.');
        } finally {
            setCleaning(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this monitor?')) return;
        const res = await fetch(`/api/monitors/${id}`, { method: 'DELETE' });
        if (res.ok) {
            setMonitors(prev => prev.filter(m => m.id !== id));
        }
    };

    useEffect(() => {
        fetchMonitors();
        fetchSettings();
    }, []);

    return (
        <div>
            <h1 style={{ fontSize: '2rem', marginBottom: '2rem' }}>Administrator Login</h1>

            <section style={{ marginBottom: '3rem' }}>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Database size={24} /> General Settings
                </h2>
                <div style={{ background: 'var(--bg-card)', padding: '2rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                        <div className="form-group">
                            <label className="form-label">Metric Retention Policy</label>
                            <select className="form-input" value={retentionDays} onChange={e => setRetentionDays(Number(e.target.value))}>
                                <option value={7}>7 Days</option>
                                <option value={30}>30 Days</option>
                                <option value={90}>90 Days</option>
                            </select>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                                Metrics older than this will be permanently deleted to save space.
                            </p>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Custom Logo URL</label>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={logoUrl}
                                    onChange={e => setLogoUrl(e.target.value)}
                                    placeholder="https://example.com/logo.png"
                                />
                                {logoUrl && (
                                    <button
                                        className="btn"
                                        style={{ padding: '0.5rem', border: '1px solid var(--border-color)', background: 'var(--bg-app)', color: 'var(--text-muted)' }}
                                        onClick={() => setLogoUrl('')}
                                        title="Reset to Default"
                                    >
                                        <X size={18} />
                                    </button>
                                )}
                            </div>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                                Leave empty to use default. Image will be displayed in the header.
                            </p>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Change Admin Password</label>
                            <input
                                type="password"
                                className="form-input"
                                value={adminPassword}
                                onChange={e => setAdminPassword(e.target.value)}
                                placeholder="New password... (leave empty to keep current)"
                                autoComplete="new-password"
                            />
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                                Leave empty to keep the current password.
                            </p>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Time Zone</label>
                            <select className="form-input" value={timezone} onChange={e => setTimezone(e.target.value)}>
                                {timezones.map(tz => (
                                    <option key={tz} value={tz}>{tz}</option>
                                ))}
                            </select>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                                Affects how dates are displayed in reports.
                            </p>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Time Format</label>
                            <select className="form-input" value={timeFormat} onChange={e => setTimeFormat(e.target.value)}>
                                <option value="12h">12-hour (AM/PM)</option>
                                <option value="24h">24-hour</option>
                            </select>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                                Choose your preferred clock format.
                            </p>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                        <button className="btn btn-primary" onClick={saveSettings} disabled={savingSettings}>
                            <Save size={16} /> {savingSettings ? 'Saving...' : 'Save Settings'}
                        </button>
                        <button className="btn btn-secondary" onClick={runCleanup} disabled={cleaning}>
                            <Play size={16} /> {cleaning ? 'Cleaning...' : 'Run Cleanup Now'}
                        </button>
                    </div>
                    {cleanupResult && <div style={{ marginTop: '1rem', color: 'var(--color-success)' }}>{cleanupResult}</div>}
                </div>
            </section >

            <section>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h2 style={{ fontSize: '1.5rem' }}>Manage Monitors</h2>
                    <button className="btn btn-primary" onClick={() => { setEditingMonitor(undefined); setIsModalOpen(true); }}>
                        <span>+</span> Add New
                    </button>
                </div>

                <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-color)' }}>
                            <tr>
                                <th style={{ padding: '1rem' }}>Name</th>
                                <th style={{ padding: '1rem' }}>URL</th>
                                <th style={{ padding: '1rem' }}>Interval</th>
                                <th style={{ padding: '1rem', textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {monitors.map(m => (
                                <tr key={m.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                    <td style={{ padding: '1rem' }}>{m.name}</td>
                                    <td style={{ padding: '1rem' }}>
                                        <a href={m.url} target="_blank" className="monitor-url">{m.url}</a>
                                    </td>
                                    <td style={{ padding: '1rem' }}>{m.interval}s</td>
                                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                                        <button className="btn" style={{ marginRight: '0.5rem', padding: '0.5rem' }} onClick={() => { setEditingMonitor(m); setIsModalOpen(true); }}>
                                            <Edit size={16} />
                                        </button>
                                        <button className="btn" style={{ padding: '0.5rem', color: 'var(--color-error)' }} onClick={() => handleDelete(m.id)}>
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {monitors.length === 0 && <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No monitors found.</div>}
                </div>
            </section>

            {
                isModalOpen && (
                    <MonitorModal
                        monitor={editingMonitor}
                        onClose={() => setIsModalOpen(false)}
                        onSaved={(m) => {
                            fetchMonitors();
                            setIsModalOpen(false);
                        }}
                    />
                )
            }
        </div >
    );
}
