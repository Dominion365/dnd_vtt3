# Fablecraft-Style Transparent UI System

This document describes the authentic Fablecraft-inspired glassmorphism UI design implemented in the D&D VTT.

## Overview

The UI system uses a transparent glass aesthetic inspired by Fablecraft, featuring:
- **Transparent Glass Panels**: 60-85% opacity with frosted glass effect
- **Backdrop Blur**: Strong blur effect behind UI elements
- **Floating Modular Design**: UI elements as separate floating panels
- **Adaptive Tinting**: Subtle color tints (blue/purple/amber)
- **Minimal Chrome**: Clean, unobtrusive interface
- **Map-First Design**: UI never fully blocks the background

## CSS Classes

### Core Glass Classes

Located in [`frontend/src/index.css`](frontend/src/index.css:80)

#### `.fablecraft-glass`
Standard glass panel for most UI elements.

```css
.fablecraft-glass {
  background: rgba(30, 41, 59, 0.65);           /* 65% opacity dark slate */
  backdrop-filter: blur(20px);                   /* Strong blur */
  -webkit-backdrop-filter: blur(20px);          /* Safari support */
  border: 1px solid rgba(255, 255, 255, 0.1);   /* Subtle border */
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37); /* Soft shadow */
}
```

**Usage**: Sidebars, content panels, toolbars

#### `.fablecraft-glass-elevated`
Enhanced glass for important UI elements.

```css
.fablecraft-glass-elevated {
  background: rgba(30, 41, 59, 0.75);           /* 75% opacity */
  backdrop-filter: blur(24px);                   /* Extra blur */
  -webkit-backdrop-filter: blur(24px);          
  border: 1px solid rgba(255, 255, 255, 0.2);   /* More visible border */
  box-shadow: 0 12px 40px 0 rgba(0, 0, 0, 0.5); /* Deeper shadow */
}
```

**Usage**: Modals, dialogs, important overlays

### Utility Classes

```css
.fablecraft-toolbar {
  /* Minimal toolbar styling */
  padding: 0.5rem;
  gap: 0.5rem;
}

.fablecraft-sidebar {
  /* Compact sidebar */
  padding: 1rem;
  max-width: 320px;
}

.fablecraft-compact {
  /* Reduced padding for space efficiency */
  padding: 0.75rem;
}
```

## Component Implementation

### Panel Component

[`frontend/src/components/UI/Panel.tsx`](frontend/src/components/UI/Panel.tsx:1)

```typescript
<Panel 
  title="Content Browser"
  className="fablecraft-glass"
  compact={true}
>
  {/* Panel content */}
</Panel>
```

**Features**:
- Compact mode with reduced padding
- Minimal text sizes (text-sm)
- Clean borders (border-white/10)
- Simplified shadows

### Modal Component

[`frontend/src/components/UI/Modal.tsx`](frontend/src/components/UI/Modal.tsx:1)

```typescript
<Modal
  isOpen={isOpen}
  onClose={handleClose}
  title="Dialog Title"
>
  {/* Modal content */}
</Modal>
```

**Features**:
- Floating glass card design
- `fablecraft-glass-elevated` styling
- Semi-transparent backdrop
- Centered positioning
- Minimal decorative elements

## Design Principles

### 1. Transparency First
- All panels use 60-85% opacity
- Never fully block the map
- Maintain readability through blur effects
- Use backdrop-filter for proper glass effect

### 2. Minimal Chrome
- Reduce unnecessary decorative elements
- Use subtle borders (1px, white/10-20%)
- Avoid heavy gradients
- Keep shadows soft and natural

### 3. Adaptive Design
- Panels adjust to content
- Compact mode for space efficiency
- Responsive to viewport size
- Smart positioning to avoid overlap

### 4. Color Palette
- **Primary Background**: `rgba(30, 41, 59, 0.65)` (Dark Slate)
- **Borders**: `rgba(255, 255, 255, 0.1-0.2)` (White with transparency)
- **Shadows**: `rgba(0, 0, 0, 0.37-0.5)` (Soft black)
- **Text**: White with various opacity levels

## Browser Compatibility

### Backdrop Filter Support
The system uses both standard and webkit-prefixed backdrop-filter:

```css
backdrop-filter: blur(20px);
-webkit-backdrop-filter: blur(20px);
```

**Supported Browsers**:
- ✅ Chrome 76+
- ✅ Safari 9+ (with webkit prefix)
- ✅ Firefox 103+
- ✅ Edge 79+

**Fallback**: For unsupported browsers, the background color provides adequate visibility without blur.

## Usage Examples

### Creating a Glass Panel

