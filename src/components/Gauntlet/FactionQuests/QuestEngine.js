/**
 * QuestEngine.js - Core Quest Execution Engine
 * 
 * Handles the execution flow of faction quests, managing scene transitions,
 * state updates, and challenge resolution coordination.
 */

import {
    SCENE_TYPES,
    QUEST_STATUS,
    QUEST_OUTCOMES,
    getQuestOutcome,
    getTierConfig,
    classMatchesRequirement,
    getClassProfile
} from './QuestTypes';

// ═══════════════════════════════════════════════════════════════════════════════
// QUEST ENGINE CLASS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * QuestEngine manages the execution of faction quests
 */
class QuestEngine {
    constructor() {
        this.currentQuest = null;
        this.questState = null;
        this.subscribers = [];
    }

    // ═══════════════════════════════════════════════════════════════════
    // QUEST LIFECYCLE
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Initialize a new quest
     * @param {Object} questData - The quest definition
     * @param {Array} partyMembers - Array of party member objects with class info
     * @returns {Object} Initial quest state
     */
    initializeQuest(questData, partyMembers) {
        if (!questData || !questData.scenes || questData.scenes.length === 0) {
            throw new Error('Invalid quest data: missing scenes');
        }

        const tierConfig = getTierConfig(questData.tier);
        const meterConfig = questData.metadata?.centralMeter || null;

        this.currentQuest = questData;
        this.questState = {
            // Quest identification
            questId: questData.id,
            factionId: questData.factionId,
            tier: questData.tier,
            
            // Lifecycle
            status: QUEST_STATUS.IN_PROGRESS,
            startedAt: Date.now(),
            
            // Scene tracking
            currentSceneIndex: 0,
            currentSceneId: questData.scenes[0]?.id || 'scene_0',
            scenesCompleted: [],
            
            // Progress tracking
            successPoints: 0,
            totalChallenges: 0,
            passedChallenges: 0,
            
            // Central meter
            meter: meterConfig ? {
                type: meterConfig.type,
                current: meterConfig.startAt || 0,
                max: meterConfig.max || 10,
                failAt: meterConfig.failAt,
                successAt: meterConfig.successAt
            } : null,
            
            // Party info
            partyMembers: partyMembers.map(m => ({
                id: m.id,
                name: m.name,
                class: this.normalizeClassName(m.class || m.className),
                portrait: m.portrait || m.image
            })),
            
            // Choices and paths
            choices: [],
            revealedInfo: [],
            
            // Banter tracking
            triggeredBanter: [],
            
            // Per-character contributions
            characterContributions: {},
            
            // Scene-specific state
            sceneState: {
                participantsSelected: [],
                challengeResults: {},
                awaitingInput: null,
                currentCharacterTurn: null
            }
        };

        // Initialize character contributions
        partyMembers.forEach(member => {
            this.questState.characterContributions[member.id] = {
                successes: 0,
                failures: 0,
                highlights: []
            };
        });

        this.notifySubscribers('QUEST_STARTED', this.questState);
        return this.questState;
    }

    /**
     * Normalize class name to lowercase without spaces
     */
    normalizeClassName(className) {
        if (!className) return 'unknown';
        return className.toLowerCase().replace(/\s+/g, '');
    }

    /**
     * Get the current scene
     */
    getCurrentScene() {
        if (!this.currentQuest || !this.questState) return null;
        
        const scenes = this.currentQuest.scenes;
        const currentId = this.questState.currentSceneId;
        
        return scenes.find(s => s.id === currentId) || scenes[this.questState.currentSceneIndex];
    }

