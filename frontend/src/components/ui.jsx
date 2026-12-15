import { CATEGORY_STYLES, STATUS_STYLES } from '../constants';

export function Avatar({ student, size = 'md' }) {
  const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-16 w-16 text-xl' };
  const initials = student.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div
      className={`${sizes[size]} flex shrink-0 items-center justify-center rounded-full font-semibold text-white`}
      style={{ backgroundColor: student.avatarColor || '#6366f1' }}
      aria-hidden
    >
      {initials}
    </div>
  );
}

export function SkillBadge({ skill, onRemove }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${CATEGORY_STYLES[skill.category] || 'bg-slate-100'}`}>
      {skill.name}
      {skill.level && <span className="opacity-70">· {skill.level}</span>}
      {onRemove && (
        <button type="button" onClick={onRemove} className="ml-1 font-bold hover:text-red-600" aria-label={`Remove ${skill.name}`}>
          ×
        </button>
      )}
    </span>
  );
}

export function StatusBadge({ status }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[status]}`}>{status}</span>;
}

export function ErrorBox({ error }) {
  if (!error) return null;
  const list = error.errors?.length ? error.errors : [error.message || String(error)];
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
      {list.map((e) => <div key={e}>{e}</div>)}
    </div>
  );
}

export function Empty({ children }) {
  return <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{children}</p>;
}
