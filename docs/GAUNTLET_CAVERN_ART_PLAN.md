# Gauntlet Settlement Cavern Art Plan

## Goal

Create a single high-resolution painted cavern background for the Gauntlet settlement screen, then layer buildable settlement elements on top as transparent PNG overlays.

The background should feel like an empty refuge at the beginning of a run. Progression should come from overlays, not from structures baked into the base painting.

## Master Background Spec

- Resolution: `3840 x 2160`
- Aspect ratio: `16:9`
- View: slightly elevated `3/4` environment view
- Style: painted fantasy environment art
- State: empty cavern only
- Readability: clear negative space for overlays
- Use: background plate behind settlement building overlays

## Current Background Pass

- File: `public/assets/campaign/gauntlet/settlement/cavern/cavern-bg-empty-v1.png`
- Generated size: `1672 x 941`
- Status: first usable painted plate
- Notes: the composition has broad buildable stone shelves, a central floor clearing, a right-side platform, and several crystal-lit alcoves. This is good enough for UI integration and overlay planning, but a final production pass can still be regenerated or upscaled later.

## Scene Direction

The cavern should read as a believable underground refuge with:

- a broad central floor clearing
- upper wall alcoves and shelves
- a few mid-level stone ledges
- one central communal zone
- one open training floor
- one dry storage or vault hollow
- one water feature or reflective pool
- one or two natural light sources such as a crack, crystal glow, or shaft of pale light

The background should not include:

- shrines
- bookshelves
- furniture
- banners
- market stalls
- crates
- forged architecture
- permanent camp infrastructure
- characters
- text or symbols tied to any one building choice

## Camera And Lighting

- Camera height should favor readable placement surfaces over cinematic distortion
- Perspective should support layered overlays with only mild foreshortening
- Lighting should be moody but readable
- Main ambient light should be cool
- A restrained warm secondary bounce is acceptable near the central floor
- Contrast should stay moderate so future overlay art remains legible

## Slot Layout

These slots match the current stronghold system and should remain stable across art and UI integration.

| Slot ID | Build Zone | X | Y | Scale | Z | Surface Notes |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `shrine_1` | Oath Alcove | 15% | 43% | 0.92 | 3 | Left wall alcove with a shallow stone platform |
| `magic_1` | Library Shelf | 35% | 27% | 0.96 | 3 | High shelf with enough wall behind it for vertical props |
| `healing_1` | Vial Nook | 70% | 35% | 0.92 | 3 | Upper-right plateau with a narrow but readable landing |
| `merchant_1` | Trade Hollow | 11% | 60% | 1.00 | 4 | Lower-left clearing for a stall, broker, or compact kiosk |
| `magic_2` | Pactstone Cleft | 45% | 43% | 0.96 | 4 | Mid-cavern stone lip suited for a rune stone or ritual object |
| `prestige_1` | Triumph Rise | 39% | 57% | 1.02 | 5 | Center-left floor rise with strong visual importance |
| `prestige_2` | Resonance Stand | 58% | 52% | 1.02 | 5 | Center-right counterpart to the triumph platform |
| `shrine_2` | Fate Dais | 68% | 49% | 0.96 | 4 | Mid-right ritual platform or carved shelf |
| `resource_1` | Vault Hollow | 35% | 76% | 1.08 | 6 | Lower-mid storage recess near the cavern drop |
| `social_1` | Campfire Ring | 50% | 63% | 1.14 | 7 | Main central communal area, widest floor footprint |
| `combat_1` | Training Floor | 83% | 64% | 1.10 | 6 | Open right-side floor space with room for racks or sparring props |

## Overlay Rules

Each building slot should use the same anchor point across all tiers.

Recommended layers per slot:

1. `base` shadow or ground contact layer
2. `structure` main building or artifact art
3. `fx` optional glow, smoke, aura, sparks, or banners

The simplest working version only needs the `structure` layer.

## Overlay Naming Convention

Suggested file structure:

```text
public/assets/campaign/gauntlet/settlement/
  cavern/
    cavern-bg-empty-4k.webp
    cavern-slot-guide.webp
  overlays/
    shrine_unbroken_oath/
      tier-1.png
      tier-2.png
      tier-3.png
    arcanum_library/
      tier-1.png
      tier-2.png
      tier-3.png
```

## Overlay Art Rules

- Transparent PNG
- Same camera perspective as the background
- Same lighting direction as the background
- Built to sit on the slot's ground plane
- No extra background painted into the asset
- No large glow that hides nearby slots
- Tier upgrades should visually replace the earlier tier, not stack on top of it unless intentionally designed that way

## Occlusion And Depth

For the polished version, add one foreground rock mask layer so some buildings can feel embedded in the cavern rather than pasted on top.

Suggested future support:

- `cavern-foreground-mask.png`
- optional depth groupings based on slot `z`
- soft shadow pass under placed structures

## Production Order

1. Lock slot anchors and surface shapes
2. Generate the empty 4K cavern plate
3. Produce a slot-guide version of the same image for internal alignment
4. Build Tier 1 overlays for all slots
5. Integrate image background and overlays in UI
6. Build Tier 2 and Tier 3 overlays
7. Add depth polish, glow, and ambient effects

## Recommended First Prompt

```text
Use case: stylized-concept
Asset type: game base-building background
Primary request: a high-resolution empty cavern interior for a fantasy stronghold progression screen
Scene/backdrop: a vast subterranean refuge, wide 16:9 composition, slightly elevated 3/4 view, natural stone shelves, alcoves, ledges, central floor clearing, a few visually readable build sites, but no man-made structures yet
Subject: empty cavern environment only
Style/medium: painted fantasy environment art, polished game concept art
Composition/framing: clear negative space for future building overlays, readable depth from foreground to back wall, strong silhouette shapes, no top-down map view
Lighting/mood: moody but readable, cool cave ambience with restrained warm reflected light
Color palette: slate stone, muted teal mineral light, restrained amber warmth
Constraints: empty cavern only, no buildings, no props, no text, no characters, no UI
Avoid: clutter, extreme fog, heavy darkness, fisheye perspective, flat map look
```

## Notes For Implementation

- Keep the slot anchor data separate from the art asset path
- The background should remain stable even if individual buildings change
- All mutually exclusive buildings in the same slot should reuse the same anchor and footprint
