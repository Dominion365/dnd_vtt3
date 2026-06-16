/**
 * FactionIntelData.js - Skill Check and Intelligence Gathering System
 * 
 * Contains skill check data for "asking around" about factions before
 * gaining enough standing to meet them face-to-face (15+ standing required).
 */

// ═══════════════════════════════════════════════════════════════════════════════
// SKILL DEFINITIONS FOR FACTION INQUIRY
// ═══════════════════════════════════════════════════════════════════════════════

export const INQUIRY_SKILLS = {
  investigation: {
    id: 'investigation',
    name: 'Investigation',
    icon: '🔍',
    description: 'Search for informants and gather concrete information',
    stat: 'intelligence'
  },
  persuasion: {
    id: 'persuasion',
    name: 'Persuasion',
    icon: '💬',
    description: 'Charm locals into sharing gossip and rumors',
    stat: 'charisma'
  },
  history: {
    id: 'history',
    name: 'History',
    icon: '📜',
    description: 'Recall lore and historical knowledge about the faction',
    stat: 'intelligence'
  },
  arcana: {
    id: 'arcana',
    name: 'Arcana',
    icon: '✨',
    description: 'Sense magical affiliations and arcane practices',
    stat: 'intelligence'
  },
  insight: {
    id: 'insight',
    name: 'Insight',
    icon: '👁️',
    description: 'Observe faction members and understand their motivations',
    stat: 'wisdom'
  },
  religion: {
    id: 'religion',
    name: 'Religion',
    icon: '🙏',
    description: 'Study their beliefs, rituals, and spiritual practices',
    stat: 'intelligence'
  },
  nature: {
    id: 'nature',
    name: 'Nature',
    icon: '🌿',
    description: 'Understand their connection to natural forces',
    stat: 'wisdom'
  },
  perception: {
    id: 'perception',
    name: 'Perception',
    icon: '👂',
    description: 'Overhear conversations and notice subtle details',
    stat: 'wisdom'
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// FACTION-SPECIFIC INTEL DATA
// ═══════════════════════════════════════════════════════════════════════════════

export const FACTION_INTEL = {
  xilraen: {
    preferredSkills: ['investigation', 'arcana', 'insight'],
    
    skillChecks: {
      investigation: {
        dc: 12,
        riskLevel: 'medium', // low, medium, high
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "House Xil'raen controls much of the shadow trade in the arena. They value discretion above all.",
          "Their matron, Nalyth, is said to have Lolth's favor. She rewards those who strike from darkness.",
          "The house has been rivals with Zauvirr for three centuries over arena dominance."
        ],
        partialIntel: [
          "The drow house deals in shadows... but details are hard to come by.",
          "Someone mentioned they despise House Zauvirr, but wouldn't say why."
        ],
        failureText: "Your inquiries draw suspicious glances, but reveal nothing useful."
      },
      
      persuasion: {
        dc: 14,
        riskLevel: 'medium',
        successStanding: { min: 1, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "A chatty merchant reveals: 'Xil'raen pays well for poison ingredients. Spider venom especially.'",
          "The matron appreciates boldness tempered with cunning - never approach her with empty flattery.",
          "Their champions fight with enchanted shadows - literally pulling darkness around themselves."
        ],
        partialIntel: [
          "People grow quiet when you mention Xil'raen. Fear, or respect?",
          "A drunk patron mutters something about 'spider silk and secrets' before passing out."
        ],
        failureText: "The locals clam up when you mention the drow house. Perhaps you pushed too hard."
      },
      
      history: {
        dc: 13,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "House Xil'raen rose to prominence 300 years ago when they orchestrated the fall of House Duskmantle.",
          "Their sigil - the eight-legged spider - represents Lolth's web of influence.",
          "They've produced more assassination-style arena champions than any other sponsor."
        ],
        partialIntel: [
          "You recall hearing about a drow house that deals in shadows...",
          "Something about spiders and ancient grudges, but the details escape you."
        ],
        failureText: "Your knowledge of drow politics proves insufficient."
      },
      
      arcana: {
        dc: 14,
        riskLevel: 'medium',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "You sense powerful shadow magic woven through their faction area - darkness enchantments layer the very walls.",
          "Their magical traditions focus on illusion, necromancy, and transmutation of shadows.",
          "They highly prize items touched by the Shadowfell or imbued with darkness."
        ],
        partialIntel: [
          "Dark magic permeates their presence... but its exact nature eludes you.",
          "Something about their aura feels ancient and patient, like a spider waiting."
        ],
        failureText: "The shadows seem to actively resist your magical probing."
      },
      
      insight: {
        dc: 15,
        riskLevel: 'high',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -2,
        successIntel: [
          "Xil'raen members value patience and long-term planning. Quick decisions are seen as weakness.",
          "They respect those who can operate independently without drawing attention.",
          "Gift them poisons, shadow-touched items, or intelligence about their rivals - never gaudy displays of wealth."
        ],
        partialIntel: [
          "They seem to value... something subtle. Not brute force.",
          "Their members move with calculated purpose. Nothing is accidental."
        ],
        failureText: "You feel like you're being watched. Best not to probe further."
      },
      
      religion: {
        dc: 16,
        riskLevel: 'high',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -2,
        successIntel: [
          "Lolth, the Spider Queen, demands sacrifice and cunning from her followers.",
          "The Xil'raen conduct rituals in darkness - offerings of blood and secrets.",
          "They view the arena as a holy testing ground where the weak are culled."
        ],
        partialIntel: [
          "Spider imagery is everywhere... some kind of deity worship?",
          "Their faith seems dark and demanding."
        ],
        failureText: "Your questions about their religion draw hostile stares. You've overstepped."
      }
    },
    
    giftPreferences: {
      preferred: ['poison', 'shadow', 'spider', 'dagger', 'cloak', 'stealth', 'dark'],
      disliked: ['holy', 'light', 'radiant', 'fire', 'loud'],
      description: "Poisons, shadow-touched items, spider motifs, stealth equipment"
    }
  },
  
  zauvirr: {
    preferredSkills: ['persuasion', 'history', 'insight'],
    
    skillChecks: {
      investigation: {
        dc: 12,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "House Zauvirr has won more arena championships than any other faction - they keep meticulous records.",
          "Lord Valas personally evaluates every potential champion. His standards are impossibly high.",
          "They maintain a training hall where only the most promising fighters are allowed to observe."
        ],
        partialIntel: [
          "They're obsessed with records and rankings...",
          "Something about a training facility, very exclusive."
        ],
        failureText: "Zauvirr keeps their affairs private. Your investigation hits dead ends."
      },
      
      persuasion: {
        dc: 13,
        riskLevel: 'medium',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "A former Zauvirr attendant whispers: 'They see combat as art. Every movement must be perfect.'",
          "Lord Valas once rejected a champion for winning 'inelegantly' - the crowd loved it, but he didn't.",
          "Flattery won't work on them. They only respect demonstrated excellence."
        ],
        partialIntel: [
          "Something about art and perfection... very demanding.",
          "They seem to care more about HOW you win than IF you win."
        ],
        failureText: "Your approach was too crude. Zauvirr supporters sniff disdainfully."
      },
      
      history: {
        dc: 11,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "House Zauvirr's fighting style originated in ancient elven blade-dancing traditions.",
          "Their rivalry with Xil'raen began when a Zauvirr champion was assassinated mid-tournament.",
          "They've produced legendary duelists whose techniques are still studied today."
        ],
        partialIntel: [
          "Old elven traditions, something about dancing with blades...",
          "Their history with Xil'raen is... complicated."
        ],
        failureText: "Your knowledge of drow noble houses proves too shallow."
      },
      
      arcana: {
        dc: 14,
        riskLevel: 'medium',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "Zauvirr enchantments focus on precision - their weapons are balanced to supernatural perfection.",
          "They employ transmutation magic to enhance reflexes and grace.",
          "Magical items of exceptional craftsmanship catch their attention."
        ],
        partialIntel: [
          "Their magic feels... refined. Precise.",
          "Something about perfect balance and enhanced reflexes."
        ],
        failureText: "Their magical traditions are subtle - too subtle for your detection."
      },
      
      insight: {
        dc: 13,
        riskLevel: 'medium',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "Pride is their weakness - wound it, and they become reckless.",
          "They truly believe combat is sacred art. Crude fighting disgusts them viscerally.",
          "Gift them masterwork weapons, fine jewelry, or artistic items - never anything 'common'."
        ],
        partialIntel: [
          "Very proud... maybe too proud?",
          "They value beauty and craftsmanship above raw power."
        ],
        failureText: "Their composure is impenetrable. You learn nothing of their true motivations."
      },
      
      perception: {
        dc: 14,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "You overhear: 'Lord Valas dismissed three champions this season for sloppy footwork.'",
          "Their attendants practice even simple tasks with elegant precision.",
          "Every Zauvirr member carries themselves with practiced, deliberate grace."
        ],
        partialIntel: [
          "They move... differently. Every action seems rehearsed.",
          "Overheard something about dismissing champions for poor form."
        ],
        failureText: "Their conversations are conducted in hushed, refined tones you can't catch."
      }
    },
    
    giftPreferences: {
      preferred: ['masterwork', 'elegant', 'fine', 'jewel', 'art', 'silver', 'blade', 'rapier'],
      disliked: ['crude', 'rusty', 'cheap', 'common', 'ugly'],
      description: "Fine weapons, jewelry, artwork, elegant equipment"
    }
  },
  
  emberbrand: {
    preferredSkills: ['history', 'persuasion', 'insight'],
    
    skillChecks: {
      investigation: {
        dc: 11,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "The Emberbrand Legion was founded by fire genasi warriors from the Plane of Fire.",
          "Commander Ignivar earned his position through a legendary 12-hour duel.",
          "They maintain a strict code of honor - no poison, no backstabbing, no striking downed foes."
        ],
        partialIntel: [
          "Something about fire and honor...",
          "Their leader fought some kind of legendary duel."
        ],
        failureText: "The Emberbrand are straightforward - there's little hidden to investigate."
      },
      
      persuasion: {
        dc: 12,
        riskLevel: 'low',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "A Legion veteran tells you: 'We judge warriors by how they fight, not whether they win.'",
          "Commander Ignivar personally greets every potential recruit - he values directness.",
          "They despise the Gloomforged for selling weapons to 'dishonorable scum'."
        ],
        partialIntel: [
          "They care about honor above victory...",
          "Something about hating merchants who arm assassins."
        ],
        failureText: "Your approach wasn't direct enough. Emberbrand warriors prefer plain speech."
      },
      
      history: {
        dc: 10,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "The Emberbrand Legion brought the first forges to the Underdark arena, revolutionizing equipment.",
          "They've traditionally served as peacekeepers between rival factions.",
          "Their flame rituals date back to ancient efreeti warrior traditions."
        ],
        partialIntel: [
          "Old warrior traditions involving fire and honor...",
          "They brought forges to the arena, apparently."
        ],
        failureText: "Your knowledge of planar warrior traditions proves insufficient."
      },
      
      religion: {
        dc: 13,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "They venerate the elemental essence of fire - not as destruction, but as transformation and purity.",
          "Flame rituals cleanse cowardice and dishonor from the spirit.",
          "Combat itself is a form of worship - every honorable fight is a prayer."
        ],
        partialIntel: [
          "Fire is sacred to them, somehow purifying...",
          "Fighting honorably is part of their religion."
        ],
        failureText: "Their elemental faith is too different from surface religions for you to grasp."
      },
      
      insight: {
        dc: 11,
        riskLevel: 'low',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "They're predictable in the best way - they'll always fight head-on with full strength.",
          "Honor isn't just preference - it's identity. An insult to honor cuts deeper than any blade.",
          "Gift them weapons, battle trophies, or fire-themed items. Never poison or 'coward's tools'."
        ],
        partialIntel: [
          "What you see is what you get with these warriors.",
          "Honor means everything to them - truly everything."
        ],
        failureText: "Their emotions run hot and open. There's little to read between the lines."
      },
      
      arcana: {
        dc: 13,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "Their weapons are forged with elemental fire magic - the flames never truly go out.",
          "Legion members can call upon inner fire to resist cold and fear.",
          "They prize items imbued with fire magic, especially weapons."
        ],
        partialIntel: [
          "Fire magic infuses everything they make...",
          "Their inner fire grants them some kind of resistance."
        ],
        failureText: "Their magic is straightforward fire evocation - nothing hidden to discover."
      }
    },
    
    giftPreferences: {
      preferred: ['fire', 'weapon', 'sword', 'axe', 'trophy', 'flame', 'honorable', 'battle'],
      disliked: ['poison', 'assassin', 'backstab', 'shadow', 'stealth'],
      description: "Weapons, fire-themed items, battle trophies, honorable equipment"
    }
  },
  
  gloomforged: {
    preferredSkills: ['investigation', 'persuasion', 'insight'],
    
    skillChecks: {
      investigation: {
        dc: 11,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "The Gloomforged Syndicate controls most equipment trade in the arena district.",
          "Forge-Boss Dranvek came from nothing - built his empire through shrewd deals, not inheritance.",
          "They have supply agreements with every other faction, even rivals like Emberbrand."
        ],
        partialIntel: [
          "They're merchants first, sponsors second...",
          "Their leader is self-made, not noble-born."
        ],
        failureText: "The Syndicate's business dealings are surprisingly opaque."
      },
      
      persuasion: {
        dc: 12,
        riskLevel: 'low',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "A Syndicate trader admits: 'We don't care about honor or glory - just results and profit.'",
          "Dranvek respects efficiency above all. Waste nothing, gain everything.",
          "They'll negotiate anything - loyalty included, if the price is right."
        ],
        partialIntel: [
          "Money talks with these duergar...",
          "They're practical to a fault - no sentiment in business."
        ],
        failureText: "Your haggling skills need work. The Syndicate won't share secrets for free."
      },
      
      history: {
        dc: 13,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "The Syndicate emerged from duergar mining clans who saw more profit in the arena than in ore.",
          "They've survived three attempts by noble houses to eliminate them - through bribery, not battle.",
          "Their neutrality in faction wars made them indispensable suppliers."
        ],
        partialIntel: [
          "Miners turned merchants, apparently...",
          "They've survived through deals rather than fighting."
        ],
        failureText: "Syndicate history is more ledgers than legends - dull research."
      },
      
      insight: {
        dc: 12,
        riskLevel: 'medium',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "They truly have no ideology beyond profit - this makes them predictable in business, dangerous in betrayal.",
          "Dranvek values warriors who conserve resources. Wasteful fighters earn his contempt.",
          "Gift them gold, raw materials, or trade goods. They'll appraise everything - fairly."
        ],
        partialIntel: [
          "Everything has a price with them. Everything.",
          "They seem to value efficiency above flashy displays."
        ],
        failureText: "Their poker faces are impenetrable. Business is business."
      },
      
      arcana: {
        dc: 14,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "Duergar magic focuses on enlargement, invisibility, and practical enhancement.",
          "Their forged items are functional, not flashy - reliability over beauty.",
          "They prize magical items for resale value, not personal power."
        ],
        partialIntel: [
          "Practical magic, nothing showy...",
          "They seem more interested in selling magic than using it."
        ],
        failureText: "Their magic is utilitarian - nothing mystical to uncover."
      },
      
      perception: {
        dc: 11,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "You overhear: 'Emberbrand called us dishonorable again. Let them - we still sold them 200 swords.'",
          "Every Syndicate member carries a small ledger. They record everything.",
          "Their shop prices change daily based on supply - they're always calculating."
        ],
        partialIntel: [
          "They keep meticulous records of everything...",
          "Something about selling to rivals while being insulted by them."
        ],
        failureText: "Their conversations are all numbers and contracts - nothing personal."
      }
    },
    
    giftPreferences: {
      preferred: ['gold', 'coin', 'gem', 'ore', 'material', 'ingot', 'practical', 'trade'],
      disliked: ['worthless', 'sentimental', 'ceremonial'],
      description: "Gold, raw materials, gems, practical items, trade goods"
    }
  },
  
  deepbloom: {
    preferredSkills: ['nature', 'religion', 'arcana'],
    
    skillChecks: {
      nature: {
        dc: 11,
        riskLevel: 'low',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "The myconid network communicates through spore-based telepathy - they share a collective awareness.",
          "Deep Bloom cultivates unique fungi that can heal, poison, or alter perception.",
          "They see death not as ending but transformation - decay feeds new growth."
        ],
        partialIntel: [
          "They communicate through spores somehow...",
          "Fungi are sacred to them, both helpful and harmful kinds."
        ],
        failureText: "The mushroom-folk's ways are too alien for you to comprehend fully."
      },
      
      religion: {
        dc: 13,
        riskLevel: 'low',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "They worship the Great Cycle - birth, growth, decay, death, rebirth. All are sacred.",
          "The Sporemother is both spiritual leader and literal mother to many in the consortium.",
          "They view the arena as compost for the cycle - death feeds new life."
        ],
        partialIntel: [
          "Some kind of cycle worship...",
          "Death is just part of something larger to them."
        ],
        failureText: "Their beliefs are too foreign to surface religions for you to grasp."
      },
      
      arcana: {
        dc: 14,
        riskLevel: 'medium',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "Their spore magic can create hallucinations, healing, or deadly toxins.",
          "The mycelium network acts as a living magical conduit throughout the arena.",
          "They prize items connected to life, nature, and transformation magic."
        ],
        partialIntel: [
          "Spore magic... creates various effects...",
          "Something about a network throughout the arena."
        ],
        failureText: "Their biological magic operates on principles foreign to arcane study."
      },
      
      insight: {
        dc: 15,
        riskLevel: 'medium',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "They are patient beyond human understanding - centuries mean little to fungal minds.",
          "Violence saddens but doesn't anger them. Everything returns to the cycle eventually.",
          "Gift them plants, organic materials, or potions. They appreciate anything that grows or transforms."
        ],
        partialIntel: [
          "Incredibly patient beings... time moves differently for them.",
          "They accept violence as part of something larger."
        ],
        failureText: "Their alien thought patterns resist your attempts at understanding."
      },
      
      investigation: {
        dc: 14,
        riskLevel: 'medium',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "Deep Bloom has existed for millennia - older than most surface kingdoms.",
          "They trade healing spores for arena access - pragmatic despite their mysticism.",
          "Their rivalry with the Obsidian Choir stems from opposing views on death."
        ],
        partialIntel: [
          "Ancient organization, older than most civilizations...",
          "They have issues with the death cultists."
        ],
        failureText: "The fungal network obscures its secrets from outsiders."
      },
      
      perception: {
        dc: 13,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "Spores float constantly around their area - you feel a strange calm inhaling them.",
          "The mushroom-folk pause mid-conversation, then continue as if nothing happened - shared minds.",
          "Their movements are slow but deliberate, like plants turning toward light."
        ],
        partialIntel: [
          "Spores everywhere... strangely calming...",
          "They communicate somehow without speaking."
        ],
        failureText: "Their subtle movements and silent communication elude your observation."
      }
    },
    
    giftPreferences: {
      preferred: ['plant', 'potion', 'organic', 'seed', 'herb', 'nature', 'healing', 'growth'],
      disliked: ['necrotic', 'undead', 'fire', 'destruction', 'metal'],
      description: "Plants, potions, organic materials, seeds, herbs, nature items"
    }
  },
  
  obsidian: {
    preferredSkills: ['religion', 'arcana', 'history'],
    
    skillChecks: {
      religion: {
        dc: 12,
        riskLevel: 'medium',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "The Obsidian Choir believes death is the ultimate truth - everything ends, nothing cycles back.",
          "Every kill in the arena is a sacred verse in their eternal hymn to entropy.",
          "They seek to understand death, not fear it - and help others reach that understanding."
        ],
        partialIntel: [
          "Death cultists, but not in the evil villain way... philosophical?",
          "Killing is somehow religious to them."
        ],
        failureText: "Their morbid philosophy is too disturbing to examine closely."
      },
      
      arcana: {
        dc: 14,
        riskLevel: 'high',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -2,
        successIntel: [
          "Their necrotic magic doesn't raise undead - it communes with the essence of death itself.",
          "Cantor-Prime Arruvien has died and returned multiple times through dark rituals.",
          "They prize items touched by death - necrotic-enchanted weapons, preserved remains, soul vessels."
        ],
        partialIntel: [
          "Necrotic magic, but different from typical necromancy...",
          "Their leader has... complicated relationship with mortality."
        ],
        failureText: "Their death magic recoils from your probing. You feel briefly cold."
      },
      
      history: {
        dc: 13,
        riskLevel: 'medium',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "The Choir formed around an undead prophet who claimed to hear death's voice.",
          "They've preserved arena champions as honored undead advisors.",
          "Their rivalry with Deep Bloom is ancient - they see the cycle as a comforting lie."
        ],
        partialIntel: [
          "Founded by some kind of prophet of death...",
          "They really hate the mushroom people's philosophy."
        ],
        failureText: "Their history is buried in crypts you'd rather not explore."
      },
      
      insight: {
        dc: 15,
        riskLevel: 'high',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -2,
        successIntel: [
          "They're not evil - they genuinely believe they're helping souls accept the inevitable.",
          "Killing efficiently and cleanly earns their respect. Prolonging suffering does not.",
          "Gift them death-touched items, bones, necrotic weapons - symbols of mortality's embrace."
        ],
        partialIntel: [
          "They believe they're doing good, somehow...",
          "Clean kills matter to them. Suffering does not please them."
        ],
        failureText: "Gazing into their beliefs too long makes you question your own mortality."
      },
      
      perception: {
        dc: 14,
        riskLevel: 'medium',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "You notice: their members show no fear of death. They welcome it like an old friend.",
          "A Choir member touches a dying insect gently, murmuring what sounds like a blessing.",
          "Their robes bear tally marks - counting kills as a monk might count prayers."
        ],
        partialIntel: [
          "They count their kills like prayers...",
          "No fear of death whatsoever, even reverence."
        ],
        failureText: "Their death-touched presence makes observation uncomfortable."
      },
      
      persuasion: {
        dc: 15,
        riskLevel: 'high',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -2,
        successIntel: [
          "A Choir member speaks openly: 'We do not cause death. We celebrate what already exists.'",
          "They appreciate those who face mortality honestly, without denial or false hope.",
          "Flattery means nothing - they've already accepted the ultimate equalizer."
        ],
        partialIntel: [
          "They're surprisingly... honest about what they believe.",
          "Death as equalizer - they don't care about status."
        ],
        failureText: "Your words ring hollow to those who've looked beyond the grave."
      }
    },
    
    giftPreferences: {
      preferred: ['necrotic', 'bone', 'skull', 'death', 'grave', 'soul', 'undead', 'cold'],
      disliked: ['life', 'healing', 'radiant', 'growth', 'renewal'],
      description: "Necrotic items, bones, death-themed objects, cold weapons"
    }
  },
  
  crystal: {
    preferredSkills: ['arcana', 'insight', 'history'],
    
    skillChecks: {
      arcana: {
        dc: 14,
        riskLevel: 'medium',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "The Crystal Court practices psionic arts - mental magic that requires no spoken words or gestures.",
          "Their mind flayer origins are carefully hidden, but the psionic traditions remain.",
          "They prize gems, psionic focus items, and anything that enhances mental abilities."
        ],
        partialIntel: [
          "Psionic magic... mind powers...",
          "Something about their origins being hidden."
        ],
        failureText: "Their mental magic actively resists arcane analysis."
      },
      
      insight: {
        dc: 16,
        riskLevel: 'high',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -2,
        successIntel: [
          "They view physical combat as beneath them - necessary, but distasteful.",
          "Intellectual achievement impresses them far more than martial prowess.",
          "Gift them books, gems, or psionic items. Never crude weapons or practical tools."
        ],
        partialIntel: [
          "They look down on physical fighters...",
          "Intelligence matters more than strength to them."
        ],
        failureText: "Their surface thoughts are a deliberate mask. You see nothing beneath."
      },
      
      history: {
        dc: 15,
        riskLevel: 'medium',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "The Crystal Court claims descent from an ancient psionic civilization, not illithids.",
          "They've manipulated arena politics for centuries through subtle mental influence.",
          "Their rivalry with the Veins of Stone represents mind versus matter."
        ],
        partialIntel: [
          "Ancient civilization, they claim... psionic origins...",
          "They've been pulling strings for a very long time."
        ],
        failureText: "Their history is carefully curated - finding truth is difficult."
      },
      
      investigation: {
        dc: 16,
        riskLevel: 'high',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -2,
        successIntel: [
          "The Court maintains a network of 'influenced' informants throughout the arena.",
          "Arch-Crystallier Thaelynn can read surface thoughts passively - guard yours carefully.",
          "They record and catalog every tactical innovation in the arena for study."
        ],
        partialIntel: [
          "They have informants everywhere...",
          "The leader can read minds somehow."
        ],
        failureText: "Your investigation reveals nothing. Or perhaps reveals you to them."
      },
      
      perception: {
        dc: 15,
        riskLevel: 'medium',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -1,
        successIntel: [
          "Court members communicate without speaking - slight nods, long pauses, then agreement.",
          "Crystals embedded in their jewelry pulse faintly with psionic energy.",
          "They watch fighters analytically, like scientists observing specimens."
        ],
        partialIntel: [
          "Silent communication... telepathy, probably.",
          "They study fighters like researchers."
        ],
        failureText: "Their activities seem deliberately unremarkable. Too unremarkable."
      },
      
      persuasion: {
        dc: 17,
        riskLevel: 'high',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: -2,
        successIntel: [
          "A Court servant admits: 'The Arch-Crystallier respects only those who think strategically.'",
          "They find emotional appeals tiresome but logical arguments intriguing.",
          "Winning through superior tactics impresses them more than raw power."
        ],
        partialIntel: [
          "Logic over emotion with these ones...",
          "Strategy matters more than strength."
        ],
        failureText: "Your words slide off their mental shields like water off crystal."
      }
    },
    
    giftPreferences: {
      preferred: ['crystal', 'gem', 'psionic', 'book', 'knowledge', 'mind', 'intellect', 'rare'],
      disliked: ['crude', 'brutal', 'simple', 'common', 'loud'],
      description: "Gems, crystals, psionic items, rare books, intellectual treasures"
    }
  },
  
  veins: {
    preferredSkills: ['nature', 'history', 'insight'],
    
    skillChecks: {
      nature: {
        dc: 11,
        riskLevel: 'low',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "The Veins of Stone commune with elemental earth - they sense vibrations through solid rock.",
          "Stone giants live for millennia. Their patience is literally geological.",
          "They value minerals, ores, and anything drawn from deep earth."
        ],
        partialIntel: [
          "They sense things through stone somehow...",
          "Very, very patient beings. Ancient."
        ],
        failureText: "The ways of stone giants remain as inscrutable as mountains."
      },
      
      history: {
        dc: 12,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "The Veins of Stone predates the arena itself - they watched it be carved from living rock.",
          "Boulder-Sage Haruum is over 3,000 years old and remembers every champion he's ever sponsored.",
          "Their rivalry with the Crystal Court represents the eternal conflict between body and mind."
        ],
        partialIntel: [
          "Older than the arena itself...",
          "Their leader remembers thousands of years of history."
        ],
        failureText: "Their history spans epochs. Where to even begin?"
      },
      
      insight: {
        dc: 13,
        riskLevel: 'low',
        successStanding: { min: 2, max: 3 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "They respect endurance above all - the ability to stand firm when others break.",
          "Quick decisions and flashy moves mean nothing to beings who think in centuries.",
          "Gift them stones, minerals, or items of endurance. Beauty means nothing; permanence means everything."
        ],
        partialIntel: [
          "Patience and endurance matter most...",
          "They care about things that last."
        ],
        failureText: "Understanding stone giant mindset requires patience you may lack."
      },
      
      religion: {
        dc: 14,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "They venerate the Dao - earth genies who embody elemental stone's eternal nature.",
          "Meditation involves literally becoming still as stone for days.",
          "The arena floor itself is sacred - warriors who fall become part of the earth."
        ],
        partialIntel: [
          "Earth genie worship...",
          "Very meditative, very still practices."
        ],
        failureText: "Their spiritual practices require patience you cannot muster."
      },
      
      arcana: {
        dc: 13,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "Their earth magic emphasizes protection, endurance, and immovability.",
          "Stone giant runes strengthen armor and weapons against breaking.",
          "They prize items of permanence - enchantments that never fade."
        ],
        partialIntel: [
          "Protective earth magic...",
          "They like things that last forever."
        ],
        failureText: "Their magic is slow and subtle - hard to detect at all."
      },
      
      perception: {
        dc: 12,
        riskLevel: 'low',
        successStanding: { min: 1, max: 2 },
        failureStanding: { min: 0, max: 0 },
        critFailStanding: 0,
        successIntel: [
          "You notice: they barely move, yet miss nothing. Eyes like ancient caverns.",
          "A stone giant watches a fight without blinking for the entire duration.",
          "They tap rhythms on stone - communicating through vibrations rather than words."
        ],
        partialIntel: [
          "Incredibly still, but aware of everything...",
          "Some kind of vibration-based communication."
        ],
        failureText: "They're so still, there's almost nothing to observe."
      }
    },
    
    giftPreferences: {
      preferred: ['stone', 'mineral', 'ore', 'gem', 'earth', 'shield', 'armor', 'endurance'],
      disliked: ['fire', 'acid', 'quick', 'fragile', 'temporary'],
      description: "Stones, minerals, ores, earth-themed items, protective gear"
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get available skill checks for a faction
 */
export const getAvailableSkillChecks = (factionId) => {
  const intel = FACTION_INTEL[factionId];
  if (!intel) return [];
  
  return Object.entries(intel.skillChecks).map(([skillId, data]) => ({
    skillId,
    skill: INQUIRY_SKILLS[skillId],
    dc: data.dc,
    riskLevel: data.riskLevel,
    isPreferred: intel.preferredSkills.includes(skillId)
  }));
};

/**
 * Get a random intel piece from a list
 */
export const getRandomIntel = (intelArray) => {
  if (!intelArray || intelArray.length === 0) return null;
  return intelArray[Math.floor(Math.random() * intelArray.length)];
};

/**
 * Perform a skill check for faction inquiry
 * Returns the result object with standing change and intel
 */
export const performFactionInquiry = (factionId, skillId, rollTotal, characterId) => {
  const intel = FACTION_INTEL[factionId];
  if (!intel || !intel.skillChecks[skillId]) {
    return { success: false, error: 'Invalid faction or skill' };
  }
  
  const checkData = intel.skillChecks[skillId];
  const dc = checkData.dc;
  const isCritFail = rollTotal <= 5; // Natural 1 or very low roll
  const isCritSuccess = rollTotal >= dc + 10; // Beat DC by 10+
  
  if (isCritFail) {
    return {
      success: false,
      critical: true,
      standingChange: checkData.critFailStanding,
      intel: null,
      message: checkData.failureText,
      rollTotal,
      dc
    };
  }
  
  if (rollTotal >= dc) {
    const standing = isCritSuccess 
      ? checkData.successStanding.max 
      : Math.floor(Math.random() * (checkData.successStanding.max - checkData.successStanding.min + 1)) + checkData.successStanding.min;
    
    return {
      success: true,
      critical: isCritSuccess,
      standingChange: standing,
      intel: getRandomIntel(checkData.successIntel),
      message: isCritSuccess ? 'Critical success!' : 'Success!',
      rollTotal,
      dc
    };
  }
  
  // Regular failure
  return {
    success: false,
    critical: false,
    standingChange: Math.floor(Math.random() * (checkData.failureStanding.max - checkData.failureStanding.min + 1)) + checkData.failureStanding.min,
    intel: Math.random() > 0.7 ? getRandomIntel(checkData.partialIntel) : null,
    message: checkData.failureText,
    rollTotal,
    dc
  };
};

/**
 * Get faction gift preferences
 */
export const getFactionGiftPreferences = (factionId) => {
  const intel = FACTION_INTEL[factionId];
  return intel?.giftPreferences || null;
};

/**
 * Check if an item matches faction preferences
 */
export const doesItemMatchFactionPreference = (item, factionId) => {
  const prefs = getFactionGiftPreferences(factionId);
  if (!prefs) return { matches: false, bonus: 0 };
  
  const itemName = (item.name || '').toLowerCase();
  const itemType = (item.type || '').toLowerCase();
  const itemTags = (item.tags || []).map(t => t.toLowerCase());
  
  // Check preferred keywords
  const matchesPreferred = prefs.preferred.some(keyword => 
    itemName.includes(keyword) || 
    itemType.includes(keyword) ||
    itemTags.some(tag => tag.includes(keyword))
  );
  
  // Check disliked keywords
  const matchesDisliked = prefs.disliked.some(keyword =>
    itemName.includes(keyword) ||
    itemType.includes(keyword) ||
    itemTags.some(tag => tag.includes(keyword))
  );
  
  if (matchesDisliked) {
    return { matches: false, bonus: -0.5, reason: 'This item would offend the faction' };
  }
  
  if (matchesPreferred) {
    return { matches: true, bonus: 0.5, reason: 'This item matches faction interests' };
  }
  
  return { matches: false, bonus: 0, reason: 'Neutral gift' };
};

export default {
  INQUIRY_SKILLS,
  FACTION_INTEL,
  getAvailableSkillChecks,
  getRandomIntel,
  performFactionInquiry,
  getFactionGiftPreferences,
  doesItemMatchFactionPreference
};
