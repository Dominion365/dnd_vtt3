const fs = require('fs');

// Read data
const spells = JSON.parse(fs.readFileSync('temp-spells.json', 'utf8'));
const icons = JSON.parse(fs.readFileSync('temp-icons.json', 'utf8'));

// Get unique spells (prefer XPHB/PHB versions)
const uniqueSpells = new Map();
spells.forEach(s => {
  const key = s.name;
  if (!uniqueSpells.has(key) || s.source === 'XPHB' || s.source === 'PHB') {
    uniqueSpells.set(key, s);
  }
});

// Organize icons by category
const iconsByCategory = {
  acid: icons.filter(i => i.includes('/acid/')),
  air: icons.filter(i => i.includes('/air/')),
  control: icons.filter(i => i.includes('/control/')),
  death: icons.filter(i => i.includes('/death/')),
  defensive: icons.filter(i => i.includes('/defensive/')),
  earth: icons.filter(i => i.includes('/earth/')),
  fire: icons.filter(i => i.includes('/fire/')),
  holy: icons.filter(i => i.includes('/holy/')),
  life: icons.filter(i => i.includes('/life/')),
  light: icons.filter(i => i.includes('/light/')),
  lightning: icons.filter(i => i.includes('/lightning/')),
  movement: icons.filter(i => i.includes('/movement/')),
  nature: icons.filter(i => i.includes('/nature/')),
  perception: icons.filter(i => i.includes('/perception/')),
  sonic: icons.filter(i => i.includes('/sonic/')),
  symbols: icons.filter(i => i.includes('/symbols/')),
  time: icons.filter(i => i.includes('/time/')),
  unholy: icons.filter(i => i.includes('/unholy/')),
  water: icons.filter(i => i.includes('/water/'))
};

// School to category mapping for fallbacks
const schoolCategoryMap = {
  'A': ['defensive', 'symbols', 'light'],  // Abjuration
  'C': ['nature', 'symbols', 'fire'],      // Conjuration  
  'D': ['perception', 'symbols', 'light'], // Divination
  'E': ['control', 'symbols'],             // Enchantment
  'I': ['symbols', 'control', 'light'],    // Illusion
  'N': ['death', 'unholy', 'symbols'],     // Necromancy
  'T': ['symbols', 'nature', 'control'],   // Transmutation
  'V': ['fire', 'lightning', 'light']      // Evocation
};

