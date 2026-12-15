import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { AIBadge, Avatar } from './ui';
import ExchangeModal from './ExchangeModal';

const CHIPS = ['Who can teach me Python?', 'Who needs my skills?', 'Mera best match kaun hai?', 'Mujhe kya seekhna chahiye?'];
const GREETING = {
  role: 'assistant',
  content: 'Assalam o Alaikum! 👋 I\'m SkillBot. Ask me in English or Roman Urdu who can teach you something — or who needs your skills.',
};

/** First skill in `offered` that appears in `wanted` — used to preselect the swap form. */
const pick = (offered, wanted) =>
  offered.find((o) => wanted.some((w) => w.name.toLowerCase() === o.name.toLowerCase()))?.name || '';

function SuggestedCard({ student, onRequest }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
      <Avatar student={student} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-semibold">{student.name}</div>
        <div className="truncate text-[11px] text-slate-500">Offers: {student.offeredSkills.map((s) => s.name).join(', ')}</div>
      </div>
      <button className="btn-primary shrink-0 px-2 py-1 text-[11px]" onClick={() => onRequest(student)}>Send request</button>
    </div>
  );
}

export default function SkillBot() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [target, setTarget] = useState(null);
  const [toast, setToast] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, open]);

  async function send(text) {
    const message = text.trim();
    if (!message || sending) return;
    if (message.length > 500) {
      setMessages((m) => [...m, { role: 'assistant', content: 'Please keep your message under 500 characters.', error: true }]);
      return;
    }
    const history = messages.filter((m) => m !== GREETING && !m.error).map(({ role, content }) => ({ role, content }));
    setMessages((m) => [...m, { role: 'user', content: message }]);
    setInput('');
    setSending(true);
    try {
      const res = await api.aiChat(user.id, message, history);
      setMessages((m) => [...m, { role: 'assistant', content: res.reply, students: res.suggestedStudents, ai: res.ai }]);
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', content: err.message, error: true }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {open && (
        <section className="fixed bottom-24 right-4 z-50 flex h-[32rem] max-h-[calc(100vh-8rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-2xl" aria-label="SkillBot chat">
          <header className="flex items-center gap-2 bg-gradient-to-r from-fuchsia-600 to-indigo-600 px-4 py-3 text-white">
            <span className="text-lg">🤖</span>
            <div className="flex-1">
              <div className="flex items-center gap-2 font-semibold">SkillBot <AIBadge /></div>
              <div className="text-[11px] opacity-80">English · Roman Urdu</div>
            </div>
            <button onClick={() => setOpen(false)} className="text-xl leading-none opacity-80 hover:opacity-100" aria-label="Close chat">×</button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
                  m.role === 'user' ? 'bg-indigo-600 text-white' : m.error ? 'bg-red-50 text-red-700' : 'bg-white text-slate-800 shadow-sm'}`}>
                  {m.content}
                  {m.role === 'assistant' && m.ai !== undefined && <div className="mt-1"><AIBadge off={!m.ai} /></div>}
                </div>
                {m.students?.length > 0 && (
                  <div className="mt-2 w-[90%] space-y-1.5">
                    {m.students.map((s) => <SuggestedCard key={s.id} student={s} onRequest={setTarget} />)}
                  </div>
                )}
              </div>
            ))}
            {sending && <div className="w-fit rounded-2xl bg-white px-3 py-2 text-sm text-slate-400 shadow-sm">SkillBot is thinking…</div>}
            {toast && <p className="rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">{toast}</p>}
            <div ref={bottomRef} />
          </div>

          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-200 bg-white px-3 pt-2">
            {CHIPS.map((c) => (
              <button key={c} onClick={() => send(c)} disabled={sending}
                className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50">
                {c}
              </button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 bg-white p-3">
            <input className="input" value={input} onChange={(e) => setInput(e.target.value)} maxLength={500}
              placeholder="Ask anything… / Kuch bhi poochein…" aria-label="Message SkillBot" />
            <button className="btn-primary" disabled={sending || !input.trim()}>Send</button>
          </form>
        </section>
      )}

      <button onClick={() => setOpen((o) => !o)} aria-label="Open SkillBot"
        className="fixed bottom-4 right-4 z-50 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-indigo-600 text-2xl text-white shadow-lg transition hover:scale-105">
        {open ? '×' : '🤖'}
        <span className="absolute -top-1 -right-1"><AIBadge /></span>
      </button>

      {target && (
        <ExchangeModal target={target} onClose={() => setTarget(null)}
          initialTeach={pick(user.offeredSkills, target.desiredSkills)}
          initialLearn={pick(target.offeredSkills, user.desiredSkills)}
          onSent={(ex) => setToast(`Request sent to ${ex.to.name} ✓`)} />
      )}
    </>
  );
}
