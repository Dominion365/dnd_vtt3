/**
 * CalendarWidget.jsx — Draggable Forgotten Realms calendar popup
 * 
 * Shows current FR date, allows day advancement, and GM date override.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import {
    parseDayOfYear, getDateString, getShortDateString, getSeason,
    FR_MONTHS, FR_HOLIDAYS, getMonthDays, getElapsedDays,
    advanceDate, toDayOfYear,
} from './CalimportCalendar';

const CalendarWidget = () => {
    const { state, advanceDay, setDate } = useFactionWars();
    const [expanded, setExpanded] = useState(false);
    const [showGMControls, setShowGMControls] = useState(false);
    const [gmMonth, setGmMonth] = useState(2);  // Ches
    const [gmDay, setGmDay] = useState(22);
    const [gmYear, setGmYear] = useState(1492);

    // Dragging state
    const [position, setPosition] = useState({ x: 20, y: 80 });
    const [isDragging, setIsDragging] = useState(false);
    const dragStartRef = useRef({ x: 0, y: 0 });
    const posStartRef = useRef({ x: 0, y: 0 });

    const handleMouseDown = useCallback((e) => {
        if (e.target.closest('.cal-btn') || e.target.closest('.cal-gm-controls') || e.target.closest('.cal-month-grid')) return;
        setIsDragging(true);
        dragStartRef.current = { x: e.clientX, y: e.clientY };
        posStartRef.current = { ...position };
        e.preventDefault();
    }, [position]);

    useEffect(() => {
        if (!isDragging) return;
        const handleMove = (e) => {
            setPosition({
                x: posStartRef.current.x + (e.clientX - dragStartRef.current.x),
                y: posStartRef.current.y + (e.clientY - dragStartRef.current.y),
            });
        };
        const handleUp = () => setIsDragging(false);
        window.addEventListener('mousemove', handleMove);
        window.addEventListener('mouseup', handleUp);
        return () => {
            window.removeEventListener('mousemove', handleMove);
            window.removeEventListener('mouseup', handleUp);
        };
    }, [isDragging]);

    const parsed = parseDayOfYear(state.currentDay);
    const dateStr = getDateString(state.currentDay, state.currentYear);
    const season = getSeason(state.currentDay);
    const elapsed = getElapsedDays(state.startDay, state.startYear, state.currentDay, state.currentYear);

    const handleGMSetDate = () => {
        const dayOfYear = toDayOfYear(gmMonth, gmDay);
        setDate(dayOfYear, gmYear);
        setShowGMControls(false);
    };

    // Season emoji
    const seasonEmoji = { Winter: '❄️', Spring: '🌸', Summer: '☀️', Autumn: '🍂' }[season] || '🌍';

    return (
        <div
            className={`calendar-widget ${expanded ? 'expanded' : 'compact'}`}
            style={{ left: position.x, top: position.y }}
            onMouseDown={handleMouseDown}
        >
            {/* Compact header — always visible */}
            <div className="cal-header" onClick={() => setExpanded(!expanded)}>
                <span className="cal-icon">📅</span>
                <div className="cal-date-display">
                    <span className="cal-date-main">{dateStr}</span>
                    <span className="cal-date-sub">
                        {seasonEmoji} {season} · Day {elapsed}
                    </span>
                </div>
                <span className="cal-expand">{expanded ? '▾' : '▸'}</span>
            </div>

            {expanded && (
                <div className="cal-body">
                    {/* Holiday indicator */}
                    {parsed.isHoliday && (
                        <div className="cal-holiday-banner">
                            🎉 {parsed.holiday.name}
                            <div className="cal-holiday-desc">{parsed.holiday.description}</div>
                        </div>
                    )}

                    {/* Tenday info */}
                    {!parsed.isHoliday && (
                        <div className="cal-tenday-info">
                            {parsed.month.name} ({parsed.month.aka}) · Tenday {parsed.tenday}
                        </div>
                    )}

                    {/* Month grid preview */}
                    {!parsed.isHoliday && (
                        <div className="cal-month-grid">
                            {Array.from({ length: 30 }, (_, i) => {
                                const day = i + 1;
                                const isToday = day === parsed.dayOfMonth;
                                const tenday = Math.ceil(day / 10);
                                return (
                                    <span
                                        key={i}
                                        className={`cal-day-cell ${isToday ? 'today' : ''} tenday-${tenday}`}
                                        title={`${day} ${parsed.month.name}`}
                                    >
                                        {day}
                                    </span>
                                );
                            })}
                        </div>
                    )}

                    {/* Action buttons */}
                    <div className="cal-actions">
                        <button className="cal-btn cal-advance" onClick={() => advanceDay(1)}>
                            Advance 1 Day ▸
                        </button>
                        <button className="cal-btn cal-advance" onClick={() => advanceDay(10)}>
                            +10 Days ▸▸
                        </button>
                        <button
                            className="cal-btn cal-gm-toggle"
                            onClick={() => setShowGMControls(!showGMControls)}
                            title="GM Date Controls"
                        >
                            ⚙️ GM
                        </button>
                    </div>

                    {/* GM Controls */}
                    {showGMControls && (
                        <div className="cal-gm-controls">
                            <div className="gm-control-row">
                                <label>Month:</label>
                                <select value={gmMonth} onChange={(e) => setGmMonth(Number(e.target.value))}>
                                    {FR_MONTHS.map(m => (
                                        <option key={m.index} value={m.index}>{m.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="gm-control-row">
                                <label>Day:</label>
                                <input
                                    type="number" min={1} max={30} value={gmDay}
                                    onChange={(e) => setGmDay(Number(e.target.value))}
                                />
                            </div>
                            <div className="gm-control-row">
                                <label>Year DR:</label>
                                <input
                                    type="number" min={1000} max={2000} value={gmYear}
                                    onChange={(e) => setGmYear(Number(e.target.value))}
                                />
                            </div>
                            <button className="cal-btn cal-gm-set" onClick={handleGMSetDate}>
                                Set Date
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default CalendarWidget;
