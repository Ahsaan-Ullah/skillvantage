import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Check, Inbox, X } from 'lucide-react';
import { api, EXCHANGES_CHANGED } from '../api';
import { useAuth } from '../auth';
import { useExchangeActions } from '../lib/useExchangeActions';
import { Avatar } from './ui';

const POLL_MS = 30000;

/** Navbar bell: red badge with pending incoming requests and inline Accept / Reject. */
export default function NotificationBell() {
  const { user } = useAuth();
  const [incoming, setIncoming] = useState(null);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { act, busyId } = useExchangeActions();

  const load = useCallback(() => api.dashboard(user.id).then((d) => setIncoming(d.incoming)).catch(() => {}), [user.id]);

  useEffect(() => {
    load();
    const id = setInterval(load, POLL_MS);
    window.addEventListener(EXCHANGES_CHANGED, load);
    return () => { clearInterval(id); window.removeEventListener(EXCHANGES_CHANGED, load); };
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, [open]);

  const count = incoming?.length || 0;

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
        aria-label={count ? `${count} pending swap request${count === 1 ? '' : 's'}` : 'Notifications'}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-primary/30 hover:text-primary">
        <Bell size={18} />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 animate-fade-up rounded-2xl border border-line bg-white shadow-lift sm:absolute sm:inset-x-auto sm:top-13 sm:right-0 sm:w-96">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h3 className="font-heading text-sm">Swap requests</h3>
            {count > 0 && <span className="pill bg-red-50 text-red-600">{count} pending</span>}
          </div>
          <div className="max-h-96 overflow-y-auto p-2">
            {incoming === null ? (
              <p className="px-3 py-6 text-center text-sm text-muted">Loading…</p>
            ) : count === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
                <Inbox size={22} className="text-muted" />
                <p className="text-sm text-muted">No pending requests. Propose a swap to your best match and it will show up for them here.</p>
                <Link to="/matches" onClick={() => setOpen(false)} className="btn-outline btn-sm">Find a match <ArrowRight size={18} /></Link>
              </div>
            ) : incoming.map((ex) => (
              <div key={ex.id} className="rounded-xl p-3 hover:bg-page">
                <div className="flex items-start gap-2.5">
                  <Avatar student={ex.from} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm"><span className="font-semibold">{ex.from?.name}</span> <span className="text-muted">wants to swap</span></p>
                    <p className="mt-0.5 text-xs text-muted">
                      You teach <span className="font-semibold text-success">{ex.requestedSkill}</span>, learn <span className="font-semibold text-primary">{ex.offeredSkill}</span>
                    </p>
                    {ex.message && <p className="mt-1 line-clamp-2 text-xs italic text-muted">“{ex.message}”</p>}
                    <div className="mt-2 flex gap-2">
                      <button className="btn-primary btn-sm px-3!" disabled={busyId === ex.id} onClick={() => act(ex, 'accepted')}><Check size={18} /> Accept</button>
                      <button className="btn-danger btn-sm px-3!" disabled={busyId === ex.id} onClick={() => act(ex, 'rejected')}><X size={18} /> Reject</button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center justify-center gap-1 border-t border-line py-3 text-xs font-semibold text-primary hover:bg-page">
            Open exchange dashboard <ArrowRight size={18} />
          </Link>
        </div>
      )}
    </div>
  );
}
