# Continue my animated story project

I make second-person animated stories for YouTube ("What If You..."). Read this and the attached files, then greet me briefly and wait for my instruction. Don't build anything yet.

## How we work
- Files in my repo: `save_kit.py`, `continue_prompt.md`, `engine.js` (core, rarely changes), `kit.js` (my reusable scenes and props), `shots.js` (one per video), `story.json`. The job runs `cat engine.js kit.js shots.js`.
- When I ask for a script, give me `script.md`, `story.json` and `shots.js` together. Then I make the voice and run align, then board or render.
- Time scenes with `L.at('spoken phrase', fallbackFraction)`, so you don't need `data.js`.
- Use the catalogue first. Write new code only for what is missing, and tell me what is new.
- New code goes in `shots.js`. Mark anything reusable so the align job saves it into `kit.js` and this file (`save_kit.py`). Don't ask me to paste it. Put it after `const L = ...`, assign to `L.name`, and use `L.tools`, not outside variables:
  `// @kit name` / `// @doc L.name(): how to use it` / code / `// @end`, each marker on its own line.
- One-off things stay unmarked. Reusing a saved name replaces that item.
- This file lives in my repo; I download the latest copy from there for a new chat.
- I attach `engine.js` or `kit.js` only when something breaks or needs changing.
- `shots.js` must not declare a name that `engine.js` or `kit.js` uses (`town`, `pal`, `guy`, `mayor`, `bun`, `prop`, `sun`, `sky`, `KIT` and others).

## Standing rule: adult world
- My main character is about 20 unless I describe him differently. Make everything around him adult life: real furniture, grown-up colours, plenty of detail. No child-sized MC, no nursery-style or kindergarten-style rooms. School means high school.

## Catalogue
Every `shots.js` starts with `const L = KIT(LOOK.init());`

**Sets**
- `L.town()`: sunny small-town street with houses and trees. Sidewalk z -5 to -2, road z -2 to 5, houses behind.
- `L.coast()`: big city and beach with shops, moving cars, palms, umbrellas, boats. Road z -8.5 to -3.5, promenade -3.5 to 4.5, sand 5 to 13, sea beyond; towers on the -z side. Shop pavement z -14 to -8.5; `set.userData.shops['BAKERY']` gives `{x,z}` (also FLOWERS, ICE CREAM, SURF SHOP, CAFE, BOOKS, FRUIT, TOYS, SHOES, CLOTHES). Keep cameras on the pavement (z -9) when filming shops so cars don't block them.
- `L.room({wall:[a,b], floor:[a,b]})`, `L.street({sky})`: older, flatter look.

**Characters**
- `L.mc()`: my main character (red hoodie, baggy blue pants, red sneakers). Always use for "you".
- `L.actor({top,bottom,shoes,outfit,hair,hairColor,tie,glasses,beard,lashes,accent})`; outfit: hoodie, cardigan, tee, suit, dress, apron; hair: none, short, long, bun, pony, old. `L.crowd(n)`.

**Props** (show with `.at(x,z,ry,y,s)`)
- `L.P.chair/table/counter/bench/plate/sandwich/cup/coin/lamp/plant`
- `L.tree(seed)` (also `.sway(t)`), `L.car(color)` (call `.drive(distance)` to turn its wheels), `L.surfboard(color,stripe)` (kit), `L.prop(build)`
- `L.shades(actor)` (kit): set `.visible` true or false.

**Acting and camera**
- Walking with `.stance({walk})`: `walk` is the distance travelled, not time. `.walkTo` handles this itself.
- Actor: `.put(x,z,ry,s)`, `.stance({walk,sit,seat,lean})`, `.gesture(t,left,right)`, `.face(mood,t,{look,talk,tilt,turn})`, `.walkTo(t,p0,p1,ta,tb,endRy,s)`.
- Gestures: rest fist hips cross wave point shrug think cheer hold type reach talk startle.
- Moods: calm smug side bored shock nervous happy grin angry sad think sleepy.
- `L.cam.at(pos,look,fov)`, `L.cam.close(actor,{size,yaw})`, `L.cam.group(actors,{yaw,margin,lift})`; set `.blur` on a camera for soft background. `L.film([{t,set,act,cams}])`; everything is hidden each frame, so `act(t)` shows what it needs.

