import { useEffect, useRef, useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { AIBadge, Avatar } from './ui';
import ExchangeModal from './ExchangeModal';
import { useToast } from './Toast';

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
    <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white p-2.5 shadow-soft">
      <Avatar student={student} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-semibold">{student.name}</div>
        <div className="truncate text-[11px] text-muted">Teaches {student.offeredSkills.map((s) => s.name).join(', ')}</div>
      </div>
      <button className="btn-primary btn-sm shrink-0 px-3! py-1! text-[11px]!" onClick={() => onRequest(student)}>Send request</button>
    </div>
  );
}

function Typing() {
  return (
    <div className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-soft" aria-label="SkillBot is typing">
      {[0, 150, 300].map((d) => <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/60" style={{ animationDelay: `${d}ms` }} />)}
    </div>
  );
}

export default function SkillBot() {
  const { user } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [target, setTarget] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, open, sending]);

  async function send(text) {
    const message = text.trim();
    if (!message || sending) return;
    if (message.length > 500) {
      toast.error('Please keep your message under 500 characters.');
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
      toast.error(err);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {open && (
        <section className="fixed right-4 bottom-36 z-50 flex h-[34rem] max-h-[calc(100vh-11rem)] w-[calc(100vw-2rem)] max-w-sm animate-fade-up flex-col overflow-hidden rounded-3xl border border-line bg-page shadow-lift md:right-6 md:bottom-28 md:max-h-[calc(100vh-9rem)]" aria-label="SkillBot chat">
          <header className="flex items-center gap-3 bg-brand px-4 py-3.5 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15"><Bot size={20} /></span>
            <div className="flex-1">
              <div className="flex items-center gap-2 font-display font-semibold">SkillBot <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">✨ AI</span></div>
              <div className="text-[11px] opacity-80">English · Roman Urdu</div>
            </div>
            <button onClick={() => setOpen(false)} className="rounded-full p-1.5 opacity-80 hover:bg-white/15 hover:opacity-100" aria-label="Close chat"><X size={18} /></button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
                  m.role === 'user' ? 'rounded-br-md bg-brand text-white' : m.error ? 'rounded-bl-md bg-red-50 text-red-700' : 'rounded-bl-md bg-white text-ink shadow-soft'}`}>
                  {m.content}
                  {m.role === 'assistant' && m.ai !== undefined && <div className="mt-1.5"><AIBadge off={!m.ai} /></div>}
                </div>
                {m.students?.length > 0 && (
                  <div className="mt-2 w-[92%] space-y-1.5">
                    {m.students.map((s) => <SuggestedCard key={s.id} student={s} onRequest={setTarget} />)}
                  </div>
                )}
              </div>
            ))}
            {sending && <Typing />}
            <div ref={bottomRef} />
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-line bg-white px-3 pt-2.5">
            {CHIPS.map((c) => (
              <button key={c} onClick={() => send(c)} disabled={sending}
                className="shrink-0 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-[11px] font-semibold text-primary transition hover:bg-primary/15 disabled:opacity-50">
                {c}
              </button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 bg-white p-3">
            <input className="input rounded-full!" value={input} onChange={(e) => setInput(e.target.value)} maxLength={500}
              placeholder="Ask anything… / Kuch bhi poochein…" aria-label="Message SkillBot" />
            <button className="btn-primary h-10 w-10 shrink-0 p-0!" disabled={sending || !input.trim()} aria-label="Send"><Send size={16} /></button>
          </form>
        </section>
      )}

      <button onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close SkillBot' : 'Open SkillBot'}
        className="fixed right-4 bottom-20 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-[0_10px_30px_rgba(91,76,245,0.45)] transition hover:scale-105 md:right-6 md:bottom-6 md:h-16 md:w-16">
        {open ? <X size={26} /> : <Bot size={28} />}
        <span className="absolute -top-1 -right-1"><AIBadge className="ring-2 ring-white" /></span>
      </button>

      {target && (
        <ExchangeModal target={target} onClose={() => setTarget(null)}
          initialTeach={pick(user.offeredSkills, target.desiredSkills)}
          initialLearn={pick(target.offeredSkills, user.desiredSkills)} />
      )}
    </>
  );
}
