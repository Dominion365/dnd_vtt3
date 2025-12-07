# Token Image System Documentation

This document describes the token image management system for the D&D VTT, which links creatures/monsters to their visual token representations.

## Overview

The token image system provides:
- Automatic image loading for creatures based on their names
- Fallback system for missing images
- Placeholder generation with creature-type-specific colors
- Image caching for performance
- Support for multiple image formats (PNG, JPG, WebP)

## Directory Structure

```
frontend/public/assets/tokens/
├── default/                    # Default fallback images
│   ├── token.png              # Generic token fallback
│   ├── humanoid.png           # Humanoid creature fallback
│   ├── dragon.png             # Dragon creature fallback
│   ├── aberration.png         # Aberration fallback
│   ├── beast.png              # Beast fallback
│   ├── celestial.png          # Celestial fallback
│   ├── construct.png          # Construct fallback
│   ├── elemental.png          # Elemental fallback
│   ├── fey.png                # Fey fallback
│   ├── fiend.png              # Fiend fallback
│   ├── giant.png              # Giant fallback
│   ├── monstrosity.png        # Monstrosity fallback
│   ├── ooze.png               # Ooze fallback
│   ├── plant.png              # Plant fallback
│   └── undead.png             # Undead fallback
│
├── humanoid/                  # Humanoid creature tokens
│   ├── goblin.png
│   ├── orc.png
│   └── ...
│
├── dragon/                    # Dragon tokens
│   ├── dragon-red-adult.png
│   ├── dragon-blue-ancient.png
│   └── ...
│
├── aberration/                # Aberration tokens
│   ├── beholder.png
│   ├── mind-flayer.png
│   └── ...
│
└── [other creature types]/    # Additional creature type folders
```

## Image Naming Conventions

Token images should follow these naming rules:

1. **Lowercase with hyphens**: Convert creature names to lowercase and replace spaces/special characters with hyphens
   - "Goblin" → `goblin.png`
   - "Dragon, Red Adult" → `dragon-red-adult.png`
   - "Mind Flayer" → `mind-flayer.png`

2. **Organize by creature type**: Place images in the appropriate creature type folder
   - Humanoids go in `humanoid/`
   - Dragons go in `dragon/`
   - etc.

3. **Supported formats**: PNG, JPG, or WebP
   - PNG recommended for transparency
   - WebP for best compression
   - JPG for photographs

## Adding New Token Images

### Method 1: Manual Addition

1. Prepare your token image:
   - Recommended size: 200x200 to 512x512 pixels
   - Square aspect ratio
   - PNG format with transparency preferred
   - Circular composition works best

2. Name the file according to conventions:
   ```javascript
   import { normalizeMonsterName } from './utils/imageUtils';
   
   // Example: "Beholder" becomes "beholder"
   const filename = normalizeMonsterName("Beholder"); // returns "beholder"
   ```

3. Place the file in the appropriate directory:
   ```
   frontend/public/assets/tokens/{creature-type}/{filename}.png
   ```

### Method 2: Programmatic Addition

```typescript
import { getTokenImagePath, normalizeMonsterName } from '../utils/imageUtils';

// Get the expected path for a creature
const path = getTokenImagePath("Dragon, Red Adult", "dragon");
// Returns: "/assets/tokens/dragon/dragon-red-adult.png"

// Add your image to this location
```

## Using Token Images in Code

### In Components

```typescript
import { useTokenImage } from '../hooks/useTokenImage';

function MyComponent({ monsterName, creatureType }) {
  const { imageUrl, isLoading, isError, isPlaceholder } = useTokenImage({
    monsterName,
    creatureType,
    useInitialPlaceholder: true
  });

  return (
    <img 
      src={imageUrl} 
      alt={monsterName}
      className={isPlaceholder ? 'placeholder' : 'loaded'}
    />
  );
}
```

### In Token Entities

```typescript
import { Token } from '../components/VTT/layers/EntityLayer';

<Token
  id="monster-1"
  x={100}
  y={100}
  name="Goblin"
  creatureType="humanoid"
  tokenImage="/assets/tokens/humanoid/goblin.png"
  showHealthBar={true}
  hp={7}
  maxHp={7}
/>
```

### Direct Image Loading

```typescript
import { loadTokenImage } from '../utils/imageUtils';

const tokenImage = await loadTokenImage("Beholder", "aberration");
console.log(tokenImage.url);        // Actual image URL or fallback
console.log(tokenImage.isLoaded);   // true when loaded
console.log(tokenImage.error);      // true if primary image failed
```

## Fallback System

The system uses a multi-tier fallback approach:

1. **Primary Image**: Looks for creature-specific image in type folder
   - `/assets/tokens/{type}/{normalized-name}.png`

2. **Type Fallback**: If primary fails, uses creature type default
   - `/assets/tokens/default/{type}.png`

