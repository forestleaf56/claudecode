# Critic log
Scores are out of 10, where 10 is indistinguishable from a current AAA release. References measure rendering quality only.

## Round 1 (settlement stills)
- Blind pairs: 0 won, 4 lost (far, clearly, far, slightly). The critic recognised the reference frames, so it was not truly blind.
- Scores: village 5.5, square 6, ferry 5, belfry 6, crag 5, phone village 3.5. Overall 5.5 full tier, 3.5 phone.
- Originality: no blocker. Spiral-carved stones and plain turf longhouses are generic, so give them more of our own identity.
- Worst defects: cloned forest over bare ground; coarse tufted grass; painted-looking ruts; blown-out sun and hard cloud edges;
  black gable ends; repeated houses; eel racks blocking the ferry view; smooth far banks; collapsed phone grass; crushed phone blacks.
- Next round: include people and animals in frame.

## Round 2 (hero, new places, forest, phone; open review without references)
- Overall 5.3 full tier, 3.5 phone. Best: saltmarket dusk, lowreach, blackmere at 6.5. Hero 4 to 5, hair 3.
- Originality: nothing copied, but the hero's braid, axe and round shield came close to characters from other games at a distance.
  Decision: redesign her around the bell (see the contract). Crossed gable horns and the spiral disc are replaced as well.
- Worst defects: slab hair, black bands on the horizon, eyes and skin, oversized leaves, phone grass, the parish gate, fire pits,
  quarry basalt, blocky stone, torn cloud edges, cloak finish, repeated cargo and empty places.

## Round 3 (fresh critic; four crops against references, then nine open views)
- Blind pairs: 0 won, 4 lost, all "clearly" (one near "slightly"); none "far" this time. Only weakly blind: the critic knew three references and our bells.
- Overall 6.3 full tier (5.3 last round), 5.5 phone (3.5). Village 6.5, forest 6.5, meadow 5, square 7, face 6, upper body 6, back 6.5, belfry 7.
- Originality: no blocker, nothing traced to another game.
- Worst defects: uniform meadow ground; clay-like skin and loose cap band; shield too flat, no grip; smeared foliage and drooping birches;
  stiff villagers and smooth repeated roofs; blurry Smooth tier with dark lines on the road; hard-edged clouds and sparse tree lines.
- Not a defect: the keyboard prompts in the phone view came from the test script pressing a key.
- Protect: the bell identity, the yoke seen from behind, and the low-sun atmosphere.

## Player report, Galaxy A15 (build d3e2a27, Smooth)
- Runs smoothly, graphics "ok". This build is the baseline: node tools/cost-test.mjs gives village 1326 ms and meadow 749 ms at 1115x515 (compare only on this machine).
- A public build may not cost more than 5% above that on Smooth until the player confirms there is room.

## Smooth is settled

On 26 December the player asked for Smooth exactly as it was before the phone test, and for no more work on it. A cheaper light path (commit 7b6e568) was built, never published, and taken out again.
Smooth must keep the look and cost of release 3627381 on thornwake `main`. Changes to shared shaders, plants, ground, sky or houses must leave its picture alone: keep new looks behind `!ctx.lite`.
Baseline, `tools/cost-test.mjs` smooth at 1115 x 515, processor time per frame: village 1528, meadow 767.

## Smooth may improve, but not slow down (29 December)

The player said Smooth can be made better as long as it does not get slower. This replaces "Smooth is settled" above.
A change to Smooth needs medians of three alternating old and new runs of `tools/cost-test.mjs` that show no slowdown, in the village, the meadow and wherever the change is in view.

## Round 4 (fresh critic, build 1f84b53; four pairs against the round 3 reference crops, then eight open frames)
- Pairs: 1 won (forest, slightly), 3 lost (vista, village, belfry, all "clearly"). First win. Not truly blind: the critic says it recognised every pair.
- Overall 6.3 desktop (6.3 last round), 5.3 phone (5.5). Village 6.5, square 6.5, forest 6.5, hero 5.5; phone Low start 5, fight 6; Smooth start 4.5, fight 5.5.
- Originality: no blocker.
- Worst defects, in order: settlements too sparse, houses alone on lawn; smooth thin roofs and black gables; low, blotchy mountains with little depth;
  blob tree crowns; separate grass tufts on bare soil; hero's stiff stance and board-like scarf; upright villagers; dim phone start with quest text over the hero.
