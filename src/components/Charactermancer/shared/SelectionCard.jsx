import React, { useState, useEffect } from 'react';
import { getRaceImage, getClassImage, getBackgroundImage } from '../../../utils/compendiumImageLoader';
import './SelectionCard.css';

/**
 * SelectionCard.jsx
 * 
 * Reusable card component for displaying and selecting races, classes, and backgrounds
 * in the Charactermancer selection steps.
 */

const SelectionCard = ({ 
  item, 
  category, 
  isSelected, 
  onSelect, 
  onExpand 
}) => {
  const [imageUrl, setImageUrl] = useState(null);
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  // Load image based on category
  useEffect(() => {
    if (!item) return;

    const loadImage = async () => {
      setImageLoading(true);
      setImageError(false);
      try {
        let url = null;
        
        if (category === 'races') {
          url = await getRaceImage(item);
        } else if (category === 'classes') {
          url = await getClassImage(item);
        } else if (category === 'backgrounds') {
          url = await getBackgroundImage(item);
        }
        
        setImageUrl(url);
      } catch (error) {
        // Silently handle image loading errors
        setImageUrl(null);
      } finally {
        setImageLoading(false);
      }
    };

    loadImage();
  }, [item, category]);

  // Handle image load errors
  const handleImageError = () => {
    setImageError(true);
  };

  if (!item) return null;

  // Get category-specific preview info
  const getPreviewInfo = () => {
    if (category === 'races') {
      return {
        line1: item.size ? `Size: ${getSizeText(item.size)}` : '',
        line2: item.speed ? `Speed: ${getSpeedText(item.speed)}` : '',
        line3: item.ability ? getAbilityPreview(item.ability) : ''
      };
    } else if (category === 'classes') {
      return {
        line1: item.hd ? `Hit Die: d${item.hd.faces}` : '',
        line2: item.proficiency ? `Saves: ${item.proficiency.join(', ')}` : '',
        line3: item.startingProficiencies?.skills ? `Skills: Choose ${item.startingProficiencies.skills.choose?.count || 2}` : ''
      };
    } else if (category === 'backgrounds') {
      const description = getBackgroundDescription(item.name);
      return {
        line1: description.line1,
        line2: description.line2,
        line3: '' // Reserve third line for source or other info
      };
    }
    return { line1: '', line2: '', line3: '' };
  };

  const preview = getPreviewInfo();
  const fallbackImage = getFallbackImage(category);
  
  // Use fallback if image failed to load or no URL
  const displayImage = (imageError || !imageUrl) ? fallbackImage : imageUrl;

  return (
    <div
      className={`selection-card ${isSelected ? 'selected' : ''}`}
      onClick={() => onSelect(item)}
    >
      {/* Image Section */}
      <div className="selection-card-image">
        {imageLoading ? (
          <div className="image-loading">
            <div className="spinner"></div>
          </div>
        ) : (
          <>
            <img
              src={displayImage}
              alt={item.name}
              onError={handleImageError}
            />
            {isSelected && (
              <div className="selected-overlay">
                <div className="checkmark">✓</div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Content Section */}
      <div className="selection-card-content">
        <h3 className="selection-card-title">{item.name}</h3>
        
        {item.source && (
          <div className="selection-card-source">{item.source}</div>
        )}

        <div className="selection-card-preview">
          {preview.line1 && <div className="preview-line">{preview.line1}</div>}
          {preview.line2 && <div className="preview-line">{preview.line2}</div>}
          {preview.line3 && <div className="preview-line">{preview.line3}</div>}
        </div>

        {/* Expand button */}
        <button 
          className="expand-button"
          onClick={(e) => {
            e.stopPropagation();
            onExpand(item);
          }}
        >
          View Details
        </button>
      </div>
    </div>
  );
};

// Helper functions

const getSizeText = (size) => {
  if (!size) return '';
  
  const sizeMap = {
    'T': 'Tiny',
    'S': 'Small',
    'M': 'Medium',
    'L': 'Large',
    'H': 'Huge',
    'G': 'Gargantuan',
    'V': 'Varies'
  };
  
  if (Array.isArray(size)) {
    return size.map(s => {
      if (typeof s === 'string') {
        return sizeMap[s] || s;
      }
      return s.value || s;
    }).join('/');
  }
  
  if (typeof size === 'string') {
    return sizeMap[size] || size;
  }
  
  return size.value || '';
};

const getSpeedText = (speed) => {
  if (!speed) return '';
  
  if (typeof speed === 'number') {
    return `${speed} ft.`;
  }
  
  if (typeof speed === 'object') {
    if (speed.walk) {
      return `${speed.walk} ft.`;
    }
  }
  
  return '';
};

const getAbilityPreview = (ability) => {
  if (!ability) return '';
  
  const bonuses = [];
  
  if (Array.isArray(ability)) {
    ability.forEach(ab => {
      Object.entries(ab).forEach(([key, value]) => {
        if (key !== 'choose' && typeof value === 'number') {
          bonuses.push(`${key.substring(0, 3).toUpperCase()} +${value}`);
        }
      });
    });
  } else {
    Object.entries(ability).forEach(([key, value]) => {
      if (key !== 'choose' && typeof value === 'number') {
        bonuses.push(`${key.substring(0, 3).toUpperCase()} +${value}`);
      }
    });
  }
  
  return bonuses.length > 0 ? bonuses.join(', ') : 'ASI Options';
};

const getSkillsText = (skillProfs) => {
  if (!skillProfs) return '';
  
  if (Array.isArray(skillProfs)) {
    return skillProfs.map(s => s.name || s).join(', ');
  }
  
  if (skillProfs.choose) {
    return `Choose ${skillProfs.choose.count || 2}`;
  }
  
  return Object.keys(skillProfs).join(', ');
};

const getToolsText = (toolProfs) => {
  if (!toolProfs) return '';
  
  if (Array.isArray(toolProfs)) {
    return toolProfs.map(t => t.name || t).join(', ');
  }
  
  if (toolProfs.choose) {
    return `Choose ${toolProfs.choose.count || 1}`;
  }
  
  return '';
};

const getLanguagesText = (langProfs) => {
  if (!langProfs) return '';
  
  if (Array.isArray(langProfs)) {
    return langProfs.map(l => l.name || l).join(', ');
  }
  
  if (langProfs.choose) {
    return `Choose ${langProfs.choose.count || 2}`;
  }
  
  return '';
};

const getBackgroundDescription = (backgroundName) => {
  const descriptions = {
    'Acolyte': {
      line1: 'You served as an intermediary between the realms of the holy and the mortal.',
      line2: 'Proficient in Insight and Religion, with knowledge of two languages.'
    },
    'Charlatan': {
      line1: 'You have always had a way with people, knowing what makes them tick.',
      line2: 'Skilled in Deception and Sleight of Hand with disguise kit and forgery kit.'
    },
    'Criminal': {
      line1: 'You are an experienced criminal with a history of breaking the law.',
      line2: 'Proficient in Deception and Stealth with gaming set and thieves\' tools.'
    },
    'Entertainer': {
      line1: 'You thrive in front of an audience, knowing how to entrance them.',
      line2: 'Skilled in Acrobatics and Performance with a musical instrument.'
    },
    'Folk Hero': {
      line1: 'You come from humble origins but are destined for so much more.',
      line2: 'Proficient in Animal Handling and Survival with artisan\'s tools and vehicles.'
    },
    'Guild Artisan': {
      line1: 'You are a member of an artisan\'s guild, skilled in a particular craft.',
      line2: 'Skilled in Insight and Persuasion with one type of artisan\'s tools.'
    },
    'Hermit': {
      line1: 'You lived in seclusion for a formative part of your life.',
      line2: 'Proficient in Medicine and Religion with an herbalism kit.'
    },
    'Noble': {
      line1: 'You understand wealth, power, and privilege from birth.',
      line2: 'Skilled in History and Persuasion with one type of gaming set.'
    },
    'Outlander': {
      line1: 'You grew up in the wilds, far from civilization and comfort.',
      line2: 'Proficient in Athletics and Survival with one musical instrument.'
    },
    'Sage': {
      line1: 'You spent years learning the lore of the multiverse.',
      line2: 'Skilled in Arcana and History with knowledge of two languages.'
    },
    'Sailor': {
      line1: 'You sailed on a seagoing vessel for years, facing storms and threats.',
      line2: 'Proficient in Athletics and Perception with navigator\'s tools and vehicles.'
    },
    'Soldier': {
      line1: 'You have experience as a soldier, trained for war.',
      line2: 'Skilled in Athletics and Intimidation with gaming set and vehicles (land).'
    },
    'Urchin': {
      line1: 'You grew up alone on the streets, surviving through wit and stealth.',
      line2: 'Proficient in Sleight of Hand and Stealth with disguise kit and thieves\' tools.'
    },
    'Variant Criminal (Spy)': {
      line1: 'You work as a secret agent, gathering intelligence for your organization.',
      line2: 'Proficient in Deception and Stealth with gaming set and thieves\' tools.'
    },
    'Variant Entertainer (Gladiator)': {
      line1: 'You fought for sport in arenas, thrilling crowds with combat prowess.',
      line2: 'Skilled in Acrobatics and Performance with unusual weapon proficiency.'
    },
    'Variant Guild Artisan (Guild Merchant)': {
      line1: 'You are a trader skilled in commerce and the ways of the market.',
      line2: 'Skilled in Insight and Persuasion with one type of artisan\'s tools or navigator\'s tools.'
    },
    'Variant Noble (Knight)': {
      line1: 'You are a noble warrior bound by codes of chivalry and service.',
      line2: 'Skilled in History and Persuasion with one type of gaming set and three retainers.'
    },
    'Variant Noble (Retainers)': {
      line1: 'You come from nobility with servants who attend to your needs.',
      line2: 'Skilled in History and Persuasion with three commoner retainers at your service.'
    },
    'Variant Sailor (Pirate)': {
      line1: 'You sailed the seas as a pirate, plundering ships and feared by many.',
      line2: 'Proficient in Athletics and Perception with navigator\'s tools and vehicles (water).'
    },
    'City Watch': {
      line1: 'You served as a member of the city watch, enforcing law and protecting citizens.',
      line2: 'Proficient in Athletics and Insight with knowledge of two languages.'
    },
    'Clan Crafter': {
      line1: 'You are a dwarven artisan trained in the ancient craft traditions of your clan.',
      line2: 'Skilled in History and Insight with artisan tools and Dwarvish language.'
    },
    'Cloistered Scholar': {
      line1: 'You spent years in a library or monastery studying ancient texts and knowledge.',
      line2: 'Proficient in History and one from Arcana, Nature, or Religion with two languages.'
    },
    'Courtier': {
      line1: 'You navigated the complex world of noble courts and political intrigue.',
      line2: 'Skilled in Insight and Persuasion with knowledge of two languages.'
    },
    'Faction Agent': {
      line1: 'You serve as an agent for a powerful faction, working to advance its goals.',
      line2: 'Proficient in Insight and one skill of your choice with two languages.'
    },
    'Far Traveler': {
      line1: 'You come from a distant land, bringing unique customs and perspectives.',
      line2: 'Skilled in Insight and Perception with one language and musical instrument or gaming set.'
    },
    'Inheritor': {
      line1: 'You inherited a mysterious item that may hold great significance and power.',
      line2: 'Proficient in Survival and one from Arcana, History, or Religion with gaming set or instrument.'
    },
    'Knight of the Order': {
      line1: 'You are a member of a knightly order dedicated to a specific cause or ideal.',
      line2: 'Skilled in Persuasion and one from Arcana, History, Nature, or Religion with gaming set or instrument.'
    },
    'Mercenary Veteran': {
      line1: 'You fought as a hired sword, selling your combat skills to the highest bidder.',
      line2: 'Proficient in Athletics and Persuasion with gaming set and vehicles (land).'
    },
    'Urban Bounty Hunter': {
      line1: 'You track down criminals and fugitives in the crowded streets of cities.',
      line2: 'Choose two from Deception, Insight, Persuasion, and Stealth with two tool proficiencies.'
    },
    'Uthgardt Tribe Member': {
      line1: 'You are a member of one of the fierce barbarian tribes of the North.',
      line2: 'Proficient in Athletics and Survival with one language and musical instrument or artisan tools.'
    },
    'Variant City Watch (Investigator)': {
      line1: 'You specialized in solving crimes as an investigator for the city watch.',
      line2: 'Skilled in Insight and Investigation with knowledge of two languages.'
    },
    'Waterdhavian Noble': {
      line1: 'You are a member of one of the noble families of Waterdeep.',
      line2: 'Proficient in History and Persuasion with one language and gaming set or instrument.'
    },

    // GGR (Guildmaster's Guide to Ravnica) Backgrounds
    'Azorius Functionary': {
      line1: 'You enforce law and order as a member of the Azorius Senate guild.',
      line2: 'Proficient in Insight and Intimidation with knowledge of two languages.'
    },
    'Boros Legionnaire': {
      line1: 'You serve as a soldier in the Boros Legion, upholding justice through martial might.',
      line2: 'Proficient in Athletics and Intimidation with one gaming set and one language (Celestial, Draconic, Goblin, or Minotaur).'
    },
    'Dimir Operative': {
      line1: 'You work as a covert agent for House Dimir, dealing in secrets and espionage.',
      line2: 'Proficient in Deception and Stealth with disguise kit and one language.'
    },
    'Golgari Agent': {
      line1: 'You belong to the Golgari Swarm, embracing the cycle of life, death, and undeath.',
      line2: 'Proficient in Nature and Survival with poisoner kit and one language (Elvish, Giant, or Kraul).'
    },
    'Gruul Anarch': {
      line1: 'You are a member of the Gruul Clans, rejecting civilization for primal wilderness.',
      line2: 'Proficient in Animal Handling and Athletics with herbalism kit and one language (Draconic, Giant, Goblin, or Sylvan).'
    },
    'Izzet Engineer': {
      line1: 'You experiment with magic and technology as a member of the Izzet League.',
      line2: 'Proficient in Arcana and Investigation with one artisan tools and one language (Draconic, Goblin, or Vedalken).'
    },
    'Orzhov Representative': {
      line1: 'You serve the Orzhov Syndicate, dealing in debt, wealth, and the afterlife.',
      line2: 'Proficient in Intimidation and Religion with knowledge of two languages.'
    },
    'Rakdos Cultist': {
      line1: 'You revel in chaos and performance as a member of the Cult of Rakdos.',
      line2: 'Proficient in Acrobatics and Performance with one musical instrument and one language (Abyssal or Giant).'
    },
    'Selesnya Initiate': {
      line1: 'You are part of the Selesnya Conclave, promoting harmony and community.',
      line2: 'Proficient in Nature and Persuasion with one artisan tools or musical instrument and one language (Elvish, Loxodon, or Sylvan).'
    },
    'Simic Scientist': {
      line1: 'You conduct biological experiments for the Simic Combine, blending magic and nature.',
      line2: 'Proficient in Arcana and Medicine with knowledge of two languages.'
    },

    // ERLW (Eberron: Rising from the Last War) Backgrounds
    'House Agent': {
      line1: 'You work as an agent for one of the dragonmarked houses of Eberron.',
      line2: 'Proficient in Investigation and Persuasion with two tool proficiencies from your house.'
    },

    // XPHB (2024 Player's Handbook) - New Backgrounds Only
    'Artisan': {
      line1: 'You crafted goods as a skilled artisan, honing your craft through years of practice.',
      line2: 'Proficient in Investigation and Persuasion with one artisan tools of your choice.'
    },
    'Farmer': {
      line1: 'You worked the land, tending crops and animals to sustain your community.',
      line2: 'Proficient in Animal Handling and Nature with carpenter tools.'
    },
    'Guard': {
      line1: 'You protected others as a guard, watchman, or member of the city watch.',
      line2: 'Proficient in Athletics and Perception with one gaming set.'
    },
    'Guide': {
      line1: 'You led others through dangerous terrain as a wilderness guide or scout.',
      line2: 'Proficient in Stealth and Survival with cartographer tools.'
    },
    'Merchant': {
      line1: 'You bought and sold goods, traveling trade routes to seek profit and opportunity.',
      line2: 'Proficient in Animal Handling and Persuasion with navigator tools.'
    },
    'Scribe': {
      line1: 'You recorded knowledge and maintained records as a professional scribe.',
      line2: 'Proficient in Investigation and Perception with calligrapher supplies.'
    },
    'Wayfarer': {
      line1: 'You wandered from place to place, living by your wits and cunning.',
      line2: 'Proficient in Insight and Stealth with thieves tools.'
    },

    // BGDIA (Baldur's Gate: Descent into Avernus) Backgrounds
    'Baldur\'s Gate Acolyte': {
      line1: 'You serve a deity in the city of Baldur\'s Gate, connected to its religious community.',
      line2: 'Proficient in Insight and Religion with knowledge of two languages.'
    },
    'Baldur\'s Gate Charlatan': {
      line1: 'You pose as a lost heir to Baldur\'s Gate nobility, skilled in deception and disguise.',
      line2: 'Proficient in Deception and Sleight of Hand with disguise kit and forgery kit.'
    },
    'Baldur\'s Gate Criminal': {
      line1: 'You operate in Baldur\'s Gate criminal underworld with connections to the Guild.',
      line2: 'Proficient in Deception and Stealth with gaming set and thieves tools.'
    },
    'Baldur\'s Gate Entertainer': {
      line1: 'You perform in Baldur\'s Gate venues, networking behind the scenes with patrons.',
      line2: 'Proficient in Acrobatics and Performance with disguise kit and musical instrument.'
    },
    'Baldur\'s Gate Folk Hero': {
      line1: 'You champion the common folk of Baldur\'s Gate against the wealthy patriars.',
      line2: 'Proficient in Animal Handling and Survival with artisan tools and land vehicles.'
    },
    'Baldur\'s Gate Guild Artisan': {
      line1: 'You are a skilled craftsperson operating within Baldur\'s Gate trade crews.',
      line2: 'Proficient in Insight and Persuasion with artisan tools and one language.'
    },
    'Baldur\'s Gate Hermit': {
      line1: 'You know the hidden slums and forgotten places of Baldur\'s Gate.',
      line2: 'Proficient in Medicine and Religion with herbalism kit and one language.'
    },
    'Baldur\'s Gate Noble': {
      line1: 'You are a patriar of Baldur\'s Gate, one of the city elite families.',
      line2: 'Proficient in History and Persuasion with gaming set and one language.'
    },
    'Baldur\'s Gate Outlander': {
      line1: 'You are a foreigner in Baldur\'s Gate, connected to immigrant communities.',
      line2: 'Proficient in Athletics and Survival with musical instrument and one language.'
    },
    'Baldur\'s Gate Sage': {
      line1: 'You gather information through Baldur\'s Gate rumor mill and publications.',
      line2: 'Proficient in Arcana and History with knowledge of two languages.'
    },
    'Baldur\'s Gate Sailor': {
      line1: 'You work the docks of Baldur\'s Gate, familiar with smuggling and cargo flow.',
      line2: 'Proficient in Athletics and Perception with navigator tools and water vehicles.'
    },
    'Baldur\'s Gate Soldier': {
      line1: 'You serve in the Flaming Fist or the Watch, defending Baldur\'s Gate.',
      line2: 'Proficient in Athletics and Intimidation with gaming set and land vehicles.'
    },
    'Baldur\'s Gate Urchin': {
      line1: 'You survived the streets of Baldur\'s Gate, knowing the Gateguides code.',
      line2: 'Proficient in Sleight of Hand and Stealth with disguise kit and thieves tools.'
    },
    'Faceless': {
      line1: 'You adventure behind the mask of a public persona, hiding your true identity.',
      line2: 'Proficient in Deception and Intimidation with disguise kit and one language.'
    },

    // AI (Acquisitions Incorporated) Backgrounds
    'Celebrity Adventurer\'s Scion': {
      line1: 'You are the child of a famous adventurer, living in the shadow of their legacy.',
      line2: 'Proficient in Perception and Performance with disguise kit and two languages.'
    },
    'Failed Merchant': {
      line1: 'You once ran a business that failed, but your connections remain valuable.',
      line2: 'Proficient in Investigation and Persuasion with artisan tools and one language.'
    },
    'Gambler': {
      line1: 'You live by chance and wit, knowing when to take risks and when to fold.',
      line2: 'Proficient in Deception and Insight with gaming set and one language.'
    },
    'Plaintiff': {
      line1: 'You have experience with legal proceedings, seeking justice or compensation.',
      line2: 'Proficient in Medicine and Persuasion with artisan tools and one language.'
    },
    'Rival Intern': {
      line1: 'You previously worked for a competitor, bringing insider knowledge to your new role.',
      line2: 'Proficient in History and Investigation with artisan tools and one language.'
    },

    // BGG (Baldur's Gate: Descent into Avernus) Backgrounds
    'Giant Foundling': {
      line1: 'You were raised by giants, giving you a unique perspective on the world.',
      line2: 'Proficient in Intimidation and Survival with Giant language and one other language.'
    },
    'Rune Carver': {
      line1: 'You inscribe mystical runes, channeling ancient power through your craft.',
      line2: 'Proficient in History and Perception with artisan tools and Giant language.'
    },

    // BMT (Book of Many Things) Backgrounds
    'Rewarded': {
      line1: 'Your life was transformed by unexpected fortune, granting you new opportunities.',
      line2: 'Proficient in Insight and Persuasion with gaming set and one language.'
    },
    'Ruined': {
      line1: 'You lost everything but survived, finding strength in the face of misfortune.',
      line2: 'Proficient in Stealth and Survival with gaming set and one language.'
    },

    // EGW (Explorer's Guide to Wildemount) Backgrounds
    'Augen Trust (Spy)': {
      line1: 'You serve as a spy for the secretive Augen Trust organization.',
      line2: 'Proficient in Deception and Stealth with thieves\' tools and disguise kit.'
    },
    'Cobalt Scholar (Sage)': {
      line1: 'You study the mysterious Cobalt Soul and its connection to magic.',
      line2: 'Proficient in Arcana and Investigation with knowledge of two languages.'
    },
    'Grinner': {
      line1: 'You are an entertainer and spy for the Golden Grin resistance.',
      line2: 'Proficient in Deception and Performance with thieves\' tools and musical instrument.'
    },
    'Luxonborn (Acolyte)': {
      line1: 'You were born with a connection to the Luxon, beacon of hope.',
      line2: 'Proficient in Insight and Religion with knowledge of two languages.'
    },
    'Myriad Operative (Criminal)': {
      line1: 'You work as an operative for the Myriad criminal syndicate.',
      line2: 'Proficient in Deception and Stealth with thieves\' tools and disguise kit.'
    },
    'Revelry Pirate (Sailor)': {
      line1: 'You sail with the Revelry pirates, bringing chaos to the seas.',
      line2: 'Proficient in Athletics and Perception with navigator\'s tools and vehicles (water).'
    },
    'Volstrucker Agent': {
      line1: 'You serve the Cerberus Assembly as a deadly Volstrucker agent.',
      line2: 'Proficient in Deception and Stealth with poisoner\'s kit and one language.'
    },

    // MOT (Mordenkainen's Tome of Foes) Backgrounds
    'Athlete': {
      line1: 'You trained your body for competition, excelling in physical challenges.',
      line2: 'Proficient in Acrobatics and Athletics with land vehicles and one language.'
    },

    // PSA (Planescape: Adventures in the Multiverse) Backgrounds
    'Inquisitor': {
      line1: 'You serve as an inquisitor of the church, investigating heresies.',
      line2: 'Proficient in Investigation and Religion with thieves\' tools and artisan tools.'
    },

    // PSI (Planescape: Infinity War) Backgrounds
    'Initiate': {
      line1: 'You are a member of the factionless Seekers, searching for truth.',
      line2: 'Proficient in Athletics and Intimidation with gaming set and land vehicles.'
    },
    'Initiate (Dissenter)': {
      line1: 'You rejected faction authority, becoming a dissenter seeking truth.',
      line2: 'Proficient in Athletics and Intimidation with gaming set and land vehicles.'
    },
    'Vizier': {
      line1: 'You interpret divine will through visions, guiding others to enlightenment.',
      line2: 'Proficient in History and Religion with artisan tools and musical instrument.'
    },
    'Vizier (Dissenter)': {
      line1: 'You rejected divine authority, becoming a dissenter with dangerous visions.',
      line2: 'Proficient in History and Religion with artisan tools and musical instrument.'
    },

    // SCC (Sword Coast Adventures) Backgrounds
    'Lorehold Student': {
      line1: 'You study at Strixhaven College, learning to manipulate magical energies.',
      line2: 'Proficient in History and Religion with thieves\' tools and two languages.'
    },
    'Prismari Student': {
      line1: 'You channel the raw power of Prismari, mastering its unpredictable energies.',
      line2: 'Proficient in Acrobatics and Performance with artisan tools and musical instrument.'
    },
    'Quandrix Student': {
      line1: 'You study the theoretical foundations of magic at Quandrix College.',
      line2: 'Proficient in Arcana and Nature with artisan tools and musical instrument.'
    },
    'Silverquill Student': {
      line1: 'You learn to harness the silver energies of Silverquill for magical scribing.',
      line2: 'Proficient in Acrobatics and Performance with herbalism kit and musical instrument.'
    },
    'Witherbloom Student': {
      line1: 'You commune with the natural world, learning to control its flora and fauna.',
      line2: 'Proficient in Nature and Survival with herbalism kit and musical instrument.'
    },

    // SatO (Saltmarsh) Backgrounds
    'Gate Warden': {
      line1: 'You guard a gate-town, steeped in planar energy and seeking truth.',
      line2: 'Proficient in Persuasion and Survival with gaming set and land vehicles.'
    },
    'Planar Philosopher': {
      line1: 'You seek enlightenment beyond the planes, studying their philosophical truths.',
      line2: 'Proficient in Arcana and Persuasion with gaming set and land vehicles.'
    },

    // TDCSR (Tal'Dorei Campaign Setting Reborn) Backgrounds
    'Ashari': {
      line1: 'You are a member of the Ashari people, protectors of the elemental balance.',
      line2: 'Proficient in Athletics and Survival with one language and one tool proficiency.'
    },
    'Clasp Member': {
      line1: 'You belong to the Clasp, a powerful criminal syndicate operating across Tal\'Dorei.',
      line2: 'Proficient in Deception and Stealth with thieves\' tools and one language.'
    },
    'Lyceum Scholar': {
      line1: 'You studied at the Alabaster Lyceum, Tal\'Dorei\'s most prestigious academy.',
      line2: 'Proficient in Arcana and History with two languages and access to academic resources.'
    },
    'Reformed Cultist': {
      line1: 'You once served a Betrayer God but have since renounced your dark past.',
      line2: 'Proficient in Deception and Religion with knowledge of one Betrayer God and one language.'
    },
    'Whitestone Rifle Corps': {
      line1: 'You trained with Whitestone\'s elite firearms unit, mastering revolutionary weapons.',
      line2: 'Proficient in Athletics and Perception with firearms and one language.'
    },
    'Variant Clasp Member (Myriad Operative)': {
      line1: 'You work for the sophisticated Myriad syndicate, rivals to the Clasp.',
      line2: 'Proficient in Deception and Stealth with thieves\' tools and one language.'
    },
    'Variant Whitestone Rifle Corps (Grey Hunter)': {
      line1: 'You are an elite Grey Hunter, serving the de Rolo family as special operatives.',
      line2: 'Proficient in Athletics and Stealth with firearms and one language.'
    },

    // ToA (Tomb of Annihilation) Backgrounds
    'Anthropologist': {
      line1: 'You study diverse cultures and societies, learning their customs and ways of life.',
      line2: 'Proficient in Insight and Religion with two languages of your choice.'
    },
    'Archaeologist': {
      line1: 'You explore ancient ruins and dungeons, uncovering the secrets of lost civilizations.',
      line2: 'Proficient in History and Survival with navigator\'s or cartographer\'s tools and one language.'
    },

    // WBtW (The Wild Beyond the Witchlight) Backgrounds
    'Feylost': {
      line1: 'You were lost in the Feywild as a child and raised by its magical creatures.',
      line2: 'Proficient in Performance and Survival with one language and one musical instrument.'
    },
    'Witchlight Hand': {
      line1: 'You work for the Witchlight Carnival, bringing joy and wonder to audiences.',
      line2: 'Proficient in Acrobatics and Performance with disguise kit or musical instrument.'
    }
  };

  return descriptions[backgroundName] || {
    line1: 'A unique background with its own skills and features.',
    line2: 'Click "View Details" to learn more about this background.'
  };
};

const getFallbackImage = (category) => {
  // Fallback placeholder images for each category
  const fallbacks = {
    'races': '/assets/compendium/images/races/placeholder.webp',
    'classes': '/assets/compendium/images/classes/placeholder.webp',
    'backgrounds': '/assets/compendium/images/backgrounds/Fallback/square/div_background5.jpg'
  };
  
  return fallbacks[category] || '/assets/icons/skill.svg';
};

export default SelectionCard;