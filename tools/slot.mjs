// Shared render queue: at most SLOTS browsers render at once across all tools, because this machine has 15 GB and four cores.
// First come, first served. RENDER_FIRST=1 goes ahead of the rest: only for checks of what players have now.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const SLOTS = 2, dir = path.join(os.tmpdir(), 'thornwake-render'); fs.mkdirSync(dir, { recursive: true });
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
export async function renderSlot() {
  const mine = `wait-${process.env.RENDER_FIRST ? 0 : 1}-${String(Date.now()).padStart(15, '0')}-${process.pid}`, ticket = path.join(dir, mine), drop = () => { try { fs.unlinkSync(ticket); } catch { /* already gone */ } };
  fs.writeFileSync(ticket, ''); process.on('exit', drop);
  const first = () => { for (const n of fs.readdirSync(dir).filter(n => n.startsWith('wait-')).sort()) { if (n === mine) return true; if (alive(+n.split('-')[3])) return false; try { fs.unlinkSync(path.join(dir, n)); } catch { /* already gone */ } } return true; };
  for (let told = false; ; ) {
    if (first()) for (let i = 0; i < SLOTS; i++) {
      const f = path.join(dir, `slot${i}`);
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); drop(); process.on('exit', () => { try { if (fs.readFileSync(f, 'utf8') === String(process.pid)) fs.unlinkSync(f); } catch { /* already gone */ } }); return; }
      catch (e) { if (e.code !== 'EEXIST') throw e; }
      // A holder that was killed leaves its file behind. The age check protects one that is still being written.
      try { const pid = +fs.readFileSync(f, 'utf8'); if (!(pid && alive(pid)) && Date.now() - fs.statSync(f).mtimeMs > 2000) fs.unlinkSync(f); } catch { /* released meanwhile */ }
    }
    if (!told) { console.log('waiting for a render slot'); told = true; }
    await new Promise(r => setTimeout(r, 250 + Math.random() * 150));
  }
}
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => process.exit(143));
