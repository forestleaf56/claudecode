// Shared render queue: at most SLOTS browsers render at once across all tools, because this machine has 15 GB and four cores.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const SLOTS = 2, dir = path.join(os.tmpdir(), 'thornwake-render'); fs.mkdirSync(dir, { recursive: true });
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
export async function renderSlot() {
  for (let told = false; ; ) {
    for (let i = 0; i < SLOTS; i++) {
      const f = path.join(dir, `slot${i}`);
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); process.on('exit', () => { try { if (fs.readFileSync(f, 'utf8') === String(process.pid)) fs.unlinkSync(f); } catch { /* already gone */ } }); return; }
      catch (e) { if (e.code !== 'EEXIST') throw e; }
      // A holder that was killed leaves its file behind. The age check protects one that is still being written.
      try { const pid = +fs.readFileSync(f, 'utf8'); if (!(pid && alive(pid)) && Date.now() - fs.statSync(f).mtimeMs > 2000) fs.unlinkSync(f); } catch { /* released meanwhile */ }
    }
    if (!told) { console.log('waiting for a render slot'); told = true; }
    await new Promise(r => setTimeout(r, 700 + Math.random() * 600));
  }
}
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => process.exit(143));
