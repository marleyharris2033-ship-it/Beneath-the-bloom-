# Beneath the Bloom

Prototypes for *Beneath the Bloom*: a cosy farm and town game with real-time expeditions beneath an ancient tree.

## Play
- `prototypes/Starting-valley.html` — **Rootwood Valley**, the starting world: your home and farm, the Ancient Tree and its glowing root hollow, the settlement crystal, the town site with its four reserved plots, the river and the forest. Walk with a drag anywhere on the screen (or WASD / arrow keys), and tap the button (or press E / Space) to look or talk. Particle effects: blossom petals, falling leaves, fireflies, pollen, chimney and campfire smoke, embers, root-hollow motes, crystal sparkles, river glints and ripples, footstep dust, butterflies and drifting cloud shadows. A full day passes in six minutes; tap the clock to skip ahead. Entering the tree opens the Hollow prototype.
- `prototypes/Hollow-expedition.html` — the first expedition into the Hollow.

Each prototype is a single file that works offline: open it in a phone or desktop browser.

## Rebuilding the valley
The valley's code lives in `src/valley/`. After changing it, run:

```
python3 tools/build_valley.py
```

This packs the sprites the valley uses into one atlas and writes `prototypes/Starting-valley.html`. Requires Python 3 with Pillow.

## Art
- `assets/pixel-crawler/` — sheets from **Pixel Crawler – Free Pack** by Anokolisa, recoloured to the Art Bible palette with `tools/recolour_pixel_crawler.py`. The licence allows commercial use and changes; the assets may not be sold on their own. Credit is optional but appreciated: Anokolisa (https://anokolisa.itch.io).
- The farmer, Flickit and villager stand-ins come from the atlas already in the Hollow prototype.
