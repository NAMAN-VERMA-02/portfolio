// The test-target mark: the point you measure movement from. Logo, cursor and theme switch.
export default function Fiducial({ className = '', solid = false }) {
  return (
    <svg className={`fiducial ${className}`} viewBox="0 0 32 32" aria-hidden="true">
      {solid && <circle cx="16" cy="16" r="15.6" fill="var(--hole)" />}
      <circle cx="16" cy="16" r="14.6" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M16 16V4A12 12 0 0 1 28 16ZM16 16V28A12 12 0 0 1 4 16Z" fill="currentColor" />
    </svg>
  );
}
