/**
 * ShowboatSystem.js
 * Showboat options database and resolution logic for Gauntlet Mode
 * 
 * Showboating allows players to use their Action or Bonus Action to engage the crowd.
 * This presents a risk/reward system where players sacrifice combat efficiency 
 * for potential Crowd Favor gains.
 */

// ============================================================================
// CHARACTER-SPECIFIC SHOWBOAT OPTIONS
// 5 unique options per character based on personality, backstory, and class
// ============================================================================

export const CHARACTER_SHOWBOAT_OPTIONS = {
  // -------------------------------------------------------------------------
  // THORIN IRONFAITH - Hill Dwarf Cleric (Life Domain), Acolyte
  // Sees omens, traditional, judges harshly, Moradin's servant
  // -------------------------------------------------------------------------
  'hero-cleric-thorin': [
    {
      id: 'thorin_moradin_blessing',
      name: "Moradin's Judgment",
      description: "Raise your holy symbol high and let divine light wash over the arena",
      quote: '"By Moradin\'s hammer, I judge thee WANTING!"',
      hiddenCheck: 'wisdom',
      dc: 11,
      successFavor: 12,
      failFavor: 2,
      actionCost: 'bonus'
    },
    {
      id: 'thorin_omen_reading',
      name: 'Read the Omens',
      description: "Dramatically interpret the blood spatters as divine prophecy",
      quote: '"The blood speaks... and it foretells YOUR doom!"',
      hiddenCheck: 'religion',
      dc: 13,
      successFavor: 10,
      failFavor: -2,
      actionCost: 'bonus'
    },
    {
      id: 'thorin_dwarven_defiance',
      name: 'Dwarven Defiance',
      description: "Pound your chest and roar a traditional dwarven war cry",
      quote: '"Baruk Khazâd! The axes of the dwarves are upon you!"',
      hiddenCheck: 'constitution',
      dc: 10,
      successFavor: 8,
      failFavor: 0,
      actionCost: 'bonus'
    },
    {
      id: 'thorin_temple_vow',
      name: 'Temple Vow',
      description: "Recite a sacred oath from your temple days with thunderous conviction",
      quote: '"I am the shield of the faithful! Break upon me like waves upon stone!"',
      hiddenCheck: 'charisma',
      dc: 14,
      successFavor: 15,
      failFavor: -3,
      actionCost: 'action'
    },
    {
      id: 'thorin_healing_taunt',
      name: 'The Healer\'s Taunt',
      description: "Offer to heal your enemies... after you've finished with them",
      quote: '"Fear not the wounds I give you—I know exactly where to cut so you live to suffer."',
      hiddenCheck: 'medicine',
      dc: 12,
      successFavor: 14,
      failFavor: -5,
      actionCost: 'bonus'
    }
  ],

  // -------------------------------------------------------------------------
  // ELARA MOONWHISPER - High Elf Wizard (Evocation), Sage
  // Polysyllabic words, knowledge seeker, remembers every spell
  // -------------------------------------------------------------------------
  'hero-wizard-elara': [
    {
      id: 'elara_arcane_lecture',
      name: 'Arcane Lecture',
      description: "Deliver a condescending explanation of your enemies' tactical failures",
      quote: '"Your methodology is fundamentally flawed. Allow me to demonstrate proper technique."',
      hiddenCheck: 'intelligence',
      dc: 10,
      successFavor: 10,
      failFavor: -4,
      actionCost: 'bonus'
    },
    {
      id: 'elara_elven_grace',
      name: 'Elven Grace',
      description: "Perform an elegant elven bow that somehow feels deeply insulting",
      quote: '"A thousand years of refinement separates us. I can wait while you catch up."',
      hiddenCheck: 'performance',
      dc: 12,
      successFavor: 8,
      failFavor: 0,
      actionCost: 'bonus'
    },
    {
      id: 'elara_spell_recall',
      name: 'Perfect Recall',
      description: "Close your eyes and recite a spell's complete incantation from memory",
      quote: '"I\'ve memorized 437 variations of this spell. You get to experience number 438."',
      hiddenCheck: 'arcana',
      dc: 11,
      successFavor: 12,
      failFavor: 2,
      actionCost: 'bonus'
    },
    {
      id: 'elara_knowledge_taunt',
      name: 'Scholarly Disdain',
      description: "Explain to the crowd why your opponent's defeat is historically inevitable",
      quote: '"According to Mordenkainen\'s Third Law of Combat Entropy, your demise is... mathematically certain."',
      hiddenCheck: 'history',
      dc: 14,
      successFavor: 15,
      failFavor: -5,
      actionCost: 'action'
    },
    {
      id: 'elara_ancient_text',
      name: 'Quote the Ancients',
      description: "Recite pre-Sundering elvish poetry while dodging attacks",
      quote: '"As Aelindra the Wise wrote before the Breaking: \'Even darkness fears the light of knowledge.\'"',
      hiddenCheck: 'wisdom',
      dc: 13,
      successFavor: 11,
      failFavor: -2,
      actionCost: 'bonus'
    }
  ],

  // -------------------------------------------------------------------------
  // SYLVARIS GREENLEAF - Wood Elf Druid (Circle of Moon), Outlander  
  // Prefers animals, nature over civilization, slow to trust
  // -------------------------------------------------------------------------
  'hero-druid-sylvaris': [
    {
      id: 'sylvaris_primal_howl',
      name: 'Primal Howl',
      description: "Let loose a wild, bestial howl that echoes through the arena",
      quote: '"The wild does not beg. The wild does not plead. The wild TAKES."',
      hiddenCheck: 'constitution',
      dc: 11,
      successFavor: 10,
      failFavor: 0,
      actionCost: 'bonus'
    },
    {
      id: 'sylvaris_predator_stare',
      name: 'Predator\'s Stare',
      description: "Lock eyes with your prey, letting your inner beast show through",
      quote: '"I have hunted things in the deep forest that would make you weep. You are merely... convenient."',
      hiddenCheck: 'intimidation',
      dc: 13,
      successFavor: 12,
      failFavor: -3,
      actionCost: 'bonus'
    },
    {
      id: 'sylvaris_nature_commune',
      name: 'Commune with Stone',
      description: "Touch the arena floor and whisper to what little nature remains",
      quote: '"Even here, in this dead place, the earth remembers. It remembers what the Drow have done."',
      hiddenCheck: 'nature',
      dc: 14,
      successFavor: 15,
      failFavor: -2,
      actionCost: 'action'
    },
    {
      id: 'sylvaris_moon_invocation',
      name: 'Invoke the Moon',
      description: "Raise your arms and channel the memory of moonlight",
      quote: '"The Circle of the Moon teaches us: embrace the darkness, but never forget the light."',
      hiddenCheck: 'religion',
      dc: 12,
      successFavor: 11,
      failFavor: 2,
      actionCost: 'bonus'
    },
    {
      id: 'sylvaris_grove_vengeance',
      name: 'Vengeance of the Grove',
      description: "Speak of your destroyed grove with cold, terrible promise",
      quote: '"My grove burned. My family burned. When I escape this pit, the Underdark will know fire."',
      hiddenCheck: 'charisma',
      dc: 15,
      successFavor: 18,
      failFavor: -6,
      actionCost: 'action'
    }
  ],

  // -------------------------------------------------------------------------
  // LILA TEALEAF - Lightfoot Halfling Rogue (Thief), Criminal
  // Always has a plan, freedom-loving, greatest thief ambition
  // -------------------------------------------------------------------------
  'hero-rogue-lila': [
    {
      id: 'lila_coin_trick',
      name: 'Pickpocket Flourish',
      description: "Produce an item you definitely shouldn't have from behind your ear",
      quote: '"Looking for this? I borrowed it three rounds ago. You really should pay more attention."',
      hiddenCheck: 'sleightOfHand',
      dc: 10,
      successFavor: 12,
      failFavor: -3,
      actionCost: 'bonus'
    },
    {
      id: 'lila_escape_artist',
      name: 'Escape Artist Tease',
      description: "Dramatically slip out of your bonds... then put them back on with a wink",
      quote: '"Oh, these chains? I could leave anytime. I just haven\'t decided where to go yet."',
      hiddenCheck: 'acrobatics',
      dc: 12,
      successFavor: 14,
      failFavor: -4,
      actionCost: 'bonus'
    },
    {
      id: 'lila_halfling_luck',
      name: 'Lucky Halfling Grin',
      description: "Flash that infuriating smile that says everything is going according to plan",
      quote: '"You think you\'ve cornered me? Oh, this IS the plan. You just don\'t know your part yet."',
      hiddenCheck: 'deception',
      dc: 11,
      successFavor: 10,
      failFavor: 2,
      actionCost: 'bonus'
    },
    {
      id: 'lila_greatest_thief',
      name: 'The Greatest Thief',
      description: "Declare your intention to steal something impossible—like freedom itself",
      quote: '"They say the Drow have never lost a slave to escape. I\'m going to steal that record too."',
      hiddenCheck: 'charisma',
      dc: 14,
      successFavor: 16,
      failFavor: -5,
      actionCost: 'action'
    },
    {
      id: 'lila_backup_plan',
      name: 'Plan B... Through Z',
      description: "Count off on your fingers all the ways you could end this fight",
      quote: '"That\'s Plan A. But I\'ve got twenty-five more where that came from. Shall I continue?"',
      hiddenCheck: 'investigation',
      dc: 13,
      successFavor: 11,
      failFavor: -2,
      actionCost: 'bonus'
    }
  ],

  // -------------------------------------------------------------------------
  // ZARIS DARKSTRIDE - Drow Monk (Way of Shadow), Urchin
  // Born in tunnels, orphan survivor, refused to kill innocent
  // -------------------------------------------------------------------------
  'hero-monk-zaris': [
    {
      id: 'zaris_shadow_dance',
      name: 'Shadow Dance',
      description: "Move through the arena shadows with impossible fluidity",
      quote: '"I was born in these shadows. They are not your ally—they are mine."',
      hiddenCheck: 'stealth',
      dc: 10,
      successFavor: 12,
      failFavor: 0,
      actionCost: 'bonus'
    },
    {
      id: 'zaris_urchin_defiance',
      name: 'Urchin\'s Defiance',
      description: "Show the scars of your street-child past with defiant pride",
      quote: '"The gutters of Menzoberranzan made me. Your arena is practically hospitable by comparison."',
      hiddenCheck: 'constitution',
      dc: 12,
      successFavor: 11,
      failFavor: 2,
      actionCost: 'bonus'
    },
    {
      id: 'zaris_silent_rebuke',
      name: 'Silent Rebuke',
      description: "Stare at the Drow nobles with the contempt of one who knows their secrets",
      quote: '"I know what happens in the high houses. I\'ve seen your nobility from the sewers below."',
      hiddenCheck: 'insight',
      dc: 13,
      successFavor: 14,
      failFavor: -4,
      actionCost: 'bonus'
    },
    {
      id: 'zaris_monks_calm',
      name: 'Unbroken Serenity',
      description: "Achieve perfect stillness amid the chaos, showing absolute control",
      quote: '"The Way of Shadow teaches patience. I have waited in darkness before. I can wait again."',
      hiddenCheck: 'wisdom',
      dc: 11,
      successFavor: 10,
      failFavor: 3,
      actionCost: 'bonus'
    },
    {
      id: 'zaris_innocent_vow',
      name: 'The Innocent\'s Vow',
      description: "Remind the crowd why you were thrown here—your mercy, not your weakness",
      quote: '"They cast me down for refusing to kill the innocent. Imagine what I\'ll do to the guilty."',
      hiddenCheck: 'charisma',
      dc: 15,
      successFavor: 18,
      failFavor: -5,
      actionCost: 'action'
    }
  ],

  // -------------------------------------------------------------------------
  // FIZWICK SPARKLEFINGERS - Forest Gnome Wizard (Illusionist), Entertainer
  // Loves insults, wants fame, sharp tongue, "The Magnificent"
  // -------------------------------------------------------------------------
  'hero-illusionist-fizwick': [
    {
      id: 'fizwick_magnificent_intro',
      name: 'The Magnificent Introduction',
      description: "Conjure illusory fireworks spelling out your stage name",
      quote: '"Ladies and gentlemen and assorted Drow—THE MAGNIFICENT FIZWICK takes the stage!"',
      hiddenCheck: 'performance',
      dc: 10,
      successFavor: 15,
      failFavor: 2,
      actionCost: 'bonus'
    },
    {
      id: 'fizwick_rival_roast',
      name: 'Rival Roast',
      description: "Deliver a devastating insult so witty even your enemy has to appreciate it",
      quote: '"I\'ve seen better technique from a drunk owlbear! ...No offense to the owlbear."',
      hiddenCheck: 'charisma',
      dc: 12,
      successFavor: 12,
      failFavor: -2,
      actionCost: 'bonus'
    },
    {
      id: 'fizwick_illusion_upgrade',
      name: 'Now With Sound!',
      description: "Create an illusion so complex the crowd gasps in wonder",
      quote: '"Did you know my Minor Illusion does both sound AND image? The Waterdeep Academy wept."',
      hiddenCheck: 'arcana',
      dc: 11,
      successFavor: 11,
      failFavor: 0,
      actionCost: 'bonus'
    },
    {
      id: 'fizwick_fame_speech',
      name: 'Future Legend Speech',
      description: "Describe in detail the ballads that will be written about this moment",
      quote: '"When bards sing of this day—and they WILL—they\'ll need extra verses for my brilliance!"',
      hiddenCheck: 'persuasion',
      dc: 14,
      successFavor: 16,
      failFavor: -5,
      actionCost: 'action'
    },
    {
      id: 'fizwick_gnome_cunning',
      name: 'Gnomish Cunning',
      description: "Tap your temple knowingly while opponents walk into obvious traps",
      quote: '"You thought that was the real me? Oh, you precious thing. I was over HERE the whole time."',
      hiddenCheck: 'deception',
      dc: 13,
      successFavor: 13,
      failFavor: -3,
      actionCost: 'bonus'
    }
  ],

  // -------------------------------------------------------------------------
  // KAELEN SHADOWWALKER - Human Ranger (Gloom Stalker), Urban Bounty Hunter
  // Slow to trust, believes in redemption, hunter became hunted
  // -------------------------------------------------------------------------
  'hero-ranger-kaelen': [
    {
      id: 'kaelen_hunter_stalk',
      name: 'Hunter\'s Stalk',
      description: "Circle your prey with predatory patience, reading every weakness",
      quote: '"I\'ve tracked men across three kingdoms. You think walls will stop me?"',
      hiddenCheck: 'survival',
      dc: 11,
      successFavor: 10,
      failFavor: 2,
      actionCost: 'bonus'
    },
    {
      id: 'kaelen_bounty_claim',
      name: 'Claim the Bounty',
      description: "Look at your target like they're already gold in your pocket",
      quote: '"In Skullport, they\'d pay fifty gold for your head. Here? I\'ll take it for free."',
      hiddenCheck: 'intimidation',
      dc: 13,
      successFavor: 12,
      failFavor: -3,
      actionCost: 'bonus'
    },
    {
      id: 'kaelen_darkness_embrace',
      name: 'Embrace the Dark',
      description: "Step into the shadows and let only your eyes gleam back",
      quote: '"They caught me because I was invisible to darkvision. Want to see what else I can do in the dark?"',
      hiddenCheck: 'stealth',
      dc: 10,
      successFavor: 11,
      failFavor: 0,
      actionCost: 'bonus'
    },
    {
      id: 'kaelen_redemption_offer',
      name: 'Offer of Redemption',
      description: "Extend a hand to your enemy—genuine or calculated, who can tell?",
      quote: '"There\'s a spark of good in everyone. I\'m offering you the chance to find yours. Quickly."',
      hiddenCheck: 'insight',
      dc: 14,
      successFavor: 14,
      failFavor: -4,
      actionCost: 'action'
    },
    {
      id: 'kaelen_contract_complete',
      name: 'Contract Fulfilled',
      description: "Treat the fight like just another job—efficient, professional, inevitable",
      quote: '"This arena is just another contract. The payment is my freedom. And I always collect."',
      hiddenCheck: 'charisma',
      dc: 12,
      successFavor: 13,
      failFavor: -2,
      actionCost: 'bonus'
    }
  ],

  // -------------------------------------------------------------------------
  // GARROK THE BREAKER - Human Barbarian (Berserker), Gladiator
  // Loves insults, glory-seeker, champion of 17 bouts, rage burns brighter
  // -------------------------------------------------------------------------
  'hero-barbarian-garrok': [
    {
      id: 'garrok_champion_roar',
      name: 'Champion\'s Roar',
      description: "Let out the battle cry that made Hillsfar tremble",
      quote: '"SEVENTEEN VICTORIES! NEVER DEFEATED! WHO WANTS TO BE NUMBER EIGHTEEN?!"',
      hiddenCheck: 'intimidation',
      dc: 10,
      successFavor: 12,
      failFavor: 2,
      actionCost: 'bonus'
    },
    {
      id: 'garrok_breaker_flex',
      name: 'The Breaker\'s Flex',
      description: "Show off the muscles that have broken shields, bones, and spirits",
      quote: '"They call me the Breaker. Shields. Weapons. Spines. All the same to these hands."',
      hiddenCheck: 'athletics',
      dc: 11,
      successFavor: 10,
      failFavor: 0,
      actionCost: 'bonus'
    },
    {
      id: 'garrok_glory_speech',
      name: 'For Glory!',
      description: "Proclaim that true glory comes from worthy combat, not chains",
      quote: '"You want a show?! GIVE ME A REAL OPPONENT! I came here for glory, not slaughter!"',
      hiddenCheck: 'charisma',
      dc: 13,
      successFavor: 14,
      failFavor: -3,
      actionCost: 'bonus'
    },
    {
      id: 'garrok_rage_promise',
      name: 'Promise of Rage',
      description: "Let your eyes go wild as you describe what the rage is whispering",
      quote: '"Can you hear it? The rage? It\'s telling me exactly how you\'re going to break."',
      hiddenCheck: 'constitution',
      dc: 12,
      successFavor: 13,
      failFavor: -2,
      actionCost: 'bonus'
    },
    {
      id: 'garrok_surface_fear',
      name: 'Surface World Terror',
      description: "Remind the Drow why the surface world learned to fear your name",
      quote: '"The Drow think they\'ve seen rage? You\'ve spent centuries in the dark. I AM the darkness the surface learned to fear!"',
      hiddenCheck: 'performance',
      dc: 15,
      successFavor: 18,
      failFavor: -6,
      actionCost: 'action'
    }
  ],

  // -------------------------------------------------------------------------
  // VORJURN LIGHTNINGCALLER - Blue Dragonborn Sorcerer (Draconic), Noble
  // Eloquent flatterer, secretly arrogant, dragon blood, "Let them underestimate"
  // -------------------------------------------------------------------------
  'hero-sorcerer-vorjurn': [
    {
      id: 'vorjurn_noble_contempt',
      name: 'Noble Contempt',
      description: "Look down your snout at the commoners who dare challenge dragonblood",
      quote: '"My bloodline predates your spider goddess. Kneel, or be reminded why dragons ruled."',
      hiddenCheck: 'intimidation',
      dc: 13,
      successFavor: 14,
      failFavor: -4,
      actionCost: 'bonus'
    },
    {
      id: 'vorjurn_lightning_crackle',
      name: 'Stormblood Display',
      description: "Let lightning dance across your scales as your heritage manifests",
      quote: '"This is what flows in my veins. Not blood—LIGHTNING. Can you feel the storm coming?"',
      hiddenCheck: 'arcana',
      dc: 11,
      successFavor: 12,
      failFavor: 0,
      actionCost: 'bonus'
    },
    {
      id: 'vorjurn_poetry_recital',
      name: 'Draconic Poetry',
      description: "Recite an ancient dragon poem that sounds beautiful and terrifying",
      quote: '"*In the tongue of dragons* Your bones will be my throne, your screams my symphony."',
      hiddenCheck: 'performance',
      dc: 12,
      successFavor: 11,
      failFavor: 2,
      actionCost: 'bonus'
    },
    {
      id: 'vorjurn_clan_honor',
      name: 'Clan Lightningcaller',
      description: "Invoke your clan's thousand-year legacy of thunder and destruction",
      quote: '"I am third in line to Clan Lightningcaller. Even third-born dragons do not suffer insults."',
      hiddenCheck: 'history',
      dc: 14,
      successFavor: 15,
      failFavor: -3,
      actionCost: 'action'
    },
    {
      id: 'vorjurn_sky_promise',
      name: 'Promise of the Sky',
      description: "Look up at the stone ceiling and speak of the open sky waiting above",
      quote: '"When I escape—and I WILL—I\'ll return on wings of lightning. Remember this mercy."',
      hiddenCheck: 'charisma',
      dc: 15,
      successFavor: 17,
      failFavor: -5,
      actionCost: 'action'
    }
  ],

  // -------------------------------------------------------------------------
  // DARIUS STEELHEART - Human Fighter (Battle Master), Soldier
  // Stares down hell hounds, fights for those who can't, captured a general
  // -------------------------------------------------------------------------
  'hero-fighter-darius': [
    {
      id: 'darius_parade_stance',
      name: 'Parade Rest',
      description: "Assume perfect military posture that somehow feels like a threat",
      quote: '"Six hours at Dragonspear. Alone. The demons learned patience. So will you."',
      hiddenCheck: 'athletics',
      dc: 10,
      successFavor: 10,
      failFavor: 2,
      actionCost: 'bonus'
    },
    {
      id: 'darius_tactical_assess',
      name: 'Tactical Assessment',
      description: "Analyze the battlefield aloud, noting every weakness and opening",
      quote: '"Three steps to your left, you\'ll trip. Two steps right, you\'re cornered. Your choice."',
      hiddenCheck: 'insight',
      dc: 12,
      successFavor: 12,
      failFavor: -2,
      actionCost: 'bonus'
    },
    {
      id: 'darius_general_command',
      name: 'Command Voice',
      description: "Issue orders to an imaginary army, making your enemy feel outnumbered",
      quote: '"Hold the line! Wait for my signal! ...Oh, it\'s just you? This will be quick then."',
      hiddenCheck: 'intimidation',
      dc: 13,
      successFavor: 13,
      failFavor: -3,
      actionCost: 'bonus'
    },
    {
      id: 'darius_protector_oath',
      name: 'Protector\'s Oath',
      description: "Swear to protect the weak, even here, even now, even if it costs everything",
      quote: '"I fight for those who cannot fight for themselves. Even in this pit, that oath holds."',
      hiddenCheck: 'charisma',
      dc: 14,
      successFavor: 15,
      failFavor: -2,
      actionCost: 'action'
    },
    {
      id: 'darius_weapon_mastery',
      name: 'Maneuver Display',
      description: "Demonstrate three Battle Master maneuvers in quick succession",
      quote: '"Trip Attack. Riposte. Precision Strike. I have seventeen more. How many will you survive?"',
      hiddenCheck: 'performance',
      dc: 11,
      successFavor: 11,
      failFavor: 0,
      actionCost: 'bonus'
    }
  ],

  // -------------------------------------------------------------------------
  // SERAPHINA LIGHTBRINGER - Aasimar Paladin (Oath of Devotion), Acolyte
  // Quotes sacred texts, trusts deity, inflexible faith, celestial heritage
  // -------------------------------------------------------------------------
  'hero-paladin-seraphina': [
    {
      id: 'seraphina_divine_light',
      name: 'Radiant Revelation',
      description: "Let your celestial heritage shine, illuminating the arena with inner light",
      quote: '"Even here, in the deepest dark, the light answers. Watch, and despair."',
      hiddenCheck: 'charisma',
      dc: 11,
      successFavor: 13,
      failFavor: 2,
      actionCost: 'bonus'
    },
    {
      id: 'seraphina_sacred_quote',
      name: 'Scripture of Smiting',
      description: "Recite a sacred text that sounds more like a death sentence",
      quote: '"\'And lo, the righteous shall cast down the wicked.\' Verse 12. My favorite."',
      hiddenCheck: 'religion',
      dc: 10,
      successFavor: 10,
      failFavor: 0,
      actionCost: 'bonus'
    },
    {
      id: 'seraphina_oath_proclamation',
      name: 'Oath Renewed',
      description: "Speak your paladin oath with such conviction the stones seem to tremble",
      quote: '"I am Devotion incarnate. Not the chains, not the pit, not Lolth herself will break my vow!"',
      hiddenCheck: 'persuasion',
      dc: 14,
      successFavor: 16,
      failFavor: -4,
      actionCost: 'action'
    },
    {
      id: 'seraphina_mercy_offer',
      name: 'Offer of Mercy',
      description: "Extend genuine forgiveness to your enemies—one they know they don't deserve",
      quote: '"My faith teaches mercy. Lay down your arms, and you may yet find redemption."',
      hiddenCheck: 'insight',
      dc: 13,
      successFavor: 12,
      failFavor: 3,
      actionCost: 'bonus'
    },
    {
      id: 'seraphina_lolth_defiance',
      name: 'Defy the Spider Queen',
      description: "Look directly at the Drow nobility and denounce their goddess",
      quote: '"Lolth is a false idol born of fear and cruelty. My god answers through DEEDS. Let me show you."',
      hiddenCheck: 'wisdom',
      dc: 16,
      successFavor: 20,
      failFavor: -8,
      actionCost: 'action'
    }
  ]
};

