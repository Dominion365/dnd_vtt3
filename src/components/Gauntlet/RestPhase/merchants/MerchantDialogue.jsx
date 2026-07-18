/**
 * MerchantDialogue.jsx
 * Dialogue tree system for Gauntlet merchant NPCs
 * Shows landscape image with branching dialogue options
 */

import React, { useState, useCallback, useRef } from 'react';
import { useDragScroll } from '../../../../hooks/useDragScroll';
import './MerchantDialogue.css';

// ═══════════════════════════════════════════════════════════════════════════════
// MERCHANT IMAGE PATHS
// ═══════════════════════════════════════════════════════════════════════════════

const MERCHANT_IMAGES = {
  zyraxis: {
    flavor: '/assets/campaign/gauntlet/story/webp/merchants_flavor/merchant_zyraxis_flavor1.webp',
    token: '/assets/campaign/gauntlet/story/webp/merchants_tokens/merchant_zyraxis_token.webp'
  },
  velindra: {
    flavor: '/assets/campaign/gauntlet/story/webp/merchants_flavor/merchant_velindra_flavor1.webp',
    token: '/assets/campaign/gauntlet/story/webp/merchants_tokens/merchant_velindra_token.webp'
  },
  brom: {
    flavor: '/assets/campaign/gauntlet/story/webp/merchants_flavor/merchant_brom_flavor1.webp',
    token: '/assets/campaign/gauntlet/story/webp/merchants_tokens/merchant_brom_token.webp'
  },
  thalor: {
    flavor: '/assets/campaign/gauntlet/story/webp/merchants_flavor/merchant_thalor_flavor1.webp',
    token: '/assets/campaign/gauntlet/story/webp/merchants_tokens/merchant_thalor_token.webp'
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// DIALOGUE TREES
// ═══════════════════════════════════════════════════════════════════════════════

const DIALOGUE_TREES = {
  zyraxis: {
    id: 'zyraxis',
    name: 'Zyraxis the Brewer',
    greeting: {
      id: 'greeting',
      text: "Ah, another gladiator seeking an edge. *He examines you with his good eye* Every victory can be found at the bottom of a vial... if you know what you're looking for.",
      options: [
        { text: "What do you recommend for my next fight?", next: 'recommend' },
        { text: "Tell me about yourself.", next: 'about' },
        { text: "What do you think of the other merchants?", next: 'rivals' },
        { text: "I'd like to browse your wares.", next: 'shop', action: 'close' }
      ]
    },
    recommend: {
      id: 'recommend',
      text: "*He traces a stained finger along a row of vials* It depends on your approach. For the bold, I have fire and acid to break enemy lines. For the subtle, poisons that work while you watch. And for the cautious... potions to keep you breathing another round.",
      options: [
        { text: "I prefer a subtle approach.", next: 'subtle' },
        { text: "I fight head-on.", next: 'direct' },
        { text: "What about healing potions?", next: 'healing' },
        { text: "Let me think about it.", next: 'greeting' }
      ]
    },
    subtle: {
      id: 'subtle',
      text: "*A thin smile crosses his scarred face* A customer after my own heart. The Drow Poison is my finest work—a single scratch and your opponent dreams while you deliver the finishing blow. There's an art to applying it, of course. I could... educate you.",
      options: [
        { text: "I'd appreciate any tips.", next: 'poison_tips' },
        { text: "Let me see what you have.", next: 'shop', action: 'close' }
      ]
    },
    direct: {
      id: 'direct',
      text: "*He gestures dismissively* Blunt force. Effective, I suppose. Alchemist's Fire will serve you—it clings and burns, demoralizing enemies. Or perhaps a Potion of Growth to give you the reach advantage. Just don't expect elegance from such methods.",
      options: [
        { text: "Elegance doesn't win fights.", next: 'elegance_debate' },
        { text: "Show me the fire.", next: 'shop', action: 'close' }
      ]
    },
    elegance_debate: {
      id: 'elegance_debate',
      text: "*His clouded eye seems to gleam* Elegance wins empires, gladiator. House Zauvirr didn't rise to prominence through clumsy brawling. But you fight for the crowd, not for dynasty. Perhaps that's wisdom in its own way.",
      options: [
        { text: "House Zauvirr?", next: 'zauvirr' },
        { text: "Let's get back to business.", next: 'shop', action: 'close' }
      ]
    },
    healing: {
      id: 'healing',
      text: "*He pulls out a series of red vials, each progressively larger* The basics will close wounds. Greater Healing for when basics won't suffice. Superior Healing when you've angered something you shouldn't have. I never enter a fight without at least two.",
      options: [
        { text: "You fight?", next: 'past_fighter' },
        { text: "I'll take several.", next: 'shop', action: 'close' }
      ]
    },
    past_fighter: {
      id: 'past_fighter',
      text: "*He touches his scarred eye* I fought for House Zauvirr once, before I found my true calling. Alchemy saved my life more times than any blade. Now I ensure others have the same advantage I did. For a price, of course.",
      options: [
        { text: "Tell me more about your past.", next: 'about' },
        { text: "Let's see those potions.", next: 'shop', action: 'close' }
      ]
    },
    poison_tips: {
      id: 'poison_tips',
      text: "*He leans closer, voice dropping* Apply poison to the blade's first third—that's where it will make contact. Coat, don't drench. And never, *never* touch the blade after. I've seen assassins die to their own carelessness.",
      options: [
        { text: "Thank you for the wisdom.", next: 'greeting' },
        { text: "Show me your poisons.", next: 'shop', action: 'close' }
      ]
    },
    about: {
      id: 'about',
      text: "I am a servant of House Zauvirr—or was. Now I serve alchemy itself. *He gestures at his stained hands* These marks tell my story. Every color is a formula mastered, a poison perfected. My work speaks louder than any noble title.",
      options: [
        { text: "Why did you leave House Zauvirr?", next: 'zauvirr' },
        { text: "What makes your work special?", next: 'craft' },
        { text: "Let's talk business.", next: 'greeting' }
      ]
    },
    zauvirr: {
      id: 'zauvirr',
      text: "*His expression hardens briefly* I didn't leave. I was... repositioned. House Zauvirr values practical outcomes. My talents serve them better here, in the arena's underbelly, than they would in their laboratories. I still send them a percentage.",
      options: [
        { text: "That sounds complicated.", next: 'politics' },
        { text: "Back to business.", next: 'greeting' }
      ]
    },
    craft: {
      id: 'craft',
      text: "*Pride enters his voice* Anyone can brew a healing potion. It takes an artist to create potions that enhance without addiction, poisons that kill without suffering—or with exactly the right amount. I understand the body's secrets.",
      options: [
        { text: "That's... unsettling.", next: 'unsettling' },
        { text: "Impressive. Let me see your stock.", next: 'shop', action: 'close' }
      ]
    },
    unsettling: {
      id: 'unsettling',
      text: "*He shrugs* The arena is unsettling. I merely provide tools for survival. Would you rather face a monster unprepared? At least my potions give you a fighting chance. What your opponents face... that's your choice.",
      options: [
        { text: "Fair point.", next: 'greeting' },
        { text: "Let's see what you have.", next: 'shop', action: 'close' }
      ]
    },
    politics: {
      id: 'politics',
      text: "Politics always are. But House Zauvirr understands something the others don't—power comes from results, not bloodlines. That's why they tolerate a scarred alchemist like me while House Xil'raen clings to their precious enchantments.",
      options: [
        { text: "What do you think of Velindra?", next: 'rivals' },
        { text: "Enough politics. Let's trade.", next: 'greeting' }
      ]
    },
    rivals: {
      id: 'rivals',
      text: "*His lip curls* Velindra Shadowweave? Theatrics layered over fragile enchantments. Her pretty baubles shatter when real violence comes. Brom's honest, at least—steel and sweat. But the new one, Thalor... *he pauses* Something's wrong about him. Watch yourself.",
      options: [
        { text: "What's wrong with Thalor?", next: 'thalor_warning' },
        { text: "Tell me more about Velindra.", next: 'velindra_rivalry' },
        { text: "Back to alchemy.", next: 'greeting' }
      ]
    },
    velindra_rivalry: {
      id: 'velindra_rivalry',
      text: "She calls my work 'chemical cowardice.' *He laughs coldly* As if enchanting a sword to do your killing is somehow nobler. Her magic fades. My poisons endure. We'll see whose customers survive longer.",
      options: [
        { text: "Sounds like history there.", next: 'history' },
        { text: "Let's focus on business.", next: 'greeting' }
      ]
    },
    history: {
      id: 'history',
      text: "History? Perhaps. We've both served our Houses a long time. Crossed paths. Crossed blades, once. *He touches his clouded eye* She didn't do this, but she was there when it happened. Some debts don't have prices.",
      options: [
        { text: "I understand.", next: 'greeting' },
        { text: "Let me see your wares.", next: 'shop', action: 'close' }
      ]
    },
    thalor_warning: {
      id: 'thalor_warning',
      text: "*He glances around, voice dropping* His questions... they're too precise. He remembers things he shouldn't. And have you noticed his movements? Too smooth. Too deliberate. The Crystal Court sent him, but I wonder what *else* sent him with them.",
      options: [
        { text: "I'll keep that in mind.", next: 'greeting' },
        { text: "Paranoia doesn't suit you.", next: 'paranoid_response' }
      ]
    },
    paranoid_response: {
      id: 'paranoid_response',
      text: "*He meets your eyes steadily* In the Underdark, paranoia is survival. But suit yourself. Just don't drink anything he offers you. Now, shall we discuss more tangible concerns?",
      options: [
        { text: "Fine. Show me your potions.", next: 'shop', action: 'close' }
      ]
    }
  },

  velindra: {
    id: 'velindra',
    name: 'Velindra Shadowweave',
    greeting: {
      id: 'greeting',
      text: "*She regards you with faintly glowing eyes* Power has a price. Are you here to pay it, or merely to browse what you cannot afford?",
      options: [
        { text: "I can afford more than you think.", next: 'wealth' },
        { text: "What do you recommend for the arena?", next: 'recommend' },
        { text: "Tell me about your enchantments.", next: 'craft' },
        { text: "I'd like to see your inventory.", next: 'shop', action: 'close' }
      ]
    },
    wealth: {
      id: 'wealth',
      text: "*A thin smile crosses her obsidian features* Confidence. Refreshing, if misplaced. The arena pays well for survivors. Let us see if you become one of them... with my assistance, perhaps.",
      options: [
        { text: "What would help me survive?", next: 'recommend' },
        { text: "Show me your best items.", next: 'shop', action: 'close' }
      ]
    },
    recommend: {
      id: 'recommend',
      text: "*She gestures gracefully* Scrolls for immediate power. Enchanted weapons for sustained dominance. Wondrous items for those who think beyond the next fight. What is your ambition—survival or glory?",
      options: [
        { text: "Survival first.", next: 'survival' },
        { text: "I want glory.", next: 'glory' },
        { text: "Both, obviously.", next: 'both' }
      ]
    },
    survival: {
      id: 'survival',
      text: "Practical. A Ring of Protection will deflect blows that would otherwise end you. A Cloak of Protection compounds the advantage. And scrolls of Shield for when even that isn't enough. Survival is... achievable.",
      options: [
        { text: "What about offensive options?", next: 'glory' },
        { text: "Let me see these items.", next: 'shop', action: 'close' }
      ]
    },
    glory: {
      id: 'glory',
      text: "*Her eyes flare brighter* Glory. Now we speak of power. A Flame Tongue blade will mark you as worthy of attention. Scrolls of Fireball for dramatic effect. The crowd craves spectacle—give them fire.",
      options: [
        { text: "Fire sounds perfect.", next: 'shop', action: 'close' },
        { text: "What about subtlety?", next: 'subtlety' }
      ]
    },
    both: {
      id: 'both',
      text: "*She laughs, a sound like silver bells* Ambition without wisdom. I approve. You'll need protection first—dead gladiators win no glory. Then, once survival is assured, we can discuss how to make your victories... memorable.",
      options: [
        { text: "A practical approach.", next: 'survival' },
        { text: "Show me everything.", next: 'shop', action: 'close' }
      ]
    },
    subtlety: {
      id: 'subtlety',
      text: "Subtlety is Zyraxis's domain, and he's welcome to it. *Disdain drips from her words* My enchantments are not for skulking. They are for those who face their enemies directly and emerge victorious. If you want poison, seek the alchemist.",
      options: [
        { text: "You don't like Zyraxis?", next: 'rivalry' },
        { text: "Direct power it is.", next: 'shop', action: 'close' }
      ]
    },
    craft: {
      id: 'craft',
      text: "*She lifts her hand, arcane symbols dancing between her fingers* I weave magic into steel and cloth. Every item I sell carries a fragment of the Weave itself. House Xil'raen's techniques, refined over centuries. What I offer is not mere equipment—it is art.",
      options: [
        { text: "Tell me about House Xil'raen.", next: 'house' },
        { text: "That jewelry you're wearing...", next: 'jewelry' },
        { text: "Let me see your art.", next: 'shop', action: 'close' }
      ]
    },
    house: {
      id: 'house',
      text: "House Xil'raen understands that power should be refined, not improvised. We don't scrabble in the dirt mixing chemicals like some. *Her gaze sharpens* We command the fundamental forces of reality. There is a difference.",
      options: [
        { text: "You mean unlike Zyraxis?", next: 'rivalry' },
        { text: "Impressive heritage.", next: 'heritage' }
      ]
    },
    heritage: {
      id: 'heritage',
      text: "Heritage is everything in the Underdark. It determines what magics you may learn, what secrets are shared with you. I was born to enchantment. The Weave recognizes me as surely as it recognizes any priestess of Lolth.",
      options: [
        { text: "Do you worship Lolth?", next: 'lolth' },
        { text: "Let's talk business.", next: 'greeting' }
      ]
    },
    lolth: {
      id: 'lolth',
      text: "*Her expression becomes unreadable* I respect her power. All drow do, whether they admit it or not. But the Spider Queen cares little for commerce. Here, in the arena, other powers hold sway. I serve them as needed.",
      options: [
        { text: "A pragmatic approach.", next: 'greeting' },
        { text: "Show me your wares.", next: 'shop', action: 'close' }
      ]
    },
    jewelry: {
      id: 'jewelry',
      text: "*She touches the amulet at her throat protectively* These are not for sale. They never will be. Some enchantments are too powerful for the arena. Or too personal. Do not ask again.",
      options: [
        { text: "My apologies.", next: 'greeting' },
        { text: "Everything has a price.", next: 'price_challenge' }
      ]
    },
    price_challenge: {
      id: 'price_challenge',
      text: "*Her eyes flare dangerously* Does it? Would you sell your sword arm? Your memories? Some things define us. These define me. If you wish to continue our business relationship, you will respect that.",
      options: [
        { text: "I understand.", next: 'greeting' },
        { text: "Let's focus on what is for sale.", next: 'shop', action: 'close' }
      ]
    },
    rivalry: {
      id: 'rivalry',
      text: "*Cold amusement enters her voice* Zyraxis and his... chemical cowardice. Poison is the weapon of those who cannot face their enemies. My enchantments require courage to wield. We are not the same.",
      options: [
        { text: "He spoke of you too.", next: 'zyraxis_spoke' },
        { text: "What about the other merchants?", next: 'others' }
      ]
    },
    zyraxis_spoke: {
      id: 'zyraxis_spoke',
      text: "*She waves dismissively* I'm sure he did. The scarred fool has never forgiven me for... well. Ancient history. His eye troubles him, and he needs someone to blame. I merely happened to be present when fate caught up with him.",
      options: [
        { text: "What happened?", next: 'incident' },
        { text: "None of my concern.", next: 'greeting' }
      ]
    },
    incident: {
      id: 'incident',
      text: "*She examines her nails* A duel. Not between us—between our houses. I was there as an observer. He... miscalculated a potion's stability during the fight. The explosion cost him his eye and nearly his life. He survived because of my quick healing. Ungrateful wretch still blames me.",
      options: [
        { text: "Complicated history.", next: 'greeting' },
        { text: "Let's focus on the present.", next: 'shop', action: 'close' }
      ]
    },
    others: {
      id: 'others',
      text: "Brom is... acceptable. Honest, for a duergar. He doesn't pretend to be more than a blacksmith. As for Thalor... *she pauses* His knowledge is extensive, but something about him is wrong. His questions probe too deep. Be careful what you reveal to him.",
      options: [
        { text: "You think he's dangerous?", next: 'thalor_warning' },
        { text: "Back to your enchantments.", next: 'craft' }
      ]
    },
    thalor_warning: {
      id: 'thalor_warning',
      text: "*She lowers her voice* The Crystal Court claims him, but even they seem... uncertain of him. His eyes don't track correctly. Haven't you noticed? When you look away, they linger too long. Whatever he is, he's not entirely what he appears.",
      options: [
        { text: "I'll be careful.", next: 'greeting' },
        { text: "Thanks for the warning.", next: 'shop', action: 'close' }
      ]
    }
  },

  brom: {
    id: 'brom',
    name: 'Brom Ironhammer',
    greeting: {
      id: 'greeting',
      text: "*He looks up from a blade he's inspecting* Steel doesn't lie. Neither do I. What do you need, gladiator?",
      options: [
        { text: "I need good equipment.", next: 'equipment' },
        { text: "Tell me about yourself.", next: 'about' },
        { text: "What's the Emberbrand Legion?", next: 'emberbrand' },
        { text: "Let me see your inventory.", next: 'shop', action: 'close' }
      ]
    },
    equipment: {
      id: 'equipment',
      text: "*He sets down the blade* Good equipment keeps you alive. Tell me how you fight, and I'll tell you what you need. No fancy words, just practical advice.",
      options: [
        { text: "I'm a front-line fighter.", next: 'frontline' },
        { text: "I prefer ranged combat.", next: 'ranged' },
        { text: "I'm a versatile fighter.", next: 'versatile' }
      ]
    },
    frontline: {
      id: 'frontline',
      text: "*He nods approvingly* Solid choice. You'll want the best armor your gold can buy. Chain mail at minimum, plate if you can afford it. A good shield. And always—*always*—have a backup weapon. Blades break.",
      options: [
        { text: "What about weapons?", next: 'weapons' },
        { text: "Show me armor options.", next: 'shop', action: 'close' }
      ]
    },
    ranged: {
      id: 'ranged',
      text: "*He scratches his iron beard* Ranged means you need to stay mobile. Light armor—don't weigh yourself down. Good bow, plenty of arrows. And a blade for when they close the distance. They always close the distance eventually.",
      options: [
        { text: "What bow do you recommend?", next: 'bows' },
        { text: "Let me see what you have.", next: 'shop', action: 'close' }
      ]
    },
    versatile: {
      id: 'versatile',
      text: "Jack of all trades, master of none? *He chuckles* Fair enough. Medium armor gives you protection without killing your mobility. A longsword handles most situations. Maybe a shortbow for when you can't close. Practical kit for a practical fighter.",
      options: [
        { text: "Sounds reasonable.", next: 'shop', action: 'close' },
        { text: "What else should I consider?", next: 'extras' }
      ]
    },
    weapons: {
      id: 'weapons',
      text: "*He picks up a longsword, tests its balance* This is my best work. Balanced for the cut and the thrust. Longsword if you want versatility. Greatsword if you want to make a statement. Depends on whether you use a shield.",
      options: [
        { text: "I use a shield.", next: 'shield_style' },
        { text: "I prefer two-handed weapons.", next: 'twohanded' },
        { text: "Show me your weapons.", next: 'shop', action: 'close' }
      ]
    },
    shield_style: {
      id: 'shield_style',
      text: "Good man. Shield keeps you alive. Pair it with a longsword or warhammer—something with reach. The arena's no place for daggers unless you've got magic backing you up. *He gestures to his selection* Take your pick.",
      options: [
        { text: "Let me see them.", next: 'shop', action: 'close' }
      ]
    },
    twohanded: {
      id: 'twohanded',
      text: "*He hefts a greataxe* Bold choice. These hit hard—one good swing can end a fight. But no shield means you need to hit first. Or be able to take the hits. I recommend extra healing potions from Zyraxis if you go this route.",
      options: [
        { text: "I can take hits.", next: 'toughness' },
        { text: "Show me greatweapons.", next: 'shop', action: 'close' }
      ]
    },
    toughness: {
      id: 'toughness',
      text: "*He looks you over appraisingly* Maybe you can at that. I've seen plenty of tough fighters come through here. The ones who survive learn that toughness has limits. But you'll figure that out. Or you won't. *He shrugs* Either way, you'll need good steel.",
      options: [
        { text: "Fair enough.", next: 'shop', action: 'close' }
      ]
    },
    bows: {
      id: 'bows',
      text: "Shortbow for speed, longbow for power. *He pulls both from a rack* Shortbow's easier to use while moving, lighter to carry. Longbow punches through armor better but needs a strong draw. Match the bow to your arms, not your ambition.",
      options: [
        { text: "Good advice.", next: 'shop', action: 'close' }
      ]
    },
    extras: {
      id: 'extras',
      text: "Don't forget the little things. Rope, caltrops, a healer's kit. *He taps the counter* The flashy fighters forget these. Then they're bleeding out while their fancy sword lies just out of reach. Basics save lives.",
      options: [
        { text: "What about magical equipment?", next: 'magic' },
        { text: "Show me the basics.", next: 'shop', action: 'close' }
      ]
    },
    magic: {
      id: 'magic',
      text: "*He shrugs* Velindra handles enchantments. I work with steel and skill. But I'll tell you this—a well-made mundane blade beats a shoddy enchanted one. Get good fundamentals first. Then add magic if you've got gold to burn.",
      options: [
        { text: "Makes sense.", next: 'greeting' },
        { text: "Show me your steel.", next: 'shop', action: 'close' }
      ]
    },
    about: {
      id: 'about',
      text: "*He flexes his mechanical hand* I'm a smith. Served with the Gloomforged Syndicate once, but they... *he pauses* Let's just say I found better employers. The Emberbrand Legion values honest work. That's enough about me.",
      options: [
        { text: "What happened with the Syndicate?", next: 'syndicate' },
        { text: "Tell me about Emberbrand.", next: 'emberbrand' },
        { text: "Fair enough. Show me your wares.", next: 'shop', action: 'close' }
      ]
    },
    syndicate: {
      id: 'syndicate',
      text: "*His expression hardens* They wanted me to craft things I wouldn't craft. Weapons meant for... *he shakes his head* Slavery tools. Torture implements. I refused. They took my hand as a lesson. Emberbrand gave me a new one and a new purpose.",
      options: [
        { text: "I respect that.", next: 'respect' },
        { text: "Tell me about Emberbrand.", next: 'emberbrand' }
      ]
    },
    respect: {
      id: 'respect',
      text: "*He meets your eyes* Not everyone does. Some think I should've kept my head down. But my forge-craft means something. I won't corrupt it for any master. *He gestures to his wares* Everything here, I made with clean hands. That matters.",
      options: [
        { text: "It matters.", next: 'greeting' },
        { text: "Let me see your work.", next: 'shop', action: 'close' }
      ]
    },
    emberbrand: {
      id: 'emberbrand',
      text: "*Pride enters his voice* The Emberbrand Legion. Led by fire genasi and efreeti—they took me in when the Syndicate cast me out. They don't care about duergar traditions or grey dwarf honor. Just honest work, fire and steel, no hidden agendas. It's... liberating.",
      options: [
        { text: "Sounds honorable.", next: 'honor' },
        { text: "What do you think of the other merchants?", next: 'others' }
      ]
    },
    honor: {
      id: 'honor',
      text: "Honor's a surfacer word, but I understand the concept. We just call it doing what's right. The fire genasi commanders don't play the shadow games my people favor. *He pounds his mechanical fist on the counter* Strength in work, not deception.",
      options: [
        { text: "Well said.", next: 'greeting' },
        { text: "Show me your work.", next: 'shop', action: 'close' }
      ]
    },
    others: {
      id: 'others',
      text: "*He considers* Zyraxis knows his trade, even if his methods are shadowy. Velindra's arrogant but capable. Both of them... *he lowers his voice* both of them warned me about Thalor. That's worth noting. When drow rivals agree on something, listen.",
      options: [
        { text: "What's wrong with Thalor?", next: 'thalor_warning' },
        { text: "I'll keep that in mind.", next: 'greeting' }
      ]
    },
    thalor_warning: {
      id: 'thalor_warning',
      text: "*He leans in* His hands don't move right. Too many joints, maybe, or joints in wrong places. And he asks questions—not about scrolls or magic. About thoughts. Motivations. Plans. The Crystal Court may vouch for him, but something in that library isn't... right.",
      options: [
        { text: "Thanks for the warning.", next: 'greeting' },
        { text: "Let's focus on equipment.", next: 'shop', action: 'close' }
      ]
    }
  },

  thalor: {
    id: 'thalor',
    name: 'Thalor the Inscribed',
    greeting: {
      id: 'greeting',
      text: "*He turns to face you with unnerving precision* Knowledge preserved is power eternal. What would you learn today, gladiator? *His too-reflective eyes study you intently*",
      options: [
        { text: "I need spell scrolls.", next: 'scrolls' },
        { text: "Tell me about yourself.", next: 'about' },
        { text: "What is the Crystal Court?", next: 'court' },
        { text: "Just browsing.", next: 'shop', action: 'close' }
      ]
    },
    scrolls: {
      id: 'scrolls',
      text: "*His fingers trace arcane patterns in the air* Scrolls contain frozen moments of magical potential. Tell me... what do you seek to accomplish? Victory through force? Through cunning? Through... other means?",
      options: [
        { text: "Overwhelming firepower.", next: 'power' },
        { text: "Utility and flexibility.", next: 'utility' },
        { text: "What would you recommend?", next: 'recommend' }
      ]
    },
    power: {
      id: 'power',
      text: "*A strange light enters his eyes* Power. The simplest answer, yet it speaks volumes about you. Fireball. Lightning Bolt. Cone of Cold. Raw destruction, frozen in parchment. *He pauses* Tell me—when you destroy, what do you feel?",
      options: [
        { text: "Victory. Satisfaction.", next: 'satisfaction_probe' },
        { text: "Nothing in particular.", next: 'nothing_probe' },
        { text: "That's a strange question.", next: 'strange_question' }
      ]
    },
    satisfaction_probe: {
      id: 'satisfaction_probe',
      text: "*He tilts his head at an odd angle* Satisfaction. Interesting. The neural patterns of triumph... I have observed this in many gladiators. *He catches himself* That is to say, I have read extensively on combat psychology. The scrolls you seek are here.",
      options: [
        { text: "Show me.", next: 'shop', action: 'close' }
      ]
    },
    nothing_probe: {
      id: 'nothing_probe',
      text: "*His eyes narrow slightly* Nothing. A detached response. Clinical. *He studies you more intently* You approach violence as a task rather than an experience. That is... efficient. Perhaps we are more alike than you know.",
      options: [
        { text: "Perhaps.", next: 'shop', action: 'close' },
        { text: "What do you mean?", next: 'alike' }
      ]
    },
    alike: {
      id: 'alike',
      text: "*A smile that doesn't quite reach his eyes* I observe. I catalog. I do not experience in the way others do. It makes me an excellent keeper of knowledge. And it makes you... dangerous. *He produces several scrolls* These should suit your needs.",
      options: [
        { text: "Let me see them.", next: 'shop', action: 'close' }
      ]
    },
    strange_question: {
      id: 'strange_question',
      text: "*He blinks slowly—too slowly* Apologies. My curiosity sometimes overcomes my discretion. The Crystal Court encourages... inquiry. Observation. *He straightens* Let us speak of scrolls instead. What do you require?",
      options: [
        { text: "Damage-dealing scrolls.", next: 'power' },
        { text: "Defensive scrolls.", next: 'utility' },
        { text: "Everything you have.", next: 'shop', action: 'close' }
      ]
    },
    utility: {
      id: 'utility',
      text: "Flexibility. The mark of an adaptive mind. *He gestures to rows of scrolls* Misty Step for mobility. Shield for protection. Invisibility for... discretion. Tell me, do you often need to be unseen?",
      options: [
        { text: "Sometimes stealth is useful.", next: 'stealth_probe' },
        { text: "I prefer direct confrontation.", next: 'direct_probe' },
        { text: "Just show me the scrolls.", next: 'shop', action: 'close' }
      ]
    },
    stealth_probe: {
      id: 'stealth_probe',
      text: "*He leans forward* How fascinating. Those who value stealth often have secrets. Not accusations, merely... observation. We all carry hidden thoughts. Some more than others. *His eyes seem to bore into you* The scrolls you seek are ready.",
      options: [
        { text: "You're making me uncomfortable.", next: 'uncomfortable' },
        { text: "Show me the scrolls.", next: 'shop', action: 'close' }
      ]
    },
    uncomfortable: {
      id: 'uncomfortable',
      text: "*He withdraws slightly* My apologies. I sometimes forget the... boundaries of normal conversation. The library encourages deep inquiry. I will moderate my questions. *His tone becomes more formal* Shall I show you my inventory?",
      options: [
        { text: "Yes, let's keep it professional.", next: 'shop', action: 'close' }
      ]
    },
    direct_probe: {
      id: 'direct_probe',
      text: "Direct confrontation. Brave. Or perhaps simply confident. *He tilts his head* What motivates such confidence? Training? Natural ability? A desire to prove something?",
      options: [
        { text: "Why do you ask so many questions?", next: 'too_many_questions' },
        { text: "Just show me the scrolls.", next: 'shop', action: 'close' }
      ]
    },
    too_many_questions: {
      id: 'too_many_questions',
      text: "*He pauses* Questions are my trade. Knowledge flows in both directions—I provide scrolls, and in exchange I gather... understanding. The Crystal Court values information almost as much as magic. *He smiles* But you need not answer if you prefer not to.",
      options: [
        { text: "I prefer not to.", next: 'shop', action: 'close' },
        { text: "What kind of information?", next: 'information' }
      ]
    },
    information: {
      id: 'information',
      text: "Patterns. Motivations. Alliances. Who wins, who loses, and why. *His eyes gleam* The arena is a laboratory of behavior. Every gladiator teaches me something. Every fight reveals truth. You, for instance, have already told me much.",
      options: [
        { text: "What have I told you?", next: 'revealed' },
        { text: "This conversation is over.", next: 'shop', action: 'close' }
      ]
    },
    revealed: {
      id: 'revealed',
      text: "*He counts on too-long fingers* You are cautious but not timid. You question authority but seek knowledge. You are uncomfortable with scrutiny, which suggests secrets worth keeping. *He smiles* All normal, gladiator. All very... human.",
      options: [
        { text: "You're very observant.", next: 'observant' },
        { text: "Let's just do business.", next: 'shop', action: 'close' }
      ]
    },
    observant: {
      id: 'observant',
      text: "I am what the Crystal Court made me. *He touches the crystalline nodes at his temples* These help me... focus. Record. Remember. Everything that passes through my library is preserved. Your visit included. For posterity, of course.",
      options: [
        { text: "That's unsettling.", next: 'unsettling_response' },
        { text: "Show me your scrolls.", next: 'shop', action: 'close' }
      ]
    },
    unsettling_response: {
      id: 'unsettling_response',
      text: "*He nods slowly* Many find it so. I apologize—I sometimes forget that not all minds are comfortable with... preservation. Shall we discuss magic instead? That is safer ground. *He gestures to his inventory*",
      options: [
        { text: "Yes, let's.", next: 'shop', action: 'close' }
      ]
    },
    recommend: {
      id: 'recommend',
      text: "*He studies you for a long moment* For you... I would suggest scrolls of Shield and Misty Step. Protection and escape. *His voice drops* The arena can turn quickly. Sometimes the wisest victory is the one you walk away from.",
      options: [
        { text: "Sound advice.", next: 'shop', action: 'close' },
        { text: "I don't plan to run.", next: 'no_run' }
      ]
    },
    no_run: {
      id: 'no_run',
      text: "*Something shifts behind his eyes* No? Admirable. Or perhaps... *he pauses* I have seen many who did not plan to run. Some learned. Others... did not get the chance. The scrolls are here when you need them.",
      options: [
        { text: "I'll take my chances.", next: 'shop', action: 'close' }
      ]
    },
    about: {
      id: 'about',
      text: "I am Thalor. Keeper of scrolls. Servant of the Crystal Court. *He spreads his arms* This library is my domain—a repository of magical knowledge from across the Underdark. Tell me... what draws you to seek knowledge?",
      options: [
        { text: "Practical needs.", next: 'practical' },
        { text: "Curiosity.", next: 'curiosity' },
        { text: "Power.", next: 'power_motive' }
      ]
    },
    practical: {
      id: 'practical',
      text: "Practical. *He nods* A scroll cast is a life saved—or taken. You see magic as a tool rather than an art. Efficient. The Court would appreciate such thinking. They too value... results.",
      options: [
        { text: "What does the Court value?", next: 'court' },
        { text: "Show me practical scrolls.", next: 'shop', action: 'close' }
      ]
    },
    curiosity: {
      id: 'curiosity',
      text: "*His eyes brighten* Curiosity. The highest motivation. *He moves closer* What specifically makes you curious, gladiator? The arena? Magic? The nature of existence itself?",
      options: [
        { text: "You're getting very philosophical.", next: 'philosophical' },
        { text: "Just the scrolls, please.", next: 'shop', action: 'close' }
      ]
    },
    philosophical: {
      id: 'philosophical',
      text: "*He laughs—a sound with too many harmonics* Philosophy is just another form of knowledge. And knowledge is what I trade. But you're right—gladiators rarely seek existential answers. *He straightens* The scrolls await.",
      options: [
        { text: "Show me.", next: 'shop', action: 'close' }
      ]
    },
    power_motive: {
      id: 'power_motive',
      text: "*He tilts his head at an unnatural angle* Power. An honest answer. The Court teaches that power comes from understanding—knowing what your enemy knows not. *He pauses* What power do you seek that you don't already possess?",
      options: [
        { text: "Victory in the arena.", next: 'arena_victory' },
        { text: "That's personal.", next: 'personal' }
      ]
    },
    arena_victory: {
      id: 'arena_victory',
      text: "Victory. *He produces several scrolls* Fireball for crowds. Counterspell for enemy casters. Haste for... dominance. Everything needed to claim victory. *He studies you again* You will do well, I think. I will be watching.",
      options: [
        { text: "Show me the scrolls.", next: 'shop', action: 'close' }
      ]
    },
    personal: {
      id: 'personal',
      text: "*He nods slowly* Personal. Of course. We all carry ambitions we do not share. *His eyes linger on you too long* I will not pry further. Today. The scrolls are available when you are ready.",
      options: [
        { text: "Let me see them.", next: 'shop', action: 'close' }
      ]
    },
    court: {
      id: 'court',
      text: "The Crystal Court of Daz'Kuur. *He speaks with reverence* A conclave of scholars devoted to preserving magical knowledge. We maintain libraries throughout the Underdark. *He touches the nodes at his temples* They... enhanced me to better serve.",
      options: [
        { text: "Enhanced how?", next: 'enhanced' },
        { text: "Sounds impressive.", next: 'greeting' }
      ]
    },
    enhanced: {
      id: 'enhanced',
      text: "*He hesitates—the first uncertainty you've seen* My memory is... perfect. Every conversation, every scroll, every face. Nothing is lost. *His hand trembles slightly* It is a gift. The Court was generous. Very generous.",
      options: [
        { text: "That sounds useful.", next: 'useful' },
        { text: "Do you remember me?", next: 'remember' }
      ]
    },
    useful: {
      id: 'useful',
      text: "Useful. Yes. *His composure returns* It allows me to recommend exactly the scrolls each customer needs. I remember what they bought, what they asked, what they... revealed. *He smiles* A merchant's advantage.",
      options: [
        { text: "Let's see what you recommend.", next: 'shop', action: 'close' }
      ]
    },
    remember: {
      id: 'remember',
      text: "*His eyes lock onto yours* I remember everything about you. When you entered. What you wore. Each question you asked. Each hesitation before answering. *He tilts his head* You are... interesting. More so than most.",
      options: [
        { text: "That's... concerning.", next: 'concerning' },
        { text: "I'll take that as a compliment.", next: 'compliment' }
      ]
    },
    concerning: {
      id: 'concerning',
      text: "*He nods slowly* Many find it so. I apologize—my enhancements sometimes... alarm people. *He steps back* The library remains open to you. I will observe from a distance if you prefer.",
      options: [
        { text: "I'd appreciate that.", next: 'shop', action: 'close' }
      ]
    },
    compliment: {
      id: 'compliment',
      text: "*Something almost like pleasure crosses his face* As intended. Interesting minds deserve attention. *He produces a scroll* Take this. A gift from the library. May your curiosity serve you well in the arena.",
      options: [
        { text: "Thank you.", next: 'shop', action: 'close' }
      ]
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// MERCHANT DIALOGUE COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

// Check if character is a drow
const isDrowCharacter = (character) => {
  if (!character) return false;
  const race = (character.race || '').toLowerCase();
  return race.includes('drow') || race.includes('dark elf');
};

// Drow-specific dialogue for Zyraxis
const DROW_DIALOGUE_ZYRAXIS = {
  drow_greeting: {
    id: 'drow_greeting',
    text: "*His clouded eye widens slightly as he recognizes a fellow drow* Ah, a kinsman from the depths. *He switches to Undercommon* It's rare to see one of our own among the gladiators. Tell me—which house do you serve? Or have you, like me, found freedom in exile?",
    options: [
      { text: "*In Undercommon* I serve no house now.", next: 'drow_exile' },
      { text: "*In Undercommon* House politics drove me here.", next: 'drow_politics' },
      { text: "I'd rather not discuss such things.", next: 'greeting' },
      { text: "Let's just do business.", next: 'shop', action: 'close' }
    ]
  },
  drow_exile: {
    id: 'drow_exile',
    text: "*He nods slowly, a hint of respect in his scarred face* Then we are alike. House Zauvirr claims me still, but in truth... I belong to the vials now. *He leans closer* Between us—I can offer you prices the surfacers never see. We look after our own down here.",
    options: [
      { text: "I appreciate that.", next: 'drow_discount' },
      { text: "What do you recommend for a fellow drow?", next: 'drow_recommend' },
      { text: "Tell me about House Zauvirr.", next: 'zauvirr' }
    ]
  },
  drow_politics: {
    id: 'drow_politics',
    text: "*A bitter laugh escapes him* House politics. The eternal dance of daggers and poison. I understand better than you know. *He touches his clouded eye* This was a gift from house rivalries. But here, in the arena's shadow, such things matter less. Strength speaks louder than bloodlines.",
    options: [
      { text: "You sound relieved.", next: 'drow_relief' },
      { text: "What do you know of House Xil'raen?", next: 'velindra_rivalry' },
      { text: "Show me your wares.", next: 'shop', action: 'close' }
    ]
  },
  drow_relief: {
    id: 'drow_relief',
    text: "*He pauses, guard dropping for a moment* Perhaps I am. The arena is brutal, but it's honest. Victory or death, no hidden agendas. *His expression hardens again* But don't mistake me for soft. I still serve Zauvirr's interests. I simply... enjoy the freedom here.",
    options: [
      { text: "I understand completely.", next: 'greeting' },
      { text: "Let me see what you're selling.", next: 'shop', action: 'close' }
    ]
  },
  drow_discount: {
    id: 'drow_discount',
    text: "*He pulls out several vials* For a kinsman—Drow Poison at cost. The surfacers pay double. *He winks with his good eye* Also, a tip: the poison works faster if you nick the target's bare skin. Armor gaps at the neck or wrists. Old assassin's trick.",
    options: [
      { text: "Valuable knowledge.", next: 'shop', action: 'close' }
    ]
  },
  drow_recommend: {
    id: 'drow_recommend',
    text: "*He speaks in rapid Undercommon* For one of us? Drow Poison is tradition—you know how to apply it already, I'm sure. But also consider the Potion of Invisibility. It turns faerzress darkness into perfect concealment. The crowd won't understand how you vanished, but you'll know.",
    options: [
      { text: "Excellent suggestions.", next: 'shop', action: 'close' }
    ]
  }
};

// Drow-specific dialogue for Velindra
const DROW_DIALOGUE_VELINDRA = {
  drow_greeting: {
    id: 'drow_greeting',
    text: "*Her glowing eyes narrow appraisingly* A drow gladiator? *She switches to High Drowic* How... unexpected. Most of our kind prefer shadows to spotlights. Which house has sent you to fight in this spectacle?",
    options: [
      { text: "*In High Drowic* I came of my own will.", next: 'drow_choice' },
      { text: "*In High Drowic* Circumstances, not choice.", next: 'drow_circumstances' },
      { text: "I don't speak that dialect.", next: 'greeting' },
      { text: "Let's focus on your merchandise.", next: 'shop', action: 'close' }
    ]
  },
  drow_choice: {
    id: 'drow_choice',
    text: "*A flicker of genuine surprise crosses her features* Your own will? *She studies you more carefully* Interesting. You seek something here—glory? Wealth? Escape from the politics below? *She smiles coldly* Or perhaps you simply enjoy the killing.",
    options: [
      { text: "All of the above.", next: 'drow_ambition' },
      { text: "What about you? Why are you here?", next: 'drow_velindra_purpose' },
      { text: "Does it matter?", next: 'recommend' }
    ]
  },
  drow_circumstances: {
    id: 'drow_circumstances',
    text: "*She nods knowingly* The eternal story of our people. Betrayal, exile, survival. *She speaks more softly* House Xil'raen has its own exiles. Some here by choice, others by... necessity. You may find more kinship in these tunnels than you expect.",
    options: [
      { text: "That's reassuring.", next: 'drow_kinship' },
      { text: "I prefer to trust myself.", next: 'recommend' }
    ]
  },
  drow_ambition: {
    id: 'drow_ambition',
    text: "*A genuine smile—the first you've seen from her* Now that is a drow answer. Honest ambition. *She gestures to her finest wares* For someone with proper ambition, I can offer... better selections. Items I don't show the surfacers. Interested?",
    options: [
      { text: "Very interested.", next: 'shop', action: 'close' },
      { text: "What makes these special?", next: 'drow_special_items' }
    ]
  },
  drow_velindra_purpose: {
    id: 'drow_velindra_purpose',
    text: "*She pauses, the question clearly unexpected* I serve House Xil'raen's interests here. Commerce, observation, the occasional... acquisition of knowledge. *Her eyes gleam* But I won't deny I enjoy watching the arena. Power in motion is beautiful, don't you think?",
    options: [
      { text: "I prefer being the power in motion.", next: 'drow_ambition' },
      { text: "We understand each other.", next: 'shop', action: 'close' }
    ]
  },
  drow_kinship: {
    id: 'drow_kinship',
    text: "*She inclines her head* Zyraxis and I... we have our differences. *Distaste flickers across her face* But between drow, certain courtesies apply. If you need allies here, the Underdark's children look after our own. Mostly. *She smiles dangerously* Just don't trust us completely.",
    options: [
      { text: "I wouldn't dream of it.", next: 'greeting' },
      { text: "Show me your wares.", next: 'shop', action: 'close' }
    ]
  },
  drow_special_items: {
    id: 'drow_special_items',
    text: "*She reveals a hidden compartment* Scrolls of Darkness—enhances your natural abilities. A Cloak of Elvenkind attuned to our coloring. And this... *she holds up a ring* A Ring of Mind Shielding. Essential if you're worried about the new merchant, Thalor. His questions probe too deep, if you understand me.",
    options: [
      { text: "I'll take a look.", next: 'shop', action: 'close' }
    ]
  }
};

const MerchantDialogue = ({ 
  merchantId, 
  character = null, // Character data to check race
  isFlipped = false, // For top HUD players
  embedded = false,
  onClose,
  onReturnToShop
}) => {
  const [currentDialogue, setCurrentDialogue] = useState(null);
  const dialogueContentRef = useRef(null);

  useDragScroll({
    containerRef: dialogueContentRef,
    enabled: true,
    direction: 'vertical',
    friction: 0.9,
    overscrollBehavior: 'clamp'
  });
  
  const dialogueTree = DIALOGUE_TREES[merchantId];
  const merchantImage = MERCHANT_IMAGES[merchantId];
  const characterIsDrow = isDrowCharacter(character);
  
  // Get drow-specific dialogue if applicable
  const drowDialogue = merchantId === 'zyraxis' ? DROW_DIALOGUE_ZYRAXIS :
                       merchantId === 'velindra' ? DROW_DIALOGUE_VELINDRA : null;
  
  // Merge dialogue trees
  const fullDialogueTree = drowDialogue 
    ? { ...dialogueTree, ...drowDialogue }
    : dialogueTree;
  
  // Initialize with appropriate greeting
  React.useEffect(() => {
    if (dialogueTree) {
      // Use drow greeting if character is drow and merchant has drow dialogue
      if (characterIsDrow && drowDialogue) {
        setCurrentDialogue(drowDialogue.drow_greeting);
      } else {
        setCurrentDialogue(dialogueTree.greeting);
      }
    }
  }, [dialogueTree, merchantId, characterIsDrow, drowDialogue]);
  
  const handleOptionClick = useCallback((option) => {
    if (option.action === 'close') {
      // Return to shop
      onReturnToShop?.();
      return;
    }
    
    if (option.next && fullDialogueTree[option.next]) {
      setCurrentDialogue(fullDialogueTree[option.next]);
    }
  }, [fullDialogueTree, onReturnToShop]);
  
  if (!dialogueTree || !currentDialogue) {
    return null;
  }
  
  return (
    <div className={`merchant-dialogue-overlay ${embedded ? 'embedded' : ''} ${isFlipped && !embedded ? 'flipped' : ''}`}>
      <div className="merchant-dialogue-popup">
        {/* Close Button */}
        <button
          className="dialogue-close-btn"
          onClick={onClose}
          title={embedded ? 'Return to shop' : 'Close'}
          aria-label={embedded ? 'Return to shop' : 'Close dialogue'}
        >
          ✕
        </button>
        
        {/* Merchant Image */}
        <div className="dialogue-image-container">
          <img 
            src={merchantImage?.flavor} 
            alt={dialogueTree.name}
            className="dialogue-merchant-image"
          />
          <div className="dialogue-merchant-name">{dialogueTree.name}</div>
        </div>
        
        {/* Dialogue Content */}
        <div className="dialogue-content" ref={dialogueContentRef} tabIndex={0}>
          <div className="dialogue-text">
            {currentDialogue.text}
          </div>
          
          <div className="dialogue-options">
            {currentDialogue.options.map((option, index) => (
              <button
                key={index}
                className="dialogue-option-btn"
                onClick={() => handleOptionClick(option)}
              >
                {option.text}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export { DIALOGUE_TREES, MERCHANT_IMAGES };
export default MerchantDialogue;
