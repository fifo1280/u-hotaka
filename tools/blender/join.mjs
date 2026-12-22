// joins GLBs that were built in parallel into one file: node join.mjs out.glb a.glb b.glb …
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { mergeDocuments, unpartition, prune } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const [, , out, first, ...rest] = process.argv; const d = await io.read(first);
for (const f of rest) mergeDocuments(d, await io.read(f));
const [s, ...o] = d.getRoot().listScenes(); for (const x of o){ for (const n of x.listChildren()) s.addChild(n); x.dispose(); }
await d.transform(unpartition(), prune({ keepAttributes: true })); await io.write(out, d);
