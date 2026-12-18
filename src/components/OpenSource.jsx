import { useEffect, useState } from 'react';
import { fetchMerged, merged as known } from '../data/openSource.js';
import { fixesInHindi } from '../data/hindi.js';
import Decrypt from './Decrypt.jsx';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];

export default function OpenSource() {
  const [list, setList] = useState(known);

  useEffect(() => {
    const stop = new AbortController();
    // GitHub limits anonymous searches; on any failure the checked list stays.
    fetchMerged(stop.signal).then((fresh) => { if (fresh.length >= known.length) setList(fresh); }).catch(() => {});
    return () => stop.abort();
  }, []);

  const repos = [...new Set(list.map((p) => p.repo))];
  return (
    <section className="oss wrap" id="open-source" data-section="Open source">
      <div className="oss__head">
        <h2><Decrypt text={`${words[list.length] || list.length} fixes merged into other people’s projects`} hi={fixesInHindi(list.length)} /></h2>
        <p>Each one was reviewed and merged by that project’s own maintainers. Pull requests to friends’ and teammates’ repositories aren’t counted.</p>
      </div>
      <div className="oss__list">
        {repos.map((r) => (
          <div key={r} className="oss__repo">
            <h3><a href={`https://github.com/${r}`} target="_blank" rel="noreferrer">{r.split('/')[1]}</a><span>{r.split('/')[0]}</span></h3>
            <ul>
              {list.filter((p) => p.repo === r).map((p) => (
                <li key={p.n}>
                  <a href={`https://github.com/${r}/pull/${p.n}`} target="_blank" rel="noreferrer"><span>{p.title}</span><time dateTime={p.on}>{day.format(new Date(p.on))}</time></a>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="oss__note">
          A LiteLLM maintainer also credited <a href="https://github.com/BerriAI/litellm/issues/34732#issuecomment-7824202386" target="_blank" rel="noreferrer">my reproduction of a budget bypass</a>, where 30 parallel calls spent three times a session’s cap.
        </p>
      </div>
    </section>
  );
}
