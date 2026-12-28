# Art style: Toy blocks + night glow

![Style reference](style-reference.png)

Chosen by the owner on 2026-12-27 ("Blocky + night glow"), upgraded the same day to look richer.

## The rules
- **Characters are smooth cartoon figures** made of spheres, capsules, cones and tubes with soft velvety fur (`src/game/characters.ts`): big heads, big shiny eyes, round bodies. Check them up close with `npm run dev` and `/shadow-paw/preview.html`. Props use rounded toy blocks (`rblock()`), buildings use plain boxes.
- **Buildings have real fronts:** brick, concrete or glass, with window frames, sills, floors and lit or dark windows, painted in code in `src/game/textures.ts`. Windows stay the same size on every building (`tiledBox()`).
- **It is always night** until the sunrise at the end of a mission: a sky gradient with stars, a big moon with a halo, purple clouds, three layers of far skyline, and a street far below with street lights and moving car lights.
- **Light comes from glowing things:** windows, neon signs, eyes, coins, the kitten's beam. Bloom makes them shine. Keep point lights few so phones stay smooth.
- **Where you can land is always clear:**
  - Every roof (or plank) Miko can land on has a **thin, soft cyan edge** (`PALETTE.landable`). Keep it subtle: the owner found a bright edge glaring. Nothing else may use that color.
  - Background buildings are never close to the path at a similar height: they are either far away, much taller (walls), or much lower. `looksReachable()` in `src/game/world.ts` enforces this.
  - Anything that looks solid on a roof must be solid (chimneys, water tanks). Flat details only otherwise.
- **Colors come from `PALETTE`** in `src/game/style.ts`. Add new colors there, not inline.
- **Miko:** dark blue-gray cat with a round head, cream cheeks, chest, paws and tail tip, big yellow eyes with highlights that blink, whiskers, a red ninja headband with a silver plate, a red scarf with a silver paw badge. The ribbon ends flutter.
- **The Rat Gang:** lean, hunched street rats that look menacing but not scary: dark charcoal fur, a spiky back, a long pointy snout with sharp teeth, narrow glowing red eyes under angry brows, a purple bandit mask, one torn ear, a scar, clawed hands held up, and a long thin tail.
- **Brutus the Guard Dog:** a big grumpy brown bulldog with jowls, an underbite, angry brows, droopy ears and a spiked red collar. He wags his stubby tail once he is your friend.
- **The Cheese Twins:** chubby market rats with a cheese-wedge hat and an apron. Cheddar is orange, Brie is cream.
- **Big Cheese and his robot:** Big Cheese is a chubby brown market rat with a little gold crown. His robot is a chunky
  cheese block with holes, steel legs and fists, green visor eyes (red when it is about to stomp) and a glass dome on top.
  Glowing gold gears sit around its middle. Shockwaves are glowing orange rings.
- **Captain Gull:** a big white seagull with grey wings and black tips, an orange beak and a small navy captain's hat
  with a gold badge. Swirly eyes when dizzy.
- **The Harbour:** dark blue water with soft moving ripples and moonlight, wooden piers on dark posts, red-and-white
  buoys with a blinking green light, orange harbour cranes, and moored boats with warm cabin lights far from the path.
- **The Rat Ship:** a chunky brown wooden hull with a gold trim line and warm portholes, a cream sail, a black flag with
  a cheese wedge (white once they give up), dark cannons that get a yellow cork, and the Rat Captain in a pirate hat.
- **Waves** are blue walls of water with a pale foam top. **Whirlpools** are a turning white swirl with a dark middle.
- **Hidden stones** are almost invisible. With Cat-Sense they glow purple with a paw rune, and a purple glow rims the screen.
- **River Run:** currents are pale streaks sliding along the water the way it flows. Leaping fish are big friendly orange
  fish with a white tail. Fake stones look like the real wooden ones; with Cat-Sense they turn see-through red with an X.
- **Glide Cape:** Miko's red cape with a silver paw, folded on her back, spread wide while gliding.
- **Cheese presses** are grey steel blocks with yellow edges in a tall frame; the square under them glows when they shake.
  **Warm air** is a soft orange glow column with rings floating up from a soup pot.
- **Lantern Festival:** floating paper lanterns are red, orange and pink boxes with gold rims and a tassel. Zip lines are
  silver wires with little neon paper flags and green glowing signs on the poles. Fireworks are a pink rocket with a
  sparkly trail, then a burst of neon sparks. **Shade** is a very dark cat with a purple mask, seen only from far away.
- **The Night Market** (`setting: 'market'`): striped canvas awnings on the stall fronts, strings of glowing paper lanterns
  between roofs, and round spinning stall tops with striped canvas. Yarn hooks are glowing pink rings.
- **No two surfaces at exactly the same height** (that makes them flicker). Leave a small gap.
- **Danger is red** (`PALETTE.danger`): lookout rings, the fan blade tip, antenna lights.

![Characters](characters.png)
