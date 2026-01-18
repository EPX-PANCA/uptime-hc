'use client';

import { useState, useEffect, useRef } from 'react';
import { Monitor } from '@/app/types';
import MonitorModal from './MonitorModal';
import Link from 'next/link';
import { useAuth } from './AuthProvider';
import { useRouter } from 'next/navigation';
import { ShieldCheck, ShieldAlert, ShieldX, Unlock, Activity, CheckCircle, XCircle, Search } from 'lucide-react';

import { useSettings } from './SettingsProvider';

function SSLBadge({ expiry }: { expiry: string | null }) {
    const { formatDate } = useSettings();
    if (!expiry) {
        return (
            <span title="No SSL / Not Checked" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-muted)', fontSize: '0.75rem', padding: '0.25rem 0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '4px' }}>
                <Unlock size={12} /> No SSL
            </span>
        );
    }

    const daysLeft = Math.ceil((new Date(expiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    let color = 'var(--color-success)';
    let Icon = ShieldCheck;
    let bg = 'rgba(16, 185, 129, 0.1)';

    if (daysLeft < 7) {
        color = 'var(--color-error)';
        Icon = ShieldX;
        bg = 'rgba(239, 68, 68, 0.1)';
    } else if (daysLeft < 30) {
        color = 'var(--color-warning)';
        Icon = ShieldAlert;
        bg = 'rgba(245, 158, 11, 0.1)';
    }

    return (
        <span title={`Expires on ${formatDate(expiry)}`} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color, fontSize: '0.75rem', padding: '0.25rem 0.5rem', background: bg, borderRadius: '4px' }}>
            <Icon size={12} /> {daysLeft} Days
        </span>
    );
}

function StatusCard({ title, count, icon: Icon, color, onClick, active }: any) {
    return (
        <button
            onClick={onClick}
            style={{
                flex: 1,
                minWidth: '200px',
                background: active ? 'var(--bg-card-hover)' : 'var(--bg-card)',
                border: `1px solid ${active ? color : 'var(--border-color)'}`,
                padding: '1.5rem',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s ease'
            }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 500 }}>{title}</span>
                <Icon size={18} color={color} />
            </div>
            <span style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-main)' }}>{count}</span>
        </button>
    );
}

