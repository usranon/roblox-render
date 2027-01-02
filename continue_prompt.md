# Continue my animated story project

I make second-person animated stories for YouTube ("What If You..."). Read this and the attached files, then greet me briefly and wait for my instruction. Don't build anything yet. When I say "just answer" or "don't build", only answer.

## How we work
- Files in my repo: `save_kit.py`, `continue_prompt.md`, `render.yml`, `sfx.py`, `engine.js` (core, rarely changes), `kit.js` (my reusable scenes and props), `shots.js` (one per video), `story.json`. The job runs `cat engine.js kit.js shots.js > film.js`.
- When I ask for a script, give me `script.md`, `story.json` and `shots.js` together, without asking me to approve a plan first unless I ask for one. Then I make the voice and run `align` (or `align_mm`), then `board`, then `render`.
- Time scenes with `L.at('spoken phrase', fallbackFraction)`, so you don't need `data.js`. Use clean, unique anchor phrases without apostrophes/punctuation when possible.
- Use the catalogue first. Write new code only for what is missing, and tell me what is new.
- New code goes in `shots.js`. Mark anything reusable so the align job saves it into `kit.js` and this file (`save_kit.py`). Don't ask me to paste it. Put it after `const L = ...`, assign to `L.name`, and use `L.tools`, not outside variables:
  `// @kit name` / `// @doc L.name(): how to use it` / code / `// @end`, each marker on its own line.
- One-off things stay unmarked. Reusing a saved name replaces that item.
- **Outline parameter rule:** In `T.box`, `T.ball`, `T.cyl`, `T.torus`, `T.part`, always pass a **number** for `outline` (e.g. `0.02`, `0.015`, or `0` for none) — never `true` or `false`.
- This file lives in my repo; I download the latest copy from there for a new chat.
- I attach `engine.js` or `kit.js` only when something breaks or needs changing.
- `shots.js` must not declare a name that `engine.js` or `kit.js` uses (`town`, `pal`, `guy`, `mayor`, `bun`, `prop`, `sun`, `sky`, `KIT` and others).

## story.json (required by align.py and sfx.py)
The file must be named exactly `story.json`. One `script` item = one spoken phrase = one shot.

    {
      "title": "Short Story Title",
      "language": "en",
      "script": [
        ["N", "First short spoken phrase,"],
        ["N", "second short spoken phrase."]
      ],
      "cues": [
        { "sfx": "tap", "word": "phrase", "nth": 0, "delay": 0.0, "vol": 0.16 }
      ]
    }

- The words must match `script.md` exactly, with no expression tags.
- Keep phrases to about 2-4 seconds (roughly 4-10 words). Split longer sentences.
- A cue `word` must appear in the script; `nth` counts its repeats from 0.
- `sfx` names: click, pop, breeze, bark, tap, knock, chime, snap, crash, rumble, boing, whoosh, clang, hiss, thud, thunder, zap, boom, boom_big, siren, ricochet, glass, crack, rush, ding.

## script.md (ready to paste into Gemini 3.8 TTS)
- The transcript is pasted as is: narration only, no title, headings, notes, or scene directions.
- Put sustained delivery/emotion (warm, deadpan, whispered, nervous, etc.) in a **separate Style instructions** line — NEVER inline in the transcript, because Gemini 3.8 treats text verbatim and reads emotion tags aloud.
- Only use valid point-in-time angle-bracket tags inline: `<short pause>`, `<long pause>`, `<breath>`, `<sigh>`, `<gasp>`, `<chuckle>`, `<laugh>`, `<cough>`, `<throat-clearing>`. Keep them sparse.
- Never use square-bracket emotion tags like `[excited]` (ignored on Gemini 3.8).
- Spoken words must match `story.json` exactly (tags excluded).

## shots.js
    const L = KIT(LOOK.init());
    { // block scope: no name clashes with the engine or renderer
    // sets, characters and props made once here
    // one entry per phrase: [first words, fallback 0-1, set, action(t, u), camera]
    const S = [ ... ];
    const starts = S.map(s => L.at(s[0], s[1]));
    L.film(S.map((s, i) => {
      const t0 = i ? starts[i] : 0;
      return { t: t0, set: s[2], act: t => s[3](t, t - t0), cams: [s[4]] };
    }), { maxShot: 60 });
    }

- Items marked `// @kit` go inside the block too, after `const L`.
- Never declare a name at the outer level apart from `L` (the engine already uses `T` and others).
- `L.cam.at(...)` and `L.cam.close(...)` already return camera functions. Do not wrap them in another function. Set `.blur` on what they return.
- Fallback = (number of words before the phrase) / (total words).
- Make characters and props once, not inside `act`. Every prop is hidden again each frame.
- Call order: `put`, `stance`, `gesture`, `face`, then attach held items.

## Standing rule: adult world
- My main character is about 20 unless I describe him differently. Make everything around him adult life: real furniture, grown-up colours, plenty of detail. No child-sized MC, no nursery-style or kindergarten-style rooms. School means high school.

## Catalogue
Every `shots.js` starts with `const L = KIT(LOOK.init());`

**Sets**
- `L.town()`: sunny small-town street with houses and trees. Sidewalk z -5 to -2, road z -2 to 5, houses behind.
- `L.coast()`: big city and beach with shops, moving cars, palms, umbrellas, boats. Road z -8.5 to -3.5, promenade -3.5 to 4.5, sand 5 to 13, sea beyond; towers on the -z side. Shop pavement z -14.28 to -8.5; `set.userData.shops['BAKERY']` gives `{x,z}` (also FLOWERS, ICE CREAM, SURF SHOP, CAFE, BOOKS, FRUIT, TOYS, SHOES, CLOTHES). Place props/beds near `z -12.55` and keep cameras on the pavement at `z -9.2 to -9.6` aiming toward `-z` so cars never clip corners.
- `L.room({wall:[a,b], floor:[a,b]})`, `L.street({sky})`: older, flatter look.

**Characters**
- `L.mc()`: my main character (updated adult proportions, crimson hoodie with kangaroo pocket, zipper seam & curved drawstrings, dark indigo baggy pants, red/white sneakers, off-white trim — no yellow cuffs). Always use for "you".
- `L.actor({top,bottom,shoes,outfit,hair,hairColor,tie,glasses,beard,lashes,accent})`; outfit: hoodie, cardigan, tee, suit, dress, apron; hair: none, short, long, bun, pony, old. Cohesive cuffs are auto-derived from `top`. `L.crowd(n)`.

**Props** (show with `.at(x,z,ry,y,s)` or attach to hand with `actor.holdProp(...)`)
- `L.P.chair/table/counter/bench/plate/sandwich/cup/coin/lamp/plant` (`L.P.cup(color)` has coffee top and handle)
- `L.tree(seed)` (also `.sway(t)`), `L.car(color)` (call `.drive(distance)` to turn its wheels), `L.surfboard(color,stripe)` (kit), `L.prop(build)`
- `L.shades(actor)` (kit): set `.visible` true or false.

**Acting and camera**
- Walking with `.stance({walk})`: `walk` is the distance travelled, not time. `.walkTo` handles this itself.
- Actor: `.put(x,z,ry,s)`, `.stance({walk,sit,seat,lean})`, `.gesture(t,left,right)`, `.face(mood,t,{look,talk,tilt,turn,sweat,blush})`, `.walkTo(t,p0,p1,ta,tb,endRy,s)`, `.holdProp(prop,side='right',{x,y,z,rx,ry,rz,s,upright})`.
- Always call `.holdProp(...)` **after** `.put()`, `.stance()`, and `.gesture()`. Use `upright: true` for cups, mugs, glasses, and bottles so they stay upright in world space instead of tilting with the forearm.
- Gestures: rest fist hips cross wave point shrug think cheer hold sip type reach talk startle.
- Moods: calm smug side bored shock nervous happy grin angry sad think sleepy grit sip.
- `L.cam.at(pos,look,fov)`, `L.cam.close(actor,{size,yaw,rise})`, `L.cam.group(actors,{yaw,margin,lift})`.
- **Blur units:** `c.blur` is in **CSS pixels on 1920x1080**. Use **`c.blur = 8` to `14`** for soft close-up bokeh (values like `0.65` are almost invisible).
- `L.film([{t,set,act,cams}])`; everything is hidden and held props are re-parented back to `FG` each frame, so `act(t)` shows and holds what it needs.

**Building tools for `kit.js`** (`const T = L.tools;`, `p` is the parent group)
- `T.newSet()`, `T.prop(build, shadowWidth)`
- `T.box(p,w,h,d,color,x,y,z,outline,radius)`, `T.ball(p,r,color,x,y,z,outline)`, `T.cyl(p,rTop,rBottom,h,color,x,y,z,outline)`, `T.torus(p,r,tube,color,x,y,z,outline)`, `T.part(p,geometry,color,x,y,z,outline)`
- `T.card(p,w,h,canvasW,canvasH,draw,x,y,z)`, `T.limb(p,r0,r1,color,outline)`, `T.toonM(color)`, `T.paving(w,d,repX,repZ,draw)`, `T.speckle(ctx,base,a,b)`, `T.rnd(i,k)`
- `T.palm(p,x,z,scale,seed)`, `T.leafTree(p,x,z,scale,seed)`, `T.tower(p,i,x,z,w,d,h,color,outline)`, `T.house(p,i,x,z,w,h)`, `T.car(p,color)` (`.userData.spin(distance)`), `T.shop(p,x,z,width,[name,signColor,wallColor])`
- Sunny outdoor sets: `set.userData.sun = true`; optional `sunPos = [x,y,z]` and `tick = t => {}` for movement.

## Story structure (every script)
1. **Hook:** the first lines open on a fear from childhood that the viewer recognises (for example the dark under the bed, thunder, being left behind). No greeting or set-up before it.
2. **One rule:** a single clear rule, said in one short line. The story tests it.
3. **Trouble:** the rule gets harder to keep, and the stakes rise step by step.
4. **Twist or weak hero:** either something we believed turns out to be wrong, or the hero is scared, clumsy and not up to it, and acts anyway. Both is welcome.
5. **Payoff:** warm and small, calling back to the opening fear.

The hero is an adult (about 20); the fear can come from when "you" were a child.

## Story style
- Second-person "you", cinematic, warm, dryly witty, clear progression, cozy payoff.
- About 146 words per minute in English (7 minutes is about 1,020 words; 20 s is ~48 words). Burmese: about 1.25 s per short phrase.
- Don't reuse: Santa, midnight monkey, lies float, bro, flying slipper, wait-a-sec, loud chips, dry canal, invincible, tomorrow's toast, backpack tomorrow's things, invisible, reading minds, yawn makes everyone sleep, snooze bed sliding outside.

## Deliverables
- Script as `script.md` and data as `story.json`, as files I can open and copy with one button, like `shots.js`. Not `.txt`.
- Say plainly what was tested and what you have not seen rendered.

## Every phrase gets its own scene
- A new shot for every phrase, starting when the voice starts that phrase (`L.at` on its first words). Never show it early.
- The picture shows what the words say. The action starts when the shot starts.
- No repeated setups. A place can return, but with a different action AND a different framing.
- Characters are always doing something: walk, reach, lean, stir, turn, look up, react. No standing still for a whole shot.
- Add a small movement on the key word when it helps. Do not cut on every single word.

## Camera movement
- Choose the camera motion to fit the beat — do **not** push in on every shot:
  - **Locked static:** comedy holds, deadpan reactions, dialogue close-ups, mirror inserts, and wide shots where characters move through the frame.
  - **Slow push-in (gentle):** focus, tension, realization, or key object/insert close-ups (e.g. phone screen, scanner, clue).
  - **Smooth lateral pan / sweep:** revealing a queue, room, shelf, or line of people left-to-right or right-to-left.
  - **Vertical or short insert pan:** tilting down a tall object or panning from an object to a character's feet/hands.
  - **Tracking / chase-follow:** gliding alongside a walking subject or travelling ahead of/behind a running subject so background depth moves past smoothly.
  - **Subtle roll (Dutch tilt, 4–10°):** rare, only for jumps, slips, panic, or fast action.
- No fast zoom in/out, no random handheld shake, no swinging cameras back and forth. Always pass `{ maxShot: 60 }` to `L.film` so one move plays cleanly from start to finish of each shot without snapping back.
- Pacing: calm dialogue/reactions cut every 2–3.5 s (one shot per phrase); physical comedy or chase beats can split into faster 0.7–1.5 s insert/action cuts.
- Change the angle and shot size on each cut: wide 3/4, medium, close, POV hands, mirror frame, high/bird's-eye angle, low floor angle, over the shoulder.
- Keep whole heads inside the frame with space above on character/dialogue shots (`L.cam.close` size 1.85+). Tight crops are allowed only on intentional action/object inserts (feet, hands, shoes, doors, screens).
- For close-ups of one of two characters, keep them about 2.8 apart so half a face does not creep in.
- Check that no head, chair, counter or flying prop sits between the camera and the subject.

## Contact rules (nothing floats, nothing passes through)
- Held items are placed on the hand every frame, and the arm moves with them (stirring: arm circles, ladle follows, tip stays in the bowl).
- Handing something over: the giver holds it and reaches out, the receiver reaches in, the item changes hands when they meet.
- Anything leaving a table or chair jumps down in an arc, lands on the floor, then moves on. Show the floor.
- Keep seats and bodies clear of tables and counters. Do not let resting arms hang through a table.
- Sit on seats; lie on the surface of a bed; feet on the ground when walking.

## Look and video rules
- Reference look: pure white round heads, bold violet-navy outlines (`#22185c`), dark high-contrast indigo eyes with crisp white shine dots, thick brows closer to eyelids, subtle blush, smirks/side-eye/sweat drops, cohesive adult outfit palettes with interior comic ink seams (pocket, zipper, curved drawstrings), larger fingered hands, strong directional warm-vs-cool shadows, soft glow, real bokeh blur (`c.blur = 8-14`) in close-ups. My own characters, not copies of the reference.
- Outline hierarchy: bold outlines on actors and hero interactive props; softer/no outlines on walls, floors, and distant architecture.
- Grounded adult palettes and real trim/props (no primary-color dot art or nursery ball shelves).
- Camera language: avoid flat dead-on wall shots. Favor 3/4 diagonal angles, low floor angles, high angles, OTS framing, and tight close-ups with `c.blur = 8-14`.
- Headroom rule: seated adult head top sits around `y = 2.53` (`seat: 0.5-0.6`). Aim seated wide shots at `look.y = 1.25-1.38` and use `L.cam.close(actor, { size: 1.85 })` or larger so heads are never sliced at the top edge.
- Clear sightlines: keep background extras beside/behind the hero, never crossing between camera and hero unless intended as a wipe.
- No captions, no SFX words, no reaction pop-ups. Picture-only thought bubbles were used once.
- Cuts every 2 to 4 s, following the phrases. Video length is AUDIO_DUR + 1.0, fading to black in the last 0.45 s.
- Characters face the way they walk. Never put a camera behind a wall.
- Hands have a thumb and three fingers. Avoid spread-hand gestures (talk, wave, shrug, startle, cheer).
- Give outdoor sets a full sky dome so no black edges show.

## Before you deliver
- Check every `L.at` phrase is in the script, appears only once and is in order.
- Syntax-check `shots.js` on its own and joined after `engine.js` and `kit.js`.
- Say plainly what was tested and what you have not seen rendered.

## Current state
- Latest `engine.js` has thumb + three smaller fingers.
- The long weather story ("control-weather", about 14 min) has been rendered. Its weak points were repeated scenes and little character movement.
- 1-minute test "The Flying Breakfast" (one shot per phrase) rendered and was liked. Still to fix in it: ladle not held while stirring, cat not landing on the floor when leaving, seller not handing over the pancake.
- The storyboard sheet may list tiles out of time order; match tiles by scene.
- `align` or `align_mm` saves `// @kit` items into `kit.js` and this file. `board` and `render` save nothing.

