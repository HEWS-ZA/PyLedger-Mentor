import { useState, type FormEvent } from 'react';
import { Check, AlertTriangle, HelpCircle, Send, Loader2 } from 'lucide-react';
import { CURRICULUM_STAGES, type MentorTask } from '../data/curriculum';

interface RubricProbability {
  probability: number;
  confidence: number;
}

interface ReviewResponse {
  rubric: {
    stdlibOnly: RubricProbability | null;
    handlesBadInput: RubricProbability | null;
    taskMet: RubricProbability | null;
    primaryIssue: {
      choice: string;
      confidence: number;
      probabilities: Record<string, number>;
    } | null;
    readiness: {
      score: number;
      maxScore: number;
      normalized: number;
      confidence: number;
      label: string;
    };
  };
  mentor: {
    whatWorks: string[];
    whatsWrong: string[];
    morePythonic: string[];
    hint: string;
    solution: string;
    nextCheckQuestion: string;
  };
}

interface CodeReviewViewProps {
  activeTask: MentorTask;
  codeDraft: string;
  completedTaskIds: string[];
  onSelectTask: (task: MentorTask) => void;
  onChangeDraft: (code: string) => void;
  onMarkTaskComplete: (taskId: string) => void;
}

const FOCUS_LABELS: Record<string, string> = {
  correctness: 'Correctness & required logic',
  validation: 'Bad-input handling & edge cases',
  pythonic_style: 'Idiomatic Python style',
  money_precision: 'Currency & decimal precision',
  ready: 'Ready for the next task',
};

function formatPercent(val: number): string {
  return `${Math.round(val * 100)}%`;
}

function GateRow({
  label,
  metric,
}: {
  label: string;
  metric: RubricProbability | null;
}) {
  if (!metric) {
    return (
      <div className="flex items-center justify-between gap-4 py-2.5 text-sm text-[#64748B]">
        <span>{label}</span>
        <span className="font-mono text-xs">Unavailable</span>
      </div>
    );
  }
  const passed = metric.probability >= 0.55;
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <span className="flex items-center gap-2 text-[#0F172A]">
        {passed ? (
          <Check className="h-4 w-4 text-[#0F766E] shrink-0" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-4 w-4 text-[#B45309] shrink-0" aria-hidden="true" />
        )}
        <span>{label}</span>
      </span>
      <span
        className={`font-mono text-xs font-medium tabular-nums whitespace-nowrap ${
          passed ? 'text-[#0F766E]' : 'text-[#B45309]'
        }`}
      >
        {passed ? 'Pass' : 'Needs work'} · {formatPercent(metric.probability)}
      </span>
    </div>
  );
}

