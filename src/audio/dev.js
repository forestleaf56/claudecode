// Listening room: dev.html?view=audio (click anywhere to start). ?mood=open&busy=0.8&weather=rain
import { bus } from '../core/bus.js';
import { createAudio } from './index.js';
import { SOUND_NAMES } from './sfx.js';
export const views = {
  audio: async ({ params }) => {
    const audio = (window.__audio = createAudio({ bus })); audio.setMusic(params.mood || 'title'); const env = { hour: +(params.hour ?? 10), weather: params.weather || 'sunny', season: +(params.s ?? 0), phase: params.phase || 'open', busy: +(params.busy ?? 0.3) };
    const el = document.getElementById('ui'); el.style.cssText = 'position:fixed;inset:0;overflow:auto;padding:16px;font:14px sans-serif;color:#f6e7cf;pointer-events:auto'; const row = (t, xs, f) => { const d = document.createElement('div'); d.style.margin = '0 0 12px'; d.append(t + ' '); xs.forEach((x) => { const b = document.createElement('button'); b.textContent = x; b.style.margin = '2px'; b.onclick = () => f(x); d.append(b); }); el.append(d); };
    row('music', ['title', 'prep', 'open_calm', 'open_busy', 'evening', 'rain', 'dialogue', 'dialogue_playful', 'build', 'spring', 'summer', 'autumn', 'winter'], (m) => audio.setMusic(m)); row('busy', [0, 0.3, 0.6, 1], (b) => (env.busy = b)); row('season', [0, 1, 2, 3], (s) => (env.season = s)); row('weather', ['sunny', 'rain', 'storm', 'snow', 'windy'], (w) => (env.weather = w)); row('hour', [6, 10, 14, 19, 22], (h) => (env.hour = h)); row('sounds', SOUND_NAMES, (n) => audio.play(n));
    return { update: (dt) => audio.update(dt, env) };
  },
};
