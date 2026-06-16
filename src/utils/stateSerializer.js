/**
 * State Serialization Utility
 * 
 * Electron IPC strips complex JavaScript objects like Maps and Sets when sending data between processes.
 * This utility safely serializes these structures into basic objects/arrays before sending,
 * and deserializes them back into their original structures upon receipt.
 */

// Keys in the game state that are known to be Maps
const MAP_KEYS = [
    'characterSheets',
    'entityTemplates',
    'entityInstances',
    'playerCharacters',
    'pcSheets',
    'sightBlockingGrid'
];

// Keys in the game state that are known to be Sets
const SET_KEYS = [
    'visibleCells',
    'exploredCells'
];

/**
 * Deeply serializes an object, converting Maps to objects with a special signature 
 * and Sets to arrays with a special signature, so they can survive IPC transfer.
 * 
 * @param {any} obj - The object to serialize
 * @returns {any} - The serialized object safe for IPC
 */
export const serializeState = (obj) => {
    if (obj === null || obj === undefined) return obj;

    if (obj instanceof Map) {
        return {
            __serializedType: 'Map',
            data: Array.from(obj.entries()).map(([k, v]) => [k, serializeState(v)])
        };
    }

    if (obj instanceof Set) {
        return {
            __serializedType: 'Set',
            data: Array.from(obj).map(v => serializeState(v))
        };
    }

    if (Array.isArray(obj)) {
        return obj.map(v => serializeState(v));
    }

    if (typeof obj === 'object') {
        const serialized = {};
        for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
                serialized[key] = serializeState(obj[key]);
            }
        }
        return serialized;
    }

    // Primitives (strings, numbers, booleans, etc.)
    return obj;
};

/**
 * Deeply deserializes an object, converting objects with special signatures
 * back into Maps and Sets.
 * 
 * @param {any} obj - The serialized object from IPC
 * @returns {any} - The inflated object with actual Maps and Sets
 */
export const deserializeState = (obj) => {
    if (obj === null || obj === undefined) return obj;

    // Check for serialized Map signatures
    if (typeof obj === 'object' && obj.__serializedType === 'Map' && Array.isArray(obj.data)) {
        const map = new Map();
        obj.data.forEach(([k, v]) => {
            map.set(k, deserializeState(v));
        });
        return map;
    }

    // Check for serialized Set signatures
    if (typeof obj === 'object' && obj.__serializedType === 'Set' && Array.isArray(obj.data)) {
        const set = new Set();
        obj.data.forEach(v => {
            set.add(deserializeState(v));
        });
        return set;
    }

    if (Array.isArray(obj)) {
        return obj.map(v => deserializeState(v));
    }

    if (typeof obj === 'object') {
        const deserialized = {};
        for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
                deserialized[key] = deserializeState(obj[key]);
            }
        }
        return deserialized;
    }

    // Primitives
    return obj;
};
