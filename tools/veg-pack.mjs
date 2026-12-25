// Quantises and meshopt-compresses the vegetation geometry into public/assets/veg.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { meshopt, weld } from '@gltf-transform/functions'; import { MeshoptEncoder } from 'meshoptimizer'; import fs from 'node:fs';
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
import { Logger } from '@gltf-transform/core'; io.setLogger(new Logger(Logger.Verbosity.ERROR));
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : ['trees', 'props']) {
  const d = await io.read(`.cache/veg/${n}.glb`); await d.transform(weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeTexcoord: 14, quantizeNormal: 10 })); d.setLogger(new Logger(Logger.Verbosity.ERROR));
  await io.write(`.cache/veg/${n}.pack.glb`, d); fs.renameSync(`.cache/veg/${n}.pack.glb`, `public/assets/veg/${n}.glb`); // whole files only, others may be loading console.log(n, (fs.statSync(`public/assets/veg/${n}.glb`).size / 1e6).toFixed(2), 'MB');
}
