import { useEffect, useState } from 'react';
import { sha256 } from '../lib/hash.js';
import '../styles/demos.css';

const rs = (n) => `₹${n.toLocaleString('en-IN')}`;

// The stage demo's rule, with real hashes: an approval is tied to the SHA-256 of the exact action.
export default function Abhed() {
  const [rupees, setRupees] = useState(40000);
  const [print, setPrint] = useState('');
  const [approved, setApproved] = useState(null);

  useEffect(() => {
    let live = true;
    sha256(JSON.stringify({ agent: 'Rex', action: 'refund', ticket: 8811, rupees })).then((h) => { if (live) setPrint(h); });
    return () => { live = false; };
  }, [rupees]);

  const state = !approved ? 'held' : approved.print === print ? 'ok' : 'void';
  return (
    <div className={`ab is-${state}`}>
      <div className="ab__ask">
        <p>Rex, the refunds agent, wants to pay</p>
        <p className="ab__sum">{rs(rupees)}</p>
        <div className="row">
          <button type="button" className="wbtn" onClick={() => setRupees(rupees - 1)} aria-label="Take off one rupee">− ₹1</button>
          <button type="button" className="wbtn" onClick={() => setRupees(rupees + 1)} aria-label="Add one rupee">+ ₹1</button>
        </div>
        <p className="ab__label">Fingerprint of this exact action</p>
        <p className="ab__print" aria-label={`SHA-256 ${print}`}>
          {[...(print || ' '.repeat(64))].map((c, i) => <i key={i} className={approved && c !== approved.print[i] ? 'is-off' : ''}>{c}</i>)}
        </p>
      </div>
      <div className="ab__phone">
        <p className="ab__label">Your phone</p>
        <p>Rex may refund up to ₹10,000 alone. This one needs you.</p>
        <button type="button" className="wbtn wbtn--fill" onClick={() => setApproved({ print, rupees })} disabled={!print || state === 'ok'}>{state === 'ok' ? 'Approved' : `Approve ${rs(rupees)}`}</button>
      </div>
      <p className="ab__verdict" aria-live="polite">
        {state === 'held' && <><b>Held</b>Nothing is paid until a person approves.</>}
        {state === 'ok' && <><b>Approved</b>For {rs(approved.rupees)} on this ticket and nothing else. Now change it by ₹1.</>}
        {state === 'void' && <><b>Void</b>You approved {rs(approved.rupees)}. {rs(rupees)} has a different fingerprint, so it stops.</>}
      </p>
    </div>
  );
}
