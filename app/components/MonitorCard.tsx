'use client';

import Link from 'next/link';
import { History, Pencil, Trash2, RefreshCw, ShieldCheck, ShieldAlert, ShieldX, Unlock, Timer } from 'lucide-react';
import { Monitor } from '@/app/types';
import UptimeBar from './UptimeBar';
import { useSettings } from './SettingsProvider';

function SSLBadge({ expiry }: { expiry: string | null }) {
    const { formatDate } = useSettings();
    if (!expiry) {
        return (
            <span className="chip" title="No SSL / not checked">
                <Unlock size={11} /> No SSL
            </span>
        );
    }

    const daysLeft = Math.ceil((new Date(expiry).getTime() - Date.now()) / 86400000);
    let Icon = ShieldCheck;
    let extra = '';
    if (daysLeft < 7) {
        Icon = ShieldX;
        extra = ' status-down';
    } else if (daysLeft < 30) {
        Icon = ShieldAlert;
        extra = ' status-degraded';
    }

    return (
        <span className={`chip${extra}`} title={`Expires ${formatDate(expiry)}`}>
            <Icon size={11} /> {daysLeft}d SSL
        </span>
    );
}

export default function MonitorCard({
    monitor,
    isLoggedIn,
    checking,
    onEdit,
    onDelete,
    onCheck,
}: {
    monitor: Monitor;
    isLoggedIn: boolean;
    checking?: boolean;
    onEdit: () => void;
    onDelete: () => void;
    onCheck: () => void;
}) {
    const statusClass = ['up', 'down', 'degraded'].includes(monitor.status) ? monitor.status : 'unknown';

    return (
        <article className={`monitor-card ${statusClass}`}>
            <div className="monitor-header">
                <div style={{ overflow: 'hidden' }}>
                    <Link href={`/monitor/${monitor.id}`} className="monitor-name">
                        {monitor.name}
                    </Link>
                    <a href={monitor.type === 'http' ? monitor.url : undefined} target="_blank" rel="noopener noreferrer" className="monitor-url">
                        {monitor.url}
                        {monitor.port ? `:${monitor.port}` : ''}
                    </a>
                </div>
                <span className={`status-pill status-${statusClass}`}>{monitor.status}</span>
            </div>

            <div className="chip-row">
                <span className="chip">{monitor.type.toUpperCase()}</span>
                <span className="chip">{monitor.uptime}% uptime</span>
                <SSLBadge expiry={monitor.certExpiry} />
            </div>

            <UptimeBar history={monitor.history} />

            <div className="monitor-stats">
                <span className="stat-item">
                    <Timer size={13} /> every {monitor.interval}s
                </span>
                <span className="stat-item" style={{ marginLeft: 'auto' }}>
                    <span
                        className="metric"
                        style={{
                            color:
                                monitor.status === 'down'
                                    ? 'var(--color-error)'
                                    : monitor.status === 'degraded'
                                      ? 'var(--color-degraded)'
                                      : 'var(--color-success)',
                        }}
                    >
                        {monitor.responseTime ? `${monitor.responseTime}ms` : '—'}
                    </span>
                </span>
            </div>

            {monitor.lastError && monitor.status === 'down' && (
                <div className="card-error">{monitor.lastError}</div>
            )}

            <div className="card-actions">
                <button className="btn btn-ghost" onClick={onCheck} disabled={checking} title="Recheck now">
                    <RefreshCw size={14} className={checking ? 'animate-pulse' : ''} />
                </button>
                <Link href={`/monitor/${monitor.id}`} className="btn btn-ghost">
                    <History size={14} /> History
                </Link>
                {isLoggedIn && (
                    <>
                        <button className="btn btn-ghost" onClick={onEdit}>
                            <Pencil size={14} />
                        </button>
                        <button className="btn btn-ghost btn-danger" onClick={onDelete}>
                            <Trash2 size={14} />
                        </button>
                    </>
                )}
            </div>
        </article>
    );
}
