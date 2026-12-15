import { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ArrowRight, CalendarCheck, Check, Copy, GraduationCap, Lightbulb, RotateCcw, SendHorizontal, Sparkles, Users, X } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { AIBadge, Avatar, MatchRing } from './ui';
import ExchangeModal from './ExchangeModal';
import { useToast } from './Toast';

const SUGGESTIONS = [
  { text: 'Who can teach me Python?', icon: GraduationCap },
  { text: 'Who needs my skills?', icon: Users },
  { text: 'Plan my first swap', icon: CalendarCheck },
  { text: 'Suggest a new skill for me', icon: Lightbulb },
];

const storageKey = (userId) => `skillswap.chat.${userId}`;
const time = (ts) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
let nextId = Date.now();

/** Chat history survives navigation and reloads for this browser session. */
function loadHistory(userId) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey(userId)) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

/** First skill in `offered` that appears in `wanted` — used to preselect the swap form. */
const pick = (offered, wanted) =>
  offered.find((o) => wanted.some((w) => w.name.toLowerCase() === o.name.toLowerCase()))?.name || '';

function BotAvatar({ size = 'h-8 w-8', icon = 15 }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-[0_4px_12px_rgba(91,76,245,0.35)]`}>
      <Sparkles size={icon} strokeWidth={2.25} />
    </span>
  );
}

const MD_COMPONENTS = {
  p: (props) => <p className="mb-2 last:mb-0" {...props} />,
  strong: (props) => <strong className="font-semibold text-ink" {...props} />,
  ul: (props) => <ul className="mb-2 list-disc space-y-0.5 pl-4 last:mb-0" {...props} />,
  ol: (props) => <ol className="mb-2 list-decimal space-y-0.5 pl-4 last:mb-0" {...props} />,
  a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer" className="font-medium text-primary underline">{children}</a>,
  code: (props) => <code className="rounded bg-white px-1 py-0.5 text-[12px]" {...props} />,
  img: () => null,
};

/** Reveals text progressively; finishes in ~1.2s regardless of length. */
function useTypewriter(text, enabled, onDone) {
  const [count, setCount] = useState(enabled ? 0 : text.length);
  useEffect(() => {
    if (!enabled) return undefined;
    const step = Math.max(2, Math.ceil(text.length / 90));
    const id = setInterval(() => {
      setCount((c) => {
        const next = Math.min(text.length, c + step);
        if (next >= text.length) { clearInterval(id); setTimeout(onDone, 0); }
        return next;
      });
    }, 14);
    return () => clearInterval(id);
  }, [text, enabled, onDone]);
  return enabled ? text.slice(0, count) : text;
}

function StudentResult({ student, match, onRequest }) {
  const teaches = match?.youLearn[0]?.name || student.offeredSkills[0]?.name;
  const learns = match?.youTeach[0]?.name || student.desiredSkills[0]?.name;
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white p-2.5 shadow-soft transition hover:border-primary/30">
      <Avatar student={student} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold text-ink">{student.name}</div>
        <div className="flex min-w-0 items-center gap-1 text-[11px] text-muted">
          <span className="truncate">{teaches || '—'}</span>
          <ArrowRight size={11} className="shrink-0 text-primary" />
          <span className="truncate">{learns || '—'}</span>
        </div>
        <button className="mt-1 text-[11px] font-semibold text-primary hover:underline" onClick={() => onRequest(student)}>Request swap</button>
      </div>
      {match && <MatchRing score={match.score} size={42} mutual={match.matchType === 'mutual'} />}
    </div>
  );
}

function BotMessage({ msg, matches, onRequest, onTyped, onCopy }) {
  const done = useCallback(() => onTyped(msg.id), [onTyped, msg.id]);
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    // Copy readable text, not Markdown syntax.
    if (await onCopy(msg.content.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^\s*[-*]\s+/gm, '- '))) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };
  const shown = useTypewriter(msg.content, Boolean(msg.typing), done);
  return (
    <div className="flex animate-fade-up items-start gap-2">
      <BotAvatar size="h-7 w-7" icon={13} />
      <div className="min-w-0 max-w-[85%] flex-1">
        <div data-bubble="bot" className={`rounded-2xl rounded-tl-md px-3.5 py-2.5 text-[13.5px] leading-relaxed ${msg.error ? 'bg-red-50 text-red-700' : 'bg-[#F4F5FA] text-ink/90'}`}>
          <ReactMarkdown components={MD_COMPONENTS}>{shown}</ReactMarkdown>
        </div>
        {!msg.typing && msg.students?.length > 0 && (
          <div className="mt-2 space-y-1.5">
            {msg.students.map((s) => <StudentResult key={s.id} student={s} match={matches.get(s.id)} onRequest={onRequest} />)}
          </div>
        )}
        <div className="mt-1 flex items-center gap-2 pl-1 text-[10px] text-muted">
          <span>{time(msg.ts)}</span>
          {msg.ai !== undefined && <AIBadge off={!msg.ai} />}
          {!msg.error && !msg.typing && (
            <button onClick={handleCopy} className="ml-auto rounded-md p-1 hover:bg-page hover:text-ink" aria-label="Copy reply" title="Copy">
              {copied ? <Check size={12} className="text-success" /> : <Copy size={12} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function UserMessage({ msg }) {
  return (
    <div className="flex animate-fade-up flex-col items-end">
      <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-brand px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap text-white shadow-[0_6px_16px_rgba(91,76,245,0.25)]">
        {msg.content}
      </div>
      <span className="mt-1 pr-1 text-[10px] text-muted">{time(msg.ts)}</span>
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-start gap-2" aria-label="SkillBot is typing">
      <BotAvatar size="h-7 w-7" icon={13} />
      <div className="flex items-center gap-1 rounded-2xl rounded-tl-md bg-[#F4F5FA] px-4 py-3.5">
        {[0, 160, 320].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-primary/50" style={{ animationDelay: `${d}ms` }} />)}
      </div>
    </div>
  );
}

export default function SkillBot() {
  const { user } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => loadHistory(user.id));
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [matches, setMatches] = useState(() => new Map());
  const [target, setTarget] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Persist (without transient typing flags).
  useEffect(() => {
    try { sessionStorage.setItem(storageKey(user.id), JSON.stringify(messages.map(({ typing: _typing, ...m }) => m))); } catch { /* storage unavailable */ }
  }, [messages, user.id]);

  // Match scores for the student cards; loaded when the panel first opens.
  useEffect(() => {
    if (!open || matches.size) return;
    api.matches(user.id).then((list) => setMatches(new Map(list.map((m) => [m.student.id, m])))).catch(() => {});
  }, [open, user.id, matches.size]);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, sending, open]);

  const markTyped = useCallback((id) => {
    setMessages((list) => list.map((m) => (m.id === id ? { ...m, typing: false } : m)));
  }, []);

  async function send(text) {
    const message = text.trim();
    if (!message || sending) return;
    if (message.length > 500) {
      toast.error('Please keep your message under 500 characters.');
      return;
    }
    const history = messages.filter((m) => !m.error).map(({ role, content }) => ({ role, content }));
    setMessages((m) => [...m, { id: nextId++, role: 'user', content: message, ts: Date.now() }]);
    setInput('');
    setSending(true);
    try {
      const res = await api.aiChat(user.id, message, history);
      if (!res.ai) toast.info('AI is unavailable right now — showing results from our matching engine.');
      setMessages((m) => [...m, {
        id: nextId++, role: 'assistant', content: res.reply, students: res.suggestedStudents, ai: res.ai, ts: Date.now(), typing: true,
      }]);
    } catch (err) {
      toast.error(err);
      setMessages((m) => [...m, { id: nextId++, role: 'assistant', content: 'Sorry, I could not reach the AI just now. Please try again in a moment.', error: true, ts: Date.now() }]);
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Reply copied to clipboard');
      return true;
    } catch {
      toast.error('Could not copy — your browser blocked clipboard access.');
      return false;
    }
  }

  const firstName = user.name.split(' ')[0];

  return (
    <>
      <section
        aria-label="SkillBot chat" aria-hidden={!open} inert={!open}
        className={`fixed inset-0 z-[70] flex flex-col overflow-hidden bg-white transition-all duration-300 ease-out md:inset-auto md:right-6 md:bottom-28 md:h-[min(640px,calc(100vh-9rem))] md:w-[400px] md:origin-bottom-right md:rounded-2xl md:border md:border-line md:shadow-[0_24px_60px_rgba(15,23,42,0.18)] ${
          open ? 'translate-x-0 scale-100 opacity-100' : 'pointer-events-none translate-x-8 scale-95 opacity-0'}`}>
        {/* Header */}
        <header className="flex items-center gap-3 border-b border-line px-4 py-3">
          <BotAvatar size="h-10 w-10" icon={19} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 font-display text-[15px] font-semibold text-ink">SkillBot <AIBadge /></div>
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-success" /></span>
              Online · AI assistant
            </div>
          </div>
          <button onClick={() => setMessages([])} disabled={!messages.length || sending}
            className="rounded-full p-2 text-muted transition hover:bg-page hover:text-ink disabled:opacity-40" aria-label="Clear chat" title="Clear chat">
            <RotateCcw size={17} />
          </button>
          <button onClick={() => setOpen(false)} className="rounded-full p-2 text-muted transition hover:bg-page hover:text-ink" aria-label="Close chat" title="Close">
            <X size={19} />
          </button>
        </header>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-center py-4">
              <BotAvatar size="h-12 w-12" icon={22} />
              <h2 className="mt-4 font-display text-xl leading-snug font-semibold text-ink">
                Hi {firstName}, what do you want to <span className="text-gradient">learn today?</span>
              </h2>
              <p className="mt-1.5 text-sm text-muted">Ask me in English or Roman Urdu — I&apos;ll find the right students for you.</p>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {SUGGESTIONS.map(({ text, icon: Icon }) => (
                  <button key={text} onClick={() => send(text)} disabled={sending}
                    className="group flex flex-col items-start gap-2 rounded-xl border border-line bg-white p-3 text-left text-[13px] font-medium text-ink transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-soft disabled:opacity-50">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-primary transition group-hover:bg-brand group-hover:text-white"><Icon size={16} /></span>
                    {text}
                  </button>
                ))}
              </div>
            </div>
          ) : messages.map((m) => (m.role === 'user'
            ? <UserMessage key={m.id} msg={m} />
            : <BotMessage key={m.id} msg={m} matches={matches} onRequest={setTarget} onTyped={markTyped} onCopy={copy} />))}
          {sending && <TypingDots />}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-line px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2">
            <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} disabled={sending}
              placeholder="Ask anything in English or Roman Urdu…" aria-label="Message SkillBot"
              className="h-11 min-w-0 flex-1 rounded-full border border-line bg-page px-4 text-sm text-ink transition placeholder:text-slate-400 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 focus:outline-none disabled:opacity-60" />
            <button disabled={sending || !input.trim()} aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-[0_6px_16px_rgba(91,76,245,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
              <SendHorizontal size={18} />
            </button>
          </form>
          <p className="mt-2 flex items-center justify-center gap-1 text-[10px] text-muted">
            <Sparkles size={10} /> Powered by AI · SkillBot can make mistakes
          </p>
        </div>
      </section>

      {/* Launcher */}
      <div className={`group fixed right-4 bottom-20 z-[65] md:right-6 md:bottom-6 ${open ? 'hidden md:block' : ''}`}>
        <span className="pointer-events-none absolute top-1/2 right-full mr-3 -translate-y-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lift transition group-hover:opacity-100 group-focus-within:opacity-100">
          Ask SkillBot
        </span>
        {!open && <span className="absolute inset-0 animate-ping rounded-full bg-primary/30 [animation-duration:2.4s]" aria-hidden />}
        <button onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close SkillBot' : 'Ask SkillBot'} aria-expanded={open}
          className="relative flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-[0_10px_30px_rgba(91,76,245,0.45)] transition duration-300 hover:scale-105 md:h-16 md:w-16">
          <span className={`transition duration-300 ${open ? 'rotate-90' : ''}`}>{open ? <X size={26} /> : <Sparkles size={26} />}</span>
        </button>
      </div>

      {target && (
        <ExchangeModal target={target} onClose={() => setTarget(null)}
          initialTeach={pick(user.offeredSkills, target.desiredSkills)}
          initialLearn={pick(target.offeredSkills, user.desiredSkills)} />
      )}
    </>
  );
}

