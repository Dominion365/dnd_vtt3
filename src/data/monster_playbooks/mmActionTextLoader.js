let cachedMonsterManualActionText = null;

export const normalizeMonsterActionTextKey = (value) => String(value || '')
  .toLowerCase()
  .replace(/\{@recharge(?: [^}]*)?\}/g, '')
  .replace(/\{@[^ ]+ ([^}|]+)(?:\|[^}]*)?\}/g, '$1')
  .replace(/\([^)]*\)/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

export async function loadMonsterManualActionText() {
  if (!cachedMonsterManualActionText) {
    const response = await fetch(new URL('./mm_action_text.json', import.meta.url));

    if (!response.ok) {
      throw new Error(`Failed to load Monster Manual action text: ${response.status}`);
    }

    cachedMonsterManualActionText = await response.json();
  }

  return cachedMonsterManualActionText;
}

export async function getMonsterManualActionRulesText(monsterName, actionName) {
  const data = await loadMonsterManualActionText();
  const monsterKey = normalizeMonsterActionTextKey(monsterName);
  const actionKey = normalizeMonsterActionTextKey(actionName);
  const monsterText = data?.actionText?.[monsterKey];

  if (!monsterText?.actions?.length || !actionKey) return null;

  const actionText = monsterText.actions.find((action) => (
    normalizeMonsterActionTextKey(action.action) === actionKey
  ));

  return actionText?.rulesText || null;
}
