#!/usr/bin/env python3
"""Assemble 20 More Styles Arcade 3D from the original arcade (music, menu, input) plus the new 3D games in src/."""
import re, json, sys, os, glob
here=os.path.dirname(os.path.abspath(__file__))
orig=open(sys.argv[1] if len(sys.argv)>1 else os.path.join(here,'original.html')).read()
lines=orig.split('\n')
def find(s): return next(i for i,l in enumerate(lines) if l.startswith(s))
core_start=find("<script>")
games_start=find("// ================= GAMES")
tail_start=find("// ================= MOBILE")
head='\n'.join(lines[:core_start])
core='\n'.join(lines[core_start+1:games_start])
tail='\n'.join(lines[tail_start:])
# --- head patches
head=head.replace('<title>20 More Styles Arcade</title>','<title>20 More Styles Arcade 3D</title>')
head=head.replace('#c{display:block;touch-action:none;background:#000;','#c3{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;display:block}\n#c{position:relative;z-index:2;display:block;touch-action:none;background:transparent;')
head=head.replace('<canvas id="c" width="800" height="500"></canvas>','<canvas id="c3"></canvas><canvas id="c" width="800" height="500"></canvas>')
head=head.replace('aria-label="20 More Styles Arcade"','aria-label="20 More Styles Arcade 3D"')
head=head.replace('</style>','#load{position:fixed;left:0;right:0;bottom:0;padding:8px;text-align:center;font:13px system-ui,sans-serif;color:var(--mut)}\n</style>')
assert '#c3' in head
# --- core patches
core=core.replace("resetCtx();ctx.save();g.t+=dt;","resetCtx();ctx.clearRect(0,0,W,H);ctx.save();g.t+=dt;")
core=core.replace("ctx.restore();if(!g.over&&!g.title)drawBanner(g);","ctx.restore();try{R3.render(g)}catch(e){console.error(e)}if(!g.over&&!g.title)drawBanner(g);")
assert 'R3.render' in core and 'clearRect' in core
core=core.replace('for(const k of CACHE)delete g[k];','')
assert 'delete g[k]' not in core
# --- original meta + music
blocks=[m.start() for m in re.finditer(r'\nG\.push\(\{',orig)]+[orig.index('// ================= MOBILE')]
metas=[]
for i in range(20):
    b=orig[blocks[i]:blocks[i+1]]
    hdr=b[b.index('{')+1:b.index('\ninit(')]
    mi=b.index('\nmusic(');j=b.index('{',mi);d=0;k=j
    while True:
        c=b[k]
        if c=='{':d+=1
        elif c=='}':
            d-=1
            if d==0:break
        k+=1
    metas.append('{'+hdr.rstrip().rstrip(',')+',\n'+b[mi+1:k+1]+'}')
orig_js='// ================= ORIGINAL META + SOUNDTRACKS =================\nconst ORIG=[\n'+',\n'.join(metas)+'];\n'
# --- tail patches
tail=tail.replace("[['20 MORE',h*.42],['STYLES ARCADE',h*.42+fs*.95]]","[['20 MORE',h*.42],['STYLES ARCADE 3D',h*.42+fs*.95]]")
tail=tail.replace("'twenty new games · twenty new art styles · twenty new soundtracks'","'twenty games · twenty art styles · twenty soundtracks · now in three dimensions'")
tail=tail.replace(".then(()=>G.forEach(g=>{if(g!==cur)",".then(()=>{for(const k of['asciiAtlas','vellumL','vellumR']){if(TX[k]){TX[k].dispose();delete TX[k]}}}).then(()=>G.forEach(g=>{if(g!==cur)")
assert 'asciiAtlas' in tail
src=''.join(open(f).read()+'\n' for f in sorted(glob.glob(os.path.join(here,'src','*.js'))))
out=head+'\n<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.158.0/three.min.js"></script>\n<script>\n'+core+'\n'+orig_js+'\n'+src+'\n'+tail
open(os.path.join(here,'index.html'),'w').write(out)
print('wrote',len(out),'bytes')
