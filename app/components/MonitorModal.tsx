'use client';
import { useState, useEffect } from 'react';
import { Monitor } from '@/app/types';

interface Props {
    onClose: () => void;
    onSaved: (m: Monitor) => void;
    monitor?: Monitor; // If present, we are editing
}

export default function MonitorModal({ onClose, onSaved, monitor }: Props) {
    const [name, setName] = useState(monitor?.name || '');
    const [url, setUrl] = useState(monitor?.url || '');
    const [type, setType] = useState(monitor?.type || 'http');
    const [port, setPort] = useState(monitor?.port ? String(monitor.port) : '');
    const [interval, setInterval] = useState(monitor?.interval || 60);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const method = monitor ? 'PATCH' : 'POST';
            const endpoint = monitor ? `/api/monitors/${monitor.id}` : '/api/monitors';

            const payload: any = { name, url, interval, type };
            if (type === 'tcp' || type === 'udp') {
                payload.port = Number(port);
            }

            const res = await fetch(endpoint, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const data = await res.json();
                onSaved(data);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>
                        {monitor ? 'Edit Monitor' : 'New Monitor'}
                    </h2>
                    <button onClick={onClose} style={{ color: 'var(--text-muted)', fontSize: '1.5rem', lineHeight: 1, background: 'none' }}>&times;</button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
                        <div className="form-group" style={{ flex: 1 }}>
                            <label className="form-label">Monitor Type</label>
                            <select className="form-input" value={type} onChange={e => setType(e.target.value)}>
                                <option value="http">HTTP(s)</option>
                                <option value="tcp">TCP Port</option>
                                <option value="ping">Ping (ICMP)</option>
                            </select>
                        </div>
                        <div className="form-group" style={{ flex: 2 }}>
                            <label className="form-label">Friendly Name</label>
                            <input className="form-input" required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Google Public DNS" />
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <div className="form-group" style={{ flex: 3 }}>
                            <label className="form-label">
                                {type === 'http' ? 'URL' : 'Hostname / IP'}
                            </label>
                            <input
                                className="form-input"
                                type={type === 'http' ? 'url' : 'text'}
                                required
                                value={url}
                                onChange={e => setUrl(e.target.value)}
                                placeholder={type === 'http' ? 'https://google.com' : '1.1.1.1'}
                            />
                        </div>

                        {(type === 'tcp' || type === 'udp') && (
                            <div className="form-group" style={{ flex: 1 }}>
                                <label className="form-label">Port</label>
                                <input
                                    className="form-input"
                                    type="number"
                                    required
                                    min="1"
                                    max="65535"
                                    value={port}
                                    onChange={e => setPort(e.target.value)}
                                    placeholder="80"
                                />
                            </div>
                        )}
                    </div>

                    <div className="form-group">
                        <label className="form-label">Check Interval (seconds)</label>
                        <input className="form-input" type="number" min="10" value={interval} onChange={e => setInterval(Number(e.target.value))} />
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? 'Saving...' : (monitor ? 'Save Changes' : 'Add Monitor')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
