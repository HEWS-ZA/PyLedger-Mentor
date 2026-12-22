import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { FileText, Loader2, Upload, Plus, X } from 'lucide-react';
import { formatZar, type Expense } from '../utils/expenseSpec';
import {
  formatFileSize,
  SUPPORTED_DOC_TYPES,
  validateUploadedDocument,
} from '../utils/fileValidation';

interface ExtractedExpenseRow {
  date: string;
  category: string;
  description: string;
  amount: number;
}

interface AnalysisResult {
  fileName: string;
  mimeType: string;
  summary: string;
  keyPoints: string[];
  answer: string;
  extractedExpenses: ExtractedExpenseRow[];
  pythonStudyNote: string;
}

interface DocsAnalyzerViewProps {
  onImportExpenses: (expenses: Expense[]) => void;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result ?? '');
      const commaIdx = str.indexOf(',');
      resolve(commaIdx >= 0 ? str.slice(commaIdx + 1) : str);
    };
    reader.onerror = () => reject(new Error('Failed to read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export function DocsAnalyzerView({ onImportExpenses }: DocsAnalyzerViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<{
    file: File;
    mimeType: string;
    label: string;
  } | null>(null);
  const [mode, setMode] = useState<'extract' | 'summarize' | 'ask'>('extract');
  const [question, setQuestion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [importedNotice, setImportedNotice] = useState<string | null>(null);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setImportedNotice(null);
    if (!file) return;
    const validation = validateUploadedDocument(file.name, file.size, file.type);
    if (!validation.ok) {
      setSelectedFile(null);
      setError(validation.error);
      return;
    }
    setError(null);
    setResult(null);
    setSelectedFile({
      file,
      mimeType: validation.docType.mimeType,
      label: validation.docType.label,
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setImportedNotice(null);
    if (!selectedFile) {
      setError('Upload a .pdf, .docx, .xlsx, or .pptx file first.');
      return;
    }
    if (mode === 'ask' && !question.trim()) {
      setError('Enter a question to ask about the uploaded file.');
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const base64Data = await readFileAsBase64(selectedFile.file);
      const response = await fetch('/api/analyze-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile.file.name,
          mimeType: selectedFile.mimeType,
          base64Data,
          mode,
          question: mode === 'ask' ? question.trim() : undefined,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error || `Analysis failed (HTTP ${response.status}).`);
        return;
      }
      setResult(payload as AnalysisResult);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the document analysis server.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleImportAll() {
    if (!result || result.extractedExpenses.length === 0) return;
    const imported: Expense[] = result.extractedExpenses
      .filter((row) => Number.isFinite(row.amount) && row.amount > 0)
      .map((row, idx) => ({
        id: `doc-${Date.now().toString(36)}-${idx}`,
        date: /^\d{4}-\d{2}-\d{2}$/.test(row.date) ? row.date : '2026-12-22',
        category: row.category.trim() || 'Uncategorised',
        description: row.description.trim() || 'Imported item',
        amount: Math.round(row.amount * 100) / 100,
      }));
    if (imported.length === 0) return;
    onImportExpenses(imported);
    setImportedNotice(`Added ${imported.length} extracted entries to the Target spec ledger.`);
  }

  return (
    <div className="space-y-8">
      <section className="space-y-2 border-b border-[#E2E6EC] pb-6">
        <p className="text-sm text-[#475569]">
          Supported formats: {SUPPORTED_DOC_TYPES.map((t) => t.extension).join(' · ')}
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
          Analyze statements, receipts &amp; study notes
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#475569]">
          Upload a PDF, Word, Excel, or PowerPoint file to summarize key points, pull structured ZAR expense rows for testing your Stage 2 CSV importer, or ask questions grounded directly in the document.
        </p>
      </section>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-[#E2E6EC] bg-white p-6 lg:col-span-5"
        >
          <div>
            <label htmlFor="doc-upload-input" className="block text-sm font-medium text-[#0F172A]">
              Document file
            </label>
            <input
              ref={inputRef}
              id="doc-upload-input"
              type="file"
              accept=".pdf,.docx,.xlsx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation"
              onChange={handleFileChange}
              className="sr-only"
            />

            {selectedFile ? (
              <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="h-5 w-5 shrink-0 text-[#0F766E]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#0F172A]">
                      {selectedFile.file.name}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {selectedFile.label} · {formatFileSize(selectedFile.file.size)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setResult(null);
                    setImportedNotice(null);
                    if (inputRef.current) inputRef.current.value = '';
                  }}
                  aria-label="Remove selected file"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mt-2 flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#94A3B8] bg-[#F8FAFC] px-6 py-10 text-center transition-colors hover:border-[#0F766E] hover:bg-[#ECFDF5]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                <Upload className="h-6 w-6 text-[#0F766E]" aria-hidden="true" />
                <span className="text-sm font-medium text-[#0F172A]">
                  Choose a file to analyze
                </span>
                <span className="max-w-[28ch] text-xs leading-relaxed text-[#64748B]">
                  PDF, Word (.docx), Excel (.xlsx), or PowerPoint (.pptx) up to 18&nbsp;MB
                </span>
              </button>
            )}
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[#0F172A]">What should we do?</legend>
            <div className="flex flex-wrap gap-1 rounded-xl bg-[#EAEFF4] p-1">
              {[
                { id: 'extract' as const, label: 'Extract expenses' },
                { id: 'summarize' as const, label: 'Summarize' },
                { id: 'ask' as const, label: 'Ask a question' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  aria-pressed={mode === opt.id}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    mode === opt.id
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          {mode === 'ask' && (
            <div className="space-y-1.5">
              <label htmlFor="doc-question-input" className="block text-sm font-medium text-[#334155]">
                Your question
              </label>
              <textarea
                id="doc-question-input"
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. Which category had the highest spend in November?"
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Analyzing document...
              </>
            ) : (
              'Analyze file'
            )}
          </button>
        </form>

        <div className="min-w-0 space-y-6 lg:col-span-7">
          {result ? (
            <div className="space-y-6">
              <section className="space-y-4 rounded-2xl border border-[#E2E6EC] bg-white p-6">
                <div className="border-b border-[#E2E6EC] pb-3">
                  <p className="text-xs text-[#64748B]">{result.fileName}</p>
                  <h2 className="font-display mt-0.5 text-xl font-semibold text-[#0F172A]">
                    Summary
                  </h2>
                </div>

                {result.answer && (
                  <div className="rounded-xl bg-[#ECFDF5] p-4 text-sm leading-relaxed text-[#0F172A]">
                    <div className="mb-1 text-xs font-semibold text-[#0F766E]">Grounded answer</div>
                    <p>{result.answer}</p>
                  </div>
                )}

                <p className="text-sm leading-relaxed text-[#334155]">{result.summary}</p>

                {result.keyPoints.length > 0 && (
                  <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#475569]">
                    {result.keyPoints.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                )}

                {result.pythonStudyNote && (
                  <p className="border-t border-[#E2E6EC] pt-3 text-xs leading-relaxed text-[#475569]">
                    <span className="font-semibold text-[#0F172A]">CLI testing tip: </span>
                    {result.pythonStudyNote}
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-[#E2E6EC] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E6EC] pb-4">
                  <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                    Extracted ZAR expenses ({result.extractedExpenses.length})
                  </h2>
                  {result.extractedExpenses.length > 0 && (
                    <button
                      type="button"
                      onClick={handleImportAll}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-[#115E59]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Send to target spec
                    </button>
                  )}
                </div>

                {importedNotice && (
                  <p className="mt-3 rounded-lg bg-[#ECFDF5] px-3 py-2 text-xs font-medium text-[#0F766E]">
                    {importedNotice}
                  </p>
                )}

                {result.extractedExpenses.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#64748B]">
                    No expense line items were found in this document.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#64748B]">
                          <th className="py-3 pr-4">Date</th>
                          <th className="py-3 pr-4">Category</th>
                          <th className="py-3 pr-4">Description</th>
                          <th className="py-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F4F8]">
                        {result.extractedExpenses.map((row, idx) => (
                          <tr key={`${row.date}-${idx}`}>
                            <td className="py-2.5 pr-4 font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                              {row.date || '—'}
                            </td>
                            <td className="py-2.5 pr-4 text-[#334155]">{row.category}</td>
                            <td className="py-2.5 pr-4 text-[#0F172A]">{row.description}</td>
                            <td className="py-2.5 text-right font-mono font-medium text-[#0F172A] tabular-nums whitespace-nowrap">
                              {formatZar(row.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          ) : (
            <section className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white/60 p-10 text-center">
              <p className="text-sm font-medium text-[#334155]">
                No document analyzed yet.
              </p>
              <p className="mt-1 text-sm text-[#64748B]">
                Choose a PDF, Word, Excel, or PowerPoint file on the left to extract expenses, summarize key points, or ask grounded questions.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
