import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listPacks, loadPack, savePack } from '../lib/api';
import { QuestionPack, QuestionPackSummary, TriviaQuestion } from '../types';

const blankQuestion: TriviaQuestion = {
  question: '',
  options: ['Answer 1', 'Answer 2'],
  correctIndex: 0,
  category: '',
  difficulty: 'Easy',
  timeLimit: 20,
  image: '',
};

function groupByCategory(summaries: QuestionPackSummary[]): [string, QuestionPackSummary[]][] {
  const groups = new Map<string, QuestionPackSummary[]>();
  for (const summary of summaries) {
    const category = summary.category || 'General';
    const group = groups.get(category);
    if (group) group.push(summary);
    else groups.set(category, [summary]);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

function categoryOptions(summaries: QuestionPackSummary[]): string[] {
  return [...new Set(summaries.map((summary) => summary.category || 'General'))].sort((a, b) => a.localeCompare(b));
}

export function QuestionPackManager() {
  const [summaries, setSummaries] = useState<QuestionPackSummary[]>([]);
  const [pack, setPack] = useState<QuestionPack | null>(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const refresh = () => listPacks().then(setSummaries);

  useEffect(() => {
    refresh();
  }, []);

  const create = () => {
    setActiveId(null);
    setMessage('');
    setPack({ id: 'new-pack', title: 'New Pack', description: '', category: 'General', questions: [{ ...blankQuestion }] });
  };

  const select = async (id: string) => {
    setActiveId(id);
    setMessage('');
    setPack(await loadPack(id));
  };

  const updateQuestion = (index: number, question: TriviaQuestion) => {
    if (!pack) return;
    setPack({ ...pack, questions: pack.questions.map((item, itemIndex) => itemIndex === index ? question : item) });
  };

  const removeQuestion = (index: number) => {
    if (!pack) return;
    if (pack.questions.length <= 1) return;
    if (!window.confirm('Delete this question? This cannot be undone.')) return;
    setPack({ ...pack, questions: pack.questions.filter((_, itemIndex) => itemIndex !== index) });
  };

  const persist = async () => {
    if (!pack) return;
    setSaving(true);
    setMessage('');
    try {
      const saved = await savePack(pack);
      setPack(saved);
      setActiveId(saved.id);
      setMessage(`Saved “${saved.title}”.`);
      refresh();
    } catch {
      setMessage('Could not save pack. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="game-bg min-h-dvh p-4 text-white md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="btn-press rounded-full bg-white/15 px-4 py-2 font-bold">Home</Link>
          <h1 className="text-3xl font-black md:text-5xl">Question Pack Manager</h1>
          <button className="btn-press rounded-full bg-emerald-400 px-5 py-2 font-black text-slate-950" onClick={create}>New Pack</button>
        </div>
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <aside className="asset-panel rounded-[2rem] p-5">
            <h2 className="mb-4 text-2xl font-black">Packs</h2>
            {summaries.length === 0 && (
              <p className="rounded-2xl bg-white/10 p-4 text-white/80">No packs yet — create one to get started.</p>
            )}
            <div className="space-y-5">
              {groupByCategory(summaries).map(([category, categorySummaries]) => (
                <div key={category}>
                  <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-white/50">{category}</h3>
                  <div className="space-y-3">
                    {categorySummaries.map((summary) => (
                      <button
                        key={summary.id}
                        type="button"
                        aria-current={activeId === summary.id}
                        className={`btn-press flex w-full flex-col items-start gap-0.5 rounded-2xl p-4 text-left font-bold transition-colors ${
                          activeId === summary.id ? 'bg-emerald-400/90 text-slate-950 ring-2 ring-emerald-200' : 'bg-white/15 hover:bg-white/20'
                        }`}
                        onClick={() => select(summary.id)}
                      >
                        <span className="block">{summary.title}</span>
                        <span className={`block text-sm ${activeId === summary.id ? 'text-slate-950/70' : 'text-white/60'}`}>
                          {summary.count} question{summary.count === 1 ? '' : 's'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </aside>
          <section className="asset-panel rounded-[2rem] p-5">
            {!pack && <p className="text-xl font-bold text-white/70">Select a pack on the left, or create a new one.</p>}
            {pack && (
              <div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Pack ID">
                    <input className="input" value={pack.id} onChange={(event) => setPack({ ...pack, id: event.target.value })} />
                  </Field>
                  <Field label="Title">
                    <input className="input" value={pack.title} onChange={(event) => setPack({ ...pack, title: event.target.value })} />
                  </Field>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Description">
                    <input className="input" value={pack.description ?? ''} onChange={(event) => setPack({ ...pack, description: event.target.value })} />
                  </Field>
                  <Field label="Category">
                    <input className="input" list="pack-categories" placeholder="e.g. Geography" value={pack.category ?? ''} onChange={(event) => setPack({ ...pack, category: event.target.value })} />
                    <datalist id="pack-categories">
                      {categoryOptions(summaries).map((category) => (
                        <option key={category} value={category} />
                      ))}
                    </datalist>
                  </Field>
                </div>
                <div className="mt-6 space-y-5">
                  {pack.questions.map((question, index) => (
                    <QuestionEditor
                      key={index}
                      index={index}
                      question={question}
                      canDelete={pack.questions.length > 1}
                      onChange={(next) => updateQuestion(index, next)}
                      onDelete={() => removeQuestion(index)}
                    />
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    className="btn-press rounded-2xl bg-sky-400 px-5 py-3 font-black text-slate-950"
                    onClick={() => setPack({ ...pack, questions: [...pack.questions, { ...blankQuestion }] })}
                  >
                    Add Question
                  </button>
                  <button className="btn-press rounded-2xl bg-emerald-400 px-5 py-3 font-black text-slate-950" onClick={persist} disabled={saving}>
                    {saving ? 'Saving…' : 'Save Pack'}
                  </button>
                  {activeId ? (
                    <Link
                      to={`/host?pack=${encodeURIComponent(activeId)}`}
                      className="btn-press rounded-2xl bg-amber-300 px-5 py-3 font-black text-slate-950"
                      title="Open the host screen with this pack pre-selected so you can run through it solo"
                    >
                      Test This Pack
                    </Link>
                  ) : (
                    <span className="text-sm text-white/60">Save the pack first to test it on the host screen.</span>
                  )}
                  {message && (
                    <p role="status" aria-live="polite" className="rounded-2xl bg-emerald-500/30 px-4 py-2 font-bold">
                      {message}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="mt-4 block">
      <span className="text-sm font-bold uppercase text-white/70">{label}</span>
      {children}
    </label>
  );
}

function QuestionEditor({
  index,
  question,
  canDelete,
  onChange,
  onDelete,
}: {
  index: number;
  question: TriviaQuestion;
  canDelete: boolean;
  onChange: (question: TriviaQuestion) => void;
  onDelete: () => void;
}) {
  const setOption = (optionIndex: number, value: string) => {
    onChange({ ...question, options: question.options.map((option, index) => index === optionIndex ? value : option) });
  };

  return (
    <div className="rounded-[1.5rem] bg-black/20 p-4">
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <h3 className="text-xl font-black">Question {index + 1}</h3>
        <button
          type="button"
          className="btn-press rounded-xl bg-red-500 px-3 py-2 font-bold disabled:bg-red-500/40"
          onClick={onDelete}
          disabled={!canDelete}
          title={canDelete ? 'Delete this question' : 'A pack needs at least one question'}
        >
          Delete question
        </button>
      </div>
      <Field label="Question text">
        <textarea className="input min-h-24" value={question.question} onChange={(event) => onChange({ ...question, question: event.target.value })} />
      </Field>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Category">
          <input className="input" value={question.category ?? ''} onChange={(event) => onChange({ ...question, category: event.target.value })} />
        </Field>
        <Field label="Difficulty">
          <input className="input" value={question.difficulty ?? ''} onChange={(event) => onChange({ ...question, difficulty: event.target.value })} />
        </Field>
        <Field label="Time limit">
          <input className="input" type="number" min={5} value={question.timeLimit ?? 20} onChange={(event) => onChange({ ...question, timeLimit: Number(event.target.value) })} />
        </Field>
      </div>
      <Field label="Optional image path">
        <input className="input" placeholder="/assets/questions/example.png" value={question.image ?? ''} onChange={(event) => onChange({ ...question, image: event.target.value })} />
      </Field>
      <div className="mt-4 space-y-3">
        <span className="block text-sm font-bold uppercase text-white/70">Answer options (mark the correct one)</span>
        {question.options.map((option, optionIndex) => {
          const isCorrect = question.correctIndex === optionIndex;
          return (
            <div key={optionIndex} className="grid items-center gap-2 sm:grid-cols-[1fr_auto_auto]">
              <input
                className="input"
                aria-label={`Option ${optionIndex + 1} text`}
                placeholder={`Option ${optionIndex + 1}`}
                value={option}
                onChange={(event) => setOption(optionIndex, event.target.value)}
              />
              <button
                type="button"
                aria-pressed={isCorrect}
                className={`btn-press rounded-xl px-4 py-2 font-black ${isCorrect ? 'bg-emerald-400 text-slate-950' : 'bg-white/15 hover:bg-white/25'}`}
                onClick={() => onChange({ ...question, correctIndex: optionIndex })}
              >
                {isCorrect ? '✓ Correct' : 'Mark correct'}
              </button>
              <button
                type="button"
                className="btn-press rounded-xl bg-red-500/70 px-4 py-2 font-black disabled:bg-red-500/30"
                onClick={() => onChange({
                  ...question,
                  options: question.options.filter((_, idx) => idx !== optionIndex),
                  correctIndex: question.correctIndex === optionIndex ? 0 : question.correctIndex > optionIndex ? question.correctIndex - 1 : question.correctIndex,
                })}
                disabled={question.options.length <= 2}
                title={question.options.length <= 2 ? 'A question needs at least 2 options' : 'Remove this option'}
              >
                Remove
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className="btn-press rounded-xl bg-white/15 px-4 py-2 font-bold disabled:opacity-40"
          disabled={question.options.length >= 4}
          onClick={() => onChange({ ...question, options: [...question.options, `Answer ${question.options.length + 1}`] })}
        >
          Add option
        </button>
      </div>
    </div>
  );
}
