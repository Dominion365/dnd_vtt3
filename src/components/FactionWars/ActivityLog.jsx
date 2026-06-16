/**
 * ActivityLog.jsx — Scrollable reverse-chronological activity log
 * 
 * Shows all faction wars activities: movement, actions, events,
 * quests, faction changes, party efforts, research, purchases.
 */

import React, { useState, useMemo } from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import './FactionWars.css';

const LOG_FILTERS = [
    { id: 'all', label: 'All', icon: '📋' },
    { id: 'movement', label: 'Move', icon: '🚶' },
    { id: 'action', label: 'Actions', icon: '⚡' },
    { id: 'event', label: 'Events', icon: '📰' },
    { id: 'quest', label: 'Quests', icon: '📜' },
    { id: 'faction', label: 'Faction', icon: '⚔️' },
    { id: 'party_effort', label: 'Missions', icon: '🗡️' },
    { id: 'research', label: 'Research', icon: '🔍' },
    { id: 'system', label: 'System', icon: '⚙️' },
];

const ActivityLog = ({ onClose }) => {
    const factionWars = useFactionWars();
    const [filter, setFilter] = useState('all');

    const log = factionWars.state.activityLog || [];

    const filteredLog = useMemo(() => {
        if (filter === 'all') return log;
        return log.filter(entry => entry.type === filter);
    }, [log, filter]);

    // Group by day
    const groupedLog = useMemo(() => {
        const groups = {};
        for (const entry of filteredLog) {
            const day = entry.day != null ? entry.day : 0;
            if (!groups[day]) groups[day] = [];
            groups[day].push(entry);
        }
        // Sort days descending
        return Object.entries(groups)
            .sort(([a], [b]) => Number(b) - Number(a))
            .map(([day, entries]) => ({ day: Number(day), entries }));
    }, [filteredLog]);

    return (
        <div className="activity-log-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="activity-log-panel">
                <div className="activity-log-header">
                    <h2>📜 Activity Log</h2>
                    <span className="activity-log-count">{log.length} entries</span>
                    <button className="pe-close" onClick={onClose}>✕</button>
                </div>

                {/* Filters */}
                <div className="activity-log-filters">
                    {LOG_FILTERS.map(f => (
                        <button
                            key={f.id}
                            className={`log-filter-btn ${filter === f.id ? 'active' : ''}`}
                            onClick={() => setFilter(f.id)}
                            title={f.label}
                        >
                            {f.icon}
                        </button>
                    ))}
                </div>

                {/* Log Entries */}
                <div className="activity-log-body">
                    {groupedLog.length === 0 ? (
                        <div className="activity-log-empty">
                            No activities recorded yet.
                        </div>
                    ) : (
                        groupedLog.map(group => (
                            <div key={group.day} className="log-day-group">
                                <div className="log-day-header">Day {group.day + 1}</div>
                                {group.entries.map(entry => (
                                    <div key={entry.id} className={`log-entry log-type-${entry.type}`}>
                                        <span className="log-entry-icon">{entry.icon || '•'}</span>
                                        <span className="log-entry-text">{entry.text}</span>
                                        <span className="log-entry-time">
                                            {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default ActivityLog;