- The keyboard prompts in the phone fight frames come from the test script pressing keys, not from what a phone player sees.
- The desktop score did not move in this round. The first three defects decided the lost pairs, so they come first.

## Round 5 (three fresh critics, live build 9704ddf; two judged the same four shuffled pairs apart, one judged 13 open frames)
- Pairs: first critic 2 won (village, forest, both slightly), 2 lost (vista, belfry, both clearly); second critic 1 won (forest, slightly),
  3 lost (village slightly, vista and belfry clearly). Together 3 of 8, against 1 of 4 in round 4. Not truly blind: both critics recognised the reference game in every pair.
- Open frames: desktop 6.4 (6.3 last round). Phone 4.5, all of it Smooth. Round 4 gave phone 5.3, but that included Low frames; its two Smooth frames averaged 5.0, so Smooth did not improve in the critic's eyes.
- Desktop: hero 6, square 7, crag 6, village 7, vista 6, forest 6, belfry 7. Smooth: village 5, vista 4, forest 4, square 5, hero 5, start 4.
- Originality: no blocker.
- Worst defects: Smooth tree crowns as big hard-edged cutouts; Smooth grass as bright tufts on brown ground with a visible end line; doll-like villagers in plain cloth;
  the empty flat meadow in the vista (both pair critics); even rows of trees seen from the crag; dark forest floor without litter; murky, over-sharpened phone start with quest text over the arch;
  a boulder that seems to float in the Smooth hero view; the prop with a tilted plank, pillow-like turf roofs and plain timber at the belfry (both pair critics).
- Protect: mountains and haze, low sun and smoke, near grass on desktop, the wet track and boardwalk, the bell and curved-rib architecture.
- Found by the lead after the round (meadow builder: must be fixed): on Smooth the vista ground looks like cracked mud in a storm and at dusk. Pictures before the round-five work: `.shots/weather5`.
  In rain the ground turns pale grey and glossy while the tufts stay dark; at dusk the ground goes orange-brown and the tufts near black. Ground and tufts must darken, wet and tint together, at no cost.
  Check storm at 14, mist at 9, clear at 19.2 and clear at 23 as well as a clear day: in `tools/shot.mjs --js`, call `__game.sky.setWeather('storm',0)`, set `__game.time.hour` and `__game.view.hour`, then step a few frames.
  Mountains and haze were checked in the same conditions on Smooth and High and are fine.

## Player report, Galaxy A15 (31 December, live build 24cd149, Smooth): 20 frames per second
- "Everything looks good, it is playable but says 20 fps on smooth." The look is accepted. Speed on Smooth now comes before looks: the goal is a steady 30 on that phone, about a third less time per frame.
- An earlier reading was 22 frames per second at 585 by 270, so the picture was already near its lowest resolution. Then the graphics chip was the limit: plants about 12 ms, ground about 10 ms of the frame.
- Baseline for all speed work: a clean build of 24cd149 (`.cache/rel24/dist`). From now on nothing may be added to Smooth that costs time, even within measuring noise, until 30 is reached.
- Commit 7b6e568 drew Smooth with about 40% less work per pixel. It was taken out in 17fc5cf only because the look had to stay frozen then. That reason is gone.
- Speed test on that phone (same build, Harrowmere, 1040 by 480, Mali-G57 MC2, 90 Hz display). Milliseconds per frame, then the script time spent handing the scene to the driver:
  full sharpness 63.3 / 16.0; lowest sharpness (.5625) 32.7 / 14.8; tiny picture (.2) 18.2 / 14.5. All rows below are at lowest sharpness:
  no shadows 34.6 / 12.8; no plants 38.1 / 20.6; no buildings 30.3 / 9.5; no people 32.4 / 9.9; no ground 23.9 / 13.3; no water 33.9 / 13.8; no sky 33.9 / 14.4; no display 32.7 / 14.4; no drawing 11.1 / 0.
