'use client';
import { useState } from 'react';
import { Monitor } from '@/app/types';

export default function AddMonitorModal({ onClose, onAdded }: { onClose: () => void, onAdded: (m: Monitor) => void }) {
    const [name, setName] = useState('');
    const [url, setUrl] = useState('');
    const [interval, setInterval] = useState(60);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch('/api/monitors', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, url, interval })
            });
            if (res.ok) {
                const data = await res.json();
                onAdded(data);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>New Monitor</h2>
                    <button onClick={onClose} style={{ color: 'var(--text-muted)', fontSize: '1.5rem', lineHeight: 1, background: 'none' }}>&times;</button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Friendly Name</label>
                        <input className="form-input" required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Google Public DNS" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">URL / IP</label>
                        <input className="form-input" type="url" required value={url} onChange={e => setUrl(e.target.value)} placeholder="https://google.com" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Check Interval (seconds)</label>
                        <input className="form-input" type="number" min="10" value={interval} onChange={e => setInterval(Number(e.target.value))} />
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? 'Adding...' : 'Add Monitor'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