    /**
     * Advance to the next scene
     * @param {string} nextSceneId - Optional specific scene to go to
     */
    advanceScene(nextSceneId = null) {
        if (!this.currentQuest || !this.questState) return null;
        
        const currentScene = this.getCurrentScene();
        if (currentScene) {
            this.questState.scenesCompleted.push(currentScene.id);
        }

        // Determine next scene
        let nextScene = null;
        
        if (nextSceneId) {
            // Explicit next scene
            nextScene = this.currentQuest.scenes.find(s => s.id === nextSceneId);
        } else if (currentScene?.nextScene) {
            // Scene-defined next scene
            nextScene = this.currentQuest.scenes.find(s => s.id === currentScene.nextScene);
        } else {
            // Sequential progression
            const nextIndex = this.questState.currentSceneIndex + 1;
            if (nextIndex < this.currentQuest.scenes.length) {
                nextScene = this.currentQuest.scenes[nextIndex];
            }
        }

        if (!nextScene) {
            // No more scenes - end quest
            return this.completeQuest();
        }

        // Update state
        this.questState.currentSceneIndex = this.currentQuest.scenes.indexOf(nextScene);
        this.questState.currentSceneId = nextScene.id;
        this.questState.sceneState = {
            participantsSelected: [],
            challengeResults: {},
            awaitingInput: this.getSceneInputType(nextScene),
            currentCharacterTurn: null
        };

        // Check meter conditions
        this.checkMeterConditions();

        this.notifySubscribers('SCENE_ADVANCED', {
            previousScene: currentScene?.id,
            currentScene: nextScene.id,
            questState: this.questState
        });

        return this.questState;
    }

    /**
     * Determine what input type a scene needs
     */
    getSceneInputType(scene) {
        switch (scene.type) {
            case SCENE_TYPES.CHOICE_BRANCH:
            case SCENE_TYPES.CHOICE_INDIVIDUAL:
                return 'choice';
            case SCENE_TYPES.CHALLENGE_INDIVIDUAL:
            case SCENE_TYPES.CHALLENGE_GROUP:
            case SCENE_TYPES.CHALLENGE_SEQUENTIAL:
            case SCENE_TYPES.CLIMAX:
            case SCENE_TYPES.COMBAT_MINI:
                return 'challenge';
            case SCENE_TYPES.JOINT_EFFORT:
                return 'participant_selection';
            case SCENE_TYPES.BANTER:
                return 'banter';
            case SCENE_TYPES.BRIEFING:
            case SCENE_TYPES.REVELATION:
            case SCENE_TYPES.RESOLUTION:
                return 'narrative';
            default:
                return null;
        }
    }

    // ═══════════════════════════════════════════════════════════════════
    // CHALLENGE HANDLING
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Record the result of a challenge for a character
     * @param {string} characterId - The character who attempted the challenge
     * @param {boolean} success - Whether they succeeded
     * @param {number} roll - The dice roll result
     * @param {Object} options - Additional options (successPoints, meterEffect, etc.)
     */
    recordChallengeResult(characterId, success, roll, options = {}) {
        if (!this.questState) return;

        const { successPoints = 0, meterEffect = null, highlight = null } = options;

        // Update challenge counts
        this.questState.totalChallenges++;
        if (success) {
            this.questState.passedChallenges++;
        }

        // Add success points
        this.questState.successPoints += successPoints;

        // Apply meter effect
        if (meterEffect && this.questState.meter) {
            this.applyMeterEffect(meterEffect);
        }

        // Track character contribution
        if (this.questState.characterContributions[characterId]) {
            if (success) {
                this.questState.characterContributions[characterId].successes++;
            } else {
                this.questState.characterContributions[characterId].failures++;
            }
            if (highlight) {
                this.questState.characterContributions[characterId].highlights.push(highlight);
            }
        }

        // Store in scene state
        this.questState.sceneState.challengeResults[characterId] = {
            success,
            roll,
            successPoints,
            timestamp: Date.now()
        };

        this.notifySubscribers('CHALLENGE_RESOLVED', {
            characterId,
            success,
            roll,
            successPoints,
            questState: this.questState
        });

        return this.questState;
    }

