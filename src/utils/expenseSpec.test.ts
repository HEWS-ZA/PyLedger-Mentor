import test from 'node:test';
import assert from 'node:assert/strict';
import {
  expensesToCsv,
  groupTotalsByCategory,
  groupTotalsByMonth,
  sumExpenses,
  validateExpenseInput,
} from './expenseSpec';
import { validateUploadedDocument } from './fileValidation';

test('validateExpenseInput accepts valid ZAR expense input', () => {
  const result = validateExpenseInput({
    amount: 'R 149.55',
    category: 'Groceries',
    description: 'Milk and bread',
    date: '2026-12-22',
  });
  assert.equal(result.valid, true);
  assert.deepEqual(result.parsed, {
    amount: 149.55,
    category: 'Groceries',
    description: 'Milk and bread',
    date: '2026-12-22',
  });
});

test('validateExpenseInput rejects non-numeric amounts, zero, negative, and bad calendar dates', () => {
  const badText = validateExpenseInput({
    amount: 'abc',
    category: 'Food',
    description: 'Lunch',
    date: '2026-12-22',
  });
  assert.equal(badText.valid, false);
  assert.ok(badText.errors.amount?.includes('not a valid number'));

  const negative = validateExpenseInput({
    amount: '-45',
    category: 'Food',
    description: 'Lunch',
    date: '2026-02-30',
  });
  assert.equal(negative.valid, false);
  assert.ok(negative.errors.amount?.includes('greater than R 0.00'));
  assert.ok(negative.errors.date?.includes('not a real calendar date'));
});

test('groupTotalsByMonth and groupTotalsByCategory aggregate deterministically', () => {
  const rows = [
    { id: '1', date: '2026-12-01', category: 'Groceries', description: 'Shop A', amount: 100.1 },
    { id: '2', date: '2026-12-15', category: 'Groceries', description: 'Shop B', amount: 49.9 },
    { id: '3', date: '2026-11-10', category: 'Transport', description: 'Fuel', amount: 400 },
  ];
  assert.equal(sumExpenses(rows), 550);
  assert.deepEqual(groupTotalsByMonth(rows), [
    { key: '2026-12', total: 150, count: 2 },
    { key: '2026-11', total: 400, count: 1 },
  ]);
  assert.deepEqual(groupTotalsByCategory(rows), [
    { key: 'Transport', total: 400, count: 1 },
    { key: 'Groceries', total: 150, count: 2 },
  ]);
});

test('expensesToCsv escapes commas and quotes properly', () => {
  const csv = expensesToCsv([
    { id: 'e1', date: '2026-12-22', category: 'Food', description: 'Coffee, "large"', amount: 45 },
  ]);
  assert.equal(
    csv,
    'id,date,category,description,amount\ne1,2026-12-22,Food,"Coffee, ""large""",45.00',
  );
});

test('validateUploadedDocument accepts pdf/docx/xlsx/pptx and rejects unsupported files', () => {
  assert.equal(validateUploadedDocument('statement.pdf', 2048, 'application/pdf').ok, true);
  assert.equal(validateUploadedDocument('budget.xlsx', 4096).ok, true);
  assert.equal(validateUploadedDocument('notes.docx', 1024).ok, true);
  assert.equal(validateUploadedDocument('slides.pptx', 8192).ok, true);
  const bad = validateUploadedDocument('script.py', 512, 'text/plain');
  assert.equal(bad.ok, false);
  const empty = validateUploadedDocument('empty.pdf', 0, 'application/pdf');
  assert.equal(empty.ok, false);
});
