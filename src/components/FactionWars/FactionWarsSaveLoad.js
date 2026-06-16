/**
 * FactionWarsSaveLoad.js — Save/Load utilities for Faction Wars campaigns
 * 
 * Uses localStorage to persist entire FW state with named campaign slots.
 * State is all plain objects (no Maps/Sets), so JSON serialization works directly.
 */

const SAVE_PREFIX = 'fw_save_';
const SAVES_INDEX_KEY = 'fw_saves_index';

/**
 * Save a faction wars campaign state to localStorage.
 * @param {string} slotName - Campaign/save name
 * @param {object} fwState - The full faction wars state object
 */
export function saveFactionWars(slotName, fwState) {
    const key = SAVE_PREFIX + slotName.replace(/[^a-zA-Z0-9_-]/g, '_');

    const saveData = {
        slotName,
        savedAt: new Date().toISOString(),
        daysElapsed: fwState.daysElapsed,
        currentDay: fwState.currentDay,
        currentYear: fwState.currentYear,
        campaignPhase: fwState.campaignPhase,
        assignedCharacterCount: (fwState.assignedCharacters || []).length,
        state: fwState,
    };

    try {
        localStorage.setItem(key, JSON.stringify(saveData));
        // Update index
        const index = getSavesIndex();
        if (!index.includes(key)) {
            index.push(key);
            localStorage.setItem(SAVES_INDEX_KEY, JSON.stringify(index));
        }
        return { success: true };
    } catch (err) {
        console.error('[FW Save] Failed to save:', err);
        return { success: false, error: err.message };
    }
}

/**
 * Load a faction wars campaign state from localStorage.
 * @param {string} slotName - Campaign/save name
 * @returns {object|null} - The saved state, or null if not found
 */
export function loadFactionWars(slotName) {
    const key = SAVE_PREFIX + slotName.replace(/[^a-zA-Z0-9_-]/g, '_');
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const saveData = JSON.parse(raw);
        return saveData.state;
    } catch (err) {
        console.error('[FW Load] Failed to load:', err);
        return null;
    }
}

/**
 * List all saved campaigns with metadata.
 * @returns {Array} - [{ slotName, savedAt, daysElapsed, campaignPhase, key, assignedCharacterCount }]
 */
export function listSaves() {
    const index = getSavesIndex();
    const saves = [];
    for (const key of index) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) continue;
            const saveData = JSON.parse(raw);
            saves.push({
                key,
                slotName: saveData.slotName,
                savedAt: saveData.savedAt,
                daysElapsed: saveData.daysElapsed,
                currentDay: saveData.currentDay,
                currentYear: saveData.currentYear,
                campaignPhase: saveData.campaignPhase,
                assignedCharacterCount: saveData.assignedCharacterCount || 0,
            });
        } catch {
            // Corrupted save — skip
        }
    }
    // Sort by most recent first
    saves.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));
    return saves;
}

/**
 * Delete a saved campaign.
 * @param {string} key - The localStorage key to delete
 */
export function deleteSave(key) {
    localStorage.removeItem(key);
    const index = getSavesIndex().filter(k => k !== key);
    localStorage.setItem(SAVES_INDEX_KEY, JSON.stringify(index));
}

function getSavesIndex() {
    try {
        const raw = localStorage.getItem(SAVES_INDEX_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}