/**
 * Get character-specific showboat options for a hero
 * @param {Object} character - The character
 * @returns {Array} Character-specific showboat options
 */
export function getCharacterShowboatOptions(character) {
  // Try to find by hero ID
  const heroId = character.id || character.heroId;
  
  // Check direct match
  if (CHARACTER_SHOWBOAT_OPTIONS[heroId]) {
    return CHARACTER_SHOWBOAT_OPTIONS[heroId];
  }
  
  // Try to extract hero type from ID (e.g., 'hero-cleric-thorin' -> 'cleric')
  const heroType = heroId?.split('-')[1];
  const matchingKey = Object.keys(CHARACTER_SHOWBOAT_OPTIONS).find(key => 
    key.includes(heroType)
  );
  
  if (matchingKey) {
    return CHARACTER_SHOWBOAT_OPTIONS[matchingKey];
  }
  
  return [];
}

// ============================================================================
// EXPORTS
// ============================================================================

export const UNIVERSAL_SHOWBOAT_OPTIONS = [
  {
    id: 'flex',
    name: 'Flex & Roar',
    icon: '💪',
    description: 'Show off physical prowess',
    flavorText: '"Show them what a true warrior looks like!"',
    hiddenCheck: ['STR', 'Athletics'],
    dc: 12,
    successFavor: 8,
    failFavor: -2,
    risk: 'medium',
    actionCost: 'bonus' // 'action' | 'bonus'
  },
  {
    id: 'bow',
    name: 'Dramatic Bow',
    icon: '🎭',
    description: 'Elegant gesture to nobility',
    flavorText: '"Perhaps the highborn will notice your grace..."',
    hiddenCheck: ['CHA', 'Performance'],
    dc: 10,
    successFavor: 5,
    failFavor: 0,
    risk: 'low',
    actionCost: 'bonus'
  },
  {
    id: 'taunt',
    name: 'Cutting Taunt',
    icon: '🗣️',
    description: 'Mock your enemies',
    flavorText: '"Insult their honor before the arena!"',
    hiddenCheck: ['CHA', 'Intimidation'],
    dc: 15,
    successFavor: 15,
    failFavor: -8,
    risk: 'high',
    actionCost: 'bonus'
  },
  {
    id: 'weapon_flourish',
    name: 'Weapon Flourish',
    icon: '⚔️',
    description: 'Spin weapon impressively',
    flavorText: '"Let them see the dance of steel!"',
    hiddenCheck: ['DEX', 'Acrobatics'],
    dc: 13,
    successFavor: 10,
    failFavor: -3,
    risk: 'medium',
    actionCost: 'bonus'
  },
  {
    id: 'prayer',
    name: 'Invoke the Gods',
    icon: '🙏',
    description: 'Dramatic prayer/blessing',
    flavorText: '"Call upon divine favor for all to witness!"',
    hiddenCheck: ['WIS', 'Religion'],
    dc: 11,
    successFavor: 7,
    failFavor: 2,
    risk: 'low',
    actionCost: 'bonus'
  },
  {
    id: 'bloodlust',
    name: 'Bloodthirsty Cry',
    icon: '🩸',
    description: 'Savage roar for the pit fighters',
    flavorText: '"Let the bloodlust flow through you!"',
    hiddenCheck: ['CON', 'Intimidation'],
    dc: 14,
    successFavor: 12,
    failFavor: -5,
    risk: 'medium',
    actionCost: 'bonus'
  },
  {
    id: 'dance',
    name: 'Victory Dance',
    icon: '💃',
    description: 'Celebratory movements',
    flavorText: '"Move with the rhythm of victory!"',
    hiddenCheck: ['DEX', 'Performance'],
    dc: 12,
    successFavor: 8,
    failFavor: -4,
    risk: 'medium',
    actionCost: 'bonus'
  },
  {
    id: 'boast',
    name: 'Bold Boast',
    icon: '📢',
    description: 'Proclaim your superiority',
    flavorText: '"Tell the world of your greatness!"',
    hiddenCheck: ['CHA', 'Persuasion'],
    dc: 13,
    successFavor: 10,
    failFavor: -5,
    risk: 'medium',
    actionCost: 'bonus'
  }
];

