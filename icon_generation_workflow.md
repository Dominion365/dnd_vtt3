# Icon Generation & Processing Workflow

This document outlines the systematic process for creating, processing, and integrating high-quality D&D-style item icons into the compendium.

## 1. Directory Structure

All generated assets are managed within the following structure:

- **Source PNGs (Archives):** `public/assets/icons/generated/raw_pngs/`
    - Contains the original unedited output from the AI generator.
- **Processed WebPs (Live Assets):** `public/assets/icons/generated/`
    - Separated by category folders:
        - `armor/`
        - `weapons/`
        - `gear/`
        - `tools/`
        - `instruments/`

## 2. Generation Process

### Prompt Strategy
Future icons are generated using a "Direct Object on White" approach to improve transparency results.

**Standard Prompt Template:**
> "A high quality, digital painting of [ITEM NAME], [DESCRIPTION], D&D equipment style, Fantasy RPG asset, isolated on a **solid flat white background**, detailed, painterly style, soft lighting. 512x512."

### Generation Workflow
1. Identify missing items using `src/utils/find_missing_icons.js`.
2. Generate images in batches (approx. 10 per session due to quota).
3. Temporary Storage: Generated images are initially stored in the `brain` artifacts directory.

## 3. Image Processing Script

The script `src/utils/process_images.py` automates the conversion from PNG to transparent WebP.

### Core Logic
- **Background Removal:** Detects "white" pixels (R, G, B > 235) and set their Alpha channel to 0.
- **Archiving:** Automatically moves the original `.png` to `public/assets/icons/generated/raw_pngs/` to preserve a master copy.
- **WebP Conversion:** Saves the result as a `.webp` file for optimal web performance.

### Execution
Run the following command from the project root:
```powershell
python src/utils/process_images.py
```

## 4. Integration

### Mapping
New icons are mapped by name in `src/config/itemIcons/DnDItemIconMappings.js`.
- Append to the appropriate object (e.g., `DND_WEAPON_ICONS`, `DND_ARMOR_ICONS`).
- Always use the `.webp` path.

### UI Display
The `ItemsView.jsx` component dynamically retrieves these icons using `getDnDItemIcon(item.name)`. It includes a fallback mechanism to handle any missing files gracefully.
