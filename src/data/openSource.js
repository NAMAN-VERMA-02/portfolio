import { projects } from './projects.js';

// Merged by the projects' own maintainers. Checked 24 December 2026; the page also asks GitHub for anything newer.
export const merged = [
  { repo: 'vprusso/toqito', n: 2190, title: 'Accept NumPy integers in eleven more functions', on: '2026-12-23' },
  { repo: 'theochem/PyCI', n: 116, title: 'Fix the FullCI to GenCI wavefunction conversion', on: '2026-12-17' },
  { repo: 'theochem/AtomDB', n: 196, title: 'Reject non-integer element numbers in the periodic helpers', on: '2026-12-17' },
  { repo: 'theochem/AtomDB', n: 192, title: 'Pass remotepath to the wildcard load in make_promolecule', on: '2026-12-14' },
  { repo: 'theochem/AtomDB', n: 191, title: 'Refuse charges and mults that do not give one entry per atom', on: '2026-12-14' },
  { repo: 'theochem/AtomDB', n: 190, title: 'Skip species without an energy when building a promolecule by linprog', on: '2026-12-14' },
  { repo: 'theochem/AtomDB', n: 189, title: 'Leave bare nuclei out of Promolecule ip, mu and eta', on: '2026-12-14' },
  { repo: 'theochem/AtomDB', n: 188, title: 'Sum the spin numbers of the atoms in Promolecule.nspin', on: '2026-12-14' },
  { repo: 'theochem/AtomDB', n: 183, title: 'Fix the total radial density derivatives in the hci dataset script', on: '2026-12-09' },
  { repo: 'theochem/AtomDB', n: 182, title: 'Treat integer-valued float charges as integers in make_promolecule', on: '2026-12-08' },
  { repo: 'docling-project/docling', n: 5462, title: 'Drop malformed link targets instead of turning them into broken paths', on: '2026-11-24' },
];

// Friends' and teammates' repositories do not count as outside review, and getting my own project listed somewhere is not a fix.
const friends = /^(NAMAN-VERMA-02|eNVy-rights|HarshDubey23|Gauravkkaushal|nancy-patel-157|mansiverma897993|Sagargupta16)\//i;
const listing = new RegExp(`\\b(${projects.map((p) => p.slug).join('|')})\\b`, 'i');
export const isFix = (p) => !friends.test(p.repo) && !listing.test(p.title);

export async function fetchMerged() {
  const q = encodeURIComponent('author:NAMAN-VERMA-02 type:pr is:merged -user:NAMAN-VERMA-02');
  const r = await fetch(`https://api.github.com/search/issues?q=${q}&sort=updated&per_page=100`);
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  const { items } = await r.json();
  return items
    .map((p) => ({
      repo: p.repository_url.split('/repos/')[1],
      n: p.number,
      title: p.title.replace(/^\w+(\([^)]*\))?:\s*/, '').replace(/^./, (c) => c.toUpperCase()),
      on: (p.pull_request?.merged_at || p.closed_at).slice(0, 10),
    }))
    .filter(isFix)
    .sort((a, b) => b.on.localeCompare(a.on) || b.n - a.n);
}
