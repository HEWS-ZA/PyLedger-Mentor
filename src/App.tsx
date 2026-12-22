/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { TopBar, type ActiveView } from './components/TopBar';
import { RoadmapView } from './components/RoadmapView';
import { CodeReviewView } from './components/CodeReviewView';
import { DocsAnalyzerView } from './components/DocsAnalyzerView';
import { TargetSpecView } from './components/TargetSpecView';
import { getTaskById, type MentorTask } from './data/curriculum';
import { SAMPLE_EXPENSES, type Expense } from './utils/expenseSpec';

const STORAGE_KEYS = {
  completedTasks: 'pyledger_completed_tasks_v1',
  drafts: 'pyledger_code_drafts_v1',
  expenses: 'pyledger_spec_expenses_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('roadmap');
  const [selectedStageId, setSelectedStageId] = useState<1 | 2 | 3>(1);
  const [activeTaskId, setActiveTaskId] = useState<string>('1-1');

  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.completedTasks, []),
  );
  const [draftsByTask, setDraftsByTask] = useState<Record<string, string>>(() =>
    readStorage<Record<string, string>>(STORAGE_KEYS.drafts, {}),
  );
  const [expenses, setExpenses] = useState<Expense[]>(() =>
    readStorage<Expense[]>(STORAGE_KEYS.expenses, SAMPLE_EXPENSES),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.completedTasks, JSON.stringify(completedTaskIds));
    } catch {
      // ignore storage quota errors
    }
  }, [completedTaskIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.drafts, JSON.stringify(draftsByTask));
    } catch {
      // ignore storage quota errors
    }
  }, [draftsByTask]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(expenses));
    } catch {
      // ignore storage quota errors
    }
  }, [expenses]);

  const activeTask = getTaskById(activeTaskId);

  function handleSelectTaskForReview(task: MentorTask) {
    setSelectedStageId(task.stageId);
    setActiveTaskId(task.id);
    setActiveView('review');
  }

  function handleToggleTaskComplete(taskId: string) {
    setCompletedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId],
    );
  }

  function handleMarkTaskComplete(taskId: string) {
    setCompletedTaskIds((prev) => (prev.includes(taskId) ? prev : [...prev, taskId]));
  }

  function handleStartFirstTask() {
    const first = getTaskById('1-1');
    setSelectedStageId(1);
    setActiveTaskId(first.id);
    setActiveView('review');
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#0F172A]">
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        onStartFirstTask={handleStartFirstTask}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
        {activeView === 'roadmap' && (
          <RoadmapView
            selectedStageId={selectedStageId}
            activeTaskId={activeTaskId}
            completedTaskIds={completedTaskIds}
            onSelectStage={(stageId) => {
              setSelectedStageId(stageId);
              const firstTaskInStage = `${stageId}-1`;
              setActiveTaskId(firstTaskInStage);
            }}
            onSelectTaskPreview={(taskId) => setActiveTaskId(taskId)}
            onSelectTaskForReview={handleSelectTaskForReview}
            onToggleTaskComplete={handleToggleTaskComplete}
          />
        )}

        {activeView === 'review' && (
          <CodeReviewView
            activeTask={activeTask}
            codeDraft={draftsByTask[activeTask.id] ?? ''}
            completedTaskIds={completedTaskIds}
            onSelectTask={(task) => {
              setSelectedStageId(task.stageId);
              setActiveTaskId(task.id);
            }}
            onChangeDraft={(code) =>
              setDraftsByTask((prev) => ({ ...prev, [activeTask.id]: code }))
            }
            onMarkTaskComplete={handleMarkTaskComplete}
          />
        )}

        {activeView === 'docs' && (
          <DocsAnalyzerView
            onImportExpenses={(rows) => {
              setExpenses((prev) => [...rows, ...prev]);
            }}
          />
        )}

        {activeView === 'spec' && (
          <TargetSpecView
            expenses={expenses}
            onAddExpense={(expense) => setExpenses((prev) => [expense, ...prev])}
            onDeleteExpense={(id) => setExpenses((prev) => prev.filter((e) => e.id !== id))}
            onResetSampleData={() => setExpenses(SAMPLE_EXPENSES)}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E6EC] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-[#64748B]">
          <span>PyLedger Mentor · Python standard library learning workbench</span>
          <span>Stage 1: In-memory · Stage 2: CSV · Stage 3: SQLite</span>
        </div>
      </footer>
    </div>
  );
}
