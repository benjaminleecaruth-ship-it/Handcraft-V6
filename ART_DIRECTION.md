# Art Direction

Visual target: premium cinematic 2.5D record shop.

This version uses the latest generated visuals as the actual scene backgrounds:
- `scene/exterior_master.png`
- `scene/interior_master.png`
- `scene/door_transition.png`

The characters are not six pasted frames. Reid and the cat are SVG rigs with separate head/body/arm/tail/leg pieces animated with eased transforms. This creates smoother motion than simple pose swapping while avoiding the old blurry PNG sprite problem.

For a future even-higher-end version, replace the rigged SVG characters with transparent 24–32 frame animation sequences or rigged GLB models.
