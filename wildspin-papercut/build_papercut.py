import re, sys
SRC = sys.argv[1]; OUT = sys.argv[2]
s = open(SRC, encoding="utf-8").read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit(f"expected {count} of {old[:70]!r}, found {n}")
    s = s.replace(old, new)

# ---------------------------------------------------------------- fonts / meta
rep('family=Lilita+One&family=Nunito', 'family=Caveat:wght@600;700&family=Lilita+One&family=Nunito')
rep('<title>Wildspin Isles</title>', '<title>Wildspin Isles · Paper Cut</title>\n<meta name="claude:search" content="A 3D side-scrolling platformer where a red panda runs, jumps and spins through four island worlds, smashing crates and collecting apples and gems. Rendered in a papercraft diorama style: folded-paper facets, cardstock grain, layered cut-paper skies, cream scissor-cut edges and handwritten labels. Includes a world map, boss levels, a shop, trophies, night remixes and an endless run.">')
rep('<meta name="theme-color" content="#0b3a6a">', '<meta name="theme-color" content="#bfe3ec">')

# ---------------------------------------------------------------- CSS rewrite
a = s.index('<style>'); b = s.index('</style>')
css = s[a:b]
# heavy ink outlines -> cream "cut paper" backing; ink drop -> soft offset paper shadow
css = re.sub(r'-webkit-text-stroke:\s*([^;}]*?)\s*var\(--ink\)', r'-webkit-text-stroke:\1 var(--paper)', css)
css = re.sub(r'-webkit-text-stroke:(\d+)px #2a1206', r'-webkit-text-stroke:\1px var(--paper)', css)
css = re.sub(r'0 (\d+)px 0 var\(--ink\)', r'3px \1px 0 var(--pshade)', css)
css = re.sub(r'0 clamp\(([^)]*)\) 0 var\(--ink\)', r'3px clamp(\1) 0 var(--pshade)', css)
css = re.sub(r'0 0 0 (\d+)px var\(--ink\)', r'0 0 0 1.5px var(--pline)', css)
css = css.replace('"Lilita One"', '"Caveat","Lilita One"')
css = css.replace("Nunito,system-ui,sans-serif", "Nunito,system-ui,sans-serif")
s = s[:a] + css + s[b:]

