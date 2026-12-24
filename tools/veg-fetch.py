"""Fetches CC0 Poly Haven models used by the vegetation build. Usage: veg-fetch.py <res> <fmt> id..."""
import json, os, subprocess, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.cache', 'ph')
def curl(url, out):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if not os.path.exists(out):
        subprocess.run(['curl', '-sSfL', '--retry', '4', '-A', 'asset-fetch', url, '-o', out + '.part'], check=True)
        os.rename(out + '.part', out)
res, fmt, ids = sys.argv[1], sys.argv[2], sys.argv[3:]
for i in ids:
    d = os.path.join(root, i); curl(f'https://api.polyhaven.com/files/{i}', os.path.join(d, 'files.json'))
    f = json.load(open(os.path.join(d, 'files.json')))
    if fmt == 'list':
        print(i, {k: {r: round(sum([g['size'] for t in [v[r][k]] for g in [t, *t.get('include', {}).values()]]) / 1e6, 1) for r in v if k in v[r]} for k, v in f.items() if k in ('blend', 'gltf')}); continue
    e = f[fmt][res][fmt]; curl(e['url'], os.path.join(d, os.path.basename(e['url'])))
    for rel, t in e.get('include', {}).items():
        p = os.path.normpath(os.path.join(d, rel))
        assert p.startswith(os.path.normpath(d)); curl(t['url'], p)
    print('ok', i, flush=True)
