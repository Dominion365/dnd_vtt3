/**
 * ActionParser.js
 * Parses 5etools-style monster action objects into executable RuntimeAction objects.
 */

export class ActionParser {
    /**
     * Parse a raw 5etools action object into a Game Action
     * @param {Object} rawAction - The action object from the monster JSON (e.g. entry from "action" array)
     * @param {Object} actor - The entity performing the action (for stat lookups)
     * @returns {Object} RuntimeAction object
     */
    static parseAction(rawAction, actor) {
        const result = {
            name: rawAction.name,
            type: 'gmc_action', // Generic Monster Combat Action
            range: 5, // Default melee range
            reach: 5,
            isRanged: false,
            attackBonus: 0,
            damage: [], // Array of damage parts { dice: "1d6", bonus: 2, type: "slashing" }
            save: null, // { dc: 15, ability: 'dex', onSave: 'half' }
            description: '', // Clean textual description
            rawEntries: rawAction.entries || [],
            conditions: [], // Conditions inflicted on hit/fail
            isSpell: false,
            spellLevel: 0
        };

        // Combine all entries into one text blob for easier regexing
        const fullText = Array.isArray(rawAction.entries)
            ? rawAction.entries.map(e => typeof e === 'string' ? e : JSON.stringify(e)).join('\n')
            : '';

        // --- 1. Range & Type Detection ---

        // 5e-tools format uses {@atk mw} (melee weapon), {@atk rw} (ranged weapon), etc.
        // XMM 2024 uses new format: {@atkr m} (attack roll melee), {@atkr r} (attack roll ranged)
        // Also handles plain text "Melee Weapon Attack" or "Ranged Weapon Attack"
        if (fullText.includes('{@atk mw}') || fullText.includes('{@atk m}') || 
            fullText.includes('{@atkr m}') || fullText.includes('{@atkr mw}') ||
            fullText.includes('Melee Weapon Attack')) {
            result.isRanged = false;
            result.type = 'melee_weapon';
        } else if (fullText.includes('{@atk rw}') || fullText.includes('{@atk r}') || 
                   fullText.includes('{@atkr r}') || fullText.includes('{@atkr rw}') ||
                   fullText.includes('Ranged Weapon Attack')) {
            result.isRanged = true;
            result.type = 'ranged_weapon';
        } else if (fullText.includes('{@atk ms}') || fullText.includes('{@atkr ms}') || 
                   fullText.includes('Melee Spell Attack')) {
            result.isRanged = false;
            result.type = 'spell_attack';
        } else if (fullText.includes('{@atk rs}') || fullText.includes('{@atkr rs}') || 
                   fullText.includes('Ranged Spell Attack')) {
            result.isRanged = true;
            result.type = 'spell_attack';
        }

        // Parse Range values
        // "reach 10 ft." or "range 150/600 ft."
        const rangeMatch = fullText.match(/range\s+(\d+)(?:\/(\d+))?\s*ft/i);
        if (rangeMatch) {
            result.range = parseInt(rangeMatch[1]);
            result.maxRange = rangeMatch[2] ? parseInt(rangeMatch[2]) : result.range;
            result.isRanged = true;
        } else {
            const reachMatch = fullText.match(/reach\s+(\d+)\s*ft/i);
            if (reachMatch) {
                result.reach = parseInt(reachMatch[1]);
                result.range = result.reach;
            }
        }

        // --- 2. Attack Bonus ---

        // {@hit 7} or {@hitYourSpellAttack}
        const hitMatch = fullText.match(/{@hit\s*(\d+)}/);
        if (hitMatch) {
            result.attackBonus = parseInt(hitMatch[1]);
        } else if (fullText.includes('{@hitYourSpellAttack')) {
            // Calculate spell attack bonus: PB + Spell Ability Mod
            // Default to +5 if stats are missing (CR 1/2 approx)
            let bonus = 5;
            if (actor) {
                const pb = actor.proficiencyBonus || 2;
                // Try to infer spellcasting ability
                let mod = 3; // Default +3

                // If it's a summon, it might have summonSpellLevel
                // If it's a normal monster, check spellcasting trait or highest mental stat
                if (actor.spellcasting && actor.spellcasting.length > 0) {
                    const ability = actor.spellcasting[0].ability || 'int';
                    mod = actor.abilityScores?.[ability]?.modifier || 0;
                } else if (actor.abilityScores) {
                    mod = Math.max(
                        actor.abilityScores.int?.modifier || 0,
                        actor.abilityScores.wis?.modifier || 0,
                        actor.abilityScores.cha?.modifier || 0
                    );
                }
                bonus = pb + mod;
            }
            result.attackBonus = bonus;
            result.type = result.type === 'gmc_action' ? 'spell_attack' : result.type;
        }

        // --- 3. Damage ---

        // Handling {@h}{@damage 1d6+2} or {@damage 2d6}
        // Also handles "plus your spellcasting ability modifier"
        const damageRegex = /{@damage\s*([^}]+)}/g;
        let dMatch;
        while ((dMatch = damageRegex.exec(fullText)) !== null) {
            let formula = dMatch[1];

            // Handle valid math in damage string "1d8 + 2 + summonSpellLevel"
            // For now, we'll strip known variables or replace them
            if (formula.includes('summonSpellLevel')) {
                // If we have access to context about summon level, insert it, otherwise assume min (e.g. 5)
                // This is tricky without runtime context, but we try a safe default
                formula = formula.replace('summonSpellLevel', '5');
            }

            // Look ahead for damage type - search within next 50 chars for damage type word
            const postMatchStr = fullText.substring(dMatch.index + dMatch[0].length, dMatch.index + dMatch[0].length + 50);
            // Match common D&D damage types: piercing, slashing, bludgeoning, fire, cold, etc.
            const typeMatch = postMatchStr.match(/\s*(piercing|slashing|bludgeoning|fire|cold|lightning|thunder|acid|poison|necrotic|radiant|force|psychic)\s+damage/i);
            
            // If no specific type found, try to infer from weapon name
            let type = 'slashing'; // Better default than 'physical'
            if (typeMatch) {
                type = typeMatch[1].toLowerCase();
            } else {
                // Infer from action name if possible
                const actionNameLower = (rawAction.name || '').toLowerCase();
                if (actionNameLower.includes('bite') || actionNameLower.includes('shortbow') || 
                    actionNameLower.includes('longbow') || actionNameLower.includes('crossbow') ||
                    actionNameLower.includes('spear') || actionNameLower.includes('javelin') ||
                    actionNameLower.includes('dagger') || actionNameLower.includes('rapier') ||
                    actionNameLower.includes('pike') || actionNameLower.includes('arrow')) {
                    type = 'piercing';
                } else if (actionNameLower.includes('club') || actionNameLower.includes('mace') ||
                           actionNameLower.includes('hammer') || actionNameLower.includes('maul') ||
                           actionNameLower.includes('staff') || actionNameLower.includes('slam') ||
                           actionNameLower.includes('fist') || actionNameLower.includes('tail')) {
                    type = 'bludgeoning';
                }
                // Default remains 'slashing' for swords, scimitars, axes, claws, etc.
            }

            result.damage.push({
                formula: formula,
                type: type
            });
        }