// ============================================================================
// CONTEXTUAL SHOWBOATING OPTIONS (Based on Combat Events)
// ============================================================================

export const CONTEXTUAL_SHOWBOAT_OPTIONS = [
  {
    id: 'execution_pose',
    name: 'Execution Pose',
    icon: '⚰️',
    description: 'Stand triumphantly over the fallen',
    flavorText: '"Let them see the face of death!"',
    hiddenCheck: ['STR', 'Performance'],
    dc: 10,
    successFavor: 15,
    failFavor: 5,
    risk: 'low',
    actionCost: 'bonus',
    trigger: 'kill_enemy', // Appears when you just killed an enemy
    triggerCheck: (combatContext) => combatContext.lastActionKilledEnemy
  },
  {
    id: 'celebrate_crit',
    name: 'Celebrate the Strike',
    icon: '🎯',
    description: 'Revel in your perfect blow',
    flavorText: '"That was NO accident - pure skill!"',
    hiddenCheck: ['CHA', 'Performance'],
    dc: 8,
    successFavor: 12,
    failFavor: 3,
    risk: 'low',
    actionCost: 'bonus',
    trigger: 'critical_hit',
    triggerCheck: (combatContext) => combatContext.lastActionWasCritical
  },
  {
    id: 'defiant_stand',
    name: 'Defiant Stand',
    icon: '🛡️',
    description: 'Show no fear despite wounds',
    flavorText: '"Is that all you\'ve got?!"',
    hiddenCheck: ['CON', 'Intimidation'],
    dc: 15,
    successFavor: 20,
    failFavor: -5,
    risk: 'high',
    actionCost: 'bonus',
    trigger: 'low_health',
    triggerCheck: (combatContext, character) => {
      const hpPercent = (character.hp / character.maxHp) * 100;
      return hpPercent <= 25;
    }
  },
  {
    id: 'avenger_cry',
    name: "Avenger's Cry",
    icon: '😤',
    description: 'Vow vengeance dramatically',
    flavorText: '"For my fallen comrade!"',
    hiddenCheck: ['CHA', 'Intimidation'],
    dc: 12,
    successFavor: 10,
    failFavor: 0,
    risk: 'low',
    actionCost: 'bonus',
    trigger: 'ally_fallen',
    triggerCheck: (combatContext) => combatContext.allyJustFell
  },
  {
    id: 'merciful_gesture',
    name: 'Merciful Gesture',
    icon: '💚',
    description: 'Show compassion in the arena',
    flavorText: '"Even here, mercy has its place..."',
    hiddenCheck: ['WIS', 'Medicine'],
    dc: 11,
    successFavor: 8,
    failFavor: 2,
    risk: 'low',
    actionCost: 'bonus',
    trigger: 'healed_ally',
    triggerCheck: (combatContext) => combatContext.lastActionHealedAlly
  },
  {
    id: 'arcane_display',
    name: 'Arcane Display',
    icon: '✨',
    description: 'Let residual magic dance around you',
    flavorText: '"Behold the power at my command!"',
    hiddenCheck: ['INT', 'Arcana'],
    dc: 13,
    successFavor: 12,
    failFavor: -3,
    risk: 'medium',
    actionCost: 'bonus',
    trigger: 'cast_spell',
    triggerCheck: (combatContext) => combatContext.lastActionWasSpell
  },
  {
    id: 'odds_defiance',
    name: 'Defy the Odds',
    icon: '🎲',
    description: 'Challenge all remaining foes',
    flavorText: '"Come then! All of you at once!"',
    hiddenCheck: ['CHA', 'Performance'],
    dc: 14,
    successFavor: 15,
    failFavor: -8,
    risk: 'high',
    actionCost: 'bonus',
    trigger: 'outnumbered',
    triggerCheck: (combatContext) => combatContext.remainingEnemies >= 3
  },
  {
    id: 'final_prey',
    name: 'Stalk the Prey',
    icon: '🐆',
    description: 'Circle the last enemy menacingly',
    flavorText: '"Nowhere to run, nowhere to hide..."',
    hiddenCheck: ['DEX', 'Intimidation'],
    dc: 10,
    successFavor: 10,
    failFavor: 2,
    risk: 'low',
    actionCost: 'bonus',
    trigger: 'last_enemy',
    triggerCheck: (combatContext) => combatContext.remainingEnemies === 1
  }
];

