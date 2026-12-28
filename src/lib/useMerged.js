import { useEffect, useState } from 'react';
import { fetchMerged, merged as known } from '../data/openSource.js';

// The checked list first, then GitHub's own answer. Asked once per visit; on any failure the checked list stays.
// `checked` is undefined while GitHub is being asked, then whether it answered.
let asked;
export function useMerged() {
  const [state, setState] = useState({ list: known });
  useEffect(() => {
    let on = true;
    asked ??= fetchMerged().then((fresh) => (fresh.length >= known.length ? { list: fresh, checked: true } : { list: known, checked: false })).catch(() => ({ list: known, checked: false }));
    asked.then((s) => { if (on) setState(s); });
    return () => { on = false; };
  }, []);
  return state;
}
