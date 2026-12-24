"""Downloads the CC0 Poly Haven sources used by the settlement kit into .cache/ (one directory per asset)."""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.cache')
TEX = 'weathered_planks rough_wood wood_planks_grey mossy_rock worn_rock_natural_01 rock_face_03 leafy_grass sparse_grass forest_ground_04 brown_mud_03 hessian_230 rough_linen rust_coarse_01 rusty_metal_02 bark_willow_02 mossy_cobblestone'.split()
MOD = 'wine_barrel_01 wooden_barrels_01 wooden_crate_01 wooden_axe_03 wooden_bucket_01 wooden_bucket_02 wicker_basket_01 wicker_basket_02 wooden_lantern_01 ceramic_pot brass_pot_02 wooden_stool_02 wooden_table_02 rock_moss_set_01 rock_moss_set_02 rusted_spade_01 tree_stump_01 stone_fire_pit nettle_plant grass_medium_01 fern_02'.split()
def get(url, out):
    if os.path.exists(out) and os.path.getsize(out): return
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(['curl', '-sfA', 'asset-fetch', '--retry', '3', url, '-o', out], check=True)
def files(i):
    p = f'{ROOT}/api/{i}.json'; get(f'https://api.polyhaven.com/files/{i}', p); return json.load(open(p))
def tex(i):
    f = files(i)
    for k in ('Diffuse', 'nor_gl', 'arm', 'Displacement'):
        if k in f and '2k' in f[k]:
            r = f[k]['2k'].get('jpg') or f[k]['2k'].get('png'); get(r['url'], f"{ROOT}/tex/{i}/{k}.{r['url'].rsplit('.',1)[1]}")
        else: print('missing', i, k, list(f.keys()))
def mod(i):
    g = files(i)['gltf']['1k']['gltf']; get(g['url'], f'{ROOT}/mod/{i}/{i}.gltf')
    for rel, r in g['include'].items():
        if '..' in rel or rel.startswith('/'): raise ValueError(rel)
        get(r['url'], f'{ROOT}/mod/{i}/{rel}')
with ThreadPoolExecutor(8) as ex:
    list(ex.map(tex, TEX)); list(ex.map(mod, MOD))
