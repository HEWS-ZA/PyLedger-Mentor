import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getApiKeyOrThrow(): string {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add it in the Settings > Secrets panel.',
    );
  }
  return key;
}

function createClients() {
  const apiKey = getApiKeyOrThrow();
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  const decisionsAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return { ai, decisionsAi };
}

function extractHttpStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const maybe = err as { status?: number; statusCode?: number; message?: string };
    if (typeof maybe.status === 'number' && maybe.status >= 400 && maybe.status < 600) {
      return maybe.status;
    }
    if (typeof maybe.statusCode === 'number' && maybe.statusCode >= 400 && maybe.statusCode < 600) {
      return maybe.statusCode;
    }
    if (maybe.message?.includes('GEMINI_API_KEY')) {
      return 503;
    }
  }
  return 500;
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return 'Unexpected server error.';
}

const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  app.post('/api/review-code', async (req: Request, res: Response) => {
    try {
      const { code, taskTitle, taskGoal, stageId, checks, askHint, showSolution } = req.body ?? {};

      if (typeof code !== 'string' || !code.trim()) {
        res.status(400).json({ error: 'Paste your Python code before running a review.' });
        return;
      }
      if (code.length > 20_000) {
        res.status(400).json({ error: 'Snippet is too long. Please keep submissions under 20,000 characters.' });
        return;
      }

      const { ai, decisionsAi } = createClients();
      const contextPayload = {
        stage: Number(stageId) || 1,
        task_title: String(taskTitle ?? 'Python CLI Expense Tracker Task'),
        task_goal: String(taskGoal ?? ''),
        required_checks: Array.isArray(checks) ? checks.map(String) : [],
        code,
      };

      const readinessCriteria = [
        'Incomplete or broken: syntax errors, missing core requirements, or empty placeholder.',
        'Partial progress: core idea is present, but key requirements or edge cases are missing.',
        'Solid draft: meets the goal with minor bugs, missing validation, or non-Pythonic habits.',
        'Ready to move on: clean, stdlib-only, handles bad input, and idiomatic Python.',
      ];

      // 1. Calibrated rubric scoring & yes/no gates via Gemini Decision 2 (zero output tokens)
      const [decisionResult, mentorInteraction] = await Promise.all([
        decisionsAi.decisions.create({
          model: 'gemini-decision-2',
          input: [{ type: 'text', text: JSON.stringify(contextPayload) }],
          questions: {
            stdlib_only: {
              type: 'noul',
              instructions:
                'Does `code` use ONLY Python standard library modules (no third-party imports like pandas, pydantic, requests, etc.)?',
              criteria: {
                true_description: 'Uses only built-ins or Python stdlib modules (dataclasses, datetime, decimal, csv, pathlib, sqlite3, collections, typing, etc.).',
                false_description: 'Imports at least one third-party package not in the Python standard library.',
              },
            },
            handles_bad_input: {
              type: 'noul',
              instructions:
                'Does `code` reasonably guard against bad user input or malformed data (such as ValueError/InvalidOperation/FileNotFoundError, empty checks, bounds checks, or parameterized SQL) as appropriate for `task_title`?',
              criteria: {
                true_description: 'Includes appropriate validation, exception handling, bounds checks, or safe typing/constraints for this task.',
                false_description: 'Assumes happy-path inputs with no validation or uses unsafe patterns like bare except or SQL f-strings.',
              },
            },
            task_met: {
              type: 'noul',
              instructions:
                'Does `code` satisfy the stated `task_goal` and most of `required_checks`?',
            },
            primary_issue: {
              type: 'choice',
              instructions: 'What is the single most important area for the learner to focus on next?',
              criteria: {
                correctness: 'Syntax error, logic bug, or missing required behavior.',
                validation: 'Missing bad-input handling, edge cases, or SQL parameterization.',
                pythonic_style: 'Works properly, but can be written more idiomatically in Python.',
                money_precision: 'Floating-point precision or currency representation concern.',
                ready: 'Code is strong and ready for the next small task.',
              },
            },
            readiness: {
              type: 'score',
              instructions: 'Rate how ready this submission is for moving to the next mentoring task.',
              criteria: readinessCriteria,
            },
          },
        }),
        // 2. Concise mentor critique via Gemini Helium (never spoils the solution unless showSolution=true)
        ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: [
            'You are a calm, honest Python coding mentor helping a JavaScript/TypeScript developer build a stdlib-only CLI expense tracker in South African rands (R).',
            'Never give a full solution unless `showSolution` is explicitly true.',
            'Keep every section concise, direct, and honest. Compare Python to JS/TS only where genuinely helpful.',
            'Return strict JSON matching the requested schema.',
          ].join(' '),
          input: JSON.stringify({
            ...contextPayload,
            askHint: Boolean(askHint),
            showSolution: Boolean(showSolution),
          }),
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                whatWorks: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Honest bullets on what the code already gets right.',
                },
                whatsWrong: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Concrete bugs, missing requirements, or bad-input gaps.',
                },
                morePythonic: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Idiomatic Python improvements, referencing JS/TS comparisons where useful.',
                },
                hint: {
                  type: 'string',
                  description: 'A single nudge toward the fix without revealing the full answer.',
                },
                solution: {
                  type: 'string',
                  description: 'Only populated if showSolution is true; otherwise empty string.',
                },
                nextCheckQuestion: {
                  type: 'string',
                  description: 'One short question to verify understanding before moving on.',
                },
              },
              required: [
                'whatWorks',
                'whatsWrong',
                'morePythonic',
                'hint',
                'solution',
                'nextCheckQuestion',
              ],
            },
          },
        }),
      ]);

      if (!decisionResult.answers) {
        res.status(400).json({
          error: 'The rubric evaluator could not score this submission.',
          promptFeedback: decisionResult.prompt_feedback ?? null,
        });
        return;
      }

      const answers = decisionResult.answers;
      const readinessAns = answers.readiness;
      let readinessScore = 0;
      let readinessNormalized = 0;
      let readinessLabel = '';
      let readinessConfidence = 0;
      if (readinessAns?.type === 'score') {
        readinessScore = readinessAns.score;
        readinessNormalized = readinessAns.score / (readinessCriteria.length - 1);
        readinessConfidence = readinessAns.confidence;
        const topEntry = Object.entries(readinessAns.probabilities).sort(([, a], [, b]) => b - a)[0];
        readinessLabel = topEntry ? readinessAns.legend[topEntry[0]] ?? '' : '';
      }

      const stdlib = answers.stdlib_only?.type === 'noul' ? answers.stdlib_only : null;
      const badInput = answers.handles_bad_input?.type === 'noul' ? answers.handles_bad_input : null;
      const taskMet = answers.task_met?.type === 'noul' ? answers.task_met : null;
      const focus = answers.primary_issue?.type === 'choice' ? answers.primary_issue : null;

      let mentor: {
        whatWorks: string[];
        whatsWrong: string[];
        morePythonic: string[];
        hint: string;
        solution: string;
        nextCheckQuestion: string;
      };
      try {
        mentor = JSON.parse(mentorInteraction.output_text?.trim() || '{}');
      } catch {
        res.status(502).json({ error: 'Mentor response could not be parsed as JSON.' });
        return;
      }

      res.json({
        rubric: {
          stdlibOnly: stdlib
            ? { probability: stdlib.noul, confidence: stdlib.confidence }
            : null,
          handlesBadInput: badInput
            ? { probability: badInput.noul, confidence: badInput.confidence }
            : null,
          taskMet: taskMet
            ? { probability: taskMet.noul, confidence: taskMet.confidence }
            : null,
          primaryIssue: focus
            ? { choice: focus.choice, confidence: focus.confidence, probabilities: focus.probabilities }
            : null,
          readiness: {
            score: readinessScore,
            maxScore: readinessCriteria.length - 1,
            normalized: readinessNormalized,
            confidence: readinessConfidence,
            label: readinessLabel,
          },
        },
        mentor: {
          whatWorks: Array.isArray(mentor.whatWorks) ? mentor.whatWorks : [],
          whatsWrong: Array.isArray(mentor.whatsWrong) ? mentor.whatsWrong : [],
          morePythonic: Array.isArray(mentor.morePythonic) ? mentor.morePythonic : [],
          hint: typeof mentor.hint === 'string' ? mentor.hint : '',
          solution: showSolution && typeof mentor.solution === 'string' ? mentor.solution : '',
          nextCheckQuestion:
            typeof mentor.nextCheckQuestion === 'string' ? mentor.nextCheckQuestion : '',
        },
      });
    } catch (err) {
      const status = extractHttpStatus(err);
      res.status(status).json({ error: extractErrorMessage(err) });
    }
  });

  app.post('/api/analyze-doc', async (req: Request, res: Response) => {
    try {
      const { fileName, mimeType, base64Data, mode, question } = req.body ?? {};

      if (typeof mimeType !== 'string' || !ALLOWED_DOC_MIMES.has(mimeType)) {
        res.status(400).json({
          error: 'Unsupported file type. Upload a .pdf, .docx, .xlsx, or .pptx file.',
        });
        return;
      }
      if (typeof base64Data !== 'string' || !base64Data.trim()) {
        res.status(400).json({ error: 'Missing file content.' });
        return;
      }
      if (mode === 'ask' && (typeof question !== 'string' || !question.trim())) {
        res.status(400).json({ error: 'Enter a question about the uploaded document.' });
        return;
      }

      const { ai } = createClients();
      const safeName = typeof fileName === 'string' ? fileName.slice(0, 120) : 'document';

      const promptText =
        mode === 'ask'
          ? `Analyze the uploaded file "${safeName}" and answer the user's question strictly grounded in the file contents. If the answer is not in the file, say so plainly. Question: ${String(question).trim()}`
          : mode === 'extract'
            ? `Analyze the uploaded file "${safeName}". Summarize key points briefly, and extract any financial expenses/transactions into structured South African Rand (ZAR) rows (date YYYY-MM-DD, category, description, amount as positive number). If the file contains no expenses, return an empty expenses array and explain what the document contains.`
            : `Analyze the uploaded file "${safeName}". Provide a clear summary, key takeaways relevant to building or testing a Python expense tracker (or general document highlights if not financial), and extract any expense rows if present.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You analyze uploaded PDF, Word, Excel, and PowerPoint files strictly grounded in the provided document. Never invent numbers or dates that do not appear in the file. Respond in clean structured JSON.',
        input: [
          {
            type: 'document',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: promptText,
          },
        ],
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string', description: 'Concise summary grounded in the file.' },
              keyPoints: {
                type: 'array',
                items: { type: 'string' },
                description: '3 to 6 grounded bullet points.',
              },
              answer: {
                type: 'string',
                description: 'Direct answer to the user question if mode=ask, else empty string.',
              },
              extractedExpenses: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    date: { type: 'string', description: 'ISO date YYYY-MM-DD if present, else empty string.' },
                    category: { type: 'string' },
                    description: { type: 'string' },
                    amount: { type: 'number', description: 'Positive numeric amount in ZAR.' },
                  },
                  required: ['date', 'category', 'description', 'amount'],
                },
              },
              pythonStudyNote: {
                type: 'string',
                description: 'One brief tip on how this file could help test Stage 1, 2, or 3 of the Python CLI expense tracker.',
              },
            },
            required: ['summary', 'keyPoints', 'answer', 'extractedExpenses', 'pythonStudyNote'],
          },
        },
      });

      let parsed: {
        summary: string;
        keyPoints: string[];
        answer: string;
        extractedExpenses: Array<{ date: string; category: string; description: string; amount: number }>;
        pythonStudyNote: string;
      };
      try {
        parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      } catch {
        res.status(502).json({ error: 'Document analysis could not be parsed as JSON.' });
        return;
      }

      res.json({
        fileName: safeName,
        mimeType,
        summary: typeof parsed.summary === 'string' ? parsed.summary : '',
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
        answer: typeof parsed.answer === 'string' ? parsed.answer : '',
        extractedExpenses: Array.isArray(parsed.extractedExpenses) ? parsed.extractedExpenses : [],
        pythonStudyNote: typeof parsed.pythonStudyNote === 'string' ? parsed.pythonStudyNote : '',
      });
    } catch (err) {
      const status = extractHttpStatus(err);
      res.status(status).json({ error: extractErrorMessage(err) });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PyLedger Mentor server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