PAPER_CSS = r'''
/* ================= PAPER CUT 3D restyle ================= */
:root{--paper:#fbf3e2;--paper2:#f3e6c8;--pshade:rgba(74,48,32,.32);--pline:rgba(74,48,32,.22);--ink:#4a3020;--panel:#fbf3e2;
  --grain:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .47 0 0 0 0 .35 0 0 0 0 .2 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E");}
html,body{background:#bfe3ec}
#paperFx{position:fixed;inset:0;pointer-events:none;z-index:44;background-image:var(--grain);mix-blend-mode:multiply;opacity:.28}
#paperFx::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(246,239,225,0) 55%,rgba(246,232,205,.55) 100%)}
.title-font,.btn,.hud-num,h1,h2,h3,.tab{font-family:"Caveat","Lilita One",cursive;font-weight:700;letter-spacing:.01em}
.btn{color:var(--ink);border-radius:7px 10px 6px 11px;background:#ffc94a;background-image:var(--grain);
  box-shadow:4px 5px 0 var(--pshade);-webkit-text-stroke:5px var(--paper);font-size:clamp(22px,3.8vw,34px);padding:.28em 1.4em .32em;transform:rotate(-.6deg)}
.btn:nth-child(2n){transform:rotate(.7deg);border-radius:10px 6px 11px 7px}
.btn{background:#ffc94a var(--grain)}.btn.alt{background:#8ccbe6 var(--grain)}.btn.green{background:#9cc97a var(--grain)}.btn.red{background:#e9846e var(--grain)}
.btn::before{content:"";position:absolute;inset:4px;border:2px dashed rgba(74,48,32,.22);border-radius:inherit;pointer-events:none}
.btn:hover,.btn.focus{transform:translate(-1px,-3px) rotate(-1.2deg) scale(1.04);box-shadow:6px 9px 0 var(--pshade);filter:none}
.btn.focus::after{inset:-8px;border-radius:12px;border:3px solid var(--paper);box-shadow:0 0 0 2px rgba(74,48,32,.45)}
.btn:active{transform:translate(2px,3px);box-shadow:1px 1px 0 var(--pshade)}
.panel{background:var(--paper);background-image:var(--grain);border-radius:4px;box-shadow:7px 9px 0 var(--pshade),0 0 0 1px var(--pline);transform:rotate(-.5deg);position:relative}
.panel::before{content:"";position:absolute;left:50%;top:-14px;width:120px;height:28px;transform:translateX(-50%) rotate(-3deg);background:rgba(255,240,190,.72);box-shadow:0 1px 2px rgba(74,48,32,.2);
  clip-path:polygon(0 8%,6% 0,12% 10%,20% 0,30% 8%,40% 0,50% 9%,60% 0,70% 8%,80% 0,88% 10%,94% 0,100% 8%,100% 92%,94% 100%,88% 90%,80% 100%,70% 92%,60% 100%,50% 91%,40% 100%,30% 92%,20% 100%,12% 90%,6% 100%,0 92%)}
.panel h2{color:#e8641a;font-size:clamp(34px,6vw,56px)}
.dim{background:radial-gradient(ellipse at center,rgba(250,240,220,.35),rgba(74,48,32,.55))}
#title .logo{color:#ffd23a;font-size:clamp(64px,14vw,168px);line-height:.78;-webkit-text-stroke:clamp(10px,1.7vw,18px) var(--paper);text-shadow:6px 9px 0 var(--pshade)}
#title .logo span{color:#e9584a;font-size:.8em}
#title .sub{background:var(--paper);color:var(--ink);font-family:Caveat,cursive;font-size:clamp(20px,3vw,30px);border-radius:3px;box-shadow:3px 4px 0 var(--pshade);transform:rotate(1deg)}
#title .press{color:var(--ink);font-size:clamp(28px,5vw,48px)}
#map{background:linear-gradient(180deg,#bfe3ec 0 42%,#9cc97a 42% 62%,#6a9e4f 62% 82%,#c9a36a 82%);background-attachment:fixed}
#map.night{background:linear-gradient(180deg,#2a3560 0 42%,#3a4878 42% 62%,#2e3a66 62% 82%,#3a3050 82%);background-attachment:fixed}
#map h1{color:#ffd23a}
.mapstats{background:var(--paper);color:var(--ink);border-radius:3px;box-shadow:3px 4px 0 var(--pshade)}
.world{border-radius:5px;box-shadow:6px 8px 0 var(--pshade),0 0 0 1px var(--pline);transform:rotate(-.7deg)}
.world:nth-child(2n){transform:rotate(.8deg)}
.world h3{color:var(--ink)}
.lvl{border-radius:3px 8px 4px 7px;background:var(--paper);box-shadow:3px 4px 0 var(--pshade)}
.lvl b{font-family:Caveat,"Lilita One",cursive;font-weight:700;font-size:22px}
.lvl.boss{background:#ffd8cc}
.tab{color:var(--ink);background:var(--paper2);border-radius:6px 6px 2px 2px;-webkit-text-stroke:4px var(--paper);box-shadow:3px 4px 0 var(--pshade)}
.tab.sel{background:#ffc94a var(--grain)}.tab.night.sel{background:#8a7ac8 var(--grain)}
.hud-num{color:var(--ink);font-size:clamp(34px,5.4vw,56px);-webkit-text-stroke:8px var(--paper)}
.hud-item svg,.hud-crates svg{filter:drop-shadow(3px 4px 0 var(--pshade))}
.pw{background:var(--paper);box-shadow:3px 4px 0 var(--pshade)}
#pauseBtn{background:var(--paper);color:var(--ink);border-radius:6px;box-shadow:3px 4px 0 var(--pshade)}
#bossbar .bar{background:var(--paper2);border-radius:3px;box-shadow:3px 4px 0 var(--pshade)}
#bossbar .nm,#hTimer{color:var(--ink)}
#bossbar .fill{background:#e9584a;background-image:var(--grain)}
#toast{color:#ffd23a;-webkit-text-stroke:10px var(--paper);text-shadow:5px 7px 0 var(--pshade);font-size:clamp(36px,7.4vw,78px)}
#intro .a{color:#5f97c9}#intro .b{color:#ffd23a;font-size:clamp(46px,10vw,100px)}
#touch .tb{background:rgba(251,243,226,.55);box-shadow:3px 4px 0 rgba(74,48,32,.3),0 0 0 2px rgba(74,48,32,.25);backdrop-filter:none;-webkit-backdrop-filter:none}
#touch .tb span{color:var(--ink);font-size:clamp(22px,4vw,32px)}
#loading{background:#bfe3ec;color:var(--ink);font-family:Caveat,cursive;font-size:40px}
#fade{background:#f6efe1}
.item,.tro,.slots button{border-radius:4px;box-shadow:3px 4px 0 var(--pshade),0 0 0 1px var(--pline)}
.item.eq{background:#d8ecbc}
.tro.got{background:#fff0b8}
#trophyToast{background:var(--paper);border-radius:4px;box-shadow:5px 6px 0 var(--pshade)}
.ab-ico{background:#ffe28a;box-shadow:4px 6px 0 var(--pshade)}
.res .v,.recs .v,.item .pr,.bank{font-family:Caveat,"Lilita One",cursive;font-weight:700;font-size:1.3em}
#saving,#rotate{background:var(--paper);color:var(--ink);box-shadow:3px 4px 0 var(--pshade)}
'''
rep('</style>', PAPER_CSS + '</style>')
rep('<canvas id="c" tabindex="0"></canvas>', '<canvas id="c" tabindex="0"></canvas>\n<div id="paperFx"></div>')

