import { useEffect, useState } from 'react';
import { fetchMerged, merged as known } from '../data/openSource.js';

// The checked list first, then GitHub's own answer. Asked once per visit; on any failure the checked list stays.
let asked;
export function useMerged() {
  const [list, setList] = useState(known);
  useEffect(() => {
    let on = true;
    asked ??= fetchMerged().then((fresh) => (fresh.length >= known.length ? fresh : known)).catch(() => known);
    asked.then((l) => { if (on) setList(l); });
    return () => { on = false; };
  }, []);
  return list;
}