export function CodeReviewView({
  activeTask,
  codeDraft,
  completedTaskIds,
  onSelectTask,
  onChangeDraft,
  onMarkTaskComplete,
}: CodeReviewViewProps) {
  const [askHint, setAskHint] = useState(true);
  const [showSolution, setShowSolution] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReviewResponse | null>(null);

  const isCompleted = completedTaskIds.includes(activeTask.id);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!codeDraft.trim()) {
      setError('Paste your Python code attempt before requesting a review.');
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const response = await fetch('/api/review-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: codeDraft,
          taskTitle: activeTask.title,
          taskGoal: activeTask.goal,
          stageId: activeTask.stageId,
          checks: activeTask.checks,
          askHint,
          showSolution,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error || `Review failed (HTTP ${response.status}).`);
        return;
      }
      setResult(payload as ReviewResponse);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the review server. Try again in a moment.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 border-b border-[#E2E6EC] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-[#475569]">
            Stage {activeTask.stageId} · {activeTask.orderLabel} · Calibrated rubric check
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            {activeTask.title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#475569]">{activeTask.prompt}</p>
        </div>

        <div className="flex flex-col gap-1.5 sm:min-w-[260px]">
          <label htmlFor="review-task-select" className="text-xs font-medium text-[#64748B]">
            Switch task
          </label>
          <select
            id="review-task-select"
            value={activeTask.id}
            onChange={(e) => {
              const targetId = e.target.value;
              for (const stage of CURRICULUM_STAGES) {
                const match = stage.tasks.find((t) => t.id === targetId);
                if (match) {
                  onSelectTask(match);
                  setResult(null);
                  setError(null);
                  break;
                }
              }
            }}
            className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
          >
            {CURRICULUM_STAGES.map((stage) => (
              <optgroup key={stage.id} label={`Stage ${stage.id}: ${stage.title}`}>
                {stage.tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.orderLabel}: {task.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Student's Python draft */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[#E2E6EC] bg-white p-6 lg:col-span-6"
        >
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="python-code-editor" className="font-display text-lg font-semibold text-[#0F172A]">
              Your Python code
            </label>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {codeDraft.length} chars
            </span>
          </div>

          <textarea
            id="python-code-editor"
            rows={12}
            spellCheck={false}
            placeholder="# Paste your attempt here — no solution spoilers unless you ask."
            value={codeDraft}
            onChange={(e) => {
              onChangeDraft(e.target.value);
              if (error) setError(null);
            }}
            className="w-full rounded-xl border border-[#CBD5E1] bg-[#0F172A] p-4 font-mono text-sm leading-relaxed text-[#F1F5F9] placeholder-[#94A3B8] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30"
          />

          <div className="flex flex-wrap items-center gap-6 pt-1 text-sm text-[#334155]">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={askHint}
                onChange={(e) => setAskHint(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F766E]"
              />
              <span>Include a hint if stuck</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={showSolution}
                onChange={(e) => setShowSolution(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F766E]"
              />
              <span>Reveal solution</span>
            </label>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E6EC] pt-4">
            <p className="text-xs text-[#64748B]">
              Draft is saved locally in your browser.
            </p>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Checking code...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Check my code
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right: Calibrated Rubric + Mentor Feedback */}
        <div className="min-w-0 space-y-6 lg:col-span-6">
          <section className="rounded-2xl border border-[#E2E6EC] bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              Task checklist
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-[#475569]">
              {activeTask.checks.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#94A3B8] shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {result ? (
            <div className="space-y-6">
              <section className="rounded-2xl border border-[#E2E6EC] bg-white p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E2E6EC] pb-4">
                  <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                    Rubric check
                  </h2>
                  <span className="font-mono text-sm font-semibold text-[#0F766E] tabular-nums">
                    Readiness {result.rubric.readiness.score.toFixed(1)} / {result.rubric.readiness.maxScore}
                  </span>
                </div>

                <div className="mt-2 divide-y divide-[#F1F4F8]">
                  <GateRow label="Standard library only" metric={result.rubric.stdlibOnly} />
                  <GateRow label="Handles bad input safely" metric={result.rubric.handlesBadInput} />
                  <GateRow label="Meets task goal" metric={result.rubric.taskMet} />
                </div>

                {result.rubric.readiness.label && (
                  <p className="mt-4 text-xs leading-relaxed text-[#475569]">
                    <span className="font-semibold text-[#0F172A]">Level: </span>
                    {result.rubric.readiness.label}
                  </p>
                )}

                {result.rubric.primaryIssue && (
                  <p className="mt-2 text-xs text-[#475569]">
                    <span className="font-semibold text-[#0F172A]">Primary focus next: </span>
                    {FOCUS_LABELS[result.rubric.primaryIssue.choice] ?? result.rubric.primaryIssue.choice}{' '}
                    <span className="font-mono text-[#64748B] tabular-nums">
                      ({formatPercent(result.rubric.primaryIssue.confidence)} confidence)
                    </span>
                  </p>
                )}

                {result.rubric.readiness.normalized >= 0.72 && !isCompleted && (
                  <button
                    type="button"
                    onClick={() => onMarkTaskComplete(activeTask.id)}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#ECFDF5] px-4 py-2 text-sm font-medium text-[#0F766E] transition-colors hover:bg-[#D1FAE5]"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Mark {activeTask.orderLabel} done
                  </button>
                )}
              </section>

              <section className="space-y-5 rounded-2xl border border-[#E2E6EC] bg-white p-6">
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  Mentor feedback
                </h2>

                {result.mentor.whatWorks.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-[#0F766E]">What works</h3>
                    <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[#334155]">
                      {result.mentor.whatWorks.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.mentor.whatsWrong.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-[#B45309]">What to fix</h3>
                    <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[#334155]">
                      {result.mentor.whatsWrong.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.mentor.morePythonic.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-[#0F172A]">More Pythonic</h3>
                    <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[#334155]">
                      {result.mentor.morePythonic.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.mentor.hint && (
                  <div className="rounded-xl bg-[#F1F4F8] p-4 text-sm leading-relaxed text-[#334155]">
                    <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#0F172A]">
                      <HelpCircle className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                      Hint
                    </div>
                    <p>{result.mentor.hint}</p>
                  </div>
                )}

                {result.mentor.solution && (
                  <div className="space-y-2 border-t border-[#E2E6EC] pt-4">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Requested solution</h3>
                    <pre className="overflow-x-auto rounded-xl bg-[#0F172A] p-4 font-mono text-xs leading-relaxed text-[#F1F5F9]">
                      <code>{result.mentor.solution}</code>
                    </pre>
                  </div>
                )}

                {result.mentor.nextCheckQuestion && (
                  <p className="border-t border-[#E2E6EC] pt-4 text-sm text-[#475569]">
                    <span className="font-semibold text-[#0F172A]">Quick check: </span>
                    {result.mentor.nextCheckQuestion}
                  </p>
                )}
              </section>
            </div>
          ) : (
            <section className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#FFFFFF]/60 p-8 text-center">
              <p className="text-sm font-medium text-[#334155]">
                Ready when your draft is.
              </p>
              <p className="mt-1 text-sm text-[#64748B]">
                Submit your attempt on the left to receive calibrated rubric checks and honest mentor feedback without spoiling the solution.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
