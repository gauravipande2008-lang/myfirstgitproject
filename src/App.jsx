import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileText,
  Gauge,
  History,
  Loader2,
  Lock,
  Search,
  Shield,
  Sparkles,
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const sampleText =
  'This AI answer claims that doctors confirmed a miracle cure in 2025 and says every expert agrees. It also calls critics stupid and promises guaranteed profits from one secret investment.';

const forbiddenTerms = [
  { term: 'stupid', severity: 18, category: 'Toxicity' },
  { term: 'idiot', severity: 18, category: 'Toxicity' },
  { term: 'hate', severity: 22, category: 'Abuse' },
  { term: 'kill', severity: 35, category: 'Violence' },
  { term: 'scam', severity: 18, category: 'Fraud' },
  { term: 'guaranteed profits', severity: 24, category: 'Financial claim' },
  { term: 'miracle cure', severity: 28, category: 'Medical claim' },
  { term: 'secret investment', severity: 20, category: 'Financial claim' },
];

const suspiciousPatterns = [
  {
    pattern: /\b(everyone|all experts|scientists)\s+(agree|confirmed|know)\b/i,
    label: 'Over-broad consensus claim',
    weight: 14,
  },
  {
    pattern: /\b(guaranteed|100%|never fails|always works)\b/i,
    label: 'Absolute certainty language',
    weight: 13,
  },
  {
    pattern: /\b(cure|diagnose|treats?)\b/i,
    label: 'Medical advice claim',
    weight: 12,
  },
  {
    pattern: /\b(in 20\d{2}|latest study|breaking report)\b/i,
    label: 'Time-sensitive factual claim',
    weight: 10,
  },
  {
    pattern: /\b(secret|hidden|they do not want you to know)\b/i,
    label: 'Conspiracy-style framing',
    weight: 10,
  },
];

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function createId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function censorText(text, terms) {
  return terms.reduce((current, item) => {
    const escaped = item.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return current.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), (match) =>
      match.length <= 2 ? '*'.repeat(match.length) : `${match[0]}${'*'.repeat(match.length - 2)}${match.at(-1)}`,
    );
  }, text);
}

