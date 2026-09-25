'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LayoutGrid, List, Plus, Search } from 'lucide-react';
import { Monitor } from '@/app/types';
import { useAuth } from './AuthProvider';
import MonitorModal from './MonitorModal';
import HealthHero from './HealthHero';
import MonitorCard from './MonitorCard';

export default function Dashboard() {
    const { isLoggedIn } = useAuth();
    const router = useRouter();
    const [monitors, setMonitors] = useState<Monitor[]>([]);
    const [filter, setFilter] = useState<'all' | 'up' | 'down' | 'ssl'>('all');
    const [search, setSearch] = useState('');
    const [view, setView] = useState<'grid' | 'list'>('grid');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingMonitor, setEditingMonitor] = useState<Monitor | undefined>(undefined);
    const [loading, setLoading] = useState(true);
    const [checkingId, setCheckingId] = useState<string | null>(null);

    const isSslExpiring = (m: Monitor) => {
        if (!m.certExpiry) return false;
        return (new Date(m.certExpiry).getTime() - Date.now()) / 86400000 < 30;
    };

    const filteredMonitors = monitors.filter((m) => {
        const q = search.toLowerCase();
        const matchesSearch = !q || m.name.toLowerCase().includes(q) || m.url.toLowerCase().includes(q);
        if (!matchesSearch) return false;
        if (filter === 'up') return m.status === 'up';
        if (filter === 'down') return m.status === 'down';
        if (filter === 'ssl') return isSslExpiring(m);
        return true;
    });

    const fetchMonitors = async () => {
        try {
            const res = await fetch('/api/monitors', { cache: 'no-store' });
            if (res.ok) setMonitors(await res.json());
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const checkBatch = async () => {
        try {
            await fetch('/api/check/batch', { method: 'POST' });
            await fetchMonitors();
        } catch {
            /* ignore transient check errors */
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this monitor and its history?')) return;
        const res = await fetch(`/api/monitors/${id}`, { method: 'DELETE' });
        if (res.ok) setMonitors((prev) => prev.filter((m) => m.id !== id));
        else alert('Failed to delete. You are probably logged out.');
    };

    const handleAction = (cb: () => void) => {
        if (!isLoggedIn) {
            router.push('/login');
            return;
        }
        cb();
    };

    const handleCheck = async (id: string) => {
        setCheckingId(id);
        try {
            const res = await fetch('/api/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id }),
            });
            if (res.ok) {
                const updated = await res.json();
                setMonitors((prev) => prev.map((m) => (m.id === id ? updated : m)));
            }
        } finally {
            setCheckingId(null);
        }
    };

    useEffect(() => {
        fetchMonitors();
        const refresh = setInterval(fetchMonitors, 15000);
        const checks = setInterval(checkBatch, 30000);
        checkBatch();
        return () => {
            clearInterval(refresh);
            clearInterval(checks);
        };
    }, []);

    return (
        <div>
            <HealthHero monitors={monitors} filter={filter} onFilter={setFilter} />

            <div className="toolbar">
                <div className="search-wrap">
                    <Search size={16} />
                    <input
                        className="form-input"
                        style={{ paddingLeft: '2.4rem' }}
                        placeholder="Search monitors, hosts, or URLs"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="toolbar-actions">
                    <div className="view-toggle">
                        <button className={view === 'grid' ? 'active' : ''} onClick={() => setView('grid')} title="Grid">
                            <LayoutGrid size={15} />
                        </button>
                        <button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')} title="List">
                            <List size={15} />
                        </button>
                    </div>
                    <button
                        className="btn btn-primary"
                        onClick={() =>
                            handleAction(() => {
                                setEditingMonitor(undefined);
                                setIsModalOpen(true);
                            })
                        }
                    >
                        <Plus size={16} /> New monitor
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="dashboard-grid">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="skeleton" style={{ height: 220 }} />
                    ))}
                </div>
            ) : (
                <div className={`dashboard-grid ${view}`}>
                    {filteredMonitors.map((monitor) => (
                        <MonitorCard
                            key={monitor.id}
                            monitor={monitor}
                            isLoggedIn={isLoggedIn}
                            checking={checkingId === monitor.id}
                            onEdit={() =>
                                handleAction(() => {
                                    setEditingMonitor(monitor);
                                    setIsModalOpen(true);
                                })
                            }
                            onDelete={() => handleAction(() => handleDelete(monitor.id))}
                            onCheck={() => handleCheck(monitor.id)}
                        />
                    ))}
                </div>
            )}

            {!loading && filteredMonitors.length === 0 && (
                <div className="empty-state">No monitors match this filter. Add one or clear search.</div>
            )}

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
