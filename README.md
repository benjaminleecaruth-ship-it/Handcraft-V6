# Handcrafted Records Cinematic

This is the rebuilt cinematic version using the newer generated visuals as the base art direction.

## Deploy to Vercel

This folder is a no-build static deployment. That avoids the npm dependency install issue.

Upload the contents of this folder to GitHub so the repo root contains:

```txt
index.html
app.js
style.css
records-data.js
vercel.json
scene/
records/
```

When importing into Vercel:

```txt
Framework Preset: Other / Static
Install Command: leave blank
Build Command: leave blank
Output Directory: leave blank or .
```

Do not add `package.json`, `node_modules`, or `dist` for the static deployment.

## What is included

- cinematic exterior visual
- cinematic interior visual
- working Step Inside button
- audio playback and ambience
- searchable 389-record concept crate
- Pick One For Me
- Search The Stacks
- guided demo mode
- fluid SVG-rig Reid-inspired shopkeeper
- fluid SVG-rig orange cat
- lyric bubbles
- parallax/mouse depth
- Vercel static config