3. **Generic Fallback**: If type default fails, uses generic token
   - `/assets/tokens/default/token.png`

4. **Placeholder Generation**: If all images fail, generates a colored placeholder with the creature's first initial

## Placeholder Colors

Each creature type has a distinct color for generated placeholders:

```typescript
const CREATURE_TYPE_COLORS = {
  humanoid: '#8b5cf6',    // Purple
  dragon: '#ef4444',      // Red
  aberration: '#9333ea',  // Dark Purple
  beast: '#84cc16',       // Lime
  celestial: '#fbbf24',   // Amber
  construct: '#6b7280',   // Gray
  elemental: '#06b6d4',   // Cyan
  fey: '#ec4899',         // Pink
  fiend: '#dc2626',       // Dark Red
  giant: '#78716c',       // Stone
  monstrosity: '#f97316', // Orange
  ooze: '#22c55e',        // Green
  plant: '#65a30d',       // Olive
  undead: '#1e293b',      // Dark Slate
};
```

## Image Caching

The system automatically caches loaded images in memory to improve performance:

- First load triggers image fetch
- Subsequent requests use cached version
- Cache persists for session duration
- Use `clearImageCache()` to reset if needed

```typescript
import { clearImageCache, preloadTokenImages } from '../utils/imageUtils';

// Preload images for better UX
preloadTokenImages([
  { name: "Goblin", type: "humanoid" },
  { name: "Dragon, Red Adult", type: "dragon" },
]);

// Clear cache if needed
clearImageCache();
```

## Performance Optimization

### Preloading

Preload commonly used tokens when entering a game session:

```typescript
import { preloadTokenImages } from '../utils/imageUtils';

// In your game initialization
useEffect(() => {
  const encounterMonsters = [
    { name: "Goblin", type: "humanoid" },
    { name: "Orc", type: "humanoid" },
    { name: "Wolf", type: "beast" },
  ];
  
  preloadTokenImages(encounterMonsters);
}, []);
```

### Lazy Loading

The `useTokenImage` hook automatically lazy-loads images and shows placeholders during loading.

## Monster Data Integration

### Sample Monsters

Update monster data to include token images:

```typescript
// frontend/src/data/sampleMonsters.ts
export const sampleMonsters = [
  {
    id: '1',
    name: 'Goblin',
    type: 'humanoid',
    tokenImage: '/assets/tokens/humanoid/goblin.png',
    // ... other properties
  },
];
```

### Type Definitions

Token properties in [`vtt.types.ts`](frontend/src/types/vtt.types.ts:1):

```typescript
export interface Token {
  id: string;
  name: string;
  image?: string;           // Custom image URL
  tokenImage?: string;      // Creature-specific token
  creatureType?: string;    // For fallback determination
  // ... other properties
}
```

## Best Practices

### Image Specifications

- **Size**: 200x200 to 512x512 pixels (square)
- **Format**: PNG with transparency (preferred) or WebP
- **File size**: Keep under 500KB for performance
- **Composition**: Centered, circular-friendly design
- **Background**: Transparent or solid color

### Organization

1. Always place images in the correct creature type folder
2. Use consistent naming (lowercase, hyphen-separated)
3. Provide default fallbacks for each creature type
4. Test images at different zoom levels

### Development Workflow

1. Design or source token image
2. Process to correct size and format
3. Name according to convention
4. Place in appropriate folder
5. Test in VTT interface
6. Verify fallback behavior

## Troubleshooting

### Image Not Loading

1. Check file path matches naming convention
2. Verify file is in correct creature type folder
3. Ensure file extension is supported (.png, .jpg, .webp)
4. Check browser console for 404 errors
5. Clear cache and reload

### Placeholder Showing Instead of Image

1. Verify image file exists at expected path
2. Check image file is accessible (not corrupted)
3. Ensure image format is supported
4. Review browser network tab for loading errors

### Performance Issues

1. Reduce image file sizes (compress or resize)
2. Use WebP format for better compression
3. Implement preloading for session monsters
4. Clear cache periodically during development

## File References

Key files in the token image system:

- [`frontend/src/utils/imageUtils.ts`](frontend/src/utils/imageUtils.ts:1) - Core image utilities
- [`frontend/src/hooks/useTokenImage.ts`](frontend/src/hooks/useTokenImage.ts:1) - React hook for loading images
- [`frontend/src/components/VTT/layers/EntityLayer.tsx`](frontend/src/components/VTT/layers/EntityLayer.tsx:1) - Token rendering component
- [`frontend/src/components/Game/ContentBrowser.tsx`](frontend/src/components/Game/ContentBrowser.tsx:1) - Monster browser with images
- [`frontend/src/data/sampleMonsters.ts`](frontend/src/data/sampleMonsters.ts:1) - Sample monster data
- [`frontend/src/types/vtt.types.ts`](frontend/src/types/vtt.types.ts:1) - Type definitions