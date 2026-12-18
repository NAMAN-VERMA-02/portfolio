import { useState } from 'react';
import { english, languages } from '../data/tokens.js';
import { useSeen } from './useSeen.js';

const MAX = Math.max(...languages.map((l) => l.gpt4));
export default function Tokentax() {
  const [ref, seen] = useSeen(0.3);
  const [name, setName] = useState('Odia');
  const [tok, setTok] = useState('gpt4');
  const l = languages.find((x) => x.name === name);
  const n = l[tok];
  return (
    <div ref={ref} className="tt">
      <div className="tt__row">
        <p><b>English</b><span>{english[tok]} tokens</span></p>
        <p className="tt__text">{english.text}</p>
        <div className="tt__dots tt__dots--en" aria-hidden="true">{Array.from({ length: english[tok] }, (_, i) => <i key={i} className="is-on" />)}</div>
      </div>
      <div className="tt__row">
        <p><b>{name}</b><span>{n} tokens</span></p>
        <p className="tt__text" lang={l.lang} dir={l.lang === 'ur' ? 'rtl' : undefined}>{l.text}</p>
        <div className="tt__dots" aria-hidden="true">{Array.from({ length: MAX }, (_, i) => <i key={i} className={seen && i < n ? 'is-on' : ''} style={{ transitionDelay: `${(i % 43) * 9 + Math.floor(i / 43) * 60}ms` }} />)}</div>
      </div>
      <p className="tt__sum" aria-live="polite">In {name}, {tok === 'gpt4' ? 'GPT-4' : 'GPT-4o'} needs <em>{(n / english[tok]).toFixed(1)} times</em> the tokens.</p>
      <div className="tt__pick" role="group" aria-label="Language">{languages.map((x) => <button type="button" key={x.name} aria-pressed={x.name === name} onClick={() => setName(x.name)}>{x.name}</button>)}</div>
      <div className="tt__pick" role="group" aria-label="Tokenizer">
        {[['gpt4', 'GPT-4'], ['gpt4o', 'GPT-4o']].map(([k, v]) => <button type="button" key={k} aria-pressed={tok === k} onClick={() => setTok(k)}>{v}</button>)}
      </div>
    </div>
  );
}
