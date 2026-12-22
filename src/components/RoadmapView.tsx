import { ArrowRight, Check } from 'lucide-react';
import { CURRICULUM_STAGES, type MentorTask } from '../data/curriculum';

interface RoadmapViewProps {
  selectedStageId: 1 | 2 | 3;
  activeTaskId: string;
  completedTaskIds: string[];
  onSelectStage: (stageId: 1 | 2 | 3) => void;
  onSelectTaskPreview: (taskId: string) => void;
  onSelectTaskForReview: (task: MentorTask) => void;
  onToggleTaskComplete: (taskId: string) => void;
}

export function RoadmapView({
  selectedStageId,
  activeTaskId,
  completedTaskIds,
  onSelectStage,
  onSelectTaskPreview,
  onSelectTaskForReview,
  onToggleTaskComplete,
}: RoadmapViewProps) {
  const stage = CURRICULUM_STAGES.find((s) => s.id === selectedStageId) ?? CURRICULUM_STAGES[0];
  const activeTask = stage.tasks.find((t) => t.id === activeTaskId) ?? stage.tasks[0];
  const totalTasks = CURRICULUM_STAGES.reduce((acc, s) => acc + s.tasks.length, 0);
  const completedCount = completedTaskIds.length;

  return (
    <div className="space-y-10">
      {/* Opening focus header */}
      <section className="flex flex-col gap-6 border-b border-[#E2E6EC] pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm text-[#475569]">
            Standard library only · South African rands (R) · JS/TS to Python
          </p>
          <h1 className="font-display text-balance text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
            Build your command-line expense tracker one small task at a time
          </h1>
          <p className="text-base leading-relaxed text-[#475569]">
            Write each piece yourself, compare Python idioms directly against JavaScript and TypeScript, and submit drafts for rubric feedback before moving to the next stage.
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <div className="font-mono text-sm text-[#475569] tabular-nums">
            {completedCount} of {totalTasks} tasks checked off
          </div>
          <div
            className="h-2 w-56 overflow-hidden rounded-full bg-[#E2E6EC]"
            role="progressbar"
            aria-valuenow={completedCount}
            aria-valuemin={0}
            aria-valuemax={totalTasks}
            aria-label="Completed mentoring tasks"
          >
            <div
              className="h-full bg-[#0F766E] transition-transform duration-200 origin-left"
              style={{ transform: `scaleX(${totalTasks > 0 ? completedCount / totalTasks : 0})` }}
            />
          </div>
        </div>
      </section>

      {/* Stage selector segmented bar */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Project stages"
            className="flex w-full flex-col gap-1 rounded-xl bg-[#EAEFF4] p-1 sm:inline-flex sm:w-auto sm:flex-row sm:flex-wrap sm:items-center"
          >
            {CURRICULUM_STAGES.map((item) => {
              const isSelected = item.id === selectedStageId;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectStage(item.id)}
                  className={`rounded-lg px-4 py-2 text-left text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-center ${
                    isSelected
                      ? 'bg-[#FFFFFF] text-[#0F172A] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Stage {item.id}: {item.title}
                </button>
              );
            })}
          </div>

          <p className="font-mono text-xs text-[#64748B]">
            {stage.storageLabel} · {stage.stdlibModules}
          </p>
        </div>

        {/* Two-zone educational split */}
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Task sequence & stage checkpoint questions */}
          <div className="min-w-0 space-y-6 lg:col-span-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#0F172A]">
                Stage {stage.id}: {stage.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">{stage.summary}</p>
            </div>

            <div className="divide-y divide-[#E2E6EC] overflow-hidden rounded-xl border border-[#E2E6EC] bg-white">
              {stage.tasks.map((task) => {
                const isDone = completedTaskIds.includes(task.id);
                const isFocused = activeTask.id === task.id;
                return (
                  <div
                    key={task.id}
                    className={`flex items-start justify-between gap-4 p-4 transition-colors ${
                      isFocused ? 'bg-[#ECFDF5]/70' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTaskPreview(task.id)}
                      aria-current={isFocused ? 'true' : undefined}
                      className="flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                    >
                      <div className={`text-xs font-medium ${isFocused ? 'text-[#0F766E]' : 'text-[#64748B]'}`}>
                        {task.orderLabel}
                        {isDone ? ' · Done' : ''}
                      </div>
                      <div className="mt-0.5 text-base font-semibold text-[#0F172A]">
                        {task.title}
                      </div>
                      <p className="mt-1 text-sm text-[#475569]">{task.goal}</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleTaskComplete(task.id)}
                      aria-label={
                        isDone
                          ? `Mark ${task.orderLabel} as not complete`
                          : `Mark ${task.orderLabel} as complete`
                      }
                      aria-pressed={isDone}
                      className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                        isDone
                          ? 'border-[#0F766E] bg-[#0F766E] text-white'
                          : 'border-[#CBD5E1] bg-white text-transparent hover:border-[#0F766E]'
                      }`}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="space-y-3 pt-2">
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Stage {stage.id} understanding check
              </h3>
              <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#475569]">
                {stage.checkpointQuestions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ol>
            </div>
          </div>

          {/* Right: Active task briefing & JS/TS vs Python mental model */}
          <article className="min-w-0 space-y-6 rounded-2xl border border-[#E2E6EC] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-7">
            <div className="space-y-2 border-b border-[#E2E6EC] pb-5">
              <p className="text-xs font-medium text-[#0F766E]">
                {activeTask.orderLabel} · Write this yourself first
              </p>
              <h3 className="font-display text-2xl font-semibold text-[#0F172A]">
                {activeTask.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#334155]">{activeTask.prompt}</p>
            </div>

            <div className="space-y-3">
              <h4 className="font-display text-base font-semibold text-[#0F172A]">
                Concept: {activeTask.newConceptTitle}
              </h4>
              <p className="text-sm leading-relaxed text-[#475569]">
                {activeTask.newConceptSummary}
              </p>
              <pre className="overflow-x-auto rounded-xl bg-[#0F172A] p-4 font-mono text-xs leading-relaxed text-[#F1F5F9]">
                <code>{activeTask.conceptExample}</code>
              </pre>
            </div>

            <div className="space-y-3 border-t border-[#E2E6EC] pt-5">
              <h4 className="font-display text-base font-semibold text-[#0F172A]">
                Coming from JS/TS: {activeTask.jsComparison.topic}
              </h4>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-[#64748B]">
                    {activeTask.jsComparison.jsTsLabel}
                  </div>
                  <pre className="overflow-x-auto rounded-lg bg-[#F1F4F8] p-3 font-mono text-xs leading-relaxed text-[#0F172A]">
                    <code>{activeTask.jsComparison.jsTsCode}</code>
                  </pre>
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-[#0F766E]">
                    {activeTask.jsComparison.pythonLabel}
                  </div>
                  <pre className="overflow-x-auto rounded-lg bg-[#ECFDF5] p-3 font-mono text-xs leading-relaxed text-[#0F172A]">
                    <code>{activeTask.jsComparison.pythonCode}</code>
                  </pre>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-[#475569]">
                {activeTask.jsComparison.takeaway}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E6EC] pt-5">
              <span className="text-xs text-[#64748B]">{activeTask.starterNote}</span>
              <button
                type="button"
                onClick={() => onSelectTaskForReview(activeTask)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#115E59] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                Review my code for {activeTask.orderLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