- Reading it: about 18.6 ms does not depend on the picture size, and a full-size picture adds about 44.7 ms, so the lowest size adds about 14. The ground is by far the dearest thing per pixel (about 9 ms at lowest sharpness).
  Handing over the draw calls costs 14 to 15 ms of script per frame, of which people about 5 and buildings about 5. That is most of the fixed part.
  A 90 Hz display shows frames in steps of 11.1 ms, so 30 frames per second needs every frame under 33.3 ms, and small differences between rows are hidden or exaggerated by those steps.
  "No plants" being slower is noise or heat, so this test says nothing about plants. "No drawing" is held at 11.1 by the display.
- Resolution control simulated with these numbers: it reaches the lowest size as it should and gives about 27 standing, 24 walking, 22 in busy places. So it is not the fault: the frame itself is too dear, and walking has no reserve.
- Order of work: 1. fewer and cheaper draw calls (people, buildings), 2. the ground's shader, 3. the rest per pixel. Aim: script under 8 ms, whole frame under 26 ms at lowest sharpness while standing, so that walking stays under 33.

## Smooth at half the work (31 December)
- Live first as 1d0a28c, then a74a19c. Measured here against 24cd149, 21 rounds, both orders: 1d0a28c takes 50 to 56% less time per frame in village, square, street, meadow and belfry. Draw calls in the village 197 to 85, square 157 to 74.
- a74a19c takes another 1 to 5% off: coarser ground mesh, half the sky table per frame, Isaura drawn first. It also has the better phone test. High and Low forest are the same pixel for pixel.
- These are figures from a software renderer. The phone's own number is still to come, and it alone decides whether 30 is reached.
- Checked by the lead only: the builders and the independent tester stopped at a usage limit before reporting. Still to do: independent look at flicker and level-of-detail changes while walking.
- The road event test failed about one time in four because wild hounds could reach the carter first, which blocks talking until they are dead. That is how the game is meant to work; the test now deals with them.

## Phone result after the speed work (Galaxy A15, live a74a19c, 31 December)
- Lowest sharpness (585 by 270): 21.1 ms, was 32.7. Full sharpness (1040 by 480): 30.9, was 63.3. Tiny picture 16.0, was 18.2. Drawing script 6.9, was 14.8; the game's own script 3.8; 89 draw calls.
- Rows, ms with the normal turn beside it: no final pass 25.2 (23.9); no shadows 32.9 (27.0); no plants 16.2 (33.0); no buildings 19.5 (32.3); no people 24.1 (23.2); no ground 18.0 (21.0); no water 20.6 (20.4); no sky 20.4 (19.7); no display 21.9 (19.9); no drawing 11.1 (19.6).
- The normal turns swing between 19.6 and 33.0 in one test, so single rows are rough. Plants look like the dearest part now, buildings next (drawing script 6.9 to 4.3 without them). Ground is about 3 ms, was about 9.
- Fit: about 16.6 ms fixed plus 14.3 for a full-size picture.

## Player note, 31 December (after the speed work)
- "FPS is too low on A15, but it doesn't matter, it is NOT first priority." Speed stops being the main job. Rule that stays: Smooth may not get slower.
- Glaring x-shaped pixels on Isaura at dusk: lone lit pixels on surfaces turned edge-on, drawn into crosses by the edge filter. Fixed in 921cc9b. It was already there before the speed work; day pictures did not show it. Every release needs a picture of Isaura from behind at dusk at 585 by 270 (.5625 of 1040 by 480), lantern lit.
- Most named villagers were invisible on Smooth after a normal start, live from 1d0a28c until 973cad4. Playtests passed because they read game data and take over the page's clock. Every release needs a run with the page's own loop from the title to the square, checked for WebGL warnings and by eye.

## Critic round six (cba8aa8; 31 December)
- Scores: High 6.8 (round five 6.4), Smooth 4.6 (4.5). Shuffled pairs: High 2 of 4 (village, forest, both narrowly), Smooth 0 of 4. No originality blocker.
- Worst first: crosses on Isaura, lamps and stars on Smooth (cause: the horizontal sign of the edge filter's direction, fixed for Smooth in 01a8330); Isaura by lantern light (dark face, glaring cloth edges); the empty Smooth vista; the stall in front of the belfry; flat light at High belfry and vista; flat forest floor; black moon shadows; quest line across Isaura on phones; plain villagers, stamped grass and round smoke puffs on Smooth; puddles like spilled milk; pale ricks in rain.
- Protect: High village at dusk, the square with its fire, the crag view, the mountains, the belfry at night.
