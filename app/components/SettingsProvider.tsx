'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';

interface Settings {
    retentionDays: number;
    logoUrl: string | null;
    timezone: string;
    timeFormat: string;
}

interface SettingsContextType {
    settings: Settings;
    formatDate: (date: string | Date, type?: 'time' | 'full') => string;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
    const [settings, setSettings] = useState<Settings>({
        retentionDays: 30,
        logoUrl: null,
        timezone: 'UTC',
        timeFormat: '24h',
    });

    useEffect(() => {
        fetch('/api/settings', { cache: 'no-store' })
            .then(res => res.ok ? res.json() : null)
            .then(data => {
                if (data) {
                    setSettings({
                        retentionDays: data.retentionDays || 30,
                        logoUrl: data.logoUrl || null,
                        timezone: data.timezone || 'UTC',
                        timeFormat: data.timeFormat || '24h',
                    });
                }
            });
    }, []);

    const formatDate = (date: string | Date, type: 'time' | 'full' = 'full') => {
        const d = typeof date === 'string' ? new Date(date) : date;
        const options: Intl.DateTimeFormatOptions = {
            timeZone: settings.timezone,
            hour12: settings.timeFormat === '12h',
        };

        if (type === 'time') {
            return d.toLocaleTimeString([], { ...options, hour: '2-digit', minute: '2-digit', second: '2-digit' });
        }

        return d.toLocaleString([], {
            ...options,
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });
    };

    return (
        <SettingsContext.Provider value={{ settings, formatDate }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    const context = useContext(SettingsContext);
    if (context === undefined) {
        throw new Error('useSettings must be used within a SettingsProvider');
    }
    return context;
}
