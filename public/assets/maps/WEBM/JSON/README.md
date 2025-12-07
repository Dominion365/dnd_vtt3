# Map Wall Data JSON Files

This folder contains wall collision data for VTT maps in Foundry VTT format.

## Adding Wall Data for Your Maps

To add wall data for a map:

1. Create a JSON file named exactly like your map ID (e.g., `cascade-pool-grasslands.json`)
2. Use this format:

```json
{
  "name": "Your Map Name",
  "width": 1920,
  "height": 1080,
  "grid": { "size": 55, "distance": 5 },
  "walls": [
    {
      "_id": "unique-id",
      "c": [x1, y1, x2, y2],
      "move": 20,
      "sight": 0,
      "sound": 0,
      "door": 0,
      "ds": 0
    }
  ]
}
```

## Wall Properties

- `c`: Coordinates [x1, y1, x2, y2] - start and end points of the wall
- `move`: Movement blocking (20 = blocks movement, 0 = allows movement)
- `sight`: Vision blocking (20 = blocks sight, 0 = transparent)
- `sound`: Sound blocking (20 = blocks sound, 0 = allows sound)
- `door`: Door type (0 = wall, 1 = door, 2 = secret door)
- `ds`: Door state (0 = closed, 1 = open, 2 = locked)

## Exporting from Foundry VTT

If you have a Foundry VTT scene:

1. In Foundry VTT, go to the Scene
2. Right-click the scene in the sidebar
3. Export to JSON
4. Copy the exported JSON file here
5. Rename it to match your map ID

The app will automatically load the JSON file if it exists, or use embedded defaults otherwise.