## Saved kit items
- L.decor: room details for adult spaces: books, frame, plant, rug, floorLamp (parent, x, y, z, ...) <!-- kit:decor -->
- L.shell({wall,floor,sky:[top,bottom],winX,winW,night,city,panel}): detailed room with window and skyline; returns a set (back wall z -3.5, keep |x| under 7) <!-- kit:shell -->
- L.bedroom(): adult bedroom at sunrise with bed, wardrobe, desk, shelves; sit on the bed at x 0, z -0.4 (use seat 0.6) <!-- kit:bedroom -->
- L.kitchen(): adult kitchen with tiles, cabinets, stove, fridge and pendant lamps; put L.P.table and chairs at z 0 <!-- kit:kitchen -->
- L.classroom(): high-school classroom with whiteboard, charts, lockers, teacher desk; use L.desk() for students <!-- kit:classroom -->
- L.sunsetPark(): evening city park with skyline, lamps, railing, pond and trees; characters near z 0 <!-- kit:sunsetpark -->
- L.porch(): brick house front door at night with steps, windows, mailbox and street lamp; characters at z 0 <!-- kit:porch -->
- L.nursery(): a parent's warm living room at night with sofa, bookcase, crib; L.rockingChair() goes at x 0, z 0 <!-- kit:nursery -->
- const y = L.yawn(actor); y(0..1) opens a yawning mouth (call every frame) <!-- kit:yawn -->
- const cat = L.cat(color); kitty.at(x,z,ry,y); cat.tip(angle) to topple it <!-- kit:cat -->
- const duck = L.duck(); duck.at(x,z,ry); duck.tip(angle) to doze off <!-- kit:duck -->
- const baby = L.baby(); baby.at(x,z,ry,y): sleeping bundle with closed eyes <!-- kit:baby -->
- L.snoozeBed(): adult wooden platform bed with headboard, duvet, pillows, and side alarm table; use .at(x,z,ry,y,s) <!-- kit:snoozeBed -->
- L.phone(): sleek dark smartphone with glowing screen for hand props; use with .holdProp(...) or .at(x,z,ry,y,s) <!-- kit:phone -->
- L.paperBag(): kraft bakery/grocery bag with baguette and orange peeking out; use .at(x,z,ry,y,s) or holdProp with upright:true <!-- kit:paperBag -->
- L.umbrella(color, open): adult umbrella closed or open; use .at(x,z,ry,y,s) or holdProp <!-- kit:umbrella -->
- const ph = L.phoneInsert(); ph.at(x,z,ry,y,s); ph.draw(t, mode) where mode is 'scroll'|'locked'|'smile'|'shake'|'unlocked' (close-up phone screen + animated scrolling thumb, picture-only) <!-- kit:phoneInsert -->
- L.weather(set): returns w(t,{cloud,rain,hail,fog,flash,sun,x,z}) for outdoor sets; values 0 to 1; call every frame. <!-- kit:weather -->
- L.easel(color): wooden easel with a painting; use .at(x,z,ry). <!-- kit:easel -->
- L.keyRing(): brass house key ring with dark navy leather fob; use .at(x,z,ry,y,s) or holdProp <!-- kit:keyRing -->
- L.croissant(): flaky golden crescent pastry; use .at(x,z,ry,y,s) or holdProp <!-- kit:croissant -->
- L.kettle(): brushed steel stovetop kettle with walnut handle and subtle steam; call .steam(t) each frame <!-- kit:kettle -->
- L.cardboardBox(): weathered corrugated delivery box with open flaps for porch or storage; .at(x,z,ry,y,s) <!-- kit:cardboardBox -->
- L.fernPot(): terracotta planter filled with soft arching deep-green fern fronds; .at(x,z,ry,y,s) <!-- kit:fernPot -->
- L.doormat(): woven coir entry mat with dark navy border trim; .at(x,z,ry,y,s) <!-- kit:doormat -->
- L.milkCrate(): slate-navy utility crate with rolled newspaper; .at(x,z,ry,y,s) <!-- kit:milkCrate -->
- L.waterCan(): muted sage metal garden watering can; .at(x,z,ry,y,s) <!-- kit:waterCan -->
- L.trashBin(): matte charcoal wheeled outdoor bin with ribbed lid; .at(x,z,ry,y,s) <!-- kit:trashBin -->
- L.ceramicDish(): shallow glazed cream catch-all dish for keys or trinkets; .at(x,z,ry,y,s) <!-- kit:ceramicDish -->
- L.towelFold(): folded warm cream linen towel with woven stripe trim; .at(x,z,ry,y,s) <!-- kit:towelFold -->
- L.stickyNote(): warm cream reminder note card with minimal key icon doodle; .at(x,z,ry,y,s) <!-- kit:stickyNote -->
- L.lightBeam(): soft translucent warm flashlight cone pointing along +z from origin; .at(x,z,ry,y,s) <!-- kit:lightBeam -->
<!-- kit:end -->
