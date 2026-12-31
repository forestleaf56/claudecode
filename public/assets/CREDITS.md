
## Interface and sound (src/ui, src/audio, src/game)
- Grenze, by Omnibus-Type. SIL Open Font License 1.1. `ui/fonts/grenze-*.woff2`, licence in `ui/fonts/OFL-Grenze.txt`. From the npm package @fontsource/grenze.
- Alegreya, by Juan Pablo del Peral / Huerta Tipografica. SIL Open Font License 1.1. `ui/fonts/alegreya-latin-*.woff2`, licence in `ui/fonts/OFL-Alegreya.txt`. From @fontsource/alegreya.
- Alegreya Sans, by Juan Pablo del Peral / Huerta Tipografica. SIL Open Font License 1.1. `ui/fonts/alegreya-sans-*.woff2`, licence in `ui/fonts/OFL-Alegreya-Sans.txt`. From @fontsource/alegreya-sans.
- Icons, chart, HUD drawing, combat effects, quest props, story text, all sound effects and all music: made for Thornwake in code. No samples are used.

## Vegetation and rocks (public/assets/veg)
- Poly Haven (polyhaven.com), CC0. Meshes reduced to game LODs and textures repacked: fir_tree_01, fir_sapling_medium, grass_medium_01, grass_medium_02, fern_02, nettle_plant, dandelion_01, celandine_01, flower_heliophila, weed_plant_02, shrub_01, shrub_02, shrub_03, shrub_04, rock_moss_set_01, rock_moss_set_02, boulder_01, rock_face_01, rock_face_02, dead_tree_trunk, dead_tree_trunk_02, tree_stump_01, tree_stump_02, dry_branches_medium_01. The bark texture of japanese_sycamore is used on the birches.
- ambientCG (ambientcg.com), CC0: LeafSet013, LeafSet014, LeafSet024, FlowerSet001, Foliage001. Leaves are rearranged into birch and sallow sprays; flowers, reeds and fallen leaves.
- Birches, alders, sallows, conifer bark, reeds, meadow grass and the distant-tree atlas (imp_*, rendered from the trees above): made for Thornwake in tools/veg-*.

## Settlement kit (public/assets/build)
Houses, landmarks and yard pieces: authored here with Blender (tools/build-lib.py, build-houses.py, build-landmarks.py).
Poly Haven, CC0 (polyhaven.com) - textures: rough_wood, wood_planks_grey, mossy_rock, rock_face_03, sparse_grass, brown_mud_03, forest_ground_04, rough_linen, rust_coarse_01, hessian_230.
Poly Haven, CC0 - models: wine_barrel_01, wooden_crate_01, wooden_axe_03, wooden_bucket_01, wooden_bucket_02, wicker_basket_01, wicker_basket_02, wooden_lantern_01, ceramic_pot, brass_pot_02, wooden_stool_02, wooden_table_02, rusted_spade_01, tree_stump_01, stone_fire_pit, rock_moss_set_01, rock_moss_set_02, nettle_plant.

## Terrain and water (public/assets/terrain, tools/bake-terrain.mjs, tools/bake-peaks.mjs, tools/build-terrain-textures.mjs)
- Ground scans from Poly Haven, CC0: forrest_ground_01, forest_leaves_03, brown_mud_03, rocky_trail, marble_cliff_02, rocks_ground_09, snow_02, river_small_rocks. Regraded, flattened and resized.
- Heightfields, masks, normals, noise and wave textures: generated for Thornwake in code.

## Actors (`assets/actors/`)

- Human base mesh, body and face shapes, rig, skin weights, skin photographs, eyes, eyebrows and eyelashes: MakeHuman project, base and system assets, CC0. Reshaped, combined and repainted here.
- Cloth, leather, metal, wood and moss scans: Poly Haven (`rough_linen`, `caban`, `wool_boucle`, `brown_leather`, `curly_teddy_natural`), CC0; ambientCG (`Leather014`, `Metal056B`, `Metal048C`, `Wood060`, `Bark012`, `Moss002`, `Fabric030`), CC0.
- Isaura Venn, her clothes, the Clapper, the bell shard, the yoke and bell, the villagers' clothes, boots, hair and tools, all animals and all creatures, their rigs and every animation: made for this game by the scripts in `tools/actor-*`.
