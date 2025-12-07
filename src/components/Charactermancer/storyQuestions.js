/**
 * storyQuestions.js
 *
 * Defines the questions, choices, and weighting logic for the
 * "Choose Your Own Story" character creation mode.
 */

export const STORY_QUESTIONS = [
  {
    id: 1,
    text: "You find yourself at a crossroads in your life. What event has pushed you to leave your home and seek adventure?",
    choices: [
      {
        text: "A divine calling or prophecy.",
        weights: {
          class: { Cleric: 3, Paladin: 3, Warlock: 1 },
          race: { Aasimar: 3, Human: 1 },
          background: { Acolyte: 3, Hermit: 2 }
        }
      },
      {
        text: "A desire for wealth and fortune.",
        weights: {
          class: { Rogue: 3, Bard: 2, Warlock: 1 },
          race: { Human: 2, Tiefling: 1, Dwarf: 1 },
          background: { Merchant: 3, Charlatan: 2, Criminal: 1 }
        }
      },
      {
        text: "The destruction of my home or a need for vengeance.",
        weights: {
          class: { Barbarian: 3, Ranger: 2, Paladin: 1, Fighter: 1 },
          race: { Orc: 2, Tiefling: 2, Dragonborn: 1 },
          background: { Soldier: 2, Wayfarer: 1 }
        }
      },
      {
        text: "A thirst for forbidden knowledge.",
        weights: {
          class: { Wizard: 3, Warlock: 3, Sorcerer: 1 },
          race: { Gnome: 2, Elf: 1, Tiefling: 1 },
          background: { Sage: 3, Scribe: 2, Hermit: 1 }
        }
      },
      {
        text: "I was exiled or am running from my past.",
        weights: {
          class: { Rogue: 2, Monk: 2, Ranger: 1, Warlock: 1 },
          race: { Tiefling: 2, Elf: 1, Orc: 1 },
          background: { Criminal: 2, Wayfarer: 2, Hermit: 1 }
        }
      },
      {
        text: "I seek to test my strength against the world.",
        weights: {
          class: { Fighter: 3, Monk: 2, Barbarian: 2 },
          race: { Goliath: 3, Dragonborn: 2, Orc: 2, Human: 1 },
          background: { Soldier: 2, Entertainer: 1 }
        }
      }
    ]
  },
  {
    id: 2,
    text: "A heated argument breaks out in a tavern you are visiting. How do you intervene?",
    choices: [
      {
        text: "I step in to mediate and calm everyone down.",
        weights: {
          class: { Paladin: 3, Cleric: 2, Bard: 2 },
          race: { Halfling: 2, Aasimar: 2, Human: 1 },
          background: { Noble: 2, Acolyte: 1, Merchant: 1 }
        }
      },
      {
        text: "I watch from the shadows, waiting to see if opportunity strikes.",
        weights: {
          class: { Rogue: 3, Ranger: 1, Warlock: 1 },
          race: { Tiefling: 2, Elf: 1 },
          background: { Criminal: 2, Charlatan: 2, Wayfarer: 1 }
        }
      },
      {
        text: "I join the fray! A good brawl is good for the soul.",
        weights: {
          class: { Barbarian: 3, Fighter: 2, Monk: 1 },
          race: { Orc: 2, Dwarf: 2, Goliath: 2 },
          background: { Soldier: 2, Sailor: 2 }
        }
      },
      {
        text: "I use a subtle spell to diffuse the situation.",
        weights: {
          class: { Sorcerer: 3, Wizard: 2, Bard: 2, Warlock: 1 },
          race: { Gnome: 2, Elf: 2, Tiefling: 1 },
          background: { Sage: 1, Entertainer: 1 }
        }
      }
    ]
  },
  {
    id: 3,
    text: "You are traveling through a dense, ancient forest. What catches your attention?",
    choices: [
      {
        text: "The plants and animals; I feel a kinship with nature.",
        weights: {
          class: { Druid: 3, Ranger: 3, Barbarian: 1 },
          race: { Elf: 2, Gnome: 1, Goliath: 1 },
          background: { Guide: 3, Farmer: 2, Hermit: 1 }
        }
      },
      {
        text: "The ancient ruins hidden beneath the vines.",
        weights: {
          class: { Wizard: 2, Bard: 2, Warlock: 1 },
          race: { Elf: 2, Dwarf: 2, Gnome: 1 },
          background: { Sage: 2, Scribe: 2, Acolyte: 1 }
        }
      },
      {
        text: "The tracks of a dangerous beast; I must hunt it.",
        weights: {
          class: { Ranger: 3, Fighter: 1, Paladin: 1 },
          race: { Human: 1, Orc: 1, Dragonborn: 1 },
          background: { Guide: 2, Soldier: 1 }
        }
      },
      {
        text: "I am uncomfortable; I prefer the city or civilization.",
        weights: {
          class: { Rogue: 2, Bard: 2, Artificer: 1 },
          race: { Halfling: 2, Human: 2, Gnome: 1 },
          background: { Noble: 2, Merchant: 2, Artisan: 2, Charlatan: 1 }
        }
      }
    ]
  },
  {
    id: 4,
    text: "You find a lost purse of gold with a sigil of a wealthy but corrupt merchant house. What do you do?",
    choices: [
      {
        text: "Return it. It's not mine, and stealing is wrong.",
        weights: {
          class: { Paladin: 3, Cleric: 2, Monk: 2 },
          race: { Dwarf: 2, Dragonborn: 1, Aasimar: 1 },
          background: { Soldier: 2, Guard: 3, Acolyte: 1 }
        }
      },
      {
        text: "Keep it. They won't miss it, and I need it more.",
        weights: {
          class: { Rogue: 3, Bard: 1, Warlock: 1 },
          race: { Tiefling: 2, Human: 1, Goblin: 1 },
          background: { Criminal: 3, Charlatan: 2, Wayfarer: 2 }
        }
      },
      {
        text: "Donate it to the poor or a local temple.",
        weights: {
          class: { Cleric: 3, Druid: 1, Monk: 1 },
          race: { Halfling: 2, Aasimar: 2, Elf: 1 },
          background: { Acolyte: 2, Folk_Hero: 2 }
        }
      },
      {
        text: "Use it to buy supplies for my journey.",
        weights: {
          class: { Fighter: 2, Ranger: 2, Barbarian: 1 },
          race: { Human: 2, Dwarf: 1, Orc: 1 },
          background: { Merchant: 1, Wayfarer: 1, Soldier: 1 }
        }
      }
    ]
  },
  {
    id: 5,
    text: "You encounter a glowing magical anomaly. How do you react?",
    choices: [
      {
        text: "I study it to understand its arcane properties.",
        weights: {
          class: { Wizard: 3, Artificer: 2, Bard: 1 },
          race: { Gnome: 2, Elf: 2, Human: 1 },
          background: { Sage: 3, Scribe: 3, Artisan: 1 }
        }
      },
      {
        text: "I attempt to channel or control its power.",
        weights: {
          class: { Sorcerer: 3, Warlock: 2, Druid: 1 },
          race: { Tiefling: 2, Dragonborn: 2, Aasimar: 1 },
          background: { Sage: 1, Hermit: 1 }
        }
      },
      {
        text: "I pray for guidance or protection.",
        weights: {
          class: { Cleric: 3, Paladin: 2, Warlock: 1 },
          race: { Aasimar: 2, Dwarf: 1, Halfling: 1 },
          background: { Acolyte: 3, Hermit: 1 }
        }
      },
      {
        text: "I keep my distance; magic is dangerous.",
        weights: {
          class: { Barbarian: 3, Fighter: 2, Rogue: 1 },
          race: { Orc: 2, Dwarf: 2, Goliath: 1, Human: 1 },
          background: { Soldier: 1, Guard: 1, Farmer: 2 }
        }
      }
    ]
  },
  {
    id: 6,
    text: "Who were you before you became an adventurer?",
    choices: [
      {
        text: "I was a simple laborer or worked the land.",
        weights: {
          class: { Fighter: 2, Barbarian: 2, Ranger: 1 },
          race: { Human: 2, Halfling: 2, Orc: 1 },
          background: { Farmer: 3, Artisan: 1 }
        }
      },
      {
        text: "I lived on the streets, scraping by.",
        weights: {
          class: { Rogue: 3, Monk: 2, Warlock: 1 },
          race: { Tiefling: 2, Gnome: 1, Human: 1 },
          background: { Criminal: 2, Wayfarer: 3, Charlatan: 1 }
        }
      },
      {
        text: "I was part of an organized hierarchy (military, church, guild).",
        weights: {
          class: { Paladin: 2, Cleric: 2, Soldier: 2, Fighter: 1 },
          race: { Dragonborn: 2, Dwarf: 2, Human: 1 },
          background: { Soldier: 3, Guard: 3, Acolyte: 2, Artisan: 1 }
        }
      },
      {
        text: "I was a student or an apprentice.",
        weights: {
          class: { Wizard: 3, Artificer: 2, Bard: 1 },
          race: { Elf: 2, Gnome: 2, Human: 1 },
          background: { Sage: 2, Scribe: 3, Artisan: 2 }
        }
      },
      {
        text: "I lived among the nobility or high society.",
        weights: {
          class: { Bard: 2, Sorcerer: 2, Paladin: 1 },
          race: { Elf: 2, Human: 1, Tiefling: 1 },
          background: { Noble: 3, Merchant: 1 }
        }
      }
    ]
  },
  {
    id: 7,
    text: "Enemies are attacking! What is your instinct?",
    choices: [
      {
        text: "Charge the biggest one and hit it hard!",
        weights: {
          class: { Barbarian: 3, Fighter: 2, Paladin: 2 },
          race: { Orc: 2, Goliath: 3, Dragonborn: 2, Dwarf: 1 },
          background: { Soldier: 2, Guard: 1 }
        }
      },
      {
        text: "Blast them with fire and energy from afar.",
        weights: {
          class: { Wizard: 2, Sorcerer: 3, Warlock: 2 },
          race: { Tiefling: 2, Dragonborn: 1, Elf: 1 },
          background: { Sage: 1 }
        }
      },
      {
        text: "Use the terrain to hide and strike at their weak points.",
        weights: {
          class: { Rogue: 3, Ranger: 2, Monk: 2 },
          race: { Halfling: 2, Elf: 1, Gnome: 1 },
          background: { Criminal: 1, Guide: 1, Wayfarer: 1 }
        }
      },
      {
        text: "Protect my allies and ensure they stay in the fight.",
        weights: {
          class: { Cleric: 3, Bard: 2, Paladin: 2 },
          race: { Dwarf: 1, Aasimar: 2, Halfling: 1 },
          background: { Acolyte: 1, Soldier: 1 }
        }
      }
    ]
  },
  {
    id: 8,
    text: "What do you hope to achieve by the end of your days?",
    choices: [
      {
        text: "To be remembered in song and story as a hero.",
        weights: {
          class: { Bard: 3, Fighter: 2, Paladin: 2 },
          race: { Human: 2, Dragonborn: 2 },
          background: { Entertainer: 2, Soldier: 1, Noble: 1 }
        }
      },
      {
        text: "To amass power and knowledge beyond comprehension.",
        weights: {
          class: { Wizard: 3, Warlock: 3, Sorcerer: 2 },
          race: { Tiefling: 1, Elf: 2, Gnome: 1 },
          background: { Sage: 2, Scribe: 1, Acolyte: 1 }
        }
      },
      {
        text: "To bring peace and order to the world.",
        weights: {
          class: { Cleric: 2, Paladin: 3, Monk: 2 },
          race: { Aasimar: 2, Dwarf: 2, Dragonborn: 1 },
          background: { Guard: 2, Soldier: 1, Acolyte: 1 }
        }
      },
      {
        text: "To live freely and see all the wonders of the world.",
        weights: {
          class: { Ranger: 2, Rogue: 1, Druid: 2, Bard: 1 },
          race: { Halfling: 2, Gnome: 1, Elf: 1 },
          background: { Wayfarer: 3, Guide: 2, Sailor: 3, Entertainer: 1 }
        }
      }
    ]
  }
];
