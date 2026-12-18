import { useState } from 'react';
import { english, languages } from '../data/tokens.js';
import { useSeen } from './useSeen.js';

// One dot per token, painted as a repeating background: a block of full rows and one short row.
function Dots({ n, cols, kind = '' }) {
  const rows = Math.floor(n / cols), rest = n % cols;
  return (
    <div className={`tt__dots ${kind}`} key={`${n}-${cols}`} style={{ '--cols': cols }} aria-hidden="true">
      {rows > 0 && <i style={{ '--w': cols, '--h': rows }} />}
      {rest > 0 && <i style={{ '--w': rest, '--h': 1 }} />}
    </div>
  );
}

const most = Math.max(...languages.map((l) => l.gpt4));
export default function Tokentax({ wide = false }) {
  const cols = innerWidth < 640 ? 25 : wide && innerWidth >= 1000 ? 60 : 43;
  const [ref, seen] = useSeen(0.3);
  const [name, setName] = useState('Odia');
  const [tok, setTok] = useState('gpt4');
  const l = languages.find((x) => x.name === name);
  const n = l[tok];
  return (
    <div ref={ref} className="tt" style={{ '--tall': Math.ceil(most / cols) / cols }}>
      <div className="tt__row">
        <p><b>English</b><span>{english[tok]} tokens</span></p>
        <p className="tt__text">{english.text}</p>
        <Dots n={english[tok]} cols={cols} kind="is-en" />
      </div>
      <div className="tt__row tt__row--big">
        <p><b>{name}</b><span>{n} tokens</span></p>
        <p className="tt__text" lang={l.lang} dir={l.lang === 'ur' ? 'rtl' : undefined}>{l.text}</p>
        {seen && <Dots n={n} cols={cols} />}
      </div>
      <p className="tt__sum" aria-live="polite">In {name}, {tok === 'gpt4' ? 'GPT-4' : 'GPT-4o'} needs <em>{(n / english[tok]).toFixed(1)} times</em> the tokens.</p>
      <div className="tt__pick" role="group" aria-label="Language">{languages.map((x) => <button type="button" key={x.name} aria-pressed={x.name === name} onClick={() => setName(x.name)}>{x.name}</button>)}</div>
      <div className="tt__pick" role="group" aria-label="Tokenizer">
        {[['gpt4', 'GPT-4'], ['gpt4o', 'GPT-4o']].map(([k, v]) => <button type="button" key={k} aria-pressed={tok === k} onClick={() => setTok(k)}>{v}</button>)}
      </div>
    </div>
  );
}
