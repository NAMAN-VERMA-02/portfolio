import { projects } from './projects.js';

// Merged by the projects' own maintainers. Checked 28 December 2026; the page also asks GitHub for anything newer.
export const merged = [
  { repo: 'theochem/ModelHamiltonian', n: 208, title: 'Give both atoms of a bond their default on-site parameter', on: '2026-12-27' },
  { repo: 'python/typeshed', n: 17433, title: 'Accept path-like objects in set_executable', on: '2026-12-26' },
  { repo: 'EschatiaLabs/localdive', n: 412, title: 'Stop a task after max_actions actions', on: '2026-12-26' },
  { repo: 'EschatiaLabs/localdive', n: 401, title: 'Separate shipped perception and task scopes from planned work', on: '2026-12-26' },
  { repo: 'python/typeshed', n: 17436, title: 'Fix return type of TestCase.doCleanups', on: '2026-12-25' },
  { repo: 'python/typeshed', n: 17435, title: 'Fix return type of addsitedir', on: '2026-12-25' },
  { repo: 'python/typeshed', n: 17434, title: 'Allow None as the value in Message.add_header', on: '2026-12-25' },
  { repo: 'python/typeshed', n: 17432, title: 'Fix return type of ZstdFile.flush', on: '2026-12-25' },
  { repo: 'python/typeshed', n: 17430, title: 'Fix return type of main', on: '2026-12-25' },
  { repo: 'python/typeshed', n: 17429, title: 'Fix return type of Textbox.do_command', on: '2026-12-25' },
  { repo: 'python/typeshed', n: 17428, title: 'Fix return type of http_error_auth_reqed', on: '2026-12-25' },
  { repo: 'vprusso/toqito', n: 2289, title: 'Test the newest allowed dependencies every week', on: '2026-12-25' },
  { repo: 'vprusso/toqito', n: 2287, title: 'Accept a list of subsystems in is_trace_preserving', on: '2026-12-25' },
  { repo: 'vprusso/toqito', n: 2286, title: 'Delete a helper without callers and dimension checks that cannot fail', on: '2026-12-25' },
  { repo: 'vprusso/toqito', n: 2285, title: 'Cover lines and branches the suite never ran', on: '2026-12-25' },
  { repo: 'vprusso/toqito', n: 2278, title: 'Solve the unambiguous exclusion duals on kernel subspaces', on: '2026-12-25' },
  { repo: 'vprusso/toqito', n: 2277, title: 'Solve the PPT unambiguous discrimination primal on kernel subspaces', on: '2026-12-25' },
  { repo: 'vprusso/toqito', n: 2270, title: 'Read row and 1-D vectors in the remaining four functions', on: '2026-12-25' },
  { repo: 'chunkhound/chunkhound', n: 780, title: 'Cut Vue, JSON and TOML chunk text by byte offset', on: '2026-12-25' },
  { repo: 'blixvip/MotionClone', n: 86, title: 'Reinstall dependencies in start.ps1 when the lockfiles change', on: '2026-12-25' },
  { repo: 'python/typeshed', n: 17427, title: 'Fix return type of Spinbox.selection_present', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2262, title: 'Keep sparse operators sparse in permute_systems', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2261, title: 'Decide k-incoherence with one SDP', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2260, title: 'Solve the channel discrimination primals for qutrits', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2257, title: 'Use one cone constraint per step and skip the lifting for a constant second matrix', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2256, title: 'Make is_mutually_orthogonal independent of the vector norms', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2234, title: 'Apply Choi matrices by contraction', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2233, title: 'Accept product states that carry rounding error', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2232, title: 'Pass unequal subsystem dimensions through four functions', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2231, title: 'Build Dicke states from the Hamming weight of the index', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2230, title: 'Build the singlet states by index instead of outer products', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2229, title: 'Scale the post-selection programs by the largest keep weight', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2228, title: 'Make the support cutoff relative to the largest eigenvalue', on: '2026-12-24' },
  { repo: 'chunkhound/chunkhound', n: 746, title: 'Index members under their own names and records as classes', on: '2026-12-24' },
  { repo: 'chunkhound/chunkhound', n: 744, title: 'Index materialized views, types, schemas and other missing DDL', on: '2026-12-24' },
  { repo: 'vprusso/toqito', n: 2190, title: 'Accept NumPy integers in eleven more functions', on: '2026-12-23' },
  { repo: 'theochem/AtomDB', n: 196, title: 'Reject non-integer element numbers in the periodic helpers', on: '2026-12-17' },
  { repo: 'theochem/PyCI', n: 116, title: 'Fix the FullCI to GenCI wavefunction conversion', on: '2026-12-17' },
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
      title: p.title.replace(/^\w+(\([^)]*\))?:\s*/, '').replace(/^\[([^\]]*)\]\s*(.*)$/, '$2 ($1)').replace(/`/g, '').replace(/^./, (c) => c.toUpperCase()),
      on: (p.pull_request?.merged_at || p.closed_at).slice(0, 10),
    }))
    .filter(isFix)
    .sort((a, b) => b.on.localeCompare(a.on) || b.n - a.n);
}
