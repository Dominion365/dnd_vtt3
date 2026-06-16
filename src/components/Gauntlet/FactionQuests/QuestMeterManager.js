/**
 * QuestMeterManager.js - Central Meter Management System
 * 
 * Handles the visual and logical state of central meters in faction quests.
 * Meters track progress/failure conditions like suspicion, time, or collection goals.
 */

import { METER_TYPES } from './QuestTypes';

// ═══════════════════════════════════════════════════════════════════════════════
// METER MANAGER CLASS
// ═══════════════════════════════════════════════════════════════════════════════

export class QuestMeterManager {
    constructor(meterConfig) {
        this.config = meterConfig;
        this.current = meterConfig?.startAt || 0;
        this.subscribers = [];
        this.thresholdsCrossed = [];
    }

    /**
     * Get the full meter type configuration
     */
    static getMeterTypeConfig(meterType) {
        return METER_TYPES[meterType] || null;
    }

    /**
     * Create a meter manager from a quest's central meter config
     */
    static fromQuestConfig(questMeterConfig) {
        if (!questMeterConfig) return null;
        
        const typeConfig = METER_TYPES[questMeterConfig.type];
        const mergedConfig = {
            ...typeConfig,
            ...questMeterConfig
        };
        
        return new QuestMeterManager(mergedConfig);
    }

    // ═══════════════════════════════════════════════════════════════════
    // METER OPERATIONS
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Get current meter value
     */
    getValue() {
        return this.current;
    }

    /**
     * Get meter as percentage (0-100)
     */
    getPercentage() {
        const range = this.config.max - (this.config.min || 0);
        return Math.round((this.current / range) * 100);
    }

    /**
     * Modify the meter value
     * @param {number|Object} effect - Number to add, or object with add/subtract/set
     * @returns {Object} Result with new value and any triggered events
     */
    modify(effect) {
        const previousValue = this.current;
        
        if (typeof effect === 'number') {
            this.current += effect;
        } else if (effect.add) {
            this.current += effect.add;
        } else if (effect.subtract) {
            this.current -= effect.subtract;
        } else if (effect.set !== undefined) {
            this.current = effect.set;
        }

        // Clamp to bounds
        this.current = Math.max(
            this.config.min || 0,
            Math.min(this.config.max, this.current)
        );

        // Check for threshold crossings
        const crossedThresholds = this.checkThresholds(previousValue, this.current);
        
        // Check for fail/success conditions
        const condition = this.checkConditions();

        const result = {
            previousValue,
            newValue: this.current,
            change: this.current - previousValue,
            crossedThresholds,
            condition
        };

        // Notify subscribers
        this.notifySubscribers('METER_CHANGED', result);

        return result;
    }

    /**
     * Check if any thresholds were crossed
     */
    checkThresholds(oldValue, newValue) {
        if (!this.config.thresholds) return [];
        
        const crossed = [];
        
        for (const threshold of this.config.thresholds) {
            const wasBelowOrAt = oldValue <= threshold.value;
            const isAbove = newValue > threshold.value;
            const wasBelowNowAbove = wasBelowOrAt && isAbove;
            
            const wasAboveOrAt = oldValue >= threshold.value;
            const isBelow = newValue < threshold.value;
            const wasAboveNowBelow = wasAboveOrAt && isBelow;
            
            if (wasBelowNowAbove || wasAboveNowBelow) {
                if (!this.thresholdsCrossed.includes(threshold.value)) {
                    crossed.push(threshold);
                    this.thresholdsCrossed.push(threshold.value);
                }
            }
        }
        
        return crossed;
    }

    /**
     * Check if fail or success conditions have been met
     */
    checkConditions() {
        if (this.config.failAt !== undefined && this.current >= this.config.failAt) {
            return { type: 'fail', message: 'Meter reached failure threshold!' };
        }
        
        if (this.config.successAt !== undefined && this.current >= this.config.successAt) {
            return { type: 'success', message: 'Meter reached success threshold!' };
        }
        
        // For meters where 0 is failure (like timer or integrity)
        if (this.config.failAt === 0 && this.current <= 0) {
            return { type: 'fail', message: 'Meter depleted!' };
        }
        
        // For meters where 0 is success (like distance)
        if (this.config.successAt === 0 && this.current <= 0) {
            return { type: 'success', message: 'Target reached!' };
        }
        
        return null;
    }

