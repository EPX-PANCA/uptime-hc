'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Monitor } from '@/app/types';
import { useSettings } from '@/app/components/SettingsProvider';
import UptimeBar from '@/app/components/UptimeBar';

type ResultRow = {
    id: string;
    status: string;
    responseTime: number;
    createdAt: string;
    message?: string | null;
    time?: string;
    fullTime?: string;
};

function findIncidents(rows: ResultRow[]) {
    const incidents: { start: string; end: string; count: number; ongoing: boolean }[] = [];
    let current: { start: string; end: string; count: number; ongoing: boolean } | null = null;

    for (const row of [...rows].reverse()) {
        if (row.status === 'down') {
            if (!current) {
                current = { start: row.createdAt, end: row.createdAt, count: 1, ongoing: true };
            } else {
                current.end = row.createdAt;
                current.count += 1;
            }
        } else if (current) {
            current.ongoing = false;
            incidents.push(current);
            current = null;
        }
    }

    if (current) incidents.push(current);
    return incidents.reverse();
}

export default function MonitorDetails({ params }: { params: Promise<{ id: string }> }) {
    const { formatDate } = useSettings();
    const [monitor, setMonitor] = useState<Monitor | null>(null);
    const [chartData, setChartData] = useState<ResultRow[]>([]);
    const [tableData, setTableData] = useState<ResultRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [checking, setChecking] = useState(false);
    const [id, setId] = useState('');
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const limit = 10;

    useEffect(() => {
        params.then((r) => setId(r.id));
    }, [params]);

    const loadMonitor = async (monitorId: string) => {
        const res = await fetch(`/api/monitors/${monitorId}`, { cache: 'no-store' });
        if (res.ok) setMonitor(await res.json());
        else setMonitor(null);
        setLoading(false);
    };

    useEffect(() => {
        if (!id) return;
        loadMonitor(id);
        fetch(`/api/monitors/${id}/results?take=50`)
            .then((res) => (res.ok ? res.json() : { data: [] }))
            .then((json) => {
                const formatted = json.data.reverse().map((r: ResultRow) => ({
                    ...r,
                    time: formatDate(r.createdAt, 'time'),
                    fullTime: formatDate(r.createdAt, 'full'),
                }));
                setChartData(formatted);
            });
    }, [id, formatDate]);

    useEffect(() => {
        if (!id) return;
        const skip = (page - 1) * limit;
        fetch(`/api/monitors/${id}/results?take=${limit}&skip=${skip}`)
            .then((res) => (res.ok ? res.json() : { data: [], total: 0 }))
            .then((json) => {
                setTableData(
                    json.data.map((r: ResultRow) => ({
                        ...r,
                        fullTime: formatDate(r.createdAt, 'full'),
                    }))
                );
                setTotal(json.total);
            });
    }, [id, page, formatDate]);

    const incidents = useMemo(() => findIncidents(chartData), [chartData]);
    const uptimeCount = chartData.filter((r) => r.status === 'up').length;
    const totalCount = chartData.length;
    const uptime = totalCount === 0 ? 100 : (uptimeCount / totalCount) * 100;
    const avgResponse = totalCount === 0 ? 0 : chartData.reduce((acc, curr) => acc + curr.responseTime, 0) / totalCount;
    const totalPages = Math.ceil(total / limit);
    const statusClass = monitor && ['up', 'down', 'degraded'].includes(monitor.status) ? monitor.status : 'unknown';

    const recheck = async () => {
        if (!id) return;
        setChecking(true);
        try {
            await fetch('/api/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id }),
            });
            await loadMonitor(id);
        } finally {
            setChecking(false);
        }
    };

    if (loading) {
        return <div className="skeleton" style={{ height: 280, marginTop: '1rem' }} />;
    }

    if (!monitor) {
        return <div className="empty-state">Monitor not found.</div>;
    }

    return (
        <div>
            <Link href="/" className="back-link">
                <ArrowLeft size={16} /> Back to dashboard
            </Link>

            <section className="health-hero glass">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <div>
                        <div className="health-kicker">
                            {monitor.type.toUpperCase()}
                            {monitor.port ? ` :${monitor.port}` : ''} · retry {monitor.retries} · confirm {monitor.failThreshold}
                        </div>
                        <h1 className="page-title" style={{ marginBottom: 6 }}>
                            {monitor.name}
                        </h1>
                        <a href={monitor.type === 'http' ? monitor.url : undefined} target="_blank" rel="noopener noreferrer" className="monitor-url" style={{ maxWidth: 480, fontSize: '0.95rem' }}>
                            {monitor.url}
                        </a>
                    </div>
                    <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                        <span className={`status-pill status-${statusClass}`}>{monitor.status}</span>
                        <button className="btn btn-secondary" onClick={recheck} disabled={checking}>
                            <RefreshCw size={15} /> {checking ? 'Checking…' : 'Recheck'}
                        </button>
                    </div>
                </div>
                <div style={{ marginTop: '1.1rem' }}>
                    <UptimeBar history={monitor.history} />
                </div>
                <div className="metric-grid">
                    <div className="metric-card">
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Uptime (last 50)</div>
                        <div className="stat-value" style={{ fontSize: '1.5rem', color: uptime > 90 ? 'var(--color-success)' : 'var(--color-warning)' }}>
                            {uptime.toFixed(1)}%
                        </div>
                    </div>
                    <div className="metric-card">
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Avg latency</div>
                        <div className="stat-value" style={{ fontSize: '1.5rem' }}>{Math.round(avgResponse)}ms</div>
                    </div>
                    <div className="metric-card">
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Last checked</div>
                        <div style={{ fontWeight: 650, marginTop: 8 }}>{monitor.lastChecked ? formatDate(monitor.lastChecked) : '—'}</div>
                    </div>
                    <div className="metric-card">
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Last error</div>
                        <div style={{ fontWeight: 650, marginTop: 8, color: monitor.lastError ? 'var(--color-error)' : 'var(--text-main)' }}>
                            {monitor.lastError || 'None'}
                        </div>
                    </div>
                </div>
            </section>

            <h3 className="section-title">Response time</h3>
            <div className="chart-card glass">
                <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={chartData}>
                        <defs>
                            <linearGradient id="colorRt" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis dataKey="time" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} minTickGap={30} />
                        <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#12121c', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 12 }}
                            itemStyle={{ color: '#fff' }}
                            labelStyle={{ color: '#a1a1aa' }}
                        />
                        <Area type="monotone" dataKey="responseTime" stroke="#22d3ee" strokeWidth={2} fillOpacity={1} fill="url(#colorRt)" />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            <h3 className="section-title">Recent incidents</h3>
            <div className="panel glass">
                {incidents.length === 0 && <div style={{ color: 'var(--text-muted)' }}>No confirmed down streaks in the last 50 checks.</div>}
                {incidents.map((incident, i) => (
                    <div className="incident" key={`${incident.start}-${i}`}>
                        <div>
                            <strong>{incident.ongoing ? 'Ongoing outage' : 'Resolved outage'}</strong>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: 4 }}>
                                {formatDate(incident.start)} → {formatDate(incident.end)} · {incident.count} failed checks
                            </div>
                        </div>
                        <span className={`status-pill ${incident.ongoing ? 'status-down' : 'status-up'}`}>
                            {incident.ongoing ? 'live' : 'closed'}
                        </span>
                    </div>
                ))}
            </div>

            <h3 className="section-title">Check history</h3>
            <div className="table-card glass" style={{ overflow: 'auto', padding: 0 }}>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Time</th>
                            <th>Status</th>
                            <th>Detail</th>
                            <th style={{ textAlign: 'right' }}>Latency</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tableData.map((row) => (
                            <tr key={row.id}>
                                <td>{row.fullTime}</td>
                                <td>
                                    <span className={`status-pill status-${row.status}`}>{row.status}</span>
                                </td>
                                <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{row.message || '—'}</td>
                                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{row.responseTime}ms</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div style={{ padding: '1rem', display: 'flex', justifyContent: 'center', gap: '1rem' }}>
                    <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                        Previous
                    </button>
                    <span style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                        Page {page} of {totalPages || 1}
                    </span>
                    <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                        Next
                    </button>
                </div>
            </div>
        </div>
    );
}