// ============================================================================
// CLASS-SPECIFIC SHOWBOATING OPTIONS
// ============================================================================

export const CLASS_SHOWBOAT_OPTIONS = {
  Barbarian: {
    id: 'primal_roar',
    name: 'Primal Roar',
    icon: '🦁',
    description: 'Unleash bestial fury',
    flavorText: '"The beast within answers the crowd\'s call!"',
    hiddenCheck: ['CON', 'Intimidation'],
    dc: 11,
    successFavor: 12,
    failFavor: 0,
    risk: 'low',
    actionCost: 'bonus'
  },
  Bard: {
    id: 'quick_verse',
    name: 'Quick Verse',
    icon: '🎵',
    description: 'Compose a rhyme about the battle',
    flavorText: '"A song for the ages, penned in blood and glory!"',
    hiddenCheck: ['CHA', 'Performance'],
    dc: 10,
    successFavor: 15,
    failFavor: -2,
    risk: 'low',
    actionCost: 'bonus'
  },
  Cleric: {
    id: 'divine_blessing',
    name: 'Divine Blessing',
    icon: '✝️',
    description: "Bless the crowd in your god's name",
    flavorText: '"May my deity\'s light shine upon you all!"',
    hiddenCheck: ['WIS', 'Religion'],
    dc: 12,
    successFavor: 10,
    failFavor: 3,
    risk: 'low',
    actionCost: 'bonus'
  },
  Fighter: {
    id: 'combat_stance',
    name: 'Perfect Stance',
    icon: '🤺',
    description: 'Demonstrate martial mastery',
    flavorText: '"This is what years of training looks like!"',
    hiddenCheck: ['STR', 'Athletics'],
    dc: 11,
    successFavor: 10,
    failFavor: 2,
    risk: 'low',
    actionCost: 'bonus'
  },
  Monk: {
    id: 'meditative_calm',
    name: 'Meditative Calm',
    icon: '🧘',
    description: 'Show inner peace amid chaos',
    flavorText: '"The storm rages without, but within... stillness."',
    hiddenCheck: ['WIS', 'Insight'],
    dc: 13,
    successFavor: 12,
    failFavor: 0,
    risk: 'low',
    actionCost: 'bonus'
  },
  Paladin: {
    id: 'oath_proclamation',
    name: 'Oath Proclamation',
    icon: '⚜️',
    description: 'Declare your sacred purpose',
    flavorText: '"By my oath, justice will be done this day!"',
    hiddenCheck: ['CHA', 'Persuasion'],
    dc: 12,
    successFavor: 12,
    failFavor: 2,
    risk: 'low',
    actionCost: 'bonus'
  },
  Ranger: {
    id: 'hunter_focus',
    name: "Hunter's Focus",
    icon: '🏹',
    description: 'Lock eyes with prey, showing mastery',
    flavorText: '"I see your every weakness..."',
    hiddenCheck: ['WIS', 'Survival'],
    dc: 12,
    successFavor: 8,
    failFavor: 2,
    risk: 'low',
    actionCost: 'bonus'
  },
  Rogue: {
    id: 'coin_trick',
    name: 'Coin Trick',
    icon: '🪙',
    description: 'Flash a stolen trophy',
    flavorText: '"Look what I found in their pocket!"',
    hiddenCheck: ['DEX', 'Sleight of Hand'],
    dc: 10,
    successFavor: 10,
    failFavor: -5,
    risk: 'medium',
    actionCost: 'bonus'
  },
  Sorcerer: {
    id: 'wild_magic_tease',
    name: 'Wild Magic Tease',
    icon: '🌀',
    description: 'Let magic crackle visibly',
    flavorText: '"The raw power... can you feel it?!"',
    hiddenCheck: ['CHA', 'Arcana'],
    dc: 14,
    successFavor: 18,
    failFavor: -10,
    risk: 'high',
    actionCost: 'bonus'
  },
  Warlock: {
    id: 'patron_invocation',
    name: 'Patron Invocation',
    icon: '👁️',
    description: 'Channel your patron briefly',
    flavorText: '"My master watches through my eyes..."',
    hiddenCheck: ['CHA', 'Intimidation'],
    dc: 13,
    successFavor: 15,
    failFavor: -5,
    risk: 'medium',
    actionCost: 'bonus'
  },
  Wizard: {
    id: 'scholarly_disdain',
    name: 'Scholarly Disdain',
    icon: '📚',
    description: 'Intellectually belittle foes',
    flavorText: '"Amateur hour, truly..."',
    hiddenCheck: ['INT', 'History'],
    dc: 14,
    successFavor: 12,
    failFavor: -3,
    risk: 'medium',
    actionCost: 'bonus'
  },
  Druid: {
    id: 'nature_communion',
    name: 'Nature Communion',
    icon: '🌿',
    description: 'Commune with arena elements',
    flavorText: '"Even stone and sand answer nature\'s call..."',
    hiddenCheck: ['WIS', 'Nature'],
    dc: 11,
    successFavor: 10,
    failFavor: 0,
    risk: 'low',
    actionCost: 'bonus'
  }
};

