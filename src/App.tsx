import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';

type Q = { question: string; startLine: number; endLine: number };
type Row = { round: number; question: string; answer: string; tag: string; note: string; trap: boolean; truth: string; patience: number; credibility: number };
const SECONDS = 90;
const BUZZ = /\b(scalable|fast|ai[- ]powered|robust|seamless|cutting[- ]edge)\b[\s.,!]/i;

async function post(url: string, body: object) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Server not reachable.');
  return data;
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex-1">
      <div className="flex justify-between font-bold"><span>{label}</span><span>{value}</span></div>
      <div className="h-4 border-2 border-black"><div className="h-full bg-red-700 transition-all" style={{ width: `${value}%` }} /></div>
    </div>
  );
}

export default function App() {
  const [code, setCode] = useState('');
  const [id, setId] = useState('');
  const [lines, setLines] = useState<string[]>([]);
  const [q, setQ] = useState<Q | null>(null);
  const [round, setRound] = useState(1);
  const [total, setTotal] = useState(5);
  const [patience, setPatience] = useState(100);
  const [cred, setCred] = useState(50);
  const [answer, setAnswer] = useState('');
  const [reaction, setReaction] = useState('');
  const [time, setTime] = useState(SECONDS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ verdict: string; history: Row[] } | null>(null);
  const hot = useRef<HTMLDivElement>(null);
  const sending = useRef(false);

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const parts = await Promise.all(files.map(async (f) => {
  let text = await f.text();
  if (f.name.endsWith('.ipynb')) {
    text = JSON.parse(text).cells.map((c: any) => [c.source].flat().join('')).join('\n\n');
  }
  return `===== ${f.name} =====\n${text}`;
}));
setCode(parts.join('\n\n'));
}

  async function start() {
    setBusy(true); setError('');
    try {
      const d = await post('/api/start', { code });
      setId(d.id); setLines(d.lines); setTotal(d.total); setQ(d.question); setTime(SECONDS);
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  async function submit(text: string, flags: { interrupted?: boolean; timedOut?: boolean } = {}) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true); setError('');
    if (flags.interrupted) setReaction('STOP. No buzzwords in my room.');
    try {
      const d = await post('/api/answer', { id, answer: text, ...flags });
      setPatience(d.patience); setCred(d.credibility); setReaction(d.reaction); setAnswer('');
      if (d.done) setResult({ verdict: d.verdict, history: d.history });
      else { setQ(d.question); setRound(d.round); setTime(SECONDS); }
    } catch (e) { setError((e as Error).message); }
    sending.current = false;
    setBusy(false);
  }

  useEffect(() => {
    if (!q || busy || error || result) return;
    if (time <= 0) { submit(answer, { timedOut: true }); return; }
    const t = setTimeout(() => setTime(time - 1), 1000);
    return () => clearTimeout(t);
  }, [q, busy, error, result, time]);

  useEffect(() => { hot.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [q]);

  function type(text: string) {
    setAnswer(text);
    if (BUZZ.test(text)) submit(text, { interrupted: true });
  }

  if (result) return (
    <main className="mx-auto max-w-3xl p-6 space-y-6">
      <h1 className="text-3xl font-black">MARKS SHEET</h1>
      <div className="box p-4 text-center">
        <div className="inline-block -rotate-3 border-4 border-red-700 px-6 py-2 text-3xl font-black text-red-700">{result.verdict}</div>
        <p className="mt-4 italic">"{reaction}"</p>
        <p>Patience {patience}% · Credibility {cred}/100</p>
      </div>
      <div className="box h-64 p-3">
        <ResponsiveContainer>
          <LineChart data={result.history}>
            <XAxis dataKey="round" /><YAxis domain={[0, 100]} /><Tooltip /><Legend />
            <Line dataKey="patience" stroke="#111" strokeWidth={3} />
            <Line dataKey="credibility" stroke="#b3121b" strokeWidth={3} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {result.history.map((r) => (
        <div key={r.round} className="box p-4">
          <b>Q{r.round} · {r.tag.toUpperCase()}{r.trap && ' · TRAP'}</b>
          <p>{r.question}</p>
          <p className="opacity-70">You: {r.answer || '(silence)'}</p>
          <p className="text-red-700">{r.note}</p>
          {r.trap && <p><b>Truth:</b> {r.truth}</p>}
        </div>
      ))}
      <button className="btn" onClick={() => location.reload()}>Appear again</button>
    </main>
  );

  if (!q) return (
    <main className="mx-auto max-w-2xl p-6 space-y-4">
      <h1 className="text-4xl font-black">Sharma Ji's <span className="text-red-700">Viva Board</span></h1>
      <p>Submit your work. No hints will be given.</p>
      <input type="file" multiple onChange={upload} className="box w-full p-3" />
      <textarea className="box h-64 w-full p-3 font-mono text-sm" placeholder="...or paste code / README / notes here" value={code} onChange={(e) => setCode(e.target.value)} />
      <button className="btn" disabled={busy || !code.trim()} onClick={start}>{busy ? 'Sharma Ji is reading...' : 'Enter the viva'}</button>
      {error && <p className="font-bold text-red-700">{error}</p>}
    </main>
  );

  return (
    <main className="grid gap-4 p-4 md:h-screen md:grid-cols-2">
      <section className="box max-h-[50vh] overflow-auto p-2 font-mono text-sm md:max-h-none">
        {lines.map((line, i) => {
          const on = i + 1 >= q.startLine && i + 1 <= q.endLine;
          return (
            <div key={i} ref={i + 1 === q.startLine ? hot : undefined} className={`flex gap-3 ${on ? 'bg-red-700 text-white' : ''}`}>
              <span className="w-10 shrink-0 text-right opacity-50">{i + 1}</span>
              <span className="whitespace-pre-wrap break-all">{line}</span>
            </div>
          );
        })}
      </section>
      <section className="flex flex-col gap-4 overflow-auto pr-2">
        <div className="flex gap-4"><Meter label="Patience" value={patience} /><Meter label="Credibility" value={cred} /></div>
        <div className="flex justify-between font-bold"><span>Round {round}/{total}</span><span className={time <= 15 ? 'text-red-700' : ''}>{time}s</span></div>
        {reaction && <p className="italic opacity-70">"{reaction}"</p>}
        <div className="box p-4 text-lg"><b>Prof. Sharma:</b> {q.question}</div>
        <textarea className="box h-40 p-3" disabled={busy} value={answer} onChange={(e) => type(e.target.value)} placeholder="Answer from first principles." />
        <button className="btn" disabled={busy || !answer.trim()} onClick={() => submit(answer)}>{busy ? 'Evaluating...' : 'Submit answer'}</button>
        {error && <p className="font-bold text-red-700">{error}</p>}
      </section>
    </main>
  );
}