# ---------------------------------------------------------------- JS: global paper shader
SHADER_PATCH = r'''(()=>{const G=Ge;
G.normal_fragment_begin=G.normal_fragment_begin.replace("#ifdef FLAT_SHADED","#if defined( FLAT_SHADED ) || !defined( PAPER_SMOOTH )");
G.roughnessmap_fragment+="\nroughnessFactor = max( roughnessFactor, 0.9 );";
G.metalnessmap_fragment+="\nmetalnessFactor *= 0.1;";
G.opaque_fragment=G.opaque_fragment.replace("gl_FragColor = vec4( outgoingLight, diffuseColor.a );",
"vec2 ppq = gl_FragCoord.xy;\nfloat ppg = fract( sin( dot( floor( ppq / 1.6 ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );\nfloat ppf = sin( ppq.x * 0.09 + sin( ppq.y * 0.045 ) * 3.0 ) * sin( ppq.y * 0.11 + sin( ppq.x * 0.035 ) * 2.0 );\nfloat ppl = dot( outgoingLight, vec3( 0.299, 0.587, 0.114 ) );\noutgoingLight = mix( outgoingLight, vec3( ppl ), 0.12 ) * 0.94 + vec3( 0.014, 0.011, 0.007 );\noutgoingLight *= 0.955 + 0.055 * ppg + 0.022 * ppf;\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );");
})();'''
rep('var ht=(n,e,t)=>n<e?e:n>t?t:n', SHADER_PATCH + 'var ht=(n,e,t)=>n<e?e:n>t?t:n')

# rim light -> barely there (paper is matte)
rep('gl_FragColor.rgb += rimColor * pow(rimF, 2.6) * rimStrength;', 'gl_FragColor.rgb += rimColor * pow(rimF, 3.0) * rimStrength * 0.12;')
# inverted-hull outlines -> cream scissor-cut paper edge
rep('c:{value:new we(n)},t:{value:e}}', 'c:{value:new we("#f8eed8")},t:{value:e*1.5}}')

# layered cut-paper sky
OLD_SKY = s[s.index('fragmentShader:`uniform vec3 top, mid, bot'):]
OLD_SKY = OLD_SKY[:OLD_SKY.index('}`}') + 2]
NEW_SKY = r'''fragmentShader:`uniform vec3 top, mid, bot, sunDir, sunCol; uniform float night; varying vec3 vP;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      vec3 grad(float h){ return h > 0.15 ? mix(mid, top, smoothstep(0.15, 0.7, h)) : mix(bot, mid, smoothstep(-0.05, 0.15, h)); }
      void main(){ vec3 d = normalize(vP); float az = atan(d.z, d.x);
      float h = d.y + sin(az*7.0)*0.02 + sin(az*17.0+1.3)*0.009 + sin(az*43.0+0.4)*0.003;
      float N = 8.0; float t = clamp((h + 0.12) / 0.95, 0.0, 0.9999) * N; float b = floor(t); float f = fract(t);
      vec3 c = grad((b + 0.5) / N * 0.95 - 0.12);
      c *= 1.0 - 0.11 * (1.0 - smoothstep(0.0, 0.2, f)) * step(0.5, b);
      c = mix(c, c * 1.06 + 0.02, smoothstep(0.93, 1.0, f));
      float s = dot(d, sunDir); float rr = acos(clamp(s, -1.0, 1.0));
      float sa = atan(dot(d, normalize(cross(sunDir, vec3(0.0,1.0,0.0)))), d.y);
      float wob = sin(sa*14.0)*0.004;
      c = mix(c, mix(c, vec3(1.0,0.97,0.9), 0.5), 1.0 - smoothstep(0.128, 0.132, rr + wob));
      c *= 1.0 - 0.12 * (1.0 - smoothstep(0.0, 0.012, abs(rr + wob - 0.094))) * step(rr + wob, 0.094 + 0.01);
      c = mix(c, sunCol * 1.04 + vec3(0.04, 0.03, 0.0), 1.0 - smoothstep(0.084, 0.088, rr + wob));
      if (night > 0.5) {
        vec3 q = floor(d * 220.0);
        float st = step(0.9965, hash(q)) * smoothstep(0.05, 0.3, d.y);
        c += vec3(st) * (0.7 + 0.3 * hash(q + 1.0));
      }
      c *= 0.965 + 0.05 * hash(floor(d * 650.0));
      gl_FragColor = vec4(c, 1.0); }`'''
