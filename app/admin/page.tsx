'use client';

import { useEffect, useState } from 'react';
import { Database, Edit, Play, Plus, Save, Trash2, X } from 'lucide-react';
import { Monitor } from '@/app/types';
import MonitorModal from '@/app/components/MonitorModal';

export default function AdminPage() {
    const [monitors, setMonitors] = useState<Monitor[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingMonitor, setEditingMonitor] = useState<Monitor | undefined>(undefined);
    const [retentionDays, setRetentionDays] = useState(30);
    const [logoUrl, setLogoUrl] = useState('');
    const [adminPassword, setAdminPassword] = useState('');
    const [timezone, setTimezone] = useState('UTC');
    const [timeFormat, setTimeFormat] = useState('24h');
    const [savingSettings, setSavingSettings] = useState(false);
    const [cleaning, setCleaning] = useState(false);
    const [cleanupResult, setCleanupResult] = useState<string | null>(null);
    const timezoneOptions = [
        'UTC',
        'Asia/Jakarta',
        'Asia/Makassar',
        'Asia/Jayapura',
        'Asia/Singapore',
        'Asia/Tokyo',
        'Asia/Shanghai',
        'Asia/Kolkata',
        'Australia/Sydney',
        'Europe/London',
        'Europe/Paris',
        'Europe/Berlin',
        'America/New_York',
        'America/Chicago',
        'America/Denver',
        'America/Los_Angeles',
    ];
    const timezones = timezoneOptions.includes(timezone) ? timezoneOptions : [timezone, ...timezoneOptions];

    const fetchMonitors = async () => {
        const res = await fetch('/api/monitors');
        if (res.ok) setMonitors(await res.json());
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
                body: JSON.stringify({ retentionDays, logoUrl, adminPassword, timezone, timeFormat }),
            });
            alert('Settings saved');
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
        if (!confirm('Delete this monitor?')) return;
        const res = await fetch(`/api/monitors/${id}`, { method: 'DELETE' });
        if (res.ok) setMonitors((prev) => prev.filter((m) => m.id !== id));
    };

    useEffect(() => {
        fetchMonitors();
        fetchSettings();
    }, []);

    return (
        <div>
            <h1 className="page-title">Control room</h1>
            <p className="page-sub">Branding, retention, and the monitors that keep the fleet honest.</p>

            <section className="panel glass" style={{ marginBottom: '2rem' }}>
                <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Database size={18} /> General settings
                </h2>
                <div className="settings-grid">
                    <div className="form-group">
                        <label className="form-label">Metric retention</label>
                        <select className="form-input" value={retentionDays} onChange={(e) => setRetentionDays(Number(e.target.value))}>
                            <option value={7}>7 days</option>
                            <option value={30}>30 days</option>
                            <option value={90}>90 days</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Custom logo URL</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <input className="form-input" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://example.com/logo.png" />
                            {logoUrl && (
                                <button className="btn btn-secondary" onClick={() => setLogoUrl('')} title="Reset">
                                    <X size={16} />
                                </button>
                            )}
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Admin password</label>
                        <input className="form-input" type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} placeholder="Leave empty to keep current" autoComplete="new-password" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Time zone</label>
                        <select className="form-input" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                            {timezones.map((tz) => (
                                <option key={tz} value={tz}>
                                    {tz}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Time format</label>
                        <select className="form-input" value={timeFormat} onChange={(e) => setTimeFormat(e.target.value)}>
                            <option value="12h">12-hour</option>
                            <option value="24h">24-hour</option>
                        </select>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '0.7rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
                    <button className="btn btn-primary" onClick={saveSettings} disabled={savingSettings}>
                        <Save size={16} /> {savingSettings ? 'Saving…' : 'Save settings'}
                    </button>
                    <button className="btn btn-secondary" onClick={runCleanup} disabled={cleaning}>
                        <Play size={16} /> {cleaning ? 'Cleaning…' : 'Run cleanup'}
                    </button>
                </div>
                {cleanupResult && <div style={{ marginTop: '0.9rem', color: 'var(--color-success)' }}>{cleanupResult}</div>}
            </section>

            <section>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
                    <h2 className="section-title" style={{ margin: 0 }}>
                        Monitors
                    </h2>
                    <button
                        className="btn btn-primary"
                        onClick={() => {
                            setEditingMonitor(undefined);
                            setIsModalOpen(true);
                        }}
                    >
                        <Plus size={16} /> Add new
                    </button>
                </div>

                <div className="table-card glass" style={{ overflow: 'auto', padding: 0 }}>
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Target</th>
                                <th>Type</th>
                                <th>Status</th>
                                <th>Interval</th>
                                <th style={{ textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {monitors.map((m) => (
                                <tr key={m.id}>
                                    <td>{m.name}</td>
                                    <td>
                                        <a href={m.type === 'http' ? m.url : undefined} target="_blank" rel="noopener noreferrer" className="monitor-url">
                                            {m.url}
                                        </a>
                                    </td>
                                    <td>
                                        <span className="chip">{m.type.toUpperCase()}</span>
                                    </td>
                                    <td>
                                        <span className={`status-pill status-${m.status}`}>{m.status}</span>
                                    </td>
                                    <td>{m.interval}s</td>
                                    <td style={{ textAlign: 'right' }}>
                                        <button className="btn btn-ghost" onClick={() => { setEditingMonitor(m); setIsModalOpen(true); }}>
                                            <Edit size={16} />
                                        </button>
                                        <button className="btn btn-ghost btn-danger" onClick={() => handleDelete(m.id)}>
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {monitors.length === 0 && <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No monitors yet.</div>}
                </div>
            </section>

            {isModalOpen && (
                <MonitorModal
                    monitor={editingMonitor}
                    onClose={() => setIsModalOpen(false)}
                    onSaved={() => {
                        fetchMonitors();
                        setIsModalOpen(false);
                    }}
                />
            )}
        </div>
    );
}
