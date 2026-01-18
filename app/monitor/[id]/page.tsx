'use client';

import { useState, useEffect } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Monitor } from '@/app/types';
import Link from 'next/link';
import { useSettings } from '@/app/components/SettingsProvider';

export default function MonitorDetails({ params }: { params: Promise<{ id: string }> }) {
    const { formatDate } = useSettings();
    const [monitor, setMonitor] = useState<Monitor | null>(null);
    const [chartData, setChartData] = useState<any[]>([]);
    const [tableData, setTableData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [id, setId] = useState<string>('');

    // Pagination state
    const [page, setPage] = useState(1);
    const limit = 10;
    const [total, setTotal] = useState(0);

    useEffect(() => {
        (async () => {
            const r = await params;
            setId(r.id);
        })();
    }, [params]);

    useEffect(() => {
        if (!id) return;

        // Fetch monitor details
        fetch(`/api/monitors/${id}`)
            .then(res => res.ok ? res.json() : null)
            .then(data => setMonitor(data))
            .finally(() => setLoading(false));

        // Initial fetch for chart (Last 50 items)
        fetch(`/api/monitors/${id}/results?take=50`)
            .then(res => res.ok ? res.json() : { data: [] })
            .then(json => {
                const results = json.data;
                const formatted = results.reverse().map((r: any) => ({
                    ...r,
                    time: formatDate(r.createdAt, 'time'),
                    fullTime: formatDate(r.createdAt, 'full')
                }));
                setChartData(formatted);
            });

    }, [id, formatDate]);

    // Fetch table data when page changes
    useEffect(() => {
        if (!id) return;
        const skip = (page - 1) * limit;
        fetch(`/api/monitors/${id}/results?take=${limit}&skip=${skip}`)
            .then(res => res.ok ? res.json() : { data: [], total: 0 })
            .then(json => {
                const formatted = json.data.map((r: any) => ({
                    ...r,
                    fullTime: formatDate(r.createdAt, 'full')
                }));
                setTableData(formatted);
                setTotal(json.total);
            });
    }, [id, page, formatDate]);

    if (loading) return <div className="container" style={{ paddingTop: '4rem', textAlign: 'center' }}>Loading metrics...</div>;
    if (!monitor) return <div className="container">Monitor not found</div>;

    // Use chart data for overview stats (last 50)
    const uptimeCount = chartData.filter(r => r.status === 'up').length;
    const totalCount = chartData.length;
    const uptimeWithNoData = totalCount === 0 ? 100 : (uptimeCount / totalCount) * 100;
    const avgResponse = totalCount === 0 ? 0 : chartData.reduce((acc, curr) => acc + curr.responseTime, 0) / totalCount;

    const totalPages = Math.ceil(total / limit);

    return (
        <div>
            <div style={{ marginBottom: '2rem' }}>
                <Link href="/" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    ← Back to Dashboard
                </Link>
            </div>

            <div style={{ background: 'var(--bg-card)', padding: '2rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.5rem' }}>{monitor.name}</h1>
                        <a href={monitor.url} target="_blank" className="monitor-url" style={{ fontSize: '1rem' }}>{monitor.url}</a>
                    </div>
                    <div className={`status-badge ${monitor.status === 'down' ? 'status-down' : 'status-up'}`} style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
                        {monitor.status.toUpperCase()}
                    </div>
                </div>

                <div className="dashboard-grid" style={{ marginTop: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                    <div className="monitor-card" style={{ textAlign: 'center' }}>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Uptime (Last 50)</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.5rem', color: uptimeWithNoData > 90 ? 'var(--color-success)' : 'var(--color-warning)' }}>
                            {uptimeWithNoData.toFixed(1)}%
                        </div>
                    </div>
                    <div className="monitor-card" style={{ textAlign: 'center' }}>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Avg Latency</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.5rem' }}>
                            {Math.round(avgResponse)}ms
                        </div>
                    </div>
                    <div className="monitor-card" style={{ textAlign: 'center' }}>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Last Checked</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 600, marginTop: '0.5rem' }}>
                            {monitor.lastChecked ? formatDate(monitor.lastChecked) : '-'}
                        </div>
                    </div>
                </div>
            </div>

            <h3 style={{ marginBottom: '1rem', fontSize: '1.25rem' }}>Response Time (ms)</h3>
            <div style={{ height: '300px', background: 'var(--bg-card)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '3rem', border: '1px solid var(--border-color)' }}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                        <defs>
                            <linearGradient id="colorRt" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                        <XAxis dataKey="time" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} minTickGap={30} />
                        <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px' }}
                            itemStyle={{ color: '#fff' }}
                            labelStyle={{ color: '#a1a1aa', marginBottom: '0.25rem' }}
                        />
                        <Area type="monotone" dataKey="responseTime" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorRt)" />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            <h3 style={{ marginBottom: '1rem', fontSize: '1.25rem' }}>Check History</h3>
            <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                    <thead style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-color)' }}>
                        <tr>
                            <th style={{ textAlign: 'left', padding: '1rem', color: 'var(--text-muted)' }}>Time</th>
                            <th style={{ textAlign: 'left', padding: '1rem', color: 'var(--text-muted)' }}>Status</th>
                            <th style={{ textAlign: 'right', padding: '1rem', color: 'var(--text-muted)' }}>Latency</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tableData.map((r: any) => (
                            <tr key={r.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                                <td style={{ padding: '0.75rem 1rem' }}>{r.fullTime}</td>
                                <td style={{ padding: '0.75rem 1rem' }}>
                                    <span className={r.status === 'up' ? 'status-up' : 'status-down'} style={{ padding: '0.1rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem' }}>
                                        {r.status.toUpperCase()}
                                    </span>
                                </td>
                                <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>{r.responseTime}ms</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div style={{ padding: '1rem', display: 'flex', justifyContent: 'center', gap: '1rem', borderTop: '1px solid var(--border-color)' }}>
                    <button
                        className="btn"
                        disabled={page <= 1}
                        onClick={() => setPage(p => p - 1)}
                        style={{ opacity: page <= 1 ? 0.5 : 1 }}
                    >
                        Previous
                    </button>
                    <span style={{ display: 'flex', alignItems: 'center', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        Page {page} of {totalPages || 1}
                    </span>
                    <button
                        className="btn"
                        disabled={page >= totalPages}
                        onClick={() => setPage(p => p + 1)}
                        style={{ opacity: page >= totalPages ? 0.5 : 1 }}
                    >
                        Next
                    </button>
                </div>
            </div>
        </div>
    );
}
