export type MonitorStatus = 'up' | 'down' | 'unknown' | 'degraded';
export type MonitorType = 'http' | 'tcp' | 'ping';

export interface CheckPoint {
    status: string;
    responseTime: number;
    createdAt: string;
    message?: string | null;
}

export interface Monitor {
    id: string;
    name: string;
    url: string;
    type: string;
    port?: number | null;
    interval: number;
    status: MonitorStatus;
    lastChecked: string | null;
    responseTime: number;
    certExpiry: string | null;
    retries: number;
    failThreshold: number;
    consecutiveFails: number;
    timeoutMs: number;
    degradedMs: number;
    lastError: string | null;
    expectedStatus: number | null;
    uptime: number;
    history: CheckPoint[];
}
