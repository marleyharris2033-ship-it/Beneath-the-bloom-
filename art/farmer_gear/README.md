# Gear on the farmer (the user's ChatGPT art, 1 Dec 2026)

- `headgear.png` (128×224, 4 columns × 7 rows of 32×32): default hair, Straw Hat, Leather Cap, Stone Helm, Iron Helm, Flower Crown, Wooden Shield; columns face down, left, right, up. Every piece's bottom line is y = 24.
- `worn_armour.png` (128×288): the farmer wearing Fiber Tunic, Leather Vest, Bark Armour, Iron Chestplate, Wool Cloak, Fiber Boots, Leather Boots, Iron Boots, Wooden Shield (rows), facing down, left, right, up.

`tools/art/farmer_layers.py` takes the straw hat and hair off every farmer frame, records where the head is in each frame, and turns `worn_armour.png` into armour and boot layers that follow every animation. The game puts hair or headgear and the shield on the head anchor.