    /**
     * Apply an effect to the central meter
     */
    applyMeterEffect(effect) {
        if (!this.questState?.meter) return;

        if (typeof effect === 'number') {
            this.questState.meter.current += effect;
        } else if (effect.add) {
            this.questState.meter.current += effect.add;
        } else if (effect.subtract) {
            this.questState.meter.current -= effect.subtract;
        } else if (effect.set) {
            this.questState.meter.current = effect.set;
        }

        // Clamp to bounds
        this.questState.meter.current = Math.max(
            0,
            Math.min(this.questState.meter.max, this.questState.meter.current)
        );

        // Check for meter-triggered events
        this.checkMeterConditions();
    }

    /**
     * Check if meter has triggered any conditions
     */
    checkMeterConditions() {
        if (!this.questState?.meter) return;

        const meter = this.questState.meter;

        // Check fail condition
        if (meter.failAt !== undefined && meter.current >= meter.failAt) {
            this.notifySubscribers('METER_FAIL_TRIGGERED', {
                meterType: meter.type,
                value: meter.current,
                questState: this.questState
            });
        }

        // Check success condition
        if (meter.successAt !== undefined && meter.current >= meter.successAt) {
            this.notifySubscribers('METER_SUCCESS_TRIGGERED', {
                meterType: meter.type,
                value: meter.current,
                questState: this.questState
            });
        }
    }

    // ═══════════════════════════════════════════════════════════════════
    // CHOICE HANDLING
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Get available choices for the current scene
     * @returns {Array} Available choices filtered by party composition
     */
    getAvailableChoices() {
        const scene = this.getCurrentScene();
        if (!scene || scene.type !== SCENE_TYPES.CHOICE_BRANCH) return [];

        const partyClasses = this.questState.partyMembers.map(m => m.class);

        return scene.choices.map(choice => ({
            ...choice,
            available: !choice.requires || this.checkPartyMeetsRequirement(choice.requires),
            meetsRequirement: !choice.requires || this.checkPartyMeetsRequirement(choice.requires),
            qualifyingMember: choice.requires ? this.findQualifyingMember(choice.requires) : null
        }));
    }

    /**
     * Check if party meets a requirement
     */
    checkPartyMeetsRequirement(requirement) {
        if (!requirement) return true;

        return this.questState.partyMembers.some(member =>
            classMatchesRequirement(member.class, requirement)
        );
    }

    /**
     * Find a party member who meets a requirement
     */
    findQualifyingMember(requirement) {
        return this.questState.partyMembers.find(member =>
            classMatchesRequirement(member.class, requirement)
        );
    }

    /**
     * Make a choice in a choice scene
     * @param {string} choiceId - The choice to make
     * @param {string} leaderId - Optional: who's leading this choice
     */
    makeChoice(choiceId, leaderId = null) {
        const scene = this.getCurrentScene();
        if (!scene) return null;

        const choice = scene.choices?.find(c => c.id === choiceId);
        if (!choice) return null;

        // Record the choice
        this.questState.choices.push({
            sceneId: scene.id,
            choiceId,
            leaderId,
            timestamp: Date.now()
        });

        this.notifySubscribers('CHOICE_MADE', {
            sceneId: scene.id,
            choiceId,
            leaderId,
            leadsTo: choice.leadsTo
        });

        // Advance to the next scene based on choice
        return this.advanceScene(choice.leadsTo);
    }

    // ═══════════════════════════════════════════════════════════════════
    // JOINT EFFORT HANDLING
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Select participants for a joint effort
     * @param {Array} participantIds - IDs of selected participants
     */
    selectParticipants(participantIds) {
        if (!this.questState) return;

        this.questState.sceneState.participantsSelected = participantIds;
        this.questState.sceneState.awaitingInput = 'challenge';

        this.notifySubscribers('PARTICIPANTS_SELECTED', {
            participants: participantIds,
            questState: this.questState
        });

        return this.questState;
    }

