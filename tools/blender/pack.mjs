// quantizes the sculpted GLBs (positions 14 bit, no normals – the game computes them): ~3× smaller, no decoder needed
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { quantize, weld, prune } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const [, , a, b] = process.argv; const d = await io.read(a);
await d.transform(weld(), quantize({ quantizePosition: 14, quantizeGeneric: 8, quantizationVolume: 'mesh' }), prune({ keepAttributes: true })); await io.write(b, d);
