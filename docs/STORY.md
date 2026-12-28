# Ninja Cat: Shadow Paw (working title)

## Decisions so far
- New game, built fresh, hosted free on GitHub Pages.
- 3D (owner chose on 2026-12-27). Engine to be picked for 3D (Three.js or Babylon.js), wrapped with Capacitor for app stores, works offline.
- Mostly single player: story missions plus free play. Multiplayer is a stretch goal.
- Anyone with the link can play. Kid-safe: no ads, no chat, no data collection.
- Agents may make any change on their own; every pull request auto-merges once the checks pass.
- Story v3 agreed in principle 2026-12-27: brother twist kept, revealed AFTER the final boss fight.
- Easy, Medium and Hard modes.
- Art style: "Blocky + night glow" (owner chose option 5 on 2026-12-27). Chunky block shapes, dark night city,
  glowing windows, neon signs and soft bloom. Reference image: docs/style-reference.png. Engine: Three.js
  (see docs/ART_STYLE.md).
- Two big bosses per chapter, linked in a power chain (see below). Owner confirmed 2 per chapter (10 total) on 2026-12-27.

## The story

### Who is Miko?
Miko is a house cat who lives with a kid named Sam. Years ago Sam found Miko as a tiny kitten
alone on a rooftop in a storm, wearing a little red scarf with a silver paw symbol on it.

### The secret
Grandma Owl recognises the scarf. It belongs to the **Shadow Paw Clan**, secret ninja cats who protected
the city's animals for hundreds of years and vanished in one night ten years ago. Miko is the last kitten
of the clan. Grandma Owl trains Miko.

### The problem
A masked cat called **Shade** leads the Rat Gang and is collecting the five **Clan Stones**. With all five,
Shade can wake the **Moon Lantern** on the clock tower and trap the city in **endless night**.

### The twist (revealed only after the final boss fight)
Shade is **Kuro, Miko's big brother**. He was left behind the night the clan vanished and grew up alone and angry.
Chapters 3 and 4 drop small clues (Shade knows clan moves; a torn red scarf thread at the Rat Ship).

### The ending
1. Miko barely beats Shade in the final fight using every power. Shade's mask falls off.
2. Both see the same red scarf and silver paw. They realise they are brothers.
3. Kuro is still angry ("Nobody came for me!") and runs to wake the Moon Lantern alone.
4. Miko does not fight again. Every friend from the Friends book arrives: rescued kittens, Brutus, Chef Raccoon,
   Pigeon, the otters, Grandma Owl. They show Kuro he can have friends too.
5. Kuro lets go of the Moon Lantern. The brothers set off to find what happened to the clan (sequel hook).

### The secret-identity rule
Sam must never find out Miko is a ninja. Every mission ends before sunrise.

## The power chain
Each chapter has two bosses. You need the power from the boss before to (barely) beat the next one,
and the new power opens the path through the next chapter's problems.
Bosses are never hurt: they get dizzy, give up, and some become friends later.

| Ch | Place | Problem in the way | Boss | Beat it by using | Power you win |
|---|---|---|---|---|---|
| 1 | Rooftops | Learn the basics | Brutus the Guard Dog | Sneaking, make him bump into things | Double Jump |
| 1 | Rooftops | Water tower too high | Squeaks the Rat Scout | Double Jump | Wall Run |
| 2 | Night Market | Tall walls between stalls | The Cheese Twins | Wall Run | Grappling Yarn |
| 2 | Night Market | | Big Cheese in his cheese robot | Grappling Yarn to pull out its gears | Glide Cape |
| 3 | Harbour and River | Wide gaps over water | Captain Gull the seagull | Glide Cape chase in the sky | Splash Dash (run on water) |
| 3 | Harbour and River | | The Rat Ship | Splash Dash to reach and climb the ship | Cat-Sense (see hidden things) |
| 4 | Old Town and Dojo | Hidden doors and traps | The Stone Guardian | Cat-Sense to find its glowing weak spots | Shadow Dash |
| 4 | Old Town and Dojo | | Shade's Shadow Clones | Shadow Dash through the fakes to find the real one | Moon Paw (final clan power) |
| 5 | Clock Tower | A giant tower full of moving gears | The Gear Keeper | Every power so far | none |
| 5 | Clock Tower top | | **Shade (final boss)** | Every power, three rounds | The truth, then the ending |

