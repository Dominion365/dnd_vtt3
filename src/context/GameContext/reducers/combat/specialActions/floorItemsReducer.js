import { transformCompendiumItem } from '../../../../../utils/compendiumTransformers';

/**
 * Generate a unique ID
 */
const genId = (prefix = 'cache') =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

/**
 * Helper: extract weight from item data
 */
const getItemWeight = (data) => {
  if (!data) return 0;
  if (typeof data.weight === 'number') return data.weight;
  if (typeof data.weight === 'string') return parseFloat(data.weight) || 0;
  if (data.wt) return parseFloat(data.wt) || 0;
  return 0;
};

/**
 * Helper: migrate legacy floorItems[] into floorItemCaches[]
 * Groups old individual floor items by position into caches.
 */
const migrateLegacyFloorItems = (floorItems) => {
  if (!floorItems || floorItems.length === 0) return [];

  const cacheMap = new Map(); // key: "gridX,gridY"
  floorItems.forEach(item => {
    const key = `${item.gridX},${item.gridY}`;
    if (!cacheMap.has(key)) {
      cacheMap.set(key, {
        id: genId('cache'),
        name: 'Item Cache',
        gridX: item.gridX,
        gridY: item.gridY,
        hidden: false,
        skillCheck: null,
        items: [],
        timestamp: item.timestamp || Date.now()
      });
    }
    cacheMap.get(key).items.push({
      id: item.id || genId('item'),
      name: item.name,
      icon: item.icon || '📦',
      data: item.data,
      weight: getItemWeight(item.data),
      hidden: false,
      droppedBy: item.droppedBy,
      timestamp: item.timestamp || Date.now()
    });
  });

  // If cache has exactly 1 item, name it after the item
  const caches = Array.from(cacheMap.values());
  caches.forEach(cache => {
    if (cache.items.length === 1) {
      cache.name = cache.items[0].name || 'Item Cache';
    }
  });
  return caches;
};

