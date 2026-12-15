import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeftRight, ChevronRight, Sparkles, X } from 'lucide-react';
import { CATEGORY_ICONS, CATEGORY_STYLES, STATUS_STYLES } from '../constants';

const AVATAR_SIZES = { xs: 'h-6 w-6 text-[10px]', sm: 'h-9 w-9 text-xs', md: 'h-11 w-11 text-sm', lg: 'h-16 w-16 text-lg', xl: 'h-24 w-24 text-2xl' };

/** Illustrated DiceBear avatar with an initials fallback (offline / blocked CDN). */
export function Avatar({ student, size = 'md', ring = false, className = '' }) {
  const [failed, setFailed] = useState(false);
  const name = student?.name || '?';
  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const color = student?.avatarColor || '#0056d2';
  return (
    <div
      className={`${AVATAR_SIZES[size]} relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold ${ring ? 'ring-4 ring-white' : ''} ${className}`}
      style={{ backgroundColor: failed ? color : `${color}22` }}
      title={name}
    >
      {failed ? (
        <span className="text-white">{initials}</span>
      ) : (
        <img
          src={`https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(name)}`}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

export function AvatarStack({ students, size = 'sm', max = 5 }) {
  return (
    <div className="flex -space-x-2.5">
      {students.slice(0, max).map((s) => <Avatar key={s.id} student={s} size={size} ring />)}
    </div>
  );
}

export function CategoryBadge({ category, className = '' }) {
  const Icon = CATEGORY_ICONS[category];
  return (
    <span className={`pill ${CATEGORY_STYLES[category] || 'bg-slate-100 text-slate-700'} ${className}`}>
      {Icon && <Icon size={12} />}
      {category}
    </span>
  );
}

export function SkillBadge({ skill, onRemove }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${CATEGORY_STYLES[skill.category] || 'bg-slate-100'}`}>
      {skill.name}
      {skill.level && <span className="opacity-60">· {skill.level}</span>}
      {onRemove && (
        <button type="button" onClick={onRemove} className="ml-0.5 rounded-full p-0.5 hover:bg-white/70 hover:text-red-600" aria-label={`Remove ${skill.name}`}>
          <X size={12} />
        </button>
      )}
    </span>
  );
}

export function StatusBadge({ status }) {
  return <span className={`pill capitalize ${STATUS_STYLES[status]}`}>{status}</span>;
}

/** Marks every AI-powered element. `off` = AI fell back to a non-AI answer. */
export function AIBadge({ off = false, className = '' }) {
  return (
    <span
      title={off ? 'AI unavailable — non-AI fallback shown' : 'AI-powered'}
      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white ${off ? 'bg-slate-400' : 'bg-brand'} ${className}`}
    >
      <Sparkles size={10} /> AI{off && ' off'}
    </span>
  );
}

export function SwapIcon({ size = 18, animated = false, className = '' }) {
  return (
    <span className={`inline-flex items-center justify-center rounded-full bg-brand text-white shadow-[0_6px_16px_rgba(0,86,210,0.35)] ${className}`}>
      <ArrowLeftRight size={size} className={animated ? 'animate-swap' : ''} />
    </span>
  );
}

/** Circular match percentage ring. */
export function MatchRing({ score, size = 64, mutual = true }) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  // Accent ring for mutual matches, primary for one-way.
  const color = mutual ? '#FF7A59' : '#0056D2';
  const textColor = mutual ? '#C2410C' : '#0056D2';
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={`${score}% match`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E6E9F0" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-display text-sm font-bold" style={{ color: textColor, fontSize: size / 4.6 }}>{score}%</span>
        {size >= 64 && <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted">match</span>}
      </div>
    </div>
  );
}

export function ErrorBox({ error }) {
  if (!error) return null;
  const list = error.errors?.length ? error.errors : [error.message || String(error)];
  return (
    <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
      <AlertTriangle size={18} className="mt-0.5 shrink-0" />
      <div>{list.map((e) => <div key={e}>{e}</div>)}</div>
    </div>
  );
}

/** Friendly empty state. */
export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-200 bg-white/60 px-6 py-10 text-center">
      {Icon && (
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Icon size={26} />
        </div>
      )}
      {title && <h3 className="font-heading text-base">{title}</h3>}
      <div className="mt-1 max-w-sm text-sm text-muted">{children}</div>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden />;
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div className="card space-y-3 p-5" aria-busy="true">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full!" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      {Array.from({ length: lines }, (_, i) => <Skeleton key={i} className={`h-3 ${i % 2 ? 'w-4/5' : 'w-full'}`} />)}
    </div>
  );
}

export function SkeletonGrid({ count = 6, className = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3', lines }) {
  return <div className={className}>{Array.from({ length: count }, (_, i) => <SkeletonCard key={i} lines={lines} />)}</div>;
}

/** Fades children in when scrolled into view. */
export function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        el.classList.add('is-visible');
        io.disconnect();
      }
    }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`reveal min-w-0 ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</Tag>;
}

/** Inner-page header band with breadcrumbs. */
export function PageHeader({ title, subtitle, crumbs = [], children }) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-gradient-to-br from-tint via-white to-white">
      <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
      <div className="container-page relative py-8 sm:py-10">
        <nav className="mb-2 flex flex-wrap items-center gap-1 text-xs font-medium text-muted" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-primary">Home</Link>
          {crumbs.map((c) => (
            <span key={c} className="flex items-center gap-1"><ChevronRight size={12} />{c}</span>
          ))}
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl">{title}</h1>
            {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted sm:text-base">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </section>
  );
}

export function SectionHeading({ eyebrow, title, subtitle, center = false, children }) {
  return (
    <div className={`mb-8 flex flex-wrap items-end justify-between gap-4 ${center ? 'flex-col items-center text-center' : ''}`}>
      <div className={center ? 'max-w-2xl' : 'max-w-2xl'}>
        {eyebrow && <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</div>}
        <h2 className="font-heading text-2xl sm:text-[2rem] sm:leading-tight">{title}</h2>
        {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
