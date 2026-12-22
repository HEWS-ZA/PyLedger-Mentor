import { useMemo, useState, type FormEvent } from 'react';
import { Download, RotateCcw, Trash2 } from 'lucide-react';
import {
  expensesToCsv,
  formatZar,
  groupTotalsByCategory,
  groupTotalsByMonth,
  sumExpenses,
  validateExpenseInput,
  type Expense,
  type ExpenseDraftInput,
} from '../utils/expenseSpec';

interface TargetSpecViewProps {
  expenses: Expense[];
  onAddExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
  onResetSampleData: () => void;
}

const INITIAL_DRAFT: ExpenseDraftInput = {
  amount: '',
  category: 'Groceries',
  description: '',
  date: '2026-12-22',
};

export function TargetSpecView({
  expenses,
  onAddExpense,
  onDeleteExpense,
  onResetSampleData,
}: TargetSpecViewProps) {
  const [draft, setDraft] = useState<ExpenseDraftInput>(INITIAL_DRAFT);
  const [errors, setErrors] = useState<Partial<Record<keyof ExpenseDraftInput, string>>>({});
  const [totalsView, setTotalsView] = useState<'month' | 'category'>('month');

  const monthlyTotals = useMemo(() => groupTotalsByMonth(expenses), [expenses]);
  const categoryTotals = useMemo(() => groupTotalsByCategory(expenses), [expenses]);
  const grandTotal = useMemo(() => sumExpenses(expenses), [expenses]);

  const activeTotals = totalsView === 'month' ? monthlyTotals : categoryTotals;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const check = validateExpenseInput(draft);
    if (!check.valid || !check.parsed) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    onAddExpense({
      id: `exp-${Date.now().toString(36)}`,
      ...check.parsed,
    });
    setDraft((prev) => ({
      ...prev,
      amount: '',
      description: '',
    }));
  }

  function handleExportCsv() {
    const csv = expensesToCsv(expenses);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'expenses.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 border-b border-[#E2E6EC] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-[#475569]">Interactive target specification</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            ZAR Expense Tracker Behavior
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#475569]">
            Test the exact four behaviors your Python CLI app should support—including rejecting bad input like text for amounts or invalid calendar dates—and export a sample CSV for Stage 2.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={expenses.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F1F4F8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onResetSampleData}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#475569] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F1F4F8] hover:text-[#0F172A]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset sample
          </button>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Add expense form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-2xl border border-[#E2E6EC] bg-white p-6 lg:col-span-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">1. Add an expense</h2>

          <div className="space-y-1.5">
            <label htmlFor="spec-amount" className="block text-sm font-medium text-[#334155]">
              Amount (rands)
            </label>
            <input
              id="spec-amount"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 149.50"
              value={draft.amount}
              onChange={(e) => setDraft((d) => ({ ...d, amount: e.target.value }))}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? 'spec-amount-error' : undefined}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
            />
            {errors.amount && (
              <p id="spec-amount-error" role="alert" className="text-xs font-medium text-[#B91C1C]">
                {errors.amount}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="spec-category" className="block text-sm font-medium text-[#334155]">
              Category
            </label>
            <input
              id="spec-category"
              type="text"
              placeholder="e.g. Groceries"
              value={draft.category}
              onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'spec-category-error' : undefined}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
            />
            {errors.category && (
              <p id="spec-category-error" role="alert" className="text-xs font-medium text-[#B91C1C]">
                {errors.category}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="spec-description" className="block text-sm font-medium text-[#334155]">
              Description
            </label>
            <input
              id="spec-description"
              type="text"
              placeholder="e.g. Pick n Pay vegetables"
              value={draft.description}
              onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'spec-description-error' : undefined}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
            />
            {errors.description && (
              <p
                id="spec-description-error"
                role="alert"
                className="text-xs font-medium text-[#B91C1C]"
              >
                {errors.description}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="spec-date" className="block text-sm font-medium text-[#334155]">
              Date (YYYY-MM-DD)
            </label>
            <input
              id="spec-date"
              type="text"
              placeholder="2026-12-22"
              value={draft.date}
              onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'spec-date-error' : undefined}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
            />
            {errors.date && (
              <p id="spec-date-error" role="alert" className="text-xs font-medium text-[#B91C1C]">
                {errors.date}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#115E59] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            Add expense
          </button>
        </form>

        {/* Ledger + Totals */}
        <div className="min-w-0 space-y-8 lg:col-span-8">
          <section className="rounded-2xl border border-[#E2E6EC] bg-white p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E2E6EC] pb-4">
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                2 &amp; 3. All expenses ({expenses.length})
              </h2>
              <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                Total: {formatZar(grandTotal)}
              </span>
            </div>

            {expenses.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#64748B]">
                No expenses recorded yet. Add one on the left or reset the sample data.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#64748B]">
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 pr-4">Category</th>
                      <th className="py-3 pr-4">Description</th>
                      <th className="py-3 pr-4 text-right">Amount</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F4F8]">
                    {expenses.map((exp) => (
                      <tr key={exp.id} className="align-middle">
                        <td className="py-3 pr-4 font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                          {exp.date}
                        </td>
                        <td className="py-3 pr-4 text-[#334155] whitespace-nowrap">{exp.category}</td>
                        <td className="py-3 pr-4 text-[#0F172A]">{exp.description}</td>
                        <td className="py-3 pr-4 text-right font-mono font-medium text-[#0F172A] tabular-nums whitespace-nowrap">
                          {formatZar(exp.amount)}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onDeleteExpense(exp.id)}
                            aria-label={`Delete '${exp.description}'`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#FEE2E2] hover:text-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#E2E6EC] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E6EC] pb-4">
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                4. Totals breakdown
              </h2>
              <div
                role="tablist"
                aria-label="Totals grouping"
                className="inline-flex items-center gap-1 rounded-lg bg-[#EAEFF4] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={totalsView === 'month'}
                  onClick={() => setTotalsView('month')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                    totalsView === 'month'
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  By month
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={totalsView === 'category'}
                  onClick={() => setTotalsView('category')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                    totalsView === 'category'
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  By category
                </button>
              </div>
            </div>

            {activeTotals.length === 0 ? (
              <p className="py-6 text-sm text-[#64748B]">Add expenses to compute totals.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#F1F4F8]">
                {activeTotals.map((row) => {
                  const ratio = grandTotal > 0 ? Math.max(0.04, row.total / grandTotal) : 0;
                  return (
                    <li key={row.key} className="space-y-1.5 py-3">
                      <div className="flex items-baseline justify-between gap-4 text-sm">
                        <span className="font-medium text-[#0F172A]">
                          {row.key}{' '}
                          <span className="text-xs font-normal text-[#64748B]">
                            · {row.count} {row.count === 1 ? 'entry' : 'entries'}
                          </span>
                        </span>
                        <span className="font-mono font-medium text-[#0F172A] tabular-nums">
                          {formatZar(row.total)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAEFF4]">
                        <div
                          className="h-full bg-[#0F766E] origin-left transition-transform duration-200"
                          style={{ transform: `scaleX(${ratio})` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