export default function Dashboard() {
    const { isLoggedIn } = useAuth();
    const router = useRouter();
    const [monitors, setMonitors] = useState<Monitor[]>([]);
    const [filter, setFilter] = useState<'all' | 'up' | 'down' | 'ssl'>('all');
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingMonitor, setEditingMonitor] = useState<Monitor | undefined>(undefined);

    // Helper to check SSL expiring < 30 days
    const isSslExpiring = (m: Monitor) => {
        if (!m.certExpiry) return false;
        const days = (new Date(m.certExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
        return days < 30;
    };

    // Filters
    const filteredMonitors = monitors.filter(m => {
        // Search Filter
        const matchesSearch = search === '' ||
            m.name.toLowerCase().includes(search.toLowerCase()) ||
            m.url.toLowerCase().includes(search.toLowerCase());

        if (!matchesSearch) return false;

        // Status Filter
        if (filter === 'all') return true;
        if (filter === 'up') return m.status === 'up';
        if (filter === 'down') return m.status === 'down';
        if (filter === 'ssl') return isSslExpiring(m);
        return true;
    });

    // Counts
    const counts = {
        all: monitors.length,
        up: monitors.filter(m => m.status === 'up').length,
        down: monitors.filter(m => m.status === 'down').length,
        ssl: monitors.filter(isSslExpiring).length
    };

    const fetchMonitors = async () => {
        try {
            const res = await fetch('/api/monitors', { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                setMonitors(data);
            }
        } catch (e) { console.error(e); }
    };

    const checkBatch = async () => {
        try {
            await fetch('/api/check/batch', { method: 'POST' });
            fetchMonitors();
        } catch { }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this monitor?')) return;

        const res = await fetch(`/api/monitors/${id}`, { method: 'DELETE' });
        if (res.ok) {
            setMonitors(prev => prev.filter(m => m.id !== id));
        } else {
            alert('Failed to delete. You are probably logged out.');
        }
    };

    const handleAction = (cb: () => void) => {
        if (!isLoggedIn) {
            router.push('/login');
            return;
        }
        cb();
    };

    useEffect(() => {
        fetchMonitors();
        const interval = setInterval(checkBatch, 30000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div>
            {/* Summary Cards */}
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
                <StatusCard
                    title="Total Monitors"
                    count={counts.all}
                    icon={Activity}
                    color="var(--color-primary)"
                    active={filter === 'all'}
                    onClick={() => setFilter('all')}
                />
                <StatusCard
                    title="Services Up"
                    count={counts.up}
                    icon={CheckCircle}
                    color="var(--color-success)"
                    active={filter === 'up'}
                    onClick={() => setFilter('up')}
                />
                <StatusCard
                    title="Services Down"
                    count={counts.down}
                    icon={XCircle}
                    color="var(--color-error)"
                    active={filter === 'down'}
                    onClick={() => setFilter('down')}
                />
                <StatusCard
                    title="SSL Warning"
                    count={counts.ssl}
                    icon={ShieldAlert}
                    color="var(--color-warning)"
                    active={filter === 'ssl'}
                    onClick={() => setFilter('ssl')}
                />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: '300px' }}>
                    <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={16} />
                    <input
                        type="text"
                        placeholder="Search by name or URL..."
                        className="form-input"
                        style={{ paddingLeft: '2.5rem' }}
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                <button className="btn btn-primary" onClick={() => handleAction(() => { setEditingMonitor(undefined); setIsModalOpen(true); })}>
                    <span>+</span> New Monitor
                </button>
            </div>

            <div className="dashboard-grid">
                {filteredMonitors.map(m => (
                    <div key={m.id} className={`monitor-card ${m.status === 'down' ? 'animate-pulse' : ''}`}>
                        <div className="monitor-header">
                            <div style={{ overflow: 'hidden' }}>
                                <Link href={`/monitor/${m.id}`} className="monitor-name" style={{ cursor: 'pointer', display: 'block' }}>{m.name}</Link>
                                <a href={m.url} target="_blank" rel="noopener noreferrer" className="monitor-url">{m.url}</a>
                            </div>
                            <span className={`status-badge ${m.status === 'up' ? 'status-up' : m.status === 'down' ? 'status-down' : ''}`}
                                style={{ backgroundColor: m.status === 'unknown' ? '#3f3f46' : undefined, color: m.status === 'unknown' ? '#d4d4d8' : undefined }}>
                                {m.status}
                            </span>
                        </div>

                        {/* Badges Row */}
                        <div style={{ marginTop: '0.25rem', marginBottom: '0.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', color: 'var(--text-muted)', fontWeight: 600 }}>
                                {m.type === 'http' ? 'HTTP' : m.type.toUpperCase()}
                                {m.port ? ` : ${m.port}` : ''}
                            </span>
                            <SSLBadge expiry={m.certExpiry} />
                        </div>

                        <div className="monitor-stats">
                            <span className="stat-item">
                                Runs every {m.interval}s
                            </span>
                            <span className="stat-item" style={{ marginLeft: 'auto', fontWeight: 'bold', color: m.status === 'up' ? 'var(--color-success)' : m.status === 'down' ? 'var(--color-error)' : 'inherit' }}>
                                {m.responseTime ? `${m.responseTime}ms` : '-'}
                            </span>
                        </div>

                        <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                            <Link href={`/monitor/${m.id}`} className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
                                History
                            </Link>
                            {isLoggedIn && (
                                <>
                                    <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                                        onClick={() => handleAction(() => { setEditingMonitor(m); setIsModalOpen(true); })}>
                                        Edit
                                    </button>
                                    <button className="btn" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', backgroundColor: '#3f3f46', color: '#ff6b6b' }}
                                        onClick={() => handleAction(() => handleDelete(m.id))}>
                                        Delete
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {filteredMonitors.length === 0 && (
                <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
                    No monitors found matching your criteria.
                </div>
            )}

            {isModalOpen && (
                <MonitorModal
                    monitor={editingMonitor}
                    onClose={() => setIsModalOpen(false)}
                    onSaved={(m: Monitor) => {
                        fetchMonitors(); // Refresh list
                        setIsModalOpen(false);
                    }}
                />
            )}
        </div>
    );
}
