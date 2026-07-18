import React from 'react';
import { getStrongholdTierRule, TOKEN_TYPES } from './StrongholdUpgradeRules';
import './StrongholdActivitiesPanel.css';

const getGold = character => character?.inventory?.gold ?? character?.inventory?.gp ?? character?.gold ?? 0;
const tokenLabel = token => token.charAt(0).toUpperCase() + token.slice(1);

const ChoiceRow = ({ label, value, choices, onChange }) => (
  <div className="stronghold-choice-row">
    <span>{label}</span>
    <div>
      {choices.map(choice => (
        <button
          key={choice.value}
          type="button"
          className={value === choice.value ? 'active' : ''}
          onClick={() => onChange(choice.value)}
        >{choice.label}</button>
      ))}
    </div>
  </div>
);

const StrongholdActivitiesPanel = ({
  builtBuildings,
  characters,
  sponsorTokens,
  activities,
  gauntletDispatch,
  gameDispatch,
  addCrowdFavor,
  wave
}) => {
  const tierOf = buildingId => builtBuildings?.[buildingId]?.tier || 0;
  const setActivity = (key, value) => gauntletDispatch({ type: 'SET_STRONGHOLD_ACTIVITY', payload: { key, value } });
  const setCharacterActivity = (key, characterId, value) => gauntletDispatch({
    type: 'SET_CHARACTER_STRONGHOLD_ACTIVITY',
    payload: { key, characterId, value }
  });

  const exchangeToken = (character, token, direction) => {
    const tier = tierOf('shady_broker');
    const mechanics = getStrongholdTierRule('shady_broker', tier)?.mechanics;
    if (!mechanics) return;

    const price = direction === 'buy' ? mechanics.tokenBuyGold : mechanics.tokenSellGold;
    const currentGold = getGold(character);
    if (!price || (direction === 'buy' && currentGold < price)) return;
    if (direction === 'sell' && (sponsorTokens?.[token] || 0) < 1) return;

    gameDispatch({
      type: 'UPDATE_PC_CURRENCY',
      payload: {
        characterId: character.id,
        currencyType: 'gold',
        value: direction === 'buy' ? currentGold - price : currentGold + price
      }
    });
    gauntletDispatch({
      type: direction === 'buy' ? 'ADD_SPONSOR_TOKENS' : 'SPEND_SPONSOR_TOKENS',
      payload: { [token]: 1 }
    });
  };

  const addLimitedChoice = (key, value, limit) => {
    const current = activities?.[key] || [];
    if (current.length >= limit) return;
    setActivity(key, [...current, { id: `${value}-${Date.now()}`, type: value }]);
  };

  const removeChoice = (key, id) => {
    setActivity(key, (activities?.[key] || []).filter(entry => entry.id !== id));
  };

  const builtIds = Object.keys(builtBuildings || {});
  if (builtIds.length === 0) return null;
  const brokerMechanics = getStrongholdTierRule('shady_broker', tierOf('shady_broker'))?.mechanics || {};
  const scriptoriumCasters = characters.filter(character => character.spellcasting?.ability);
  const scriptoriumScrolls = characters.flatMap(character => (character.inventory?.items || [])
    .filter(item => (
      item._isSpellScroll === true ||
      item.isSpellScroll === true ||
      Boolean(item.spellData || item.spell) ||
      item.spellLevel != null ||
      /spell scroll|scroll of/i.test(`${item.name || ''} ${item.type || ''} ${item.subtype || ''}`)
    ))
    .map(item => ({
      value: item.id,
      label: `${item.name} (${character.name})`,
      item,
      characterId: character.id
    })));

  return (
    <section className="stronghold-activities-panel">
      <div className="stronghold-activities-heading">
        <h2>Stronghold Activities</h2>
        <span>Prepare benefits for the next battle</span>
      </div>

      {tierOf('shady_broker') > 0 && (
        <article className="stronghold-activity broker-activity">
          <h3>{getStrongholdTierRule('shady_broker', tierOf('shady_broker')).name}</h3>
          {characters.map(character => (
            <div key={character.id} className="broker-character-row">
              <strong>{character.name}</strong>
              <span>{getGold(character)} gold</span>
              <div>
                {TOKEN_TYPES.map(token => (
                  <span key={token} className={`broker-token ${token}`}>
                    <b>{tokenLabel(token)} {sponsorTokens?.[token] || 0}</b>
                    <button
                      type="button"
                      disabled={(sponsorTokens?.[token] || 0) < 1}
                      onClick={() => exchangeToken(character, token, 'sell')}
                    >Sell +{brokerMechanics.tokenSellGold}g</button>
                    {tierOf('shady_broker') >= 2 && (
                      <button
                        type="button"
                        disabled={getGold(character) < brokerMechanics.tokenBuyGold}
                        onClick={() => exchangeToken(character, token, 'buy')}
                      >Buy -{brokerMechanics.tokenBuyGold}g</button>
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </article>
      )}

      {tierOf('training_ring') >= 2 && (
        <article className="stronghold-activity">
          <h3>{getStrongholdTierRule('training_ring', tierOf('training_ring')).name}</h3>
          {characters.map(character => (
            <ChoiceRow
              key={character.id}
              label={character.name}
              value={activities?.training?.[character.id]}
              choices={[
                { value: 'offense', label: 'Offense' },
                { value: 'defense', label: 'Defense' },
                { value: 'mobility', label: 'Mobility' }
              ]}
              onChange={value => setCharacterActivity('training', character.id, value)}
            />
          ))}
        </article>
      )}

      {tierOf('pactstone') >= 2 && (
        <article className="stronghold-activity">
          <h3>{getStrongholdTierRule('pactstone', tierOf('pactstone')).name}</h3>
          <ChoiceRow
            label="Battle blessing"
            value={activities?.pactBlessing}
            choices={[
              { value: 'bless', label: 'Bless' },
              { value: 'protection', label: 'Protection' },
              { value: 'shield-of-faith', label: 'Shield of Faith' }
            ]}
            onChange={value => setActivity('pactBlessing', value)}
          />
          {tierOf('pactstone') >= 3 && (
            <ChoiceRow
              label="Bound hero"
              value={activities?.boundHeroId}
              choices={characters.map(character => ({ value: character.id, label: character.name }))}
              onChange={value => setActivity('boundHeroId', value)}
            />
          )}
        </article>
      )}

      {tierOf('apothecary_black_vial') >= 2 && (
        <article className="stronghold-activity">
          <h3>{getStrongholdTierRule('apothecary_black_vial', tierOf('apothecary_black_vial')).name}</h3>
          <div className="stronghold-pick-buttons">
            {['healing-potion', 'antitoxin', 'fire-vial', 'smoke-vial', 'condition-remedy'].map(type => (
              <button key={type} type="button" onClick={() => addLimitedChoice('brewedConsumables', type, 2)}>{type.replaceAll('-', ' ')}</button>
            ))}
          </div>
          <div className="stronghold-selected-items">
            {(activities?.brewedConsumables || []).map(item => (
              <button key={item.id} type="button" onClick={() => removeChoice('brewedConsumables', item.id)}>{item.type.replaceAll('-', ' ')} x</button>
            ))}
          </div>
          {tierOf('apothecary_black_vial') >= 3 && (
            <ChoiceRow
              label="Master elixir"
              value={activities?.masterElixir}
              choices={['fortitude', 'speed', 'resistance', 'arcane-focus'].map(value => ({ value, label: value.replaceAll('-', ' ') }))}
              onChange={value => setActivity('masterElixir', value)}
            />
          )}
        </article>
      )}

      {tierOf('quartermasters_vault') >= 2 && (
        <article className="stronghold-activity">
          <h3>{getStrongholdTierRule('quartermasters_vault', tierOf('quartermasters_vault')).name}</h3>
          <div className="stronghold-pick-buttons">
            {['healing-potion', 'ammunition', 'alchemists-fire', 'smoke-bomb', 'caltrops', 'utility-potion'].map(type => (
              <button key={type} type="button" onClick={() => addLimitedChoice('quartermasterSupplies', type, 2)}>{type.replaceAll('-', ' ')}</button>
            ))}
          </div>
          <div className="stronghold-selected-items">
            {(activities?.quartermasterSupplies || []).map(item => (
              <button key={item.id} type="button" onClick={() => removeChoice('quartermasterSupplies', item.id)}>{item.type.replaceAll('-', ' ')} x</button>
            ))}
          </div>
          {tierOf('quartermasters_vault') >= 3 && (
            <ChoiceRow
              label="Requisition"
              value={activities?.requisition}
              choices={[
                { value: 'uncommon-weapon', label: 'Uncommon weapon' },
                { value: 'reinforced-shield', label: 'Reinforced shield' },
                { value: 'arcane-focus', label: 'Arcane focus' }
              ]}
              onChange={value => setActivity('requisition', value)}
            />
          )}
        </article>
      )}

      {tierOf('arcanum_library') >= 2 && (
        <article className="stronghold-activity">
          <h3>{getStrongholdTierRule('arcanum_library', tierOf('arcanum_library')).name}</h3>
          <ChoiceRow
            label="Prepare scroll"
            value={activities?.studiedScroll?.id || null}
            choices={scriptoriumScrolls}
            onChange={value => {
              const choice = scriptoriumScrolls.find(entry => entry.item.id === value);
              setActivity('studiedScroll', choice ? { ...choice.item, ownerId: choice.characterId } : null);
              const currentCasterIsValid = scriptoriumCasters.some(
                character => character.id === activities?.scriptoriumCasterId
              );
              if (!currentCasterIsValid) {
                const ownerCanCast = scriptoriumCasters.find(character => character.id === choice?.characterId);
                setActivity('scriptoriumCasterId', ownerCanCast?.id || scriptoriumCasters[0]?.id || null);
              }
            }}
          />
          {activities?.studiedScroll && scriptoriumCasters.length > 0 && (
            <ChoiceRow
              label="Free-cast hero"
              value={activities?.scriptoriumCasterId}
              choices={scriptoriumCasters.map(character => ({ value: character.id, label: character.name }))}
              onChange={value => setActivity('scriptoriumCasterId', value)}
            />
          )}
        </article>
      )}

      {tierOf('hall_of_triumph') >= 2 && (
        <article className="stronghold-activity">
          <h3>{getStrongholdTierRule('hall_of_triumph', tierOf('hall_of_triumph')).name}</h3>
          <ChoiceRow
            label="Victory reward"
            value={activities?.hallRewardChoice || 'gold'}
            choices={[
              { value: 'gold', label: 'Gold' },
              { value: 'tokens', label: 'Sponsor tokens' },
              { value: 'favor', label: 'Crowd Favor' },
              { value: 'supplies', label: 'Supplies' }
            ]}
            onChange={value => setActivity('hallRewardChoice', value)}
          />
        </article>
      )}

      {tierOf('gong_of_cyrelei') >= 3 && (
        <article className="stronghold-activity">
          <h3>Voice of the Arena</h3>
          <ChoiceRow
            label="Drop resonance"
            value={activities?.gongResonance}
            choices={['war', 'mercy', 'wonder'].map(value => ({ value, label: value }))}
            onChange={value => setActivity('gongResonance', value)}
          />
        </article>
      )}

      {tierOf('travelling_bard') >= 3 && (
        <article className="stronghold-activity bard-activity">
          <h3>Legendary Performance</h3>
          <button
            type="button"
            disabled={activities?.bardPerformedWave === wave}
            onClick={() => {
              const roll = Math.ceil(Math.random() * 20);
              addCrowdFavor?.(roll >= 10 ? 15 : -5);
              setActivity('bardPerformedWave', wave);
            }}
          >Perform for the crowd</button>
        </article>
      )}
    </section>
  );
};

export default StrongholdActivitiesPanel;
