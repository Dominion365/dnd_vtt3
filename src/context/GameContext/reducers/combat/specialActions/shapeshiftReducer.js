/**
 * Shapeshift Reducer - Handles Wild Shape and other transformation abilities
 * Part of the specialActionsReducer refactoring
 */

import { getSizeScale, getSizeSpaceOccupation } from '../../../../../config/sizeModifiers';

export const shapeshiftReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // SHAPESHIFT/WILD SHAPE ACTIONS
    // ========================================================================
    
    case 'ENTER_WILD_SHAPE': {
      // Druid enters Wild Shape form
      const { characterId, beastForm } = action.payload;
      
      const updatedPlayerCharactersWS = new Map(state.playerCharacters);
      const druidChar = updatedPlayerCharactersWS.get(characterId);
      
      if (!druidChar) return state;
      
      // Check Wild Shape uses
      const wildShapeFeature = druidChar.features?.find(f => 
        f.id === 'wild-shape' || f.name?.toLowerCase() === 'wild shape'
      );
      
      if (!wildShapeFeature?.uses || wildShapeFeature.uses.current <= 0) {
        return state;
      }
      
      // Store original form data
      const originalForm = {
        hp: druidChar.hitPoints?.current ?? druidChar.hp,
        maxHp: druidChar.hitPoints?.max ?? druidChar.maxHp,
        ac: druidChar.armorClass?.base ?? druidChar.ac,
        speed: druidChar.speed,
        size: druidChar.size,
        attacks: druidChar.attacks
      };
      
      // Update features and apply beast form
      const updatedFeatures = druidChar.features.map(f => {
        if (f.id === 'wild-shape' || f.name?.toLowerCase() === 'wild shape') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 1 } };
        }
        return f;
      });
      
      const beastHp = beastForm.hp?.average ?? beastForm.hp ?? 20;
      
      updatedPlayerCharactersWS.set(characterId, {
        ...druidChar,
        features: updatedFeatures,
        wildShapeActive: true,
        originalForm,
        beastForm: beastForm.name,
        hitPoints: {
          current: beastHp,
          max: beastHp,
          temp: 0
        },
        size: beastForm.size || 'Medium',
        speed: beastForm.speed || { walk: 30 },
        attacks: beastForm.attacks || [],
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersWS,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: druidChar.name || 'Druid',
          actionName: 'Wild Shape',
          actionIcon: '🐺',
          result: `Transformed into ${beastForm.name}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'wild_shape_enter',
            characterId,
            characterName: druidChar.name,
            beastForm: beastForm.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'EXIT_WILD_SHAPE': {
      // Druid reverts from Wild Shape
      const { characterId, reason } = action.payload;
      
      const updatedPlayerCharactersEWS = new Map(state.playerCharacters);
      const druidChar = updatedPlayerCharactersEWS.get(characterId);
      
      if (!druidChar || !druidChar.wildShapeActive) return state;
      
      const originalForm = druidChar.originalForm || {};
      
      updatedPlayerCharactersEWS.set(characterId, {
        ...druidChar,
        wildShapeActive: false,
        beastForm: null,
        originalForm: null,
        hitPoints: {
          current: originalForm.hp || druidChar.hitPoints?.current,
          max: originalForm.maxHp || druidChar.hitPoints?.max,
          temp: 0
        },
        size: originalForm.size || 'Medium',
        speed: originalForm.speed || { walk: 30 },
        attacks: originalForm.attacks || [],
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersEWS,
        actionResultPopup: {
          actorName: druidChar.name || 'Druid',
          actionName: 'Wild Shape Ends',
          actionIcon: '🧑',
          result: reason || 'Reverted to original form.',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'wild_shape_exit',
            characterId,
            characterName: druidChar.name,
            reason: reason || 'reverted',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RESTORE_WILD_SHAPE': {
      // Restore Wild Shape uses (on rest)
      const { characterId, restoreToMax } = action.payload;
      
      const updatedPlayerCharactersRWS = new Map(state.playerCharacters);
      const druidChar = updatedPlayerCharactersRWS.get(characterId);
      
      if (!druidChar) return state;
      
      const updatedFeatures = druidChar.features?.map(f => {
        if (f.id === 'wild-shape' || f.name?.toLowerCase() === 'wild shape') {
          return {
            ...f,
            uses: {
              ...f.uses,
              current: restoreToMax ? f.uses.max : f.uses.current + 1
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersRWS.set(characterId, {
        ...druidChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersRWS
      };
    }
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
