// v11 models: normals + baked shading as bytes, positions stay exact (pivots matter). node pack2.mjs file.glb…  (needs @gltf-transform)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { quantize, weld, prune } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const f of process.argv.slice(2)){ const d = await io.read(f); await d.transform(weld(), quantize({ pattern: /^(NORMAL|COLOR_0)$/, quantizeNormal: 8, quantizeColor: 8 }), prune({ keepAttributes: true })); await io.write(f, d); }
