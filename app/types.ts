export interface Monitor {
    id: string;
    name: string;
    url: string;
    type: string; // 'http', 'tcp', 'ping'
    port?: number | null;
    interval: number;
    status: 'up' | 'down' | 'unknown';
    lastChecked: string | null;
    responseTime: number;
    certExpiry: string | null;
}