    /**
     * Get the visual style configuration for this meter
     */
    getVisualConfig() {
        const percentage = this.getPercentage();
        const direction = this.config.direction;
        
        let colorClass = 'meter-normal';
        let urgency = 'low';
        
        if (direction === 'up_is_bad') {
            // Higher is worse (like suspicion)
            if (percentage >= 80) {
                colorClass = 'meter-critical';
                urgency = 'critical';
            } else if (percentage >= 60) {
                colorClass = 'meter-danger';
                urgency = 'high';
            } else if (percentage >= 40) {
                colorClass = 'meter-warning';
                urgency = 'medium';
            }
        } else if (direction === 'down_is_bad') {
            // Lower is worse (like timer or integrity)
            if (percentage <= 20) {
                colorClass = 'meter-critical';
                urgency = 'critical';
            } else if (percentage <= 40) {
                colorClass = 'meter-danger';
                urgency = 'high';
            } else if (percentage <= 60) {
                colorClass = 'meter-warning';
                urgency = 'medium';
            }
        } else {
            // up_is_good or down_is_good - progress style
            if (percentage >= 80) {
                colorClass = 'meter-success';
                urgency = 'near-complete';
            } else if (percentage >= 50) {
                colorClass = 'meter-progress';
                urgency = 'medium';
            }
        }

        return {
            label: this.config.label,
            icon: this.config.icon,
            current: this.current,
            max: this.config.max,
            min: this.config.min || 0,
            percentage,
            colorClass,
            urgency,
            visualStyle: this.config.visualStyle,
            direction: this.config.direction
        };
    }

    /**
     * Reset meter to starting value
     */
    reset() {
        this.current = this.config.startAt || 0;
        this.thresholdsCrossed = [];
        this.notifySubscribers('METER_RESET', { value: this.current });
    }

    // ═══════════════════════════════════════════════════════════════════
    // SUBSCRIPTION
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Subscribe to meter changes
     */
    subscribe(callback) {
        this.subscribers.push(callback);
        return () => {
            this.subscribers = this.subscribers.filter(cb => cb !== callback);
        };
    }

    /**
     * Notify all subscribers
     */
    notifySubscribers(eventType, data) {
        this.subscribers.forEach(callback => {
            try {
                callback(eventType, data);
            } catch (error) {
                console.error('[QuestMeterManager] Subscriber error:', error);
            }
        });
    }

    // ═══════════════════════════════════════════════════════════════════
    // SERIALIZATION
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Serialize meter state
     */
    serialize() {
        return {
            type: this.config.type,
            current: this.current,
            thresholdsCrossed: this.thresholdsCrossed
        };
    }

    /**
     * Restore meter state
     */
    restore(savedState) {
        this.current = savedState.current;
        this.thresholdsCrossed = savedState.thresholdsCrossed || [];
    }
}

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Create a simple meter state object for Redux storage
 */
export function createMeterState(meterConfig) {
    if (!meterConfig) return null;
    
    const typeConfig = METER_TYPES[meterConfig.type] || {};
    
    return {
        type: meterConfig.type,
        label: meterConfig.label || typeConfig.label,
        icon: typeConfig.icon,
        current: meterConfig.startAt || 0,
        max: meterConfig.max || typeConfig.max || 10,
        min: meterConfig.min || typeConfig.min || 0,
        failAt: meterConfig.failAt ?? typeConfig.failAt,
        successAt: meterConfig.successAt ?? typeConfig.successAt,
        direction: typeConfig.direction || 'up_is_bad',
        visualStyle: typeConfig.visualStyle || 'progress_bar',
        thresholdsCrossed: []
    };
}

/**
 * Apply a meter effect to a meter state object (for Redux)
 */
export function applyMeterEffect(meterState, effect) {
    if (!meterState) return meterState;
    
    const newState = { ...meterState };
    const previousValue = newState.current;
    
    if (typeof effect === 'number') {
        newState.current += effect;
    } else if (effect.add) {
        newState.current += effect.add;
    } else if (effect.subtract) {
        newState.current -= effect.subtract;
    } else if (effect.set !== undefined) {
        newState.current = effect.set;
    }
    
    // Clamp to bounds
    newState.current = Math.max(
        newState.min || 0,
        Math.min(newState.max, newState.current)
    );
    
    return newState;
}

/**
 * Check if meter has hit a condition
 */
export function checkMeterCondition(meterState) {
    if (!meterState) return null;
    
    if (meterState.failAt !== undefined && meterState.current >= meterState.failAt) {
        return 'fail';
    }
    
    if (meterState.successAt !== undefined && meterState.current >= meterState.successAt) {
        return 'success';
    }
    
    if (meterState.failAt === 0 && meterState.current <= 0) {
        return 'fail';
    }
    
    if (meterState.successAt === 0 && meterState.current <= 0) {
        return 'success';
    }
    
    return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export default {
    QuestMeterManager,
    createMeterState,
    applyMeterEffect,
    checkMeterCondition
};
