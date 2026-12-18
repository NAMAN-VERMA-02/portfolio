import { useId } from 'react';

// The disc itself: my name around the rim, the test-target mark in the hub.
export default function Wheel({ className = '' }) {
  const id = useId();
  return (
    <svg className={`wheel ${className}`} viewBox="0 0 120 120" aria-hidden="true">
      <defs><path id={id} d="M60 60m0 44a44 44 0 1 1 .01 0" /></defs>
      <circle className="wheel__disc" cx="60" cy="60" r="60" />
      <text className="wheel__text"><textPath href={`#${id}`} textLength="272">NAMAN VERMA • NAMAN VERMA •</textPath></text>
      <g className="wheel__hub">
        <circle cx="60" cy="60" r="29" />
        <path className="wheel__mark" d="M60 60V36A24 24 0 0 1 84 60ZM60 60V84A24 24 0 0 1 36 60Z" />
      </g>
    </svg>
  );
}
