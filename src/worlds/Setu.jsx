import { useEffect, useState } from 'react';
import { hmac } from '../lib/hash.js';
import '../styles/demos.css';

// SETU's ID rule: the college's name plus the first 12 hex digits of an HMAC, made on the college's own server.
// The keys here are made up for this page.
const pid = async (college, who) => `${college}_${(await hmac(`demo-key-${college}`, who)).slice(0, 12)}`;

export default function Setu() {
  const [name, setName] = useState('Asha');
  const [ids, setIds] = useState(['', '']);
  const [step, setStep] = useState(0); // 0 not asked, 1 asked, 2 yes, 3 no

  useEffect(() => {
    let live = true;
    Promise.all([pid('ngit', name.trim().toLowerCase()), pid('rce', 'senior')]).then((v) => { if (live) setIds(v); });
    return () => { live = false; };
  }, [name]);

  return (
    <div className={`st is-${['idle', 'asked', 'yes', 'no'][step]}`}>
      <div className="st__box">
        <p className="st__who">Student’s college</p>
        <label>Type a name<input value={name} maxLength={18} onChange={(e) => { setName(e.target.value); setStep(0); }} /></label>
        <p>“How did you get from a backlog to your first job?”</p>
        <button type="button" className="wbtn wbtn--fill" disabled={step > 0 || !name.trim()} onClick={() => setStep(1)}>{step ? 'Asked' : 'Ask a senior'}</button>
      </div>
      <div className="st__hub">
        <p className="st__who">The hub</p>
        <p>All it can read:</p>
        <code>{step ? <>{ids[0]}<span>asks</span>{ids[1]}{step > 1 && <span>answer: {step === 2 ? 'yes' : 'no'}</span>}</> : 'nothing yet'}</code>
        <p>Names here: 0</p>
      </div>
      <div className="st__box">
        <p className="st__who">Senior’s college</p>
        {step < 2 ? (
          <>
            <p>{step ? 'Somebody from the other college asks for help. Answer them?' : 'A senior who was once in the same position.'}</p>
            <div className="row">
              <button type="button" className="wbtn wbtn--fill" disabled={!step} onClick={() => setStep(2)}>Yes</button>
              <button type="button" className="wbtn" disabled={!step} onClick={() => setStep(3)}>No</button>
            </div>
          </>
        ) : (
          <p aria-live="polite" className="st__in">{step === 2 ? <><b>{name}</b>“How did you get from a backlog to your first job?”</> : 'The senior said no. No name ever arrived.'}</p>
        )}
      </div>
      <p className="st__sum" aria-live="polite">{['The name stays on the college’s own server.', 'The hub passes on two IDs and no name.', 'After the yes, the name goes from college to person. The hub never had it.', 'After a no, nothing else moves.'][step]}</p>
      {step > 0 && <button type="button" className="wbtn st__again" onClick={() => setStep(0)}>Start again</button>}
    </div>
  );
}
