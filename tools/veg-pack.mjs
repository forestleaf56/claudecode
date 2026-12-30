// Quantises and meshopt-compresses the vegetation geometry into public/assets/veg.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { meshopt, prune, weld } from '@gltf-transform/functions'; import { MeshoptEncoder } from 'meshoptimizer'; import fs from 'node:fs';
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
import { Logger } from '@gltf-transform/core'; io.setLogger(new Logger(Logger.Verbosity.ERROR));
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : ['trees', 'props']) { // 'trees-smooth' is trees with only the farthest mesh of each species
  const lite = n === 'trees-smooth', d = await io.read(`.cache/veg/${lite ? 'trees' : n}.glb`); if (lite) for (const o of d.getRoot().listNodes()) if (!/_2$/.test(o.getName())) { o.getMesh().dispose(); o.dispose(); } await d.transform(...(lite ? [prune({ keepAttributes: true })] : []), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeTexcoord: 14, quantizeNormal: 10 })); d.setLogger(new Logger(Logger.Verbosity.ERROR));
  await io.write(`.cache/veg/${n}.pack.glb`, d); fs.renameSync(`.cache/veg/${n}.pack.glb`, `public/assets/${lite ? 'veg-smooth/trees' : 'veg/' + n}.glb`); // whole files only, others may be loading console.log(n, (fs.statSync(`public/assets/veg/${n}.glb`).size / 1e6).toFixed(2), 'MB');
}
