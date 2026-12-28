import assert from 'node:assert';
import { hindi } from './hindi.js';
import { ask, lies } from './lies.js';

// public/fonts/anek-hindi.woff2 holds only these letters. Any other one would show up in a different font.
const has = new Set('ँंअआइएऐऔकखगचछजटठडतथदधनपफबभमयरलवशसह़ािीुूेैॉो्।');
const lines = [...Object.values(hindi), ...[...lies, ask].map((l) => l.hindi)];
for (const line of lines) assert.deepEqual([...line].filter((c) => c >= '\u0900' && c <= '\u097f' && !has.has(c)), [], `letters missing from the font: ${line}`);
console.log(`${lines.length} Hindi lines, every letter in the font`);
