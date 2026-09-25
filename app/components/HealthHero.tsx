import { Activity, CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import { Monitor } from '@/app/types';

function StatCard({
    title,
    count,
    icon: Icon,
    color,
    active,
    onClick,
}: {
    title: string;
    count: number;
    icon: typeof Activity;
    color: string;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button className={`stat-card ${active ? 'active' : ''}`} style={{ ['--stat-color' as string]: color }} onClick={onClick}>
            <div className="stat-label">
                <span>{title}</span>
                <Icon size={16} color={color} />
            </div>
            <div className="stat-value">{count}</div>
        </button>
    );
}

export default function HealthHero({
    monitors,
    filter,
    onFilter,
}: {
    monitors: Monitor[];
    filter: string;
    onFilter: (next: 'all' | 'up' | 'down' | 'ssl') => void;
}) {
    const up = monitors.filter((m) => m.status === 'up').length;
    const down = monitors.filter((m) => m.status === 'down').length;
    const degraded = monitors.filter((m) => m.status === 'degraded').length;
    const ssl = monitors.filter((m) => {
        if (!m.certExpiry) return false;
        return (new Date(m.certExpiry).getTime() - Date.now()) / 86400000 < 30;
    }).length;

    const avgUptime = monitors.length
        ? Math.round((monitors.reduce((sum, m) => sum + m.uptime, 0) / monitors.length) * 10) / 10
        : 100;

    let tone: 'ok' | 'warn' | 'bad' = 'ok';
    let title = 'All systems operational';
    let sub = 'Every probe is answering. Stability engine is retrying blips before they page anyone.';

    if (down > 0 && down === monitors.length && monitors.length > 0) {
        tone = 'bad';
        title = 'Major outage';
        sub = 'Every monitor is currently down after confirmed consecutive failures.';
    } else if (down > 0) {
        tone = 'bad';
        title = 'Partial outage';
        sub = `${down} service${down > 1 ? 's are' : ' is'} confirmed down. Failed probes were retried before this status flipped.`;
    } else if (degraded > 0) {
        tone = 'warn';
        title = 'Degraded performance';
        sub = `${degraded} service${degraded > 1 ? 's are' : ' is'} up but slower than the latency threshold.`;
    }

    return (
        <>
            <section className="health-hero glass">
                <div className="health-kicker">
                    <span className="live-dot" />
                    Fleet health · {avgUptime}% recent uptime
                </div>
                <h1 className={`health-title ${tone}`}>{title}</h1>
                <p className="health-sub">{sub}</p>
            </section>

            <div className="stat-grid">
                <StatCard title="Monitors" count={monitors.length} icon={Activity} color="var(--color-primary)" active={filter === 'all'} onClick={() => onFilter('all')} />
                <StatCard title="Operational" count={up} icon={CheckCircle2} color="var(--color-success)" active={filter === 'up'} onClick={() => onFilter('up')} />
                <StatCard title="Incidents" count={down} icon={XCircle} color="var(--color-error)" active={filter === 'down'} onClick={() => onFilter('down')} />
                <StatCard title="SSL risk" count={ssl} icon={ShieldAlert} color="var(--color-warning)" active={filter === 'ssl'} onClick={() => onFilter('ssl')} />
            </div>
        </>
    );
}