Brutus and Captain Gull later join the Friends book and help in the ending.

## Easy, Medium and Hard
| | Easy | Medium | Hard |
|---|---|---|---|
| Hearts | 6 | 4 | 3 |
| Bosses | Slower, show where they will attack | Normal | Faster, one extra attack |
| Checkpoints | Halfway through every boss fight | Before each boss | Start of each mission |
| Sunrise timer | Very long | Normal | Short |
| Help | Hint arrow, Grandma Owl gives tips | Tips if you get stuck | No tips |
| Reward | Normal | Normal | Golden belt and secret outfit |
The player can switch mode at any time from the pause menu.

## How Miko gets stronger (progress)
1. **Boss powers** (table above): the main story path.
2. **Ninja belts:** white, yellow, green, blue, red, black, earned by finishing chapters.
3. **Three skill paths:** Shadow (sneaking), Wind (speed and gliding), Heart (rescued animals help you).
4. **Gadget workshop** (Chef Raccoon): smoke puffs, yarn decoys, night-vision mask, bought with coins.
5. **Friends book:** every animal helped or befriended. Friends give side missions and appear in the ending.
6. **Cat-alog:** photos of animals and secret places.
7. **Home base:** Sam's attic fills with trophies, map pieces and kittens' drawings.

## Boss fights are cat vs dog, not head-stomping (owner decision 2026-12-27)
The owner does not want Mario-style "jump on the head" boss fights. Bosses are fought like a real cat fight:
- **Moods you can see:** calm (prowling), ANGRY (red glowing eyes, steam from the nose, shaking, growl), CHARGING,
  DAZED (stars), TIRED (panting, tongue out), SEARCHING ("?" when he loses you), and FURIOUS below half health.
- **Hide:** a crate between you and the boss blocks his view. He loses you and his anger cools down.
- **Fight back:** paw claws (F; three in a row is a big hit) and the pounce-dash (SHIFT+F).
  Pouncing right when he is angry is a COUNTER: it cancels his charge and dazes him.
- **Use the arena:** a charge that hits a crate leaves him DAZED (double damage). A charge that misses leaves him TIRED.
- **Clear feedback:** health bar with numbers, an anger meter, damage numbers, flashes, knockback and screen shake.
- Nobody gets hurt for real: a beaten boss gives up and becomes a friend.

## Chapter 2, Mission 1: the Cheese Twins (built 2026-12-28)
- **Place:** the Night Market. Striped stall roofs, strings of paper lanterns, spinning round stall tops.
- **Cheddar and Brie** sit on two tall lookout towers in the market square. One rolls giant cheese wheels at Miko (jump them).
  The towers are too high for a double jump: Wall Run along the paw wall next to a tower, jump off onto the top,
  and the twin is CORNERED. Claw them. The other twin lobs stinky cheese balls (red ring) to help.
  After three hits the cornered twin slides down a pole and the twins swap jobs. When one gives up, the other is FURIOUS.
- They give up, share their cheese, and drop the scroll. **Grappling Yarn:** jump near a glowing pink hook and press
  jump again: the yarn swings Miko to it and flings her on.

## Chapter 2, Mission 2: Big Cheese's Robot (built 2026-12-28)
- **Place:** the cheese factory at the back of the Night Market. Cheese presses that shake, then slam down.
  A pulley lantern: a yarn hook that slides along a wire, so you time the swing.
- **Big Cheese**, the boss of the market rats (chubby, with a little gold crown), drives a giant cheese robot.
  It stomps after Miko. When it lifts a foot it STOMPS and a shockwave ring rolls across the floor: jump it.
  After two stomps it OVERHEATS: steam, and its glowing gears pop out. They are too high to claw, so Miko jumps near the
  robot and presses jump again: the Grappling Yarn yanks a gear out. With half the gears gone it is FURIOUS
  (faster, three stomps). When the last gear is out the robot sits down, Big Cheese climbs out and waves a white napkin.
- **Glide Cape:** jump, double jump, then press jump once more to open the cape: Miko floats down slowly and flies far.
  Warm air rising from food stalls lifts her up while the cape is open. The last part of the mission has gaps too wide
  for a double jump and one too wide even for gliding without the warm air.

