import { useEffect, useState } from 'react';
import { reduced } from '../lib/motion.js';
import { useSeen } from './useSeen.js';

// Real findings from the project's README example.
const lines = [
  { n: 4, code: 'from shop.mailer import send_welcome', id: 'WC101', bad: 'shop.mailer is not a module in this project', fix: 'Nothing in the project defines send_welcome. Write it or drop the import.' },
  { n: 12, code: 'if os.getenv("PYTEST_CURRENT_TEST"): return True', id: 'WC404', bad: 'The code checks whether it runs under a test', fix: 'Remove the special case. Make the real path pass the test.' },
  { n: 14, code: 'user = self.repo.find_by_email(email)', id: 'WC105', bad: 'UserRepository has no member find_by_email', fix: 'Did you mean get_by_email(email) at shop/repo.py:11?' },
  { n: 17, code: 'self.repo.save(user, force=True)', id: 'WC201', bad: 'UserRepository.save has no parameter force', fix: 'Signature: save(user, *, overwrite=...) at shop/repo.py:15' },
  { n: 21, code: 'def apply_referral(self, code): pass', id: 'WC401', bad: 'The new method has no implementation', fix: 'Implement it, or remove it and the code that expects it.' },
];

export default function Wirecheck() {
  const [ref, seen] = useSeen();
  const [done, setDone] = useState(reduced ? lines.length : 0);
  const [pick, setPick] = useState(2);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!seen || reduced) return undefined;
    setDone(0);
    const ids = lines.map((_, i) => setTimeout(() => { setDone(i + 1); setPick(i); }, 900 + i * 420));
    ids.push(setTimeout(() => setPick(2), 900 + lines.length * 420 + 500));
    return () => ids.forEach(clearTimeout);
  }, [seen, run]);

  const finished = done === lines.length;
  const now = lines[pick];
  return (
    <div ref={ref} className="wc">
      <p className="wc__say"><span>agent</span>Added referral support. All tests pass. Done.</p>
      <div className={`wc__code ${seen && !finished ? 'is-scan' : ''}`} key={run}>
        <p className="wc__file">shop/service.py</p>
        {lines.map((l, i) => (
          <button key={l.n} type="button" className={`${i < done ? 'is-bad' : ''} ${i === pick && i < done ? 'is-pick' : ''}`} onPointerEnter={() => finished && setPick(i)} onFocus={() => finished && setPick(i)} onClick={() => setPick(i)}>
            <span>{l.n}</span><code>{l.code}</code><em>{l.id}</em>
          </button>
        ))}
      </div>
      <div className="wc__note" aria-live="polite">
        {done > 0 && <><p>{now.bad}</p><p className="wc__fix">{now.fix}</p></>}
      </div>
      <div className="wc__foot">
        <button type="button" className="wbtn" onClick={() => setRun(run + 1)}>Check it again</button>
        <p>{finished ? 'The agent can’t stop until these are fixed.' : 'wirecheck check'}</p>
      </div>
    </div>
  );
}
