import { forwardRef, useImperativeHandle, useRef } from 'react';
import { reduced } from '../lib/motion.js';
import Decrypt from './Decrypt.jsx';

// A line cut into shards that hang at different depths. Each shard is scaled to cancel its own perspective, so seen
// straight on they make one unbroken line, and from anywhere else they come apart. break(0) is whole, break(1) is broken.
const C = [47, 44]; // where the cracks meet, in percent of the line's box
const RIM = [[-6, -30], [28, -30], [58, -30], [106, -30], [106, 38], [106, 130], [66, 130], [31, 130], [-6, 130], [-6, 52]];
const MID = [[24, 8], [37, 2], [55, 4], [73, 16], [79, 45], [70, 84], [54, 90], [38, 86], [22, 72], [16, 41]];
const DEPTH = [150, -210, 90, -120, 240, -160, 190, -90, 120, -240, -60, 110, -130, 70, -40, 140, -100, 50, -150, 80];
const P = 900; // the same number as `perspective` in home.css
const next = (list, i) => list[(i + 1) % list.length];
const SHARDS = [
  ...RIM.map((a, i) => [a, next(RIM, i), next(MID, i), MID[i]]),
  ...MID.map((a, i) => [a, next(MID, i), C]),
].map((points, i) => ({
  clipPath: `polygon(${points.map(([x, y]) => `${x}% ${y}%`).join(',')})`,
  transform: `translateZ(${DEPTH[i]}px) scale(${(P - DEPTH[i]) / P})`,
}));

export default forwardRef(function Cracked({ text, run }, ref) {
  const box = useRef(null);
  const turn = useRef(null);
  const was = useRef(0);
  useImperativeHandle(ref, () => ({
    break(k) {
      const v = reduced ? 0 : Math.round(k * 200) / 200;
      if (v === was.current) return;
      was.current = v;
      box.current.classList.toggle('is-broken', v > 0);
      turn.current.style.setProperty('--k', Math.round(v * 8) / 8); // in steps, because a new colour repaints every shard
      turn.current.style.transform = `rotateY(${v * 34}deg) rotateX(${v * -20}deg) translateZ(${v * -60}px)`;
    },
  }), []);
  return (
    <span ref={box} className="cracked">
      <Decrypt text={text} run={run} />
      {!reduced && (
        <span className="cracked__view" aria-hidden="true">
          <span ref={turn} className="cracked__turn">
            {SHARDS.map((style, i) => <span key={i} className={`cracked__bit is-${i % 5}`} style={style}>{text}</span>)}
          </span>
        </span>
      )}
    </span>
  );
});