        // Fallback: If no tags, look for "Hit: 10 (3d6) fire damage"
        if (result.damage.length === 0) {
            const manualDamageMatch = fullText.match(/Hit:.*?\((\d+d\d+(?:\s*[+-]\s*\d+)?)\)\s+(\w+)\s+damage/i);
            if (manualDamageMatch) {
                result.damage.push({
                    formula: manualDamageMatch[1],
                    type: manualDamageMatch[2].toLowerCase()
                });
            }
        }

        // --- 4. Saving Throws ---

        // {@dc 15} or {@actSave wis}
        const dcMatch = fullText.match(/{@dc\s*(\d+)}/);
        const saveAbilityMatch = fullText.match(/{@actSave\s*(\w+)}/);
        
        // Also try to parse plain text save mentions like:
        // "DC 15 Constitution saving throw", "Dexterity save DC 14", "make a Wisdom saving throw"
        let plainTextSaveAbility = null;
        if (!saveAbilityMatch) {
            // Match patterns like "DC 15 Strength saving throw" or "Strength saving throw (DC 15)"
            const plainTextPatterns = [
                /(?:dc\s*\d+\s+)?(?:succeed on a\s+)?(?:make a\s+)?(strength|dexterity|constitution|intelligence|wisdom|charisma)\s+sav(?:ing throw|e)/i,
                /(strength|dexterity|constitution|intelligence|wisdom|charisma)\s+sav(?:ing throw|e)\s*(?:\(?\s*dc\s*\d+)?/i,
                /(?:must|each|target|creature).*?(?:succeed|make|fail).*?(strength|dexterity|constitution|intelligence|wisdom|charisma)\s+sav/i
            ];
            
            for (const pattern of plainTextPatterns) {
                const match = fullText.match(pattern);
                if (match) {
                    // Convert full name to abbreviation
                    const abilityMap = {
                        'strength': 'str',
                        'dexterity': 'dex',
                        'constitution': 'con',
                        'intelligence': 'int',
                        'wisdom': 'wis',
                        'charisma': 'cha'
                    };
                    plainTextSaveAbility = abilityMap[match[1].toLowerCase()];
                    break;
                }
            }
        }
        
        // Also check for plain text DC if no tagged DC found
        let plainTextDC = null;
        if (!dcMatch) {
            // Match "DC 15", "DC15", "(DC 15)", "difficulty class 15"
            const dcPatterns = [
                /\bdc\s*(\d+)/i,
                /difficulty\s+class\s+(\d+)/i
            ];
            
            for (const pattern of dcPatterns) {
                const match = fullText.match(pattern);
                if (match) {
                    plainTextDC = parseInt(match[1]);
                    break;
                }
            }
        }

        if (dcMatch || saveAbilityMatch || plainTextDC || plainTextSaveAbility) {
            result.save = {
                dc: dcMatch ? parseInt(dcMatch[1]) : (plainTextDC || 13), // Default 13
                ability: saveAbilityMatch ? saveAbilityMatch[1] : (plainTextSaveAbility || 'dex'),
                onSave: fullText.toLowerCase().includes('half damage') || fullText.toLowerCase().includes('half as much') ? 'half' : 'none'
            };
            if (result.type === 'gmc_action') result.type = 'save_effect';
        }

        // --- 5. Conditions ---

        // {@condition Grappled}
        const conditionRegex = /{@condition\s*([^|}]+)(?:\|[^}]+)?}/g;
        let cMatch;
        while ((cMatch = conditionRegex.exec(fullText)) !== null) {
            result.conditions.push(cMatch[1].toLowerCase());
        }

        // --- 6. Bonus Action Detection ---
        // An action is a bonus action if:
        //  a) Its name contains "Bonus Action" (e.g. "Nimble Escape (Bonus Action)")
        //  b) Its entries say "bonus action" in the text
        //  c) It was provided via the bonusActions array on the actor (flagged externally)
        const nameHasBonus = /bonus action/i.test(rawAction.name || '');
        const textHasBonus = /\bbonus action\b/i.test(fullText);
        result.isBonus = nameHasBonus || textHasBonus || rawAction._isBonus === true;

        // --- 7. Usage Limits ---

        // {@recharge 5}
        const rechargeMatch = fullText.match(/{@recharge\s*(\d+)?}/);
        if (rechargeMatch) {
            result.limit = {
                type: 'recharge',
                min: rechargeMatch[1] ? parseInt(rechargeMatch[1]) : 6
            };
        }

        // (3/Day)
        const dailyMatch = rawAction.name.match(/\((\d+)\/Day\)/i);
        if (dailyMatch) {
            result.limit = {
                type: 'daily',
                total: parseInt(dailyMatch[1]),
                remaining: parseInt(dailyMatch[1])
            };
        }

        // --- 8. Description Cleanup ---
        result.description = this.cleanText(fullText);

        return result;
    }

    /**
     * Remove 5etools specific tags to create readable description
     */
    static cleanText(text) {
        return text
            .replace(/{@atkr\s*([^{}]+)}/g, '') // Remove attack icons
            .replace(/{@hit\s*(\d+)}/g, '+$1') // Replace {@hit 5} with +5
            .replace(/{@h}/g, '') // Remove hit marker
            .replace(/{@damage\s*([^}]+)}/g, '$1') // Replace {@damage 1d6} with 1d6
            .replace(/{@dc\s*(\d+)}/g, 'DC $1') // Replace {@dc 15} with DC 15
            .replace(/{@recharge\s*(\d)?}/g, '(Recharge $1-6)')
            .replace(/{@actSave\s*(\w+)}/g, '$1 Save')
            .replace(/{@condition\s*([^|}]+)(?:\|[^}]+)?}/g, '$1') // {@condition Grappled|XPHB} -> Grappled
            .replace(/{@spell\s*([^|}]+)(?:\|[^}]+)?}/g, '$1') // {@spell Fireball|XPHB} -> Fireball
            .replace(/{@hitYourSpellAttack}/g, 'your spell attack modifier')
            // Catch-all for other tags {@tag content|...} -> content
            .replace(/{@\w+\s*([^|}]+)(?:\|[^}]+)?}/g, '$1');
    }
}
