import React, { useState, useEffect, useCallback } from 'react';
import { WEATHER_TYPES, WEATHER_PERSPECTIVE } from '../../systems/WeatherEffectsManager';
import { TIME_OF_DAY_PRESETS, TimeOfDayManager } from '../../systems/TimeOfDayManager';
import './WeatherMenu.css';

const WeatherMenu = ({
    isOpen,
    onClose,
    weatherEffects,
    timeOfDay,
    onToggleEffect,
    onSetEffectIntensity,
    onSetEffectScale,
    onSetEffectPerspective,
    onSetTimeOfDay,
    onSetCustomDarkness,
    onClearWeather
}) => {
    // Local state for immediate UI feedback
    const [localEffects, setLocalEffects] = useState(weatherEffects || {});
    const [localTimeOfDay, setLocalTimeOfDay] = useState(timeOfDay || { preset: 'day', customDarkness: 0 });

    // Update local state when props change
    useEffect(() => {
        if (weatherEffects) {
            setLocalEffects(weatherEffects);
        }
    }, [weatherEffects]);

    useEffect(() => {
        if (timeOfDay) {
            setLocalTimeOfDay(timeOfDay);
        }
    }, [timeOfDay]);

    // Weather effect definitions
    // Weather effect definitions
    const weatherEffectDefs = [
        // Weather
        { type: 'rain', label: 'Rain', icon: '🌧️', hasPerspective: true },
        { type: 'rain_top', label: 'Heavy Rain (Top-Down)', icon: '💧', hasPerspective: false },
        { type: 'snow', label: 'Snow', icon: '❄️', hasPerspective: true },
        { type: 'dust', label: 'Dust Storm', icon: '🌪️', hasPerspective: false },
        { type: 'clouds', label: 'Clouds', icon: '☁️', hasPerspective: false },
        { type: 'fog', label: 'Fog', icon: '🌫️', hasPerspective: false },
        { type: 'leaves', label: 'Autumn Leaves', icon: '🍂', hasPerspective: false },
        { type: 'embers', label: 'Embers', icon: '🔥', hasPerspective: false },

        // Animals
        { type: 'birds', label: 'Birds', icon: '🕊️', hasPerspective: false },
        { type: 'crows', label: 'Crows', icon: '🐦‍⬛', hasPerspective: false },
        { type: 'eagles', label: 'Eagles', icon: '🦅', hasPerspective: false },
        { type: 'bats', label: 'Bats', icon: '🦇', hasPerspective: false },
        { type: 'rats', label: 'Rats', icon: '🐀', hasPerspective: false },
        { type: 'spiders', label: 'Spiders', icon: '🕷️', hasPerspective: false }
    ];

    // Time of Day presets
    const timePresets = TimeOfDayManager.getPresets();

    const handleEffectToggle = (effectType) => {
        const currentSettings = localEffects[effectType] || {};
        const currentEnabled = currentSettings.enabled || false;
        const newEnabled = !currentEnabled;

        // Ensure we preserve existing settings or use defaults
        const newSettings = {
            intensity: 0.5,
            scale: 1.0,
            perspective: 'side-view',
            ...currentSettings,
            enabled: newEnabled
        };

        setLocalEffects(prev => ({
            ...prev,
            [effectType]: newSettings
        }));

        if (onToggleEffect) {
            onToggleEffect(effectType, newEnabled);
        }
    };

    const handleIntensityChange = (effectType, intensity) => {
        setLocalEffects(prev => ({
            ...prev,
            [effectType]: { ...prev[effectType], intensity }
        }));

        if (onSetEffectIntensity) {
            onSetEffectIntensity(effectType, intensity);
        }
    };

    const handleScaleChange = (effectType, scale) => {
        setLocalEffects(prev => ({
            ...prev,
            [effectType]: { ...prev[effectType], scale }
        }));

        if (onSetEffectScale) {
            onSetEffectScale(effectType, scale);
        }
    };

    const handlePerspectiveChange = (effectType, perspective) => {
        setLocalEffects(prev => ({
            ...prev,
            [effectType]: { ...prev[effectType], perspective }
        }));

        if (onSetEffectPerspective) {
            onSetEffectPerspective(effectType, perspective);
        }
    };

    const handleTimeOfDaySelect = (preset) => {
        setLocalTimeOfDay(prev => ({ ...prev, preset }));
        if (onSetTimeOfDay) {
            onSetTimeOfDay(preset);
        }
    };

    const handleDarknessChange = (darkness) => {
        setLocalTimeOfDay(prev => ({ ...prev, customDarkness: darkness }));
        if (onSetCustomDarkness) {
            onSetCustomDarkness(darkness);
        }
    };

    const handleClearAll = () => {
        // Reset all effects to disabled
        const clearedEffects = {};
        Object.keys(localEffects).forEach(key => {
            clearedEffects[key] = { ...localEffects[key], enabled: false };
        });
        setLocalEffects(clearedEffects);

        // Reset time of day to day
        setLocalTimeOfDay({ preset: 'day', customDarkness: 0 });

        if (onClearWeather) {
            onClearWeather();
        }
        if (onSetTimeOfDay) {
            onSetTimeOfDay('day');
        }
        if (onSetCustomDarkness) {
            onSetCustomDarkness(0);
        }
    };

    const handleKeyDown = useCallback((e) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            onClose();
        }
    }, [onClose]);

    useEffect(() => {
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
            return () => {
                document.removeEventListener('keydown', handleKeyDown);
            };
        }
    }, [isOpen, handleKeyDown]);

    if (!isOpen) return null;

    return (
        <div className="weather-menu-overlay" onClick={onClose}>
            <div className="weather-menu-panel weather-menu-enhanced" onClick={(e) => e.stopPropagation()}>
                <div className="weather-menu-header">
                    <h2>Weather & Atmosphere</h2>
                    <button className="weather-menu-close" onClick={onClose}>
                        ×
                    </button>
                </div>

                <div className="weather-menu-content">
                    {/* Time of Day Section */}
                    <div className="weather-section">
                        <h3 className="weather-section-title">
                            <span className="section-icon">🌅</span>
                            Time of Day
                        </h3>

                        <div className="time-of-day-presets">
                            {timePresets.map((preset) => (
                                <button
                                    key={preset.id}
                                    className={`time-preset-btn ${localTimeOfDay.preset === preset.id ? 'active' : ''}`}
                                    onClick={() => handleTimeOfDaySelect(preset.id)}
                                    title={preset.description}
                                >
                                    <span className="preset-icon">{preset.icon}</span>
                                    <span className="preset-name">{preset.name}</span>
                                </button>
                            ))}
                        </div>

                        <div className="darkness-control">
                            <label>
                                Additional Darkness: <span className="value-display">{Math.round(localTimeOfDay.customDarkness * 100)}%</span>
                            </label>
                            <input
                                type="range"
                                min="0"
                                max="100"
                                step="5"
                                value={localTimeOfDay.customDarkness * 100}
                                onChange={(e) => handleDarknessChange(parseInt(e.target.value) / 100)}
                                className="darkness-slider"
                            />
                        </div>
                    </div>

                    {/* Weather Effects Section */}
                    <div className="weather-section">
                        <h3 className="weather-section-title">
                            <span className="section-icon">🌦️</span>
                            Weather Effects
                        </h3>

                        <div className="weather-effects-list">
                            {weatherEffectDefs.map((effect) => {
                                // Enhanced fallback with defaults for all properties
                                const rawSettings = localEffects[effect.type];
                                const effectSettings = {
                                    enabled: false,
                                    intensity: 0.5,
                                    scale: 1.0,
                                    perspective: 'side-view',
                                    ...(rawSettings || {})
                                };
                                const isEnabled = effectSettings.enabled;

                                return (
                                    <div
                                        key={effect.type}
                                        className={`weather-effect-panel ${isEnabled ? 'enabled' : ''}`}
                                    >
                                        <div className="effect-header">
                                            <label className="effect-toggle">
                                                <input
                                                    type="checkbox"
                                                    checked={isEnabled}
                                                    onChange={() => handleEffectToggle(effect.type)}
                                                />
                                                <span className="toggle-slider"></span>
                                            </label>
                                            <span className="effect-icon">{effect.icon}</span>
                                            <span className="effect-label">{effect.label}</span>
                                        </div>

                                        {isEnabled && (
                                            <div className="effect-controls">
                                                <div className="control-row">
                                                    <label>
                                                        Intensity: <span className="value-display">{Math.round(effectSettings.intensity * 100)}%</span>
                                                    </label>
                                                    <input
                                                        type="range"
                                                        min="10"
                                                        max="100"
                                                        step="5"
                                                        value={effectSettings.intensity * 100}
                                                        onChange={(e) => handleIntensityChange(effect.type, parseInt(e.target.value) / 100)}
                                                        className="effect-slider"
                                                    />
                                                </div>

                                                <div className="control-row">
                                                    <label>
                                                        Size: <span className="value-display">{Math.round(effectSettings.scale * 100)}%</span>
                                                    </label>
                                                    <input
                                                        type="range"
                                                        min="10"
                                                        max="200"
                                                        step="10"
                                                        value={effectSettings.scale * 100}
                                                        onChange={(e) => handleScaleChange(effect.type, parseInt(e.target.value) / 100)}
                                                        className="effect-slider"
                                                    />
                                                </div>

                                                {effect.hasPerspective && (
                                                    <div className="control-row perspective-row">
                                                        <label>Perspective:</label>
                                                        <div className="perspective-buttons">
                                                            <button
                                                                className={`perspective-btn ${effectSettings.perspective === WEATHER_PERSPECTIVE.SIDE_VIEW ? 'active' : ''}`}
                                                                onClick={() => handlePerspectiveChange(effect.type, WEATHER_PERSPECTIVE.SIDE_VIEW)}
                                                            >
                                                                🪟 Side
                                                            </button>
                                                            <button
                                                                className={`perspective-btn ${effectSettings.perspective === WEATHER_PERSPECTIVE.TOP_DOWN ? 'active' : ''}`}
                                                                onClick={() => handlePerspectiveChange(effect.type, WEATHER_PERSPECTIVE.TOP_DOWN)}
                                                            >
                                                                🗺️ Top-Down
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="weather-menu-footer">
                    <button className="weather-menu-button clear" onClick={handleClearAll}>
                        Clear All
                    </button>
                    <button className="weather-menu-button close" onClick={onClose}>
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default WeatherMenu;
