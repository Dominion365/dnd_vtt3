/** Resolve a player event d20 using that player's HUD dice preference. */
export const rollHudEventD20 = ({ dispatch, hudSettings = {}, corner = 'bottomLeft', character, modifier = 0, label = 'Event Check', rollType = 'skill' }) => {
  if (hudSettings.diceMode !== 'digital' || !dispatch) {
    return Promise.resolve(Math.floor(Math.random() * 20) + 1);
  }

  return new Promise(resolve => {
    dispatch({
      type: 'SHOW_3D_DICE',
      payload: {
        notation: '1d20',
        autoRoll: true,
        position: corner,
        rollerId: character?.id || null,
        rollerName: character?.name || 'Unknown',
        rollerToken: character?.images?.token || character?.tokenPath || character?.portraitPath || null,
        rollType,
        rollLabel: label,
        modifier,
        diceColor: hudSettings.diceColor || '#9b59b6',
        diceTextColor: hudSettings.diceTextColor || null,
        diceScale: hudSettings.diceScale || 6,
        diceRollLocation: hudSettings.diceRollLocation || 'inward',
        showPopup: true,
        popupDuration: 8000,
        onComplete: result => {
          const naturalRoll = Number(result?.rolls?.[0] ?? result?.value ?? result?.total);
          resolve(Number.isFinite(naturalRoll) ? naturalRoll : Math.floor(Math.random() * 20) + 1);
        }
      }
    });
  });
};
