import { CheckPoint } from '@/app/types';

export default function UptimeBar({ history }: { history: CheckPoint[] }) {
    const ticks = Array.from({ length: 40 }, (_, i) => {
        const index = i - (40 - history.length);
        return index >= 0 ? history[index] : null;
    });

    return (
        <div className="uptime-bar" title="Recent check history">
            {ticks.map((tick, i) => (
                <span
                    key={i}
                    className={`uptime-tick ${tick?.status || ''}`}
                    title={tick ? `${tick.status} · ${tick.responseTime}ms` : 'No data'}
                />
            ))}
        </div>
    );
}