    /**
     * Record a joint effort result
     * @param {Object} results - Results object with primary/secondary success
     */
    recordJointEffortResult(results) {
        if (!this.questState) return;

        const scene = this.getCurrentScene();
        const jointCheck = scene?.jointCheck;
        if (!jointCheck) return;

        // Determine outcome
        const { primarySuccess, secondarySuccess } = results;
        let outcomeKey = 'bothFail';
        
        if (primarySuccess && secondarySuccess) {
            outcomeKey = 'bothSucceed';
        } else if (primarySuccess) {
            outcomeKey = 'primaryOnly';
        } else if (secondarySuccess) {
            outcomeKey = 'secondaryOnly';
        }

        const outcome = jointCheck.outcomes[outcomeKey];

        // Apply outcome effects
        if (outcome) {
            if (outcome.successPoints) {
                this.questState.successPoints += outcome.successPoints;
            }
            if (outcome.meterEffect) {
                this.applyMeterEffect(outcome.meterEffect);
            }
            if (outcome.triggerBanter) {
                this.questState.triggeredBanter.push({
                    sceneId: scene.id,
                    participants: this.questState.sceneState.participantsSelected
                });
            }
            if (outcome.triggerScene) {
                // Will advance to this scene instead
                this.notifySubscribers('JOINT_EFFORT_RESOLVED', {
                    outcome: outcomeKey,
                    effects: outcome,
                    nextScene: outcome.triggerScene
                });
                return this.advanceScene(outcome.triggerScene);
            }
        }

        this.notifySubscribers('JOINT_EFFORT_RESOLVED', {
            outcome: outcomeKey,
            effects: outcome,
            questState: this.questState
        });

        return this.questState;
    }

    // ═══════════════════════════════════════════════════════════════════
    // BANTER HANDLING
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Trigger banter between characters
     * @param {string} class1 - First character's class
     * @param {string} class2 - Second character's class
     * @param {string} trigger - The banter trigger type
     */
    triggerBanter(class1, class2, trigger) {
        this.questState.triggeredBanter.push({
            classes: [class1, class2],
            trigger,
            timestamp: Date.now()
        });

        this.notifySubscribers('BANTER_TRIGGERED', {
            classes: [class1, class2],
            trigger
        });
    }

    // ═══════════════════════════════════════════════════════════════════
    // QUEST COMPLETION
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Complete the quest and calculate final outcome
     */
    completeQuest() {
        if (!this.questState) return null;

        const outcome = getQuestOutcome(this.questState.successPoints);
        
        this.questState.status = outcome === QUEST_OUTCOMES.FAILED 
            ? QUEST_STATUS.FAILED 
            : QUEST_STATUS.COMPLETED;
        this.questState.completedAt = Date.now();
        this.questState.outcome = outcome;

        // Calculate final rewards based on outcome
        const rewardsConfig = this.currentQuest.rewards?.[outcome];
        const rewards = this.calculateRewards(rewardsConfig, outcome);

        this.questState.finalRewards = rewards;

        this.notifySubscribers('QUEST_COMPLETED', {
            outcome,
            rewards,
            questState: this.questState
        });

        return this.questState;
    }

    /**
     * Calculate rewards for the given outcome
     */
    calculateRewards(rewardsConfig, outcome) {
        if (!rewardsConfig) {
            return { gold: 0, standing: 0, items: [], tokens: 0 };
        }

        const tierConfig = getTierConfig(this.currentQuest.tier);
        const successPoints = this.questState.successPoints;

        // Gold calculation
        let gold = rewardsConfig.gold?.base || 0;
        if (rewardsConfig.gold?.perSuccess) {
            gold += rewardsConfig.gold.perSuccess * successPoints;
        }
        // Apply faction tax
        gold = Math.floor(gold * (1 - tierConfig.factionTax));

        // Standing
        const standing = rewardsConfig.standing?.amount || 0;

        // Tokens
        const tokens = rewardsConfig.tokens || 0;

        // Items (to be generated by QuestRewards system)
        const items = rewardsConfig.items || [];

        return {
            gold,
            standing,
            tokens,
            items,
            outcome
        };
    }

