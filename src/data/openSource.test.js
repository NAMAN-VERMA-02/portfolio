import assert from 'node:assert';
import { isFix, merged } from './openSource.js';

const pr = (repo, title) => isFix({ repo, title });
assert(merged.every(isFix), 'every checked pull request counts');
assert(!pr('up-for-grabs/up-for-grabs.net', 'List WireCheck'), 'a listing of my own project is not a fix');
assert(!pr('anmolsah/firstissue.dev', 'Add WireCheck to community projects'));
assert(!pr('HarshDubey23/SELLABLE', 'Fix the login'), 'friends do not count');
assert(pr('theochem/grid', 'Fix the setup of the angular grid'), 'an ordinary word must not match a project name');
console.log(`${merged.length} merged fixes counted, listings and friends left out`);
