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

## Phone cost, second pass

The player's Galaxy A15 test said: time goes with the number of pixels, plants 12 ms and ground 10 ms of 36 at the lowest sharpness; shadows, people, water, sky and display almost nothing.
`src/render/lite.js` gives Smooth a cheaper light path (plain diffuse for rough surfaces, two shadow taps, one-step haze, lamps that are off are skipped). Leaves drop the bump map, the ground takes broad patterns from its vertices and is drawn after houses and grass, and the picture is stored in 32 bits a pixel instead of 64.
Processor time per frame, `tools/cost-test.mjs` smooth at 1115 x 515 (`cpu`, steadier than `ms` on a shared machine): village 1528 to 873, meadow 767 to 512; at 21:30, 1135 to 865 and 698 to 542. This is the new baseline. The gain on the phone itself still has to be measured there.
