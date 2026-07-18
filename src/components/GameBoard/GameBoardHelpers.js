/**
 * Helper function to get correct video path for all map types
 * @param {string} mapName - The name of the map
 * @returns {string} The path to the video file
 */
export const getMapVideoPath = (mapName) => {
  const normalizedMapName = mapName ? String(mapName).replace(/\\/g, '/') : '';
  const normalizedMapNameLower = normalizedMapName.toLowerCase().split('?')[0];

  // Saved games and browser refresh recovery can hold older full asset paths.
  // Normalize the demo village maps before the generic "full path" return below.
  if (normalizedMapNameLower.includes('/assets/campaign/demo_village/village/oakhaven-3d-roofed-gameplay') ||
    normalizedMapNameLower.includes('campaign/demo_village/village/oakhaven-3d-roofed-gameplay')) {
    return '/assets/campaign/demo_village/village/oakhaven-3d-roofed-gameplay.webp';
  }

  if (normalizedMapNameLower.includes('/assets/campaign/demo_village/village/oakhaven-3d-roofless-gameplay') ||
    normalizedMapNameLower.includes('campaign/demo_village/village/oakhaven-3d-roofless-gameplay')) {
    return '/assets/campaign/demo_village/village/oakhaven-3d-roofless-gameplay.webp';
  }

  if (normalizedMapNameLower.includes('/assets/campaign/demo_village/whispering_woods/whispering-woods-old-trail-camp') ||
    normalizedMapNameLower.includes('campaign/demo_village/whispering_woods/whispering-woods-old-trail-camp')) {
    return '/assets/campaign/demo_village/whispering_woods/whispering-woods-old-trail-camp.png';
  }

  if (normalizedMapNameLower.includes('/assets/campaign/demo_village/whispering_woods/whispering-woods-moonwell-ruins') ||
    normalizedMapNameLower.includes('campaign/demo_village/whispering_woods/whispering-woods-moonwell-ruins')) {
    return '/assets/campaign/demo_village/whispering_woods/whispering-woods-moonwell-ruins.png';
  }

  if (normalizedMapNameLower.includes('/assets/campaign/demo_village/mountain_pass/mountain-pass-cave-covered') ||
    normalizedMapNameLower.includes('campaign/demo_village/mountain_pass/mountain-pass-cave-covered')) {
    return '/assets/campaign/demo_village/mountain_pass/mountain-pass-cave-covered.png';
  }

  if (normalizedMapNameLower.includes('/assets/campaign/demo_village/mountain_pass/mountain-pass-cave-roofless') ||
    normalizedMapNameLower.includes('campaign/demo_village/mountain_pass/mountain-pass-cave-roofless')) {
    return '/assets/campaign/demo_village/mountain_pass/mountain-pass-cave-roofless.png';
  }

  // If mapName is already a full path (starts with /), a local electron URL,
  // a data URL, or an absolute http(s) URL, return it as-is.
  if (mapName && (
    mapName.startsWith('/') ||
    mapName.startsWith('local://') ||
    mapName.startsWith('data:') ||
    mapName.startsWith('http://') ||
    mapName.startsWith('https://')
  )) {
    return mapName;
  }

  if (mapName === 'map1_vid') {
    return '/assets/maps/WEBM/VIDEO/map1_vid.webm';
  }

  // D&D fantasy maps
  const dndMaps = {
    // Gauntlet Arena Maps
    'Fighting_Arena_Day-UHD_gridless': '/assets/maps/WEBM/VIDEO/Fighting_Arena_Day-UHD_gridless.webm',
    'Fighting_Arena_Night-UHD_gridless': '/assets/maps/WEBM/VIDEO/Fighting_Arena_Night-UHD_gridless.webm',
    'Fighting_Arena_Fiery_Night-UHD_gridless': '/assets/maps/WEBM/VIDEO/Fighting_Arena_Fiery_Night-UHD_gridless.webm',
    'Infernal_Arena_gridless_muted': '/assets/maps/WEBM/VIDEO/Infernal_Arena_gridless_muted.webm',
    // D&D Fantasy Maps
    'cascade-pool-grasslands': '/assets/maps/WEBM/VIDEO/Cascade_Pool-Grasslands_gridless_muted.webm',
    'dragons-pride': '/assets/maps/WEBM/VIDEO/Dragons_Pride_gridless_muted.webm',
    'ruby-sanctum-holo-dragon': '/assets/maps/WEBM/VIDEO/Ruby_Sanctum_holo_dragon_gridless_muted.webm',
    'ruby-sanctum-no-dragon': '/assets/maps/WEBM/VIDEO/Ruby_Sanctum_no_dragon_gridless_muted.webm',
    // Raider Camp Maps
    'raider-camp-cave-empty': '/assets/maps/WEBM/VIDEO/Raider_Camp_Cave_gridless_muted.webm',
    'raider-camp-cave': '/assets/maps/WEBM/VIDEO/Raider_Camp_Cave_gridless_muted.webm',
    'raider-camp-ravine': '/assets/maps/WEBM/VIDEO/Raider_Camp_Ravine_gridless_muted.webm',
    'raider-camp-ravine-night': '/assets/maps/WEBM/VIDEO/Raider_Camp_Ravine_night_gridless_muted.webm',
    // Halls of Spidergod Cult Maps
    'halls-spidergod-1-4': '/assets/maps/WEBM/VIDEO/1_Foyer_2_Shrine_3_Ritual_Chamber_4_Hallway-Halls_of_The_Spidergod_Cult__gridless_muted.webm',
    'halls-spidergod-5-6-10-11': '/assets/maps/WEBM/VIDEO/5_6_Jail_Chambers_10_Cultists_Quarters_Mess_Hall_11_Tunnel-Halls_of_The_Spidergod_Cult__gridless_muted.webm',
    'halls-spidergod-7-8': '/assets/maps/WEBM/VIDEO/7_8_Intriguing_Chamber-Halls_of_The_Spidergod_Cult_gridless_muted.webm',
    'halls-spidergod-9-12': '/assets/maps/WEBM/VIDEO/9_12_Spider_dragon\'s_Cavern_Halls_of_The_Spidergod_Cult_gridless_muted.webm',
    // The Old Witch's Shack Maps
    'tows-1-5-8': '/assets/maps/WEBM/VIDEO/TOWS_1-5_8_gridless_muted.webm',
    'tows-6-7-16-18': '/assets/maps/WEBM/VIDEO/TOWS_6-7_16-18_gridless_muted.webm',
    'tows-9-15': '/assets/maps/WEBM/VIDEO/TOWS_9-15_gridless_muted.webm',
    'tows-19-24': '/assets/maps/WEBM/VIDEO/TOWS_19-24_gridless_muted.webm',
    'tows-25-27': '/assets/maps/WEBM/VIDEO/TOWS_25-27_gridless_muted.webm',
    // Other Maps
    'sigil-sanctum-ruined-first-floor': '/assets/maps/WEBM/VIDEO/The_Sigil_Sanctum_Ruined_First_Floor_gridless_muted.webm',
    // Campaign Maps
    'campaign/demo_village/village/oakhaven-3d-roofed-gameplay': '/assets/campaign/demo_village/village/oakhaven-3d-roofed-gameplay.webp',
    'campaign/demo_village/village/city1-fortress': '/assets/campaign/demo_village/village/city1-fortress.webp',
    'campaign/demo_village/whispering_woods/whispering-woods-old-trail-camp': '/assets/campaign/demo_village/whispering_woods/whispering-woods-old-trail-camp.png',
    'campaign/demo_village/whispering_woods/whispering-woods-moonwell-ruins': '/assets/campaign/demo_village/whispering_woods/whispering-woods-moonwell-ruins.png',
    'campaign/demo_village/mountain_pass/mountain-pass-cave-covered': '/assets/campaign/demo_village/mountain_pass/mountain-pass-cave-covered.png',
    'campaign/demo_village/mountain_pass/mountain-pass-cave-roofless': '/assets/campaign/demo_village/mountain_pass/mountain-pass-cave-roofless.png'
  };

  if (dndMaps[mapName]) {
    return dndMaps[mapName];
  }

  // Default to old path for other maps
  return `/assets/maps/WEBM/VIDEO/${mapName}.webm`;
};

/**
 * Convert hex color to RGB string
 * @param {string} hex - Hex color code
 * @returns {string} RGB string "r, g, b"
 */
export const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : '255, 255, 255';
};

/**
 * Convert hex color to RGBA string
 * @param {string} hex - Hex color code
 * @param {number} alpha - Alpha value (0-1)
 * @returns {string} RGBA string "rgba(r, g, b, a)"
 */
export const hexToRgba = (hex, alpha) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return `rgba(255, 255, 255, ${alpha})`;
  return `rgba(${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}, ${alpha})`;
};

/**
 * Point-in-polygon test using ray casting
 * @param {number} x - X coordinate
 * @param {number} y - Y coordinate
 * @param {Array} polygon - Array of points {x, y}
 * @returns {boolean} True if point is inside polygon
 */
export const isPointInPolygon = (x, y, polygon) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y;
    const xj = polygon[j].x, yj = polygon[j].y;

    const intersect = ((yi > y) !== (yj > y))
      && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
};
