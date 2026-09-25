'use client';

import { useState } from 'react';
import { Monitor } from '@/app/types';

interface Props {
    onClose: () => void;
    onSaved: (m: Monitor) => void;
    monitor?: Monitor;
}

export default function MonitorModal({ onClose, onSaved, monitor }: Props) {
    const [name, setName] = useState(monitor?.name || '');
    const [url, setUrl] = useState(monitor?.url || '');
    const [type, setType] = useState(monitor?.type || 'http');
    const [port, setPort] = useState(monitor?.port ? String(monitor.port) : '');
    const [interval, setInterval] = useState(monitor?.interval || 60);
    const [retries, setRetries] = useState(monitor?.retries ?? 2);
    const [failThreshold, setFailThreshold] = useState(monitor?.failThreshold ?? 2);
    const [timeoutMs, setTimeoutMs] = useState(monitor?.timeoutMs ?? 10000);
    const [degradedMs, setDegradedMs] = useState(monitor?.degradedMs ?? 2000);
    const [expectedStatus, setExpectedStatus] = useState(monitor?.expectedStatus ? String(monitor.expectedStatus) : '');
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const method = monitor ? 'PATCH' : 'POST';
            const endpoint = monitor ? `/api/monitors/${monitor.id}` : '/api/monitors';
            const payload: Record<string, unknown> = {
                name,
                url,
                interval,
                type,
                retries,
                failThreshold,
                timeoutMs,
                degradedMs,
                expectedStatus: expectedStatus ? Number(expectedStatus) : null,
            };
            if (type === 'tcp') payload.port = Number(port);

            const res = await fetch(endpoint, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (res.ok) onSaved(await res.json());
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.2rem' }}>
                    <div>
                        <h2 style={{ fontSize: '1.2rem', letterSpacing: '-0.03em' }}>
                            {monitor ? 'Edit monitor' : 'New monitor'}
                        </h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: 4 }}>
                            Stability options prevent flapping from a single failed probe.
                        </p>
                    </div>
                    <button onClick={onClose} style={{ fontSize: '1.4rem', color: 'var(--text-muted)' }}>
                        ×
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div style={{ display: 'flex', gap: '0.8rem' }}>
                        <div className="form-group" style={{ flex: 1 }}>
                            <label className="form-label">Type</label>
                            <select className="form-input" value={type} onChange={(e) => setType(e.target.value)}>
                                <option value="http">HTTP(S)</option>
                                <option value="tcp">TCP port</option>
                                <option value="ping">Ping (ICMP)</option>
                            </select>
                        </div>
                        <div className="form-group" style={{ flex: 2 }}>
                            <label className="form-label">Friendly name</label>
                            <input className="form-input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="API origin" />
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.8rem' }}>
                        <div className="form-group" style={{ flex: 3 }}>
                            <label className="form-label">{type === 'http' ? 'URL' : 'Hostname / IP'}</label>
                            <input
                                className="form-input"
                                type={type === 'http' ? 'url' : 'text'}
                                required
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder={type === 'http' ? 'https://status.example.com' : '1.1.1.1'}
                            />
                        </div>
                        {type === 'tcp' && (
                            <div className="form-group" style={{ flex: 1 }}>
                                <label className="form-label">Port</label>
                                <input className="form-input" type="number" required min={1} max={65535} value={port} onChange={(e) => setPort(e.target.value)} />
                            </div>
                        )}
                    </div>

                    <div className="form-group">
                        <label className="form-label">Check interval (seconds)</label>
                        <input className="form-input" type="number" min={10} value={interval} onChange={(e) => setInterval(Number(e.target.value))} />
                    </div>

                    <button type="button" className="advanced-toggle" onClick={() => setShowAdvanced((v) => !v)}>
                        {showAdvanced ? 'Hide' : 'Show'} stability settings
                    </button>

                    {showAdvanced && (
                        <div className="settings-grid">
                            <div className="form-group">
                                <label className="form-label">Retries</label>
                                <input className="form-input" type="number" min={0} max={5} value={retries} onChange={(e) => setRetries(Number(e.target.value))} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Fail threshold</label>
                                <input className="form-input" type="number" min={1} max={10} value={failThreshold} onChange={(e) => setFailThreshold(Number(e.target.value))} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Timeout (ms)</label>
                                <input className="form-input" type="number" min={1000} max={30000} value={timeoutMs} onChange={(e) => setTimeoutMs(Number(e.target.value))} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Degraded after (ms)</label>
                                <input className="form-input" type="number" min={200} max={60000} value={degradedMs} onChange={(e) => setDegradedMs(Number(e.target.value))} />
                            </div>
                            {type === 'http' && (
                                <div className="form-group">
                                    <label className="form-label">Expected status</label>
                                    <input className="form-input" type="number" min={100} max={599} value={expectedStatus} onChange={(e) => setExpectedStatus(e.target.value)} placeholder="Any 2xx" />
                                </div>
                            )}
                        </div>
                    )}

                    <div className="modal-actions">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? 'Saving…' : monitor ? 'Save changes' : 'Add monitor'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