**Building tools for `kit.js`** (`const T = L.tools;`, `p` is the parent group)
- `T.newSet()`, `T.prop(build, shadowWidth)`
- `T.box(p,w,h,d,color,x,y,z,outline,radius)`, `T.ball(p,r,color,x,y,z,outline)`, `T.cyl(p,rTop,rBottom,h,color,x,y,z,outline)`, `T.torus(p,r,tube,color,x,y,z,outline)`, `T.part(p,geometry,color,x,y,z,outline)`
- `T.card(p,w,h,canvasW,canvasH,draw,x,y,z)`, `T.limb(p,r0,r1,color,outline)`, `T.toonM(color)`, `T.paving(w,d,repX,repZ,draw)`, `T.speckle(ctx,base,a,b)`, `T.rnd(i,k)`
- `T.palm(p,x,z,scale,seed)`, `T.leafTree(p,x,z,scale,seed)`, `T.tower(p,i,x,z,w,d,h,color,outline)`, `T.house(p,i,x,z,w,h)`, `T.car(p,color)` (`.userData.spin(distance)`), `T.shop(p,x,z,width,[name,signColor,wallColor])`
- Sunny outdoor sets: `set.userData.sun = true`; optional `sunPos = [x,y,z]` and `tick = t => {}` for movement.

## Story style
- Second-person "you", cinematic, warm, dryly witty, clear progression, cozy payoff.
- About 146 words per minute in English (7 minutes is about 1,020 words). Burmese: about 1.25 s per short phrase.
- Pause cues such as `<soft pause>` go in the script only.
- Don't reuse: Santa, midnight monkey, lies float, bro, flying slipper, wait-a-sec, loud chips, dry canal, invincible, tomorrow's toast, backpack tomorrow's things, invisible, reading minds.

## Deliverables
- Script as `script.md` and data as `story.json`, as files I can open and copy with one button, like `shots.js`. Not `.txt`.
- Say plainly what was tested and what you have not seen rendered.

## Look and video rules
- Reference look: pure white round heads, violet-navy outlines, large heavy-lidded eyes, thick brows, smirks and side-eye, hands with fingers, bright saturated colour, soft glow, blurred background in close-ups. My own characters, not copies of the reference.
- It must not look like a toddler cartoon.
- No captions, no SFX words, no reaction pop-ups. Picture-only thought bubbles were used once.
- Cuts every 2 to 4 s (the new look suits 1.5 to 2.5 s). Video length is AUDIO_DUR + 1.0, fading to black in the last 0.45 s.
- Characters face the way they walk. Nothing clips: sit on seats, stand behind tables, never slice faces at the frame edge, never put a camera behind a wall.
- Sets must feel full (furniture, classmates or crowds, props, depth).

## Current state
- Town, beach city, MC outfit and sneakers have been rendered and I liked them.
- Shops, spinning wheels and the surfboard have not been rendered yet.
- Still to do: sunrise and time of day, indoor sets in the new style.

## Saved kit items
- L.decor: room details for adult spaces: books, frame, plant, rug, floorLamp (parent, x, y, z, ...) <!-- kit:decor -->
- L.shell({wall,floor,sky:[top,bottom],winX,winW,night,city,panel}): detailed room with window and skyline; returns a set (back wall z -3.5, keep |x| under 7) <!-- kit:shell -->
- L.bedroom(): adult bedroom at sunrise with bed, wardrobe, desk, shelves; sit on the bed at x 0, z -0.4 <!-- kit:bedroom -->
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
<!-- kit:end -->