    /**
     * Abort/cancel the quest
     */
    abortQuest() {
        if (!this.questState) return null;

        this.questState.status = QUEST_STATUS.FAILED;
        this.questState.completedAt = Date.now();
        this.questState.aborted = true;

        this.notifySubscribers('QUEST_ABORTED', {
            questState: this.questState
        });

        const finalState = this.questState;
        this.currentQuest = null;
        this.questState = null;

        return finalState;
    }

    // ═══════════════════════════════════════════════════════════════════
    // DYNAMIC CHALLENGE GENERATION
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Generate challenges for each party member based on their class
     * @param {Array} challengePool - Pool of possible challenges
     * @returns {Array} Assigned challenges
     */
    generatePartyChallenge(challengePool) {
        const assignments = [];

        for (const member of this.questState.partyMembers) {
            const memberClass = member.class;
            const profile = getClassProfile(memberClass);

            // Find best matching challenge from pool
            let bestChallenge = null;

            // First try class-specific
            bestChallenge = challengePool.find(c => 
                c.forClass && c.forClass.includes(memberClass)
            );

            // Then try by primary strength
            if (!bestChallenge && profile) {
                bestChallenge = challengePool.find(c =>
                    c.skill && profile.primaryStrengths.includes(c.skill)
                );
            }

            // Fallback to generic
            if (!bestChallenge) {
                bestChallenge = challengePool.find(c => !c.forClass) || challengePool[0];
            }

            assignments.push({
                characterId: member.id,
                characterName: member.name,
                characterClass: memberClass,
                challenge: bestChallenge
            });
        }

        return assignments;
    }

    // ═══════════════════════════════════════════════════════════════════
    // STATE MANAGEMENT
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Get current quest state
     */
    getState() {
        return this.questState;
    }

    /**
     * Get current quest data
     */
    getQuest() {
        return this.currentQuest;
    }

    /**
     * Check if a quest is active
     */
    isActive() {
        return this.questState?.status === QUEST_STATUS.IN_PROGRESS;
    }

    // ═══════════════════════════════════════════════════════════════════
    // SUBSCRIPTION SYSTEM
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Subscribe to quest events
     * @param {Function} callback - Callback function(eventType, data)
     * @returns {Function} Unsubscribe function
     */
    subscribe(callback) {
        this.subscribers.push(callback);
        return () => {
            this.subscribers = this.subscribers.filter(cb => cb !== callback);
        };
    }

    /**
     * Notify all subscribers of an event
     */
    notifySubscribers(eventType, data) {
        this.subscribers.forEach(callback => {
            try {
                callback(eventType, data);
            } catch (error) {
                console.error(`[QuestEngine] Subscriber error on ${eventType}:`, error);
            }
        });
    }

    // ═══════════════════════════════════════════════════════════════════
    // SERIALIZATION
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Serialize quest state for saving
     */
    serialize() {
        return {
            questId: this.currentQuest?.id,
            questState: this.questState
        };
    }

    /**
     * Restore quest state from save
     * @param {Object} questData - The quest definition
     * @param {Object} savedState - Saved quest state
     */
    restore(questData, savedState) {
        this.currentQuest = questData;
        this.questState = savedState;
        
        this.notifySubscribers('QUEST_RESTORED', {
            questState: this.questState
        });

        return this.questState;
    }
}

// ═══════════════════════════════════════════════════════════════════════════════
// SINGLETON INSTANCE
// ═══════════════════════════════════════════════════════════════════════════════

const questEngineInstance = new QuestEngine();

// Export both the class and the singleton
export { QuestEngine };
export default questEngineInstance;
