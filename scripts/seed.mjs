import { Pool } from 'pg';

const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://uptime_user:uptime_password@localhost:5432/uptime_db',
});

const monitors = [
    { name: 'Google', url: 'https://www.google.com', type: 'http', port: null, status: 'up', latency: 180 },
    { name: 'GitHub', url: 'https://github.com', type: 'http', port: null, status: 'up', latency: 240 },
    { name: 'Cloudflare DNS', url: '1.1.1.1', type: 'ping', port: null, status: 'up', latency: 12 },
    { name: 'Postgres', url: 'localhost', type: 'tcp', port: 5432, status: 'up', latency: 8 },
    { name: 'Edge Probe', url: 'http://127.0.0.1:1', type: 'http', port: null, status: 'down', latency: 1040 },
];

function cuidLike() {
    return 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

async function main() {
    await pool.query('DELETE FROM "CheckResult"');
    await pool.query('DELETE FROM "Monitor"');

    for (const monitor of monitors) {
        const id = cuidLike();
        const lastError = monitor.status === 'down' ? 'connect ECONNREFUSED 127.0.0.1:1' : null;
        await pool.query(
            `INSERT INTO "Monitor"
            (id, name, url, type, port, interval, status, "lastChecked", "responseTime", retries, "failThreshold", "consecutiveFails", "timeoutMs", "degradedMs", "lastError", "createdAt", "updatedAt")
            VALUES ($1,$2,$3,$4,$5,60,$6,NOW(),$7,2,2,$8,10000,2000,$9,NOW(),NOW())`,
            [id, monitor.name, monitor.url, monitor.type, monitor.port, monitor.status, monitor.latency, monitor.status === 'down' ? 3 : 0, lastError]
        );

        for (let i = 39; i >= 0; i--) {
            const created = new Date(Date.now() - i * 90_000);
            const blip = monitor.status !== 'down' && (i === 11 || i === 27);
            const down = monitor.status === 'down' ? i < 8 || blip : blip;
            const status = down ? 'down' : 'up';
            const response = down ? monitor.latency + 800 : monitor.latency + Math.round(Math.random() * 40);
            await pool.query(
                `INSERT INTO "CheckResult" (id, "monitorId", status, "responseTime", message, "createdAt")
                 VALUES ($1,$2,$3,$4,$5,$6)`,
                [cuidLike(), id, status, response, down ? 'Transient probe failure' : null, created]
            );
        }
    }

    console.log('Seeded demo monitors and history');
    await pool.end();
}

main().catch(async (error) => {
    console.error(error);
    await pool.end();
    process.exit(1);
});
