// One agent's run, and the tool that checks each part of it. `wall` is the line painted inside the crack. The figures are the ones on each project's own page.
export const run = [
  { slug: 'wirecheck', when: 'It writes code', wall: 'It calls methods that don’t exist.', fails: 'It calls methods that don’t exist, then reports that every test passes.', held: 'found 21 real errors in 448 pull requests by AI agents.' },
  { slug: 'capproof', when: 'It spends money', wall: 'It runs past its spending cap.', fails: 'Thirty calls land at once and run straight past the spending cap.', held: 'measures the overrun. A naive gateway billed 300.8% of its cap.' },
  { slug: 'mcpfuzz', when: 'It uses tools', wall: 'Its own tool is turned against it.', fails: 'A tool gets turned against the machine it runs on.', held: 'flags every bug planted in a test server and passes its fixed twin.' },
  { slug: 'agentreplay', when: 'It gets changed', wall: 'It quietly skips a step.', fails: 'Someone edits the prompt, and it quietly skips a step.', held: 'caught all 10 regressions planted in a demo agent.' },
];
// what the visitor's own light brings out of the wall at each stop, from the projects' own demos and results
export const NOTES = [
  ['bring your own light', 'press on the glass'],
  ['UserRepository has no member find_by_email', 'did you mean get_by_email?'],
  ['30 calls at once', 'billed 300.8% of the cap'],
  ['vulnerable build: flagged', 'fixed twin: passed'],
  ['read_file: never called', '2 of 3 checks failed'],
  ['one character', 'one missing check'],
];
export const LINES = ['The reason is inside.', ...run.map((r) => r.wall), 'Every crack starts somewhere small.'];