// ============================================================================
// ABILITY SCORE MAPPINGS
// ============================================================================

const ABILITY_MAPPINGS = {
  STR: 'strength',
  DEX: 'dexterity', 
  CON: 'constitution',
  INT: 'intelligence',
  WIS: 'wisdom',
  CHA: 'charisma'
};

const SKILL_ABILITY_MAP = {
  'Athletics': 'STR',
  'Acrobatics': 'DEX',
  'Sleight of Hand': 'DEX',
  'Stealth': 'DEX',
  'Arcana': 'INT',
  'History': 'INT',
  'Investigation': 'INT',
  'Nature': 'INT',
  'Religion': 'INT',
  'Animal Handling': 'WIS',
  'Insight': 'WIS',
  'Medicine': 'WIS',
  'Perception': 'WIS',
  'Survival': 'WIS',
  'Deception': 'CHA',
  'Intimidation': 'CHA',
  'Performance': 'CHA',
  'Persuasion': 'CHA'
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get the ability modifier from a character's ability score
 */
function getAbilityModifier(score) {
  return Math.floor((score - 10) / 2);
}

/**
 * Get the modifier for a showboat check from a character
 * Uses the better of the ability score or skill modifier
 */
export function getModifierForCheck(character, hiddenCheck) {
  const [abilityKey, skillName] = hiddenCheck;
  
  // Get ability modifier
  const abilityName = ABILITY_MAPPINGS[abilityKey];
  let abilityScore = 10; // Default
  
  if (character.stats) {
    abilityScore = character.stats[abilityName] || character.stats[abilityKey] || 10;
  } else if (character.abilities) {
    abilityScore = character.abilities[abilityName] || character.abilities[abilityKey] || 10;
  }
  
  const abilityMod = getAbilityModifier(abilityScore);
  
  // Get skill modifier (includes proficiency if applicable)
  let skillMod = abilityMod;
  
  if (character.skills && character.skills[skillName]) {
    skillMod = character.skills[skillName].modifier || character.skills[skillName].bonus || abilityMod;
    // If it's just proficiency marked, calculate it
    if (typeof character.skills[skillName] === 'object' && character.skills[skillName].proficient) {
      const profBonus = character.proficiencyBonus || Math.floor((character.level || 1) / 4) + 2;
      skillMod = abilityMod + profBonus;
    }
  }
  
  // Return the better of the two (player doesn't know which we're using)
  return Math.max(abilityMod, skillMod);
}

/**
 * Get available showboat options for a character based on context
 */
export function getAvailableShowboatOptions(character, combatContext = {}) {
  const options = [];
  
  // Always add universal options
  options.push(...UNIVERSAL_SHOWBOAT_OPTIONS);
  
  // Add contextual options based on combat state
  CONTEXTUAL_SHOWBOAT_OPTIONS.forEach(option => {
    if (option.triggerCheck(combatContext, character)) {
      options.push({ ...option, isContextual: true });
    }
  });
  
  // Add class-specific option if available
  const characterClass = character.class || character.classes?.[0]?.name;
  if (characterClass && CLASS_SHOWBOAT_OPTIONS[characterClass]) {
    options.push({ 
      ...CLASS_SHOWBOAT_OPTIONS[characterClass], 
      isClassSpecific: true 
    });
  }
  
  return options;
}

/**
 * Resolve a showboat attempt
 * @param {Object} character - The character performing the showboat
 * @param {Object} showboatOption - The selected showboat option
 * @param {number} rollResult - The d20 roll result (1-20)
 * @returns {Object} Resolution result
 */
export function resolveShowboat(character, showboatOption, rollResult) {
  const { dc, successFavor, failFavor, hiddenCheck } = showboatOption;
  
  // Get appropriate modifier (player doesn't know which)
  const modifier = getModifierForCheck(character, hiddenCheck);
  
  const total = rollResult + modifier;
  const success = total >= dc;
  
  // Calculate favor change with some randomness
  let favorChange;
  if (success) {
    // Success range: successFavor * 0.8 to successFavor * 1.2
    favorChange = Math.floor(successFavor * (0.8 + Math.random() * 0.4));
  } else {
    // Failure is more consistent
    favorChange = failFavor;
  }
  
  // Natural 20 doubles success favor
  if (rollResult === 20) {
    favorChange = Math.floor(Math.abs(favorChange) * 2);
  }
  
  // Natural 1 doubles failure penalty
  if (rollResult === 1 && favorChange < 0) {
    favorChange = Math.floor(favorChange * 2);
  }
  
  return {
    success,
    favorChange,
    roll: rollResult,
    modifier,
    total,
    dc,
    revealedCheck: hiddenCheck, // Revealed AFTER the roll
    isNat20: rollResult === 20,
    isNat1: rollResult === 1,
    showboatOption
  };
}

// ============================================================================
// COMBAT CONTEXT BUILDER
// ============================================================================

/**
 * Build combat context from current game state
 * Used to determine which contextual showboat options are available
 */
export function buildCombatContext(gameState, characterId) {
  const { enemies, turnOrder, currentTurnIndex, combatLog = [] } = gameState;
  
  // Get remaining enemies
  const remainingEnemies = enemies?.filter(e => e.hp > 0).length || 0;
  
  // Get recent combat actions for this character
  const recentActions = combatLog.slice(-5).filter(log => log.characterId === characterId);
  const lastAction = recentActions[recentActions.length - 1];
  
  return {
    // Kill tracking
    lastActionKilledEnemy: lastAction?.type === 'kill' || lastAction?.result === 'kill',
    
    // Critical hit tracking
    lastActionWasCritical: lastAction?.isCritical || lastAction?.type === 'critical',
    
    // Ally status
    allyJustFell: combatLog.slice(-3).some(log => 
      log.type === 'ally_down' && log.characterId !== characterId
    ),
    
    // Healing tracking
    lastActionHealedAlly: lastAction?.type === 'heal' && lastAction?.targetId !== characterId,
    
    // Spell casting tracking
    lastActionWasSpell: lastAction?.type === 'spell' || lastAction?.isSpell,
    
    // Enemy count
    remainingEnemies,
    
    // Round number
    currentRound: gameState.rightPanel?.round || 1,
    
    // Turn position
    currentTurnIndex,
    turnOrder
  };
}

// ============================================================================
// CROWD FAVOR EFFECT THRESHOLDS
// ============================================================================

export const CROWD_FAVOR_THRESHOLDS = {
  REVILED: { min: 0, max: 10, label: 'Reviled', emoji: '😡', color: '#8B0000' },
  DISLIKED: { min: 11, max: 25, label: 'Disliked', emoji: '😠', color: '#DC143C' },
  IGNORED: { min: 26, max: 40, label: 'Ignored', emoji: '😐', color: '#808080' },
  NOTICED: { min: 41, max: 55, label: 'Noticed', emoji: '🙂', color: '#FFD700' },
  POPULAR: { min: 56, max: 70, label: 'Popular', emoji: '😊', color: '#90EE90' },
  BELOVED: { min: 71, max: 85, label: 'Beloved', emoji: '🌟', color: '#32CD32' },
  LEGENDARY: { min: 86, max: 100, label: 'Legendary', emoji: '⭐', color: '#FFD700', glow: true }
};

/**
 * Get the crowd favor descriptor for a given favor value
 */
export function getCrowdFavorDescriptor(favorValue) {
  for (const [key, threshold] of Object.entries(CROWD_FAVOR_THRESHOLDS)) {
    if (favorValue >= threshold.min && favorValue <= threshold.max) {
      return threshold;
    }
  }
  return CROWD_FAVOR_THRESHOLDS.IGNORED;
}

/**
 * Get the shop discount for a given favor value
 */
export function getShopDiscount(favorValue) {
  if (favorValue >= 86) return 0.20; // 20%
  if (favorValue >= 71) return 0.15; // 15%
  if (favorValue >= 56) return 0.10; // 10%
  if (favorValue >= 41) return 0.05; // 5%
  return 0;
}

/**
 * Get crowd favor effects for a given favor value
 */
export function getCrowdFavorEffects(favorValue) {
  const effects = [];
  
  if (favorValue <= 10) {
    effects.push({ type: 'debris', description: 'Crowd throws debris: -1 HP at random intervals' });
    effects.push({ type: 'no_sponsors', description: "Sponsors won't deal with you" });
  }
  
  if (favorValue >= 41) {
    effects.push({ type: 'shop_discount', description: `${Math.floor(getShopDiscount(favorValue) * 100)}% shop discount` });
  }
  
  if (favorValue >= 56) {
    effects.push({ type: 'free_potion', description: 'Chance of free potion between waves' });
  }
  
  if (favorValue >= 71) {
    effects.push({ type: 'healing_boon', description: 'Healing boon at wave end (+5 HP)' });
  }
  
  if (favorValue >= 86) {
    effects.push({ type: 'full_heal', description: 'Full heal at wave end' });
    effects.push({ type: 'legendary_items', description: 'Exclusive legendary items in shop' });
  }
  
  return effects;
}

// ============================================================================
// COMBAT EVENT FAVOR CHANGES
// ============================================================================

export const COMBAT_EVENT_FAVOR_CHANGES = {
  KILL_ENEMY: { change: 3, description: 'Kill an enemy' },
  CRITICAL_HIT: { change: 5, description: 'Critical hit' },
  CRITICAL_MISS: { change: -2, description: 'Critical miss' },
  DROPPED_TO_ZERO: { change: -8, description: 'Dropped to 0 HP' },
  REVIVE_ALLY: { change: 5, description: 'Revive ally' },
  OVERKILL: { change: 8, description: 'Overkill (>50% target HP)' },
  KILL_STEAL: { change: 2, description: 'Kill steal' },
  KILL_STOLEN_FROM: { change: -1, description: 'Kill stolen from you' },
  QUICK_COMBAT: { change: 10, description: 'Combat ended quickly (<3 rounds)' },
  LONG_COMBAT: { change: -5, description: 'Long combat (>10 rounds)' },
  FRIENDLY_FIRE: { change: -10, description: 'Friendly fire' },
  CREATIVE_ENVIRONMENT: { change: 5, description: 'Creative environment use' }
};

export default {
  UNIVERSAL_SHOWBOAT_OPTIONS,
  CONTEXTUAL_SHOWBOAT_OPTIONS,
  CLASS_SHOWBOAT_OPTIONS,
  CROWD_FAVOR_THRESHOLDS,
  COMBAT_EVENT_FAVOR_CHANGES,
  getAvailableShowboatOptions,
  resolveShowboat,
  getModifierForCheck,
  buildCombatContext,
  getCrowdFavorDescriptor,
  getShopDiscount,
  getCrowdFavorEffects
};