// Enhanced icon finding function
function findBestIcon(spell) {
  const name = spell.name.toLowerCase();
  const desc = (spell.entries ? JSON.stringify(spell.entries) : '').toLowerCase();
  const damageTypes = spell.damageInflict || [];
  const school = spell.school;
  
  // Helper to search icons by keywords
  function searchIcons(categories, keywords, preferredTerms = []) {
    for (const cat of categories) {
      const catIcons = iconsByCategory[cat] || [];
      
      // First try preferred terms
      for (const term of preferredTerms) {
        const matches = catIcons.filter(i => i.toLowerCase().includes(term.toLowerCase()));
        if (matches.length > 0) {
          return matches[Math.floor(Math.random() * Math.min(3, matches.length))];
        }
      }
      
      // Then try general keywords
      for (const keyword of keywords) {
        const matches = catIcons.filter(i => i.toLowerCase().includes(keyword.toLowerCase()));
        if (matches.length > 0) {
          return matches[Math.floor(Math.random() * Math.min(3, matches.length))];
        }
      }
    }
    return null;
  }
  
  // Damage type mapping (highest priority)
  if (damageTypes.includes('fire')) {
    return searchIcons(['fire'], ['fire', 'flame', 'burn'], ['projectile', 'explosion', 'fireball']);
  }
  if (damageTypes.includes('cold')) {
    return searchIcons(['water'], ['ice', 'frost', 'cold', 'snow'], ['projectile', 'shard', 'snowflake']);
  }
  if (damageTypes.includes('lightning') || damageTypes.includes('thunder')) {
    return searchIcons(['lightning'], ['bolt', 'lightning', 'strike'], ['bolt-forked', 'bolt-strike']);
  }
  if (damageTypes.includes('acid')) {
    return searchIcons(['acid'], ['acid', 'dissolve'], ['projectile', 'stream']);
  }
  if (damageTypes.includes('necrotic')) {
    return searchIcons(['death', 'unholy'], ['skull', 'death', 'necrotic'], ['hand', 'strike']);
  }
  if (damageTypes.includes('radiant')) {
    return searchIcons(['light', 'holy'], ['light', 'beam', 'ray', 'radiant'], ['star', 'explosion']);
  }
  if (damageTypes.includes('poison')) {
    return searchIcons(['acid', 'nature'], ['poison', 'venom', 'toxic'], ['projectile', 'spray']);
  }
  if (damageTypes.includes('psychic')) {
    return searchIcons(['control', 'unholy'], ['mind', 'psychic', 'mental'], ['beam', 'tendril']);
  }
  
  // Spell name pattern matching
  if (name.includes('fire') || name.includes('flame') || name.includes('burn')) {
    return searchIcons(['fire'], ['fire', 'flame', 'burn'], ['projectile', 'explosion']);
  }
  if (name.includes('ice') || name.includes('frost') || name.includes('freez') || name.includes('cold')) {
    return searchIcons(['water'], ['ice', 'frost', 'cold'], ['projectile', 'barrier']);
  }
  if (name.includes('lightning') || name.includes('thunder') || name.includes('shock')) {
    return searchIcons(['lightning'], ['bolt', 'lightning'], ['strike', 'forked']);
  }
  if (name.includes('heal') || name.includes('cure') || name.includes('restor')) {
    return searchIcons(['life', 'holy'], ['heal', 'cross', 'heart'], ['cross', 'heart']);
  }
  if (name.includes('shield') || name.includes('armor') || name.includes('ward') || name.includes('protect')) {
    return searchIcons(['defensive'], ['shield', 'barrier'], ['shield-barrier']);
  }
  if (name.includes('summon') || name.includes('conjure')) {
    return searchIcons(['nature', 'symbols'], ['elemental', 'creature', 'summon'], []);
  }
  if (name.includes('illusion') || name.includes('image') || name.includes('phantasm')) {
    return searchIcons(['symbols', 'control'], ['illusion', 'phantom', 'image'], []);
  }
  if (name.includes('charm') || name.includes('enchant')) {
    return searchIcons(['control'], ['charm', 'hypnosis', 'control'], ['hypnosis']);
  }
  if (name.includes('fear') || name.includes('frighten')) {
    return searchIcons(['control'], ['fear', 'fright'], ['fear-fright']);
  }
  if (name.includes('detect') || name.includes('see') || name.includes('sense') || name.includes('scry')) {
    return searchIcons(['perception'], ['eye', 'see', 'vision'], ['eye']);
  }
  if (name.includes('light') || name.includes('daylight') || name.includes('radiant')) {
    return searchIcons(['light'], ['light', 'beam', 'ray'], ['orb', 'beam']);
  }
  if (name.includes('dark')) {
    return searchIcons(['air'], ['smoke', 'fog', 'dark'], ['fog-gas']);
  }
  if (name.includes('fly') || name.includes('levitate') || name.includes('float')) {
    return searchIcons(['control', 'movement'], ['flight', 'wing', 'levitate'], ['buff-flight']);
  }
  if (name.includes('hold') || name.includes('paralyze') || name.includes('stun')) {
    return searchIcons(['control'], ['hold', 'stun', 'paralyze'], ['debuff-energy-hold']);
  }
  if (name.includes('invisible') || name.includes('hide')) {
    return searchIcons(['perception', 'control'], ['stealth', 'shadow', 'invisible'], ['silhouette-stealth']);
  }
  if (name.includes('misty') || name.includes('fog') || name.includes('cloud')) {
    return searchIcons(['air'], ['fog', 'smoke', 'mist', 'cloud'], ['fog-gas-smoke']);
  }
  if (name.includes('wall') || name.includes('barrier')) {
    return searchIcons(['defensive', 'earth'], ['barrier', 'wall'], ['barrier']);
  }
  if (name.includes('missile') || name.includes('arrow') || name.includes('bolt')) {
    return searchIcons(['unholy', 'fire', 'light'], ['missile', 'projectile'], ['projectile']);
  }
  if (name.includes('dispel') || name.includes('counterspell') || name.includes('antimagic')) {
    return searchIcons(['defensive', 'symbols'], ['deflect', 'barrier'], ['shield-barrier-deflect']);
  }
  if (name.includes('teleport') || name.includes('dimension') || name.includes('gate')) {
    return searchIcons(['movement', 'symbols'], ['portal', 'gate'], ['portal']);
  }
  if (name.includes('haste') || name.includes('slow') || name.includes('stop')) {
    return searchIcons(['time', 'movement'], ['time', 'clock', 'hour'], ['clock']);
  }
  if (name.includes('wish') || name.includes('miracle')) {
    return searchIcons(['symbols', 'light'], ['star', 'symbol'], ['star']);
  }
  
  // School-based fallback with variety
  const schoolCategories = schoolCategoryMap[school] || ['symbols'];
  
  // Try school categories with any keyword match
  for (const cat of schoolCategories) {
    const catIcons = iconsByCategory[cat];
    if (catIcons && catIcons.length > 0) {
      return catIcons[Math.floor(Math.random() * catIcons.length)];
    }
  }
  
  // Last resort - use any random icon from entire collection
  if (icons && icons.length > 0) {
    return icons[Math.floor(Math.random() * icons.length)];
  }
  
  // Absolute fallback (should never happen)
  return 'public/assets/icons/magic/symbols/rune-sigil-green.webp';
}

// School icon mapping
const schoolMap = {
  A: 'abjuration',
  C: 'conjuration',
  D: 'divination',
  E: 'enchantment',
  I: 'illusion',
  N: 'necromancy',
  T: 'transmutation',
  V: 'evocation'
};

// Create mapping
const mapping = {};
const sortedSpells = Array.from(uniqueSpells.values()).sort((a, b) => a.name.localeCompare(b.name));

sortedSpells.forEach(spell => {
  const icon = findBestIcon(spell);
  mapping[spell.name] = {
    icon: icon,
    fallback: `public/assets/icons/schools/${schoolMap[spell.school]}.svg`,
    school: spell.school
  };
});

// Save mapping
fs.writeFileSync('spell-icon-mapping-output.json', JSON.stringify(mapping, null, 2));

// Statistics
const uniqueIcons = new Set(Object.values(mapping).map(m => m.icon));
console.log('✓ Created improved spell icon mapping');
console.log('  Total spells:', Object.keys(mapping).length);
console.log('  Unique icons used:', uniqueIcons.size);
console.log('  Coverage:', Math.round((uniqueIcons.size / Object.keys(mapping).length) * 100) + '%');