import { Link } from 'react-router-dom';

/** Skillvantage mark: two exchange arrows with accent nodes. */
export function LogoMark({ size = 36, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="11" fill="#0056D2" />
      <path d="M11 17a9 9 0 0 1 15.5-6.2" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M27.5 6.5v5h-5" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M29 23a9 9 0 0 1-15.5 6.2" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M12.5 33.5v-5h5" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="11" cy="23.5" r="2.6" fill="#FF7A59" />
      <circle cx="29" cy="16.5" r="2.6" fill="#FF7A59" />
    </svg>
  );
}

/** "Skill" + "vantage" wordmark. `light` is for dark backgrounds (footer). */
export function Wordmark({ light = false, className = '' }) {
  return (
    <span className={`font-display text-[20px] leading-none font-bold tracking-[-0.02em] ${className}`}>
      <span className={light ? 'text-white' : 'text-ink'}>Skill</span>
      <span className={light ? 'text-[#7FB2FF]' : 'text-primary'}>vantage</span>
    </span>
  );
}

/** Full logo; links home unless `to={null}`. */
export default function Logo({ light = false, size = 36, to = '/', className = '' }) {
  const content = (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      <Wordmark light={light} />
    </span>
  );
  return to ? <Link to={to} aria-label="Skillvantage home" className="inline-flex">{content}</Link> : content;
}