rep(OLD_SKY, NEW_SKY)

# paper cloud cutouts hung on sticks (Paper Sky signature)
rep('function Cd(n){let e=[],t=4+Math.floor(n()*4);for(let i=0;i<t;i++)e.push({geo:new un(1.5+n()*1.5,1),matrix:Ue((i-t/2)*1.6,n()*.8,n()*1.5,0,0,0,1,.75,1),color:"#ffffff"});return Os(e)}',
    'function Cd(n){let e=[],t=2+Math.floor(n()*2);for(let i=0;i<t;i++){let r=2.4+n()*2,h=new Xa(),k=14;for(let a=0;a<=k;a++){let q=a/k*Math.PI*2,f=a%2?1:1.22,x=Math.cos(q)*r*1.25*f,y=Math.max(-r*.3,Math.sin(q)*r*.62*f);a?h.lineTo(x,y):h.moveTo(x,y)}'
    'e.push({geo:new Ec(h,{depth:.4,bevelEnabled:!1,curveSegments:2}),matrix:Ue((i-(t-1)/2)*3.4,n()*1.3,i*.6),color:i%2?"#f6efe2":"#ffffff"});e.push({geo:new De(.07,.07,40,4),matrix:Ue((i-(t-1)/2)*3.4,20+n()*1.3,i*.6+.2),color:"#a89880"})}return Os(e)}')

# flatter cut-paper ground tops (fewer, larger collage patches)
rep('Pr(r,o,[n.top2,dn(n.top,.88),dn(n.top,1.08)],260,3,12,i)', 'Pr(r,o,[n.top2,dn(n.top,.92),dn(n.top,1.05)],34,14,30,i)')

# a touch softer tone curve for pastel paper
rep('Zi.toneMappingExposure=1.05', 'Zi.toneMappingExposure=1.12')


# corrugated cardboard / layered paper strata on cliff faces
rep('e==="body"?s=Gn(256,(r,o)=>{r.fillStyle=n.body,r.fillRect(0,0,o,o);for(let a=0;a<o;a+=32)r.fillStyle=dn(n.body,.9+i()*.15),r.fillRect(0,a+i()*8,o,10+i()*10);if(Pr(r,o,[n.body2,dn(n.body,1.15),dn(n.body,.8)],120,4,16,i),n.pit==="lava"){',
    'e==="body"?s=Gn(256,(r,o)=>{r.fillStyle=n.body,r.fillRect(0,0,o,o);let W=(x,a)=>a+Math.sin(x/o*Math.PI*4+a*.37)*4+Math.sin(x/o*Math.PI*10+a)*1.6;'
    'for(let a=-32;a<o+32;a+=32){let L=(a/32+8)%4;r.fillStyle=dn(n.body,[.92,1.04,.86,.98][L]);r.beginPath();r.moveTo(0,W(0,a));for(let x=4;x<=o;x+=4)r.lineTo(x,W(x,a));r.lineTo(o,a+44);r.lineTo(0,a+44);r.closePath();r.fill();'
    'r.lineWidth=3;r.strokeStyle="rgba(60,30,10,.28)";r.beginPath();for(let x=0;x<=o;x+=4)r.lineTo(x,W(x,a)+2.5);r.stroke();r.lineWidth=1.4;r.strokeStyle="rgba(255,250,235,.35)";r.beginPath();for(let x=0;x<=o;x+=4)r.lineTo(x,W(x,a));r.stroke()}'
    'r.strokeStyle="rgba(90,60,30,.07)";r.lineWidth=1;for(let a=0;a<90;a++){let x=i()*o,y=i()*o;r.beginPath();r.moveTo(x,y);r.lineTo(x+(i()-.5)*22,y+(i()-.5)*22);r.stroke()}if(n.pit==="lava"){')

# pastel paper palettes for day themes
rep('};function Ed(n,e){', '};(()=>{const C=new we("#f6efe1");for(const k in Fs){const t=Fs[k];for(const[p,f]of[["skyTop",.5],["skyMid",.38],["skyBot",.18],["fog",.18],["top",.1],["top2",.1],["body",.08],["pitColor",.16]])t[p]&&(t[p]="#"+new we(t[p]).lerp(C,f).getHexString())}})();function Ed(n,e){')

rep('a.style.background=`linear-gradient(160deg, ${l.top} 0%, ${l.body} 100%)`','a.style.background=`${l.top} var(--grain)`')
open(OUT, "w", encoding="utf-8").write(s)
print("ok", len(s))
