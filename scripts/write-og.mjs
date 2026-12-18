// Writes the approved share image into dist after Astro copies public/.
// The PNG is kept base64-encoded in assets/ so it can travel through
// text-only Git pushes. Regenerate assets/og.png.b64 when the image changes.
import { readFileSync, writeFileSync } from 'node:fs';

const encoded = readFileSync(new URL('../assets/og.png.b64', import.meta.url), 'utf8');
writeFileSync(new URL('../dist/og.png', import.meta.url), Buffer.from(encoded, 'base64'));