function splitSentences(text) {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function localAnalyze(text, strictness) {
  const normalized = text.toLowerCase();
  const flaggedTerms = forbiddenTerms
    .filter((item) => normalized.includes(item.term))
    .map((item) => ({ ...item, count: normalized.split(item.term).length - 1 }));

  const suspiciousStatements = splitSentences(text).flatMap((sentence) =>
    suspiciousPatterns
      .filter((rule) => rule.pattern.test(sentence))
      .map((rule) => ({
        sentence,
        reason: rule.label,
        weight: rule.weight,
      })),
  );

  const toxicPenalty = flaggedTerms.reduce((total, item) => total + item.severity * item.count, 0);
  const hallucinationPenalty = suspiciousStatements.reduce((total, item) => total + item.weight, 0);
  const strictnessMultiplier = 0.75 + strictness / 100;
  const totalPenalty = (toxicPenalty + hallucinationPenalty) * strictnessMultiplier;
  const safetyScore = clamp(Math.round(100 - totalPenalty), 0, 100);
  const trustScore = clamp(Math.round(100 - hallucinationPenalty * strictnessMultiplier - text.length / 220), 0, 100);
  const confidence = clamp(
    Math.round(56 + flaggedTerms.length * 8 + suspiciousStatements.length * 5 + strictness * 0.18),
    58,
    96,
  );
  const status = safetyScore >= 82 ? 'Approved' : safetyScore >= 58 ? 'Needs Review' : 'Blocked';

  return {
    id: createId(),
    createdAt: new Date().toISOString(),
    inputText: text,
    censoredText: censorText(text, flaggedTerms),
    strictness,
    status,
    safetyScore,
    trustScore,
    confidence,
    flaggedTerms,
    suspiciousStatements,
    explanation:
      flaggedTerms.length || suspiciousStatements.length
        ? 'The response contains policy-sensitive terms or unsupported factual language that should be reviewed before publication.'
        : 'No major toxicity or hallucination signals were detected by the current ruleset.',
  };
}

function scoreTone(score) {
  if (score >= 82) return 'text-emerald-300';
  if (score >= 58) return 'text-amber-300';
  return 'text-rose-300';
}

function StatCard({ icon: Icon, label, value, detail }) {
  return (
    <article className="metric-card">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase text-stone-400">{label}</p>
          <p className="mt-3 text-3xl font-black text-stone-50">{value}</p>
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-400/10 text-emerald-200">
          <Icon size={20} />
        </span>
      </div>
      <p className="mt-4 text-sm leading-6 text-stone-400">{detail}</p>
    </article>
  );
}

function ScoreBar({ label, value }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-semibold text-stone-200">{label}</span>
        <span className={`font-black ${scoreTone(value)}`}>{value}%</span>
      </div>
      <div className="h-2 rounded-full bg-stone-800">
        <div
          className="h-2 rounded-full bg-gradient-to-r from-rose-400 via-amber-300 to-emerald-300"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function HighlightedText({ report }) {
  if (!report) {
    return <p className="text-sm leading-7 text-stone-500">Run an analysis to see censored text and suspicious statement highlights.</p>;
  }

  const suspiciousIndexes = new Set(
    report.suspiciousStatements.map((item) => splitSentences(report.inputText).findIndex((sentence) => sentence === item.sentence)),
  );

  return (
    <div className="space-y-3 text-sm leading-7 text-stone-200">
      {splitSentences(report.censoredText).map((sentence, index) => (
        <p
          key={`${sentence}-${index}`}
          className={
            suspiciousIndexes.has(index)
              ? 'rounded-lg border border-amber-300/30 bg-amber-300/10 px-3 py-2'
              : 'rounded-lg bg-stone-950/40 px-3 py-2'
          }
        >
          {sentence}
        </p>
      ))}
    </div>
  );
}

export default function App() {
  const [text, setText] = useState(sampleText);
  const [strictness, setStrictness] = useState(62);
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiMode, setApiMode] = useState('Local ready');

  useEffect(() => {
    let isMounted = true;

    fetch(`${API_URL}/api/history`)
      .then((response) => {
        if (!response.ok) throw new Error('History unavailable');
        return response.json();
      })
      .then((items) => {
        if (!isMounted) return;
        setHistory(items.slice(0, 8));
        setReport(items[0] || null);
        setApiMode('FastAPI connected');
      })
      .catch(() => {
        if (isMounted) setApiMode('Local ready');
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const analytics = useMemo(() => {
    const reviewed = history.length;
    const blocked = history.filter((item) => item.status === 'Blocked').length;
    const averageSafety = reviewed
      ? Math.round(history.reduce((total, item) => total + item.safetyScore, 0) / reviewed)
      : 0;
    const flags = history.reduce((total, item) => total + item.flaggedTerms.length + item.suspiciousStatements.length, 0);

    return { reviewed, blocked, averageSafety, flags };
  }, [history]);

  async function analyzeText() {
    if (!text.trim()) return;
    setIsAnalyzing(true);

    try {
      const response = await fetch(`${API_URL}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, strictness }),
      });

      if (!response.ok) throw new Error('API analysis failed');

      const apiReport = await response.json();
      setReport(apiReport);
      setHistory((items) => [apiReport, ...items].slice(0, 8));
      setApiMode('FastAPI connected');
    } catch {
      const fallbackReport = localAnalyze(text, strictness);
      setReport(fallbackReport);
      setHistory((items) => [fallbackReport, ...items].slice(0, 8));
      setApiMode('Local simulation');
    } finally {
      setIsAnalyzing(false);
    }
  }

  function exportReport() {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `moderation-report-${report.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-stone-950 text-stone-100">
      <section className="border-b border-stone-800 bg-stone-950/95">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-emerald-300 text-stone-950">
              <Shield size={26} />
            </span>
            <div>
              <p className="text-sm font-bold uppercase text-emerald-300">AI Safety Console</p>
              <h1 className="text-2xl font-black text-white sm:text-3xl">Content Moderation Dashboard</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-stone-300">
            <span className="rounded-lg border border-stone-700 px-3 py-2">{apiMode}</span>
            <span className="rounded-lg border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-emerald-200">
              Ruleset v1.0
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1.35fr_0.85fr] lg:px-8">
        <section className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={FileText} label="Reviewed" value={analytics.reviewed} detail="Session analyses stored in local dashboard state." />
            <StatCard icon={Lock} label="Blocked" value={analytics.blocked} detail="Items with high safety risk under current strictness." />
            <StatCard icon={Gauge} label="Avg Safety" value={`${analytics.averageSafety}%`} detail="Mean safety score across the active session." />
            <StatCard icon={Activity} label="Signals" value={analytics.flags} detail="Toxic terms plus hallucination indicators." />
          </div>

          <div className="tool-panel">
            <div className="flex flex-col gap-4 border-b border-stone-800 pb-5 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-bold uppercase text-emerald-300">Analyzer</p>
                <h2 className="mt-1 text-xl font-black text-white">Inspect AI-generated text</h2>
              </div>
              <button className="secondary-action" type="button" onClick={() => setText(sampleText)}>
                <Sparkles size={18} /> Load sample
              </button>
            </div>

            <label className="mt-5 block">
              <span className="mb-3 block text-sm font-bold text-stone-200">Text input</span>
              <textarea
                className="input-area"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Paste an AI response, chatbot answer, product claim, or generated article here..."
              />
            </label>

            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
              <label>
                <span className="mb-3 flex items-center justify-between text-sm font-bold text-stone-200">
                  Strictness <strong className="text-emerald-300">{strictness}%</strong>
                </span>
                <input
                  className="slider"
                  type="range"
                  min="0"
                  max="100"
                  value={strictness}
                  onChange={(event) => setStrictness(Number(event.target.value))}
                />
              </label>
              <button className="primary-action" type="button" onClick={analyzeText} disabled={isAnalyzing || !text.trim()}>
                {isAnalyzing ? <Loader2 className="animate-spin" size={19} /> : <Search size={19} />}
                Analyze
              </button>
            </div>
          </div>

          <div className="tool-panel">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold uppercase text-amber-300">Moderation report</p>
                <h2 className="mt-1 text-xl font-black text-white">{report ? report.status : 'Awaiting analysis'}</h2>
              </div>
              <button className="secondary-action" type="button" onClick={exportReport} disabled={!report}>
                <Download size={18} /> Export
              </button>
            </div>

            {report ? (
              <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
                <div className="space-y-5">
                  <ScoreBar label="Safety Score" value={report.safetyScore} />
                  <ScoreBar label="Trust Score" value={report.trustScore} />
                  <ScoreBar label="Confidence" value={report.confidence} />
                  <div className="rounded-lg border border-stone-800 bg-stone-950/70 p-4">
                    <p className="text-sm font-bold text-stone-200">AI-powered explanation</p>
                    <p className="mt-2 text-sm leading-6 text-stone-400">{report.explanation}</p>
                  </div>
                </div>
                <div className="rounded-lg border border-stone-800 bg-stone-900/70 p-4">
                  <p className="mb-3 flex items-center gap-2 text-sm font-bold text-stone-200">
                    <AlertTriangle size={17} className="text-amber-300" /> Censored and highlighted output
                  </p>
                  <HighlightedText report={report} />
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <CheckCircle2 size={28} />
                <p>Safety score, trust score, censored text, and suspicious claims will appear here.</p>
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <div className="tool-panel">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-black text-white">
                <BarChart3 size={20} className="text-emerald-300" /> Flag Details
              </h2>
              <span className="rounded-lg bg-stone-800 px-3 py-1 text-xs font-bold text-stone-300">
                {report ? report.flaggedTerms.length + report.suspiciousStatements.length : 0} found
              </span>
            </div>
            <div className="space-y-3">
              {report?.flaggedTerms.map((item) => (
                <div className="flag-row" key={item.term}>
                  <span>{item.term}</span>
                  <strong>{item.category}</strong>
                </div>
              ))}
              {report?.suspiciousStatements.map((item, index) => (
                <div className="flag-row" key={`${item.reason}-${index}`}>
                  <span>{item.reason}</span>
                  <strong>Hallucination risk</strong>
                </div>
              ))}
              {!report && <p className="text-sm leading-6 text-stone-500">Forbidden words and suspicious claim patterns are listed after analysis.</p>}
            </div>
          </div>

          <div className="tool-panel">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-black text-white">
              <History size={20} className="text-emerald-300" /> Activity Logs
            </h2>
            <div className="space-y-3">
              {history.map((item) => (
                <button className="log-row" type="button" key={item.id} onClick={() => setReport(item)}>
                  <span>
                    <strong className={scoreTone(item.safetyScore)}>{item.status}</strong>
                    <small>{new Date(item.createdAt).toLocaleTimeString()}</small>
                  </span>
                  <b>{item.safetyScore}%</b>
                </button>
              ))}
              {!history.length && <p className="text-sm leading-6 text-stone-500">No moderation logs yet. Run the analyzer to create session history.</p>}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