export const floorItemsReducer = (state, action) => {
  // Auto-migrate: if we have old floorItems but no caches, migrate them
  let caches = state.floorItemCaches || [];
  if (caches.length === 0 && state.floorItems && state.floorItems.length > 0) {
    caches = migrateLegacyFloorItems(state.floorItems);
  }

  switch (action.type) {
    // ========================================================================
    // FLOOR ITEM / CACHE ACTIONS
    // ========================================================================

    case 'DROP_FLOOR_ITEM': {
      // Drop an item into a cache at (gridX, gridY). Creates cache if none exists.
      const { item: rawDropItem, gridX: dropX, gridY: dropY, droppedBy } = action.payload;

      const normalizedItem = transformCompendiumItem(rawDropItem);
      const dropItem = normalizedItem || rawDropItem;

      const newCacheItem = {
        id: genId('item'),
        name: dropItem.name || 'Unknown Item',
        icon: dropItem.icon || '📦',
        data: dropItem,
        weight: getItemWeight(dropItem),
        hidden: false,
        droppedBy: droppedBy || null,
        timestamp: Date.now()
      };

      // Find existing cache at this position
      const existingCacheIndex = caches.findIndex(
        c => c.gridX === dropX && c.gridY === dropY
      );

      let updatedCaches;
      if (existingCacheIndex >= 0) {
        // Add to existing cache
        updatedCaches = caches.map((cache, idx) => {
          if (idx !== existingCacheIndex) return cache;
          return {
            ...cache,
            items: [...cache.items, newCacheItem],
            timestamp: Date.now()
          };
        });
      } else {
        // Create new cache
        updatedCaches = [
          ...caches,
          {
            id: genId('cache'),
            name: dropItem.name || 'Item Cache',
            gridX: dropX,
            gridY: dropY,
            hidden: false,
            skillCheck: null,
            items: [newCacheItem],
            timestamp: Date.now()
          }
        ];
      }

      return {
        ...state,
        floorItemCaches: updatedCaches,
        floorItems: [] // Clear deprecated array
      };
    }

    case 'PICKUP_FLOOR_ITEM': {
      // Pick up a single item from a cache
      const { cacheId, itemId: pickupItemId, characterId: pickupCharId } = action.payload;

      // Support legacy: if no cacheId provided, find by itemId across all caches
      let targetCache, targetItem;
      if (cacheId) {
        targetCache = caches.find(c => c.id === cacheId);
        targetItem = targetCache?.items.find(i => i.id === pickupItemId);
      } else {
        for (const cache of caches) {
          const found = cache.items.find(i => i.id === pickupItemId);
          if (found) {
            targetCache = cache;
            targetItem = found;
            break;
          }
        }
      }

      if (!targetCache || !targetItem) {
        console.warn('[Floor Items] Item not found:', pickupItemId);
        return state;
      }

      const character = state.characters.find(c => c.id === pickupCharId) ||
        state.playerCharacters.get(pickupCharId);
      const characterName = character?.name || 'Character';

      // Remove item from cache (or remove cache if last item)
      const remainingItems = targetCache.items.filter(i => i.id !== pickupItemId);
      let updatedCachesPickup;
      if (remainingItems.length === 0) {
        updatedCachesPickup = caches.filter(c => c.id !== targetCache.id);
      } else {
        updatedCachesPickup = caches.map(c =>
          c.id === targetCache.id ? { ...c, items: remainingItems } : c
        );
      }

      return {
        ...state,
        floorItemCaches: updatedCachesPickup,
        floorItems: [],
        pendingFloorItemPickup: {
          cacheId: targetCache.id,
          itemId: pickupItemId,
          characterId: pickupCharId,
          item: targetItem,
          gridX: targetCache.gridX,
          gridY: targetCache.gridY,
          timestamp: Date.now()
        },
        actionResultPopup: {
          actorName: characterName,
          actorToken: character?.token || character?.images?.token || character?.portrait,
          actionName: 'Pickup',
          actionIcon: '✋',
          targetName: targetItem.name,
          targetToken: targetItem.data?.token,
          duration: 5000,
          requireConfirmation: true,
          requiresConfirmation: true,
          onTimeout: 'CANCEL_PICKUP_FLOOR_ITEM',
          onConfirm: 'CONFIRM_PICKUP_FLOOR_ITEM',
          timestamp: Date.now()
        }
      };
    }

    case 'PICKUP_ALL_FLOOR_ITEMS': {
      // Loot all items from a cache
      const { cacheId: lootCacheId, characterId: lootCharId } = action.payload;
      const lootCache = caches.find(c => c.id === lootCacheId);
      if (!lootCache) {
        console.warn('[Floor Items] Cache not found:', lootCacheId);
        return state;
      }

      // Get visible items only (hidden items stay)
      const visibleItems = lootCache.items.filter(i => !i.hidden);
      const hiddenItems = lootCache.items.filter(i => i.hidden);

      if (visibleItems.length === 0) return state;

      // Normalize all items
      const normalizedItems = visibleItems.map(item => {
        const normalizedData = transformCompendiumItem(item.data);
        const finalData = normalizedData || item.data;
        return {
          ...finalData,
          id: item.id || finalData.id,
          equipped: false
        };
      });

      // Update character inventory
      const updateCharLootAll = (entity) => {
        if (entity.id !== lootCharId) return entity;
        const currentInventory = entity.inventory?.items || [];
        const directItems = entity.items || [];
        return {
          ...entity,
          inventory: { ...entity.inventory, items: [...currentInventory, ...normalizedItems] },
          items: [...directItems, ...normalizedItems],
          updatedAt: Date.now()
        };
      };

      // Update playerCharacters Map
      const updatedPCsLootAll = new Map(state.playerCharacters);
      const pcForLoot = updatedPCsLootAll.get(lootCharId);
      if (pcForLoot) {
        const currentPCInv = pcForLoot.inventory?.items || pcForLoot.items || [];
        const directPCItems = pcForLoot.items || [];
        updatedPCsLootAll.set(lootCharId, {
          ...pcForLoot,
          inventory: { ...pcForLoot.inventory, items: [...currentPCInv, ...normalizedItems] },
          items: [...directPCItems, ...normalizedItems],
          updatedAt: Date.now()
        });
      }

      // Update cache: remove if no hidden items remain, otherwise keep hidden items
      let updatedCachesLootAll;
      if (hiddenItems.length === 0) {
        updatedCachesLootAll = caches.filter(c => c.id !== lootCacheId);
      } else {
        updatedCachesLootAll = caches.map(c =>
          c.id === lootCacheId ? { ...c, items: hiddenItems } : c
        );
      }

      return {
        ...state,
        floorItemCaches: updatedCachesLootAll,
        floorItems: [],
        characters: state.characters.map(updateCharLootAll),
        playerCharacters: updatedPCsLootAll,
        turnOrder: state.turnOrder.map(entry =>
          entry.id === lootCharId ? updateCharLootAll(entry) : entry
        )
      };
    }

    case 'CONFIRM_PICKUP_FLOOR_ITEM': {
      const pending = state.pendingFloorItemPickup;
      if (!pending) {
        console.warn('[Floor Items] No pending pickup to confirm, clearing popup');
        return { ...state, actionResultPopup: null };
      }

      const { characterId, item } = pending;

      const normalizedItemData = transformCompendiumItem(item.data);
      const finalItemData = normalizedItemData || item.data;
      const itemData = {
        ...finalItemData,
        id: item.id || finalItemData.id,
        equipped: false
      };

      const updateCharInventory = (entity) => {
        if (entity.id !== characterId) return entity;
        const currentInventory = entity.inventory?.items || [];
        const directItems = entity.items || [];
        return {
          ...entity,
          inventory: { ...entity.inventory, items: [...currentInventory, itemData] },
          items: [...directItems, itemData],
          updatedAt: Date.now()
        };
      };

      const updatedPlayerCharactersPickup = new Map(state.playerCharacters);
      const pcForPickup = updatedPlayerCharactersPickup.get(characterId);
      if (pcForPickup) {
        const currentPCInventory = pcForPickup.inventory?.items || pcForPickup.items || [];
        const directPCItems = pcForPickup.items || [];
        updatedPlayerCharactersPickup.set(characterId, {
          ...pcForPickup,
          inventory: { ...pcForPickup.inventory, items: [...currentPCInventory, itemData] },
          items: [...directPCItems, itemData],
          updatedAt: Date.now()
        });
      }

      return {
        ...state,
        characters: state.characters.map(updateCharInventory),
        playerCharacters: updatedPlayerCharactersPickup,
        turnOrder: state.turnOrder.map(entry =>
          entry.id === characterId ? updateCharInventory(entry) : entry
        ),
        pendingFloorItemPickup: null,
        actionResultPopup: null
      };
    }

    case 'CANCEL_PICKUP_FLOOR_ITEM': {
      const pending = state.pendingFloorItemPickup;
      if (!pending) {
        console.warn('[Floor Items] No pending pickup to cancel');
        return { ...state, actionResultPopup: null };
      }

      const { item, gridX, gridY, cacheId } = pending;

      // Restore item to its cache (or create a new one)
      const existingCache = caches.find(c => c.id === cacheId);
      let restoredCaches;
      if (existingCache) {
        restoredCaches = caches.map(c =>
          c.id === cacheId ? { ...c, items: [...c.items, item] } : c
        );
      } else {
        restoredCaches = [
          ...caches,
          {
            id: cacheId || genId('cache'),
            name: item.name || 'Item Cache',
            gridX,
            gridY,
            hidden: false,
            skillCheck: null,
            items: [item],
            timestamp: Date.now()
          }
        ];
      }

      return {
        ...state,
        floorItemCaches: restoredCaches,
        floorItems: [],
        pendingFloorItemPickup: null,
        actionResultPopup: null
      };
    }

    case 'REMOVE_FLOOR_ITEM': {
      // Remove a single item from a cache (GM action, no inventory)
      const { cacheId: rmCacheId, itemId: rmItemId, id: legacyId } = action.payload;
      const finalRmItemId = rmItemId || legacyId;

      let updatedCachesRemove;
      if (rmCacheId) {
        updatedCachesRemove = caches.map(c => {
          if (c.id !== rmCacheId) return c;
          const remainingItems = c.items.filter(i => i.id !== finalRmItemId);
          return remainingItems.length > 0 ? { ...c, items: remainingItems } : null;
        }).filter(Boolean);
      } else {
        // Legacy: search all caches
        updatedCachesRemove = caches.map(c => {
          const remaining = c.items.filter(i => i.id !== finalRmItemId);
          if (remaining.length === c.items.length) return c;
          return remaining.length > 0 ? { ...c, items: remaining } : null;
        }).filter(Boolean);
      }

      return {
        ...state,
        floorItemCaches: updatedCachesRemove,
        floorItems: []
      };
    }

    case 'REMOVE_FLOOR_CACHE': {
      const { cacheId: delCacheId } = action.payload;
      return {
        ...state,
        floorItemCaches: caches.filter(c => c.id !== delCacheId),
        floorItems: []
      };
    }

    case 'RENAME_FLOOR_CACHE': {
      const { cacheId: renameCacheId, name: newName } = action.payload;
      return {
        ...state,
        floorItemCaches: caches.map(c =>
          c.id === renameCacheId ? { ...c, name: newName } : c
        )
      };
    }

    case 'TOGGLE_CACHE_VISIBILITY': {
      const { cacheId: visCacheId } = action.payload;
      return {
        ...state,
        floorItemCaches: caches.map(c =>
          c.id === visCacheId ? { ...c, hidden: !c.hidden } : c
        )
      };
    }

    case 'TOGGLE_ITEM_VISIBILITY': {
      const { cacheId: itemVisCacheId, itemId: itemVisItemId } = action.payload;
      return {
        ...state,
        floorItemCaches: caches.map(c => {
          if (c.id !== itemVisCacheId) return c;
          return {
            ...c,
            items: c.items.map(i =>
              i.id === itemVisItemId ? { ...i, hidden: !i.hidden } : i
            )
          };
        })
      };
    }

    case 'SET_CACHE_SKILL_CHECK': {
      // skill: null clears, otherwise { skill: 'perception', dc: 15 }
      const { cacheId: skCacheId, skillCheck } = action.payload;
      return {
        ...state,
        floorItemCaches: caches.map(c =>
          c.id === skCacheId ? { ...c, skillCheck: skillCheck || null } : c
        )
      };
    }

    case 'REORDER_CACHE_ITEMS': {
      const { cacheId: reorderCacheId, fromIndex, toIndex } = action.payload;
      return {
        ...state,
        floorItemCaches: caches.map(c => {
          if (c.id !== reorderCacheId) return c;
          const items = [...c.items];
          const [moved] = items.splice(fromIndex, 1);
          items.splice(toIndex, 0, moved);
          return { ...c, items };
        })
      };
    }

    case 'CLEAR_FLOOR_ITEMS':
      return {
        ...state,
        floorItemCaches: [],
        floorItems: []
      };

    case 'CLEAR_FLOOR_ITEMS_AT_POSITION': {
      const { gridX: clearX, gridY: clearY } = action.payload;
      return {
        ...state,
        floorItemCaches: caches.filter(c => c.gridX !== clearX || c.gridY !== clearY),
        floorItems: []
      };
    }

    case 'UPDATE_CHARACTER_INVENTORY': {
      const { characterId: invCharId, item: invItem } = action.payload;
      const updateCharacterWithItem = (entity) => {
        if (entity.id !== invCharId) return entity;
        const currentItems = entity.inventory?.items || entity.items || [];
        return {
          ...entity,
          inventory: { ...(entity.inventory || {}), items: [...currentItems, invItem] },
          items: [...(entity.items || []), invItem]
        };
      };

      return {
        ...state,
        characters: state.characters.map(updateCharacterWithItem),
        turnOrder: state.turnOrder.map(entry =>
          entry.id === invCharId ? updateCharacterWithItem(entry) : entry
        )
      };
    }

    default:
      return null;
  }
};
