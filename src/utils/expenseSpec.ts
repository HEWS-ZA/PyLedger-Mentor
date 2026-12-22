export interface Expense {
  id: string;
  amount: number; // ZAR (rands)
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
}

export interface ExpenseDraftInput {
  amount: string;
  category: string;
  description: string;
  date: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ExpenseDraftInput, string>>;
  parsed?: Omit<Expense, 'id'>;
}

export interface TotalRow {
  key: string;
  total: number;
  count: number;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates raw string inputs simulating CLI `input()` prompts.
 * Rejects text where a number is expected, non-positive amounts,
 * malformed dates, and blank required text fields.
 */
export function validateExpenseInput(input: ExpenseDraftInput): ValidationResult {
  const errors: Partial<Record<keyof ExpenseDraftInput, string>> = {};

  const rawAmount = input.amount.trim().replace(/^R\s*/i, '').replace(/,/g, '');
  const numericAmount = Number(rawAmount);
  if (!rawAmount) {
    errors.amount = 'Enter an amount in rands (e.g. 149.50).';
  } else if (!Number.isFinite(numericAmount) || Number.isNaN(numericAmount)) {
    errors.amount = `"${input.amount.trim()}" is not a valid number.`;
  } else if (numericAmount <= 0) {
    errors.amount = 'Amount must be greater than R 0.00.';
  } else if (numericAmount > 10_000_000) {
    errors.amount = 'Amount exceeds the R 10,000,000.00 single-entry limit.';
  }

  const category = input.category.trim();
  if (!category) {
    errors.category = 'Enter a category (e.g. Groceries, Transport, Utilities).';
  } else if (category.length > 40) {
    errors.category = 'Category must be 40 characters or fewer.';
  }

  const description = input.description.trim();
  if (!description) {
    errors.description = 'Enter a short description.';
  } else if (description.length > 120) {
    errors.description = 'Description must be 120 characters or fewer.';
  }

  const date = input.date.trim();
  if (!DATE_PATTERN.test(date)) {
    errors.date = 'Use ISO date format YYYY-MM-DD (e.g. 2026-12-22).';
  } else {
    const [y, m, d] = date.split('-').map(Number);
    const check = new Date(Date.UTC(y, m - 1, d));
    const isRealCalendarDate =
      check.getUTCFullYear() === y &&
      check.getUTCMonth() === m - 1 &&
      check.getUTCDate() === d;
    if (!isRealCalendarDate) {
      errors.date = `"${date}" is not a real calendar date.`;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    parsed: {
      amount: Math.round(numericAmount * 100) / 100,
      category,
      description,
      date,
    },
  };
}

export function formatZar(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `R ${safe.toLocaleString('en-ZA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function groupTotalsByMonth(expenses: Expense[]): TotalRow[] {
  const map = new Map<string, { total: number; count: number }>();
  for (const exp of expenses) {
    const monthKey = exp.date.slice(0, 7); // YYYY-MM
    const prev = map.get(monthKey) ?? { total: 0, count: 0 };
    map.set(monthKey, {
      total: Math.round((prev.total + exp.amount) * 100) / 100,
      count: prev.count + 1,
    });
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, value]) => ({ key, total: value.total, count: value.count }));
}

export function groupTotalsByCategory(expenses: Expense[]): TotalRow[] {
  const map = new Map<string, { total: number; count: number }>();
  for (const exp of expenses) {
    const catKey = exp.category.trim() || 'Uncategorised';
    const prev = map.get(catKey) ?? { total: 0, count: 0 };
    map.set(catKey, {
      total: Math.round((prev.total + exp.amount) * 100) / 100,
      count: prev.count + 1,
    });
  }
  return Array.from(map.entries())
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([key, value]) => ({ key, total: value.total, count: value.count }));
}

export function sumExpenses(expenses: Expense[]): number {
  return Math.round(expenses.reduce((acc, e) => acc + e.amount, 0) * 100) / 100;
}

function csvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function expensesToCsv(expenses: Expense[]): string {
  const header = 'id,date,category,description,amount';
  const rows = expenses.map((e) =>
    [csvCell(e.id), csvCell(e.date), csvCell(e.category), csvCell(e.description), e.amount.toFixed(2)].join(','),
  );
  return [header, ...rows].join('\n');
}

export const SAMPLE_EXPENSES: Expense[] = [
  {
    id: 'exp-101',
    date: '2026-12-03',
    category: 'Groceries',
    description: 'Checkers weekly shop',
    amount: 842.5,
  },
  {
    id: 'exp-102',
    date: '2026-12-07',
    category: 'Transport',
    description: 'Gautrain reload',
    amount: 250.0,
  },
  {
    id: 'exp-103',
    date: '2026-12-12',
    category: 'Utilities',
    description: 'Prepaid electricity token',
    amount: 600.0,
  },
  {
    id: 'exp-104',
    date: '2026-11-24',
    category: 'Groceries',
    description: 'Woolworths essentials',
    amount: 519.9,
  },
  {
    id: 'exp-105',
    date: '2026-11-28',
    category: 'Dining',
    description: 'Coffee and lunch in Rosebank',
    amount: 185.0,
  },
];