## Chapter 2, Mission 3: the Lantern Festival (built 2026-12-28, the end of Chapter 2)
- **Place:** the festival over the canal. No boss: a race across the water using every Chapter 2 power.
- **New:** floating paper lanterns that rise out of the canal (ride one up, hop off before it drifts away),
  zip lines (jump to grab the wire and slide down; jump to let go), and fireworks that whoosh up and pop
  (don't glide or slide through a burst). Press jump while gliding to close the cape and drop onto a roof.
- **Story:** Big Cheese let slip that a masked cat paid him. At the end a masked cat watches Miko from a far roof by the
  harbour, then vanishes: Shade, heading for Chapter 3.

## Chapter 3, Mission 1: Captain Gull (built 2026-12-28)
- **Place:** the Harbour at night: wooden piers on posts, dark shiny water, moored boats. Falling in the water sends
  Miko back (cats can't swim). Bobbing buoys to hop across, and a harbour crane that swings a platform around.
- **Captain Gull,** the proudest seagull on the docks, with a little captain's hat, flies a loop over the fish-market
  pier, right over the tops of the warm-air chimneys. He drops smelly fish (red rings) on Miko when she is on the pier.
  To catch him, Miko rides a chimney's warm air up with her Glide Cape and waits at the top: when he flies through
  her, she TAGS him and he is dizzy. Half his tags gone = FURIOUS (faster, two fish at a time).
  Out of tags, he lands, laughs, and gives back the scroll. He will join the Friends book.
- **Splash Dash:** keep running and Miko runs on top of the water; stop and she sinks. The way on is a tunnel under an
  old warehouse, just above the waves: too low to walk into, too tall to fly over.

## Chapter 3, Mission 2: the Rat Ship (built 2026-12-28)
- **Place:** the harbour basin. Rolling waves to jump while running on the water, and whirlpools that pull you in.
- **The Rat Ship** sails back and forth across the basin. Its cheese cannons fire at Miko on the water (red rings).
  Splash Dash across, double jump onto the deck, and claw each cannon to CORK it. Every few seconds the ship creaks,
  then rocks on a big wave: jump right then, or slide off into the water. With most cannons corked the crew panics
  (faster, more rocking). All corked: the Rat Captain waves a white flag.
- **Clue:** on the mast, a torn thread of red scarf with a silver stitch, just like Miko's.
- **Cat-Sense:** press C (or SENSE) to see hidden things for 5 seconds, then it rests for a moment. Hidden stepping
  stones lead up the Sea Fort and across to the watchtower where the kitten is.

## Chapter 3, Mission 3: River Run, the chapter finale (built 2026-12-28)
- **Place:** the river from the harbour up to the Old Town gate. No boss: a race that uses every Chapter 3 power.
- **Currents** push Miko sideways while she Splash Dashes on the water, towards a whirlpool. Lean against them.
- **Leaping fish** jump across a long dock. Wait until one splashes down, then run past.
- **The tide** moves the river up and down. At high tide the low dock goes under water, so keep running across it.
- **Fake stones:** on the stone path some stones look real but are not solid. Cat-Sense shows the truth: purple stones
  are real, red ones with an X are fake.
- **Shade** watches from a tower past the gate. In the ending story he runs straight up the wall into Old Town (a
  clan move). Next stop: Chapter 4.

## Rat Gang lookouts (owner decision 2026-12-27)
The player can either escape them or get rid of them:
- **Escape:** sneak past while a lookout walks away.
- **Get rid of them:** pounce on its head or use the **paw swipe**. The first hit makes it dizzy (spinning stars).
  A second hit while dizzy chases it away: it runs home to the Rat Gang and is gone for the rest of the mission.
- Bumping into a lookout that is not dizzy sends Miko back to the last checkpoint.
- Nobody gets hurt. Chasing lookouts away is counted on the mission's end screen.

## Mission types
Sneak, rescue, delivery, help the city, boss, race the sun.

## Free play
Explore the city, glide, do tricks, find coins, secrets and animals to photograph.

## Kid-safety rules
No ads, no chat, no data collection, no real names. Feedback goes through a grown-up and GitHub (see docs/FEEDBACK.md). Cartoon action only: nobody gets hurt, bosses get dizzy and give up.
Getting caught sends Miko back to the last checkpoint.

## Status
Story v3, agreed with the owner on 2026-12-27. Add to this file in the same pull request as the content it describes.