```typescript
import { Panel } from '../components/UI/Panel';

<Panel 
  title="Initiative Tracker"
  className="fablecraft-glass fablecraft-compact"
>
  <div className="space-y-2">
    {/* Initiative entries */}
  </div>
</Panel>
```

### Creating a Glass Modal

```typescript
import { Modal } from '../components/UI/Modal';

<Modal
  isOpen={showSettings}
  onClose={() => setShowSettings(false)}
  title="Settings"
>
  <div className="space-y-4">
    {/* Settings form */}
  </div>
</Modal>
```

### Custom Glass Element

```typescript
<div className="fablecraft-glass rounded-lg p-4">
  <h3 className="text-sm font-medium text-white/90 mb-2">
    Custom Element
  </h3>
  <div className="text-xs text-white/70">
    Content goes here
  </div>
</div>
```

## Performance Considerations

### Backdrop Filter Performance

Backdrop-filter is GPU-accelerated but can impact performance with:
- Multiple overlapping glass elements
- Very large blur radii
- Frequent animations

**Optimization Tips**:
1. Limit number of glass panels visible simultaneously
2. Use moderate blur values (20-24px max)
3. Avoid animating backdrop-filter
4. Consider will-change for animated panels

```css
.animated-glass {
  will-change: transform;
  /* Avoid: will-change: backdrop-filter; */
}
```

## Accessibility

### Contrast and Readability
- Text uses sufficient contrast (white/90 on dark backgrounds)
- Important text uses white/100
- Secondary text uses white/70
- Disabled text uses white/50

### Focus States
All interactive elements have visible focus states:

```css
.glass-button:focus {
  outline: 2px solid rgba(99, 102, 241, 0.5);
  outline-offset: 2px;
}
```

## Customization

### Adjusting Opacity

```css
/* More transparent */
.custom-glass-light {
  background: rgba(30, 41, 59, 0.5);  /* 50% opacity */
}

/* More opaque */
.custom-glass-heavy {
  background: rgba(30, 41, 59, 0.85); /* 85% opacity */
}
```

### Adjusting Blur

```css
/* Light blur */
.custom-glass-light-blur {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

/* Heavy blur */
.custom-glass-heavy-blur {
  backdrop-filter: blur(32px);
  -webkit-backdrop-filter: blur(32px);
}
```

### Color Tinting

```css
/* Blue tint */
.glass-blue {
  background: rgba(37, 99, 235, 0.65);
}

/* Purple tint */
.glass-purple {
  background: rgba(139, 92, 246, 0.65);
}

/* Amber tint */
.glass-amber {
  background: rgba(245, 158, 11, 0.65);
}
```

## Best Practices

### Do's ✅
- Use glass panels for all UI elements
- Keep panels compact and minimal
- Allow map to show through UI
- Use consistent opacity levels
- Test readability at various zoom levels
- Use backdrop-filter for proper glass effect

### Don'ts ❌
- Don't use solid backgrounds
- Don't block entire map with UI
- Don't use heavy decorative elements
- Don't animate backdrop-filter
- Don't stack too many glass layers
- Don't use opacity without backdrop-filter

## File References

Key files implementing the Fablecraft UI:

- [`frontend/src/index.css`](frontend/src/index.css:80) - Core glass CSS classes
- [`frontend/src/components/UI/Panel.tsx`](frontend/src/components/UI/Panel.tsx:1) - Glass panel component
- [`frontend/src/components/UI/Modal.tsx`](frontend/src/components/UI/Modal.tsx:1) - Glass modal component
- [`frontend/src/styles/theme.ts`](frontend/src/styles/theme.ts:1) - Theme configuration
- [`frontend/src/components/VTT/VTTLayout.tsx`](frontend/src/components/VTT/VTTLayout.tsx:1) - Main VTT layout with glass panels

## Visual Examples

### Standard Glass Panel
```
┌─────────────────────────────┐
│ ░░░░░░░░░░░░░░░░░░░░░░░░░ │ ← 65% opacity dark slate
│ ░  Title             [X] ░ │ ← 1px white/10 border
│ ░─────────────────────── ░ │ ← Backdrop blur 20px
│ ░  Content here         ░ │ ← Map visible through glass
│ ░                        ░ │ ← Soft shadow
│ ░░░░░░░░░░░░░░░░░░░░░░░░░ │
└─────────────────────────────┘
```

### Elevated Glass Modal
```
     ┌───────────────────┐
     │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │ ← 75% opacity
     │ ▓  Dialog     ▓ │ ← 1px white/20 border
     │ ▓─────────────▓ │ ← Backdrop blur 24px
     │ ▓  Content    ▓ │ ← Deeper shadow
     │ ▓  [Cancel]   ▓ │
     │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
     └───────────────────┘