export interface ConceptComparison {
  topic: string;
  jsTsLabel: string;
  jsTsCode: string;
  pythonLabel: string;
  pythonCode: string;
  takeaway: string;
}

export interface MentorTask {
  id: string;
  stageId: 1 | 2 | 3;
  orderLabel: string;
  title: string;
  goal: string;
  prompt: string;
  newConceptTitle: string;
  newConceptSummary: string;
  conceptExample: string; // Intentionally NOT the solution to the task
  jsComparison: ConceptComparison;
  checks: string[];
  starterNote: string;
}

export interface CurriculumStage {
  id: 1 | 2 | 3;
  title: string;
  storageLabel: string;
  stdlibModules: string;
  summary: string;
  checkpointQuestions: string[];
  tasks: MentorTask[];
}

export const CURRICULUM_STAGES: CurriculumStage[] = [
  {
    id: 1,
    title: 'In-memory list',
    storageLabel: 'Python list in RAM',
    stdlibModules: 'dataclasses · datetime · decimal',
    summary:
      'Design a single expense record, collect validated terminal input in rands, store entries in a list, delete safely, and compute totals by month and category.',
    checkpointQuestions: [
      'Why is Decimal (or integer cents) safer than float for storing amounts in rands?',
      'What happens when you mutate a list while looping over it, and how does enumerate() help when displaying delete indexes?',
      'How does a @dataclass differ from a plain Python dict when you access a misspelled field name?',
    ],
    tasks: [
      {
        id: '1-1',
        stageId: 1,
        orderLabel: 'Task 1.1',
        title: 'Represent one expense',
        goal: 'Decide on the shape and types for a single expense: amount in rands, category, description, and date.',
        prompt:
          'Before building menus or loops, define how one expense should be structured in Python. Write a small definition (for example using @dataclass or a dict) and instantiate one sample expense in rands, then print it.',
        newConceptTitle: 'Typed records: @dataclass vs dict',
        newConceptSummary:
          'In TypeScript you usually reach for an interface or type to describe a record shape. Python gives you plain dicts (like JS objects) and @dataclass (a concise class with type hints and auto-generated __init__ and __repr__).',
        conceptExample: `# Unrelated example: representing a library book
from dataclasses import dataclass
from datetime import date

@dataclass
class Book:
    title: str
    pages: int
    published: date

sample = Book(title="Dune", pages=412, published=date(1965, 8, 1))
print(sample)`,
        jsComparison: {
          topic: 'Defining a record shape',
          jsTsLabel: 'TypeScript',
          jsTsCode: `interface Book {\n  title: string;\n  pages: number;\n  published: string;\n}`,
          pythonLabel: 'Python (stdlib)',
          pythonCode: `@dataclass\nclass Book:\n    title: str\n    pages: int\n    published: date`,
          takeaway:
            'Python type hints are checked by tools like mypy/pyright rather than the interpreter, while @dataclass still gives you attribute access and clean printing at runtime.',
        },
        checks: [
          'Stores amount (in rands), category, description, and date',
          'Uses only Python standard library modules',
          'Chooses a sensible numeric type for money (Decimal, cents int, or notes float tradeoff)',
          'Creates and prints one sample expense cleanly',
        ],
        starterNote: 'Paste your Expense definition and sample instantiation below (no full CLI needed yet).',
      },
      {
        id: '1-2',
        stageId: 1,
        orderLabel: 'Task 1.2',
        title: 'Read and validate input',
        goal: 'Write small helper functions that ask the user for an amount and date and keep retrying on bad input.',
        prompt:
          'Write two functions: one that reads a positive amount in rands from input() and rejects text, zero, or negative numbers, and one that reads a YYYY-MM-DD date using date.fromisoformat().',
        newConceptTitle: 'Defensive loops with try / except ValueError',
        newConceptSummary:
          'Instead of JS Number("abc") returning NaN silently, Python raises a ValueError exception on bad conversions. Catch the specific exception you expect inside a while True loop.',
        conceptExample: `# Unrelated example: prompting for a positive age
def read_age() -> int:
    while True:
        raw = input("Enter age: ").strip()
        try:
            age = int(raw)
        except ValueError:
            print("Please enter whole digits only.")
            continue
        if age <= 0:
            print("Age must be positive.")
            continue
        return age`,
        jsComparison: {
          topic: 'Parsing numbers safely',
          jsTsLabel: 'JavaScript',
          jsTsCode: `const n = Number(raw);\nif (!Number.isFinite(n) || n <= 0) {\n  // handle invalid input\n}`,
          pythonLabel: 'Python',
          pythonCode: `try:\n    n = Decimal(raw)\nexcept InvalidOperation:\n    # handle invalid input`,
          takeaway:
            'Always catch the narrowest exception (ValueError or decimal.InvalidOperation) rather than bare except:, so real bugs still surface.',
        },
        checks: [
          'Catches specific conversion errors without bare except',
          'Rejects empty strings, text, zero, and negative amounts',
          'Validates calendar dates with datetime.date.fromisoformat',
          'Loops cleanly until valid input is entered',
        ],
        starterNote: 'Try testing inputs like "abc", "-50", "0", and "2026-02-30" in your head or terminal before submitting.',
      },
      {
        id: '1-3',
        stageId: 1,
        orderLabel: 'Task 1.3',
        title: 'Add, view, and delete in a list',
        goal: 'Manage an in-memory list of expenses with add, formatted view, and safe index-based deletion.',
        prompt:
          'Create functions to add an expense to a list, display all expenses with 1-based row numbers and aligned R amounts, and delete an entry by number while handling an empty list or out-of-range choice.',
        newConceptTitle: 'enumerate() and f-string alignment',
        newConceptSummary:
          'Python replaces JS array.forEach((item, i) => ...) with for i, item in enumerate(items, start=1):. Format currency columns cleanly using f-strings like f"R {val:>8.2f}".',
        conceptExample: `# Unrelated example: numbered list printout
tasks = ["Buy milk", "Walk dog"]
for index, task in enumerate(tasks, start=1):
    print(f"{index:>2}. {task}")`,
        jsComparison: {
          topic: 'Indexed iteration & template strings',
          jsTsLabel: 'JavaScript',
          jsTsCode: `items.forEach((item, i) => {\n  console.log(\`\${i + 1}. \${item.name}\`);\n});`,
          pythonLabel: 'Python',
          pythonCode: `for i, item in enumerate(items, start=1):\n    print(f"{i}. {item.name}")`,
          takeaway:
            'Watch out for negative indexing in Python: items[-1] returns the last element instead of undefined, so always check 1 <= choice <= len(items).',
        },
        checks: [
          'Handles empty list gracefully when viewing or deleting',
          'Validates delete index bounds (1 to len(expenses)) so negative numbers do not delete the last item',
          'Handles non-numeric delete input cleanly',
          'Formats rand amounts clearly to 2 decimal places',
        ],
        starterNote: 'Watch out for Python negative list indexes (-1) when validating the number the user types.',
      },
      {
        id: '1-4',
        stageId: 1,
        orderLabel: 'Task 1.4',
        title: 'Totals by month and category',
        goal: 'Group expenses by YYYY-MM and by category using a dict or collections.defaultdict.',
        prompt:
          'Write functions that return totals grouped by month ("YYYY-MM") and by category (case-normalized so "food" and "Food" combine cleanly), then print them neatly.',
        newConceptTitle: 'Grouping with dict.get() or defaultdict',
        newConceptSummary:
          'Python has no built-in Array.prototype.reduce chaining style favored in JS; clear for-loops with defaultdict(Decimal) or totals.get(key, Decimal("0")) are idiomatic and readable.',
        conceptExample: `# Unrelated example: counting votes per candidate
from collections import defaultdict

votes = ["Ada", "Linus", "Ada"]
counts: dict[str, int] = defaultdict(int)
for name in votes:
    counts[name] += 1

for name, total in sorted(counts.items()):
    print(f"{name}: {total}")`,
        jsComparison: {
          topic: 'Grouping & summing',
          jsTsLabel: 'JavaScript',
          jsTsCode: `const totals = items.reduce((acc, x) => {\n  acc[x.key] = (acc[x.key] ?? 0) + x.val;\n  return acc;\n}, {});`,
          pythonLabel: 'Python',
          pythonCode: `totals = defaultdict(Decimal)\nfor x in items:\n    totals[x.key] += x.val`,
          takeaway:
            'In Python, explicit accumulation loops with defaultdict are generally preferred over dense reduce calls for readability.',
        },
        checks: [
          'Groups correctly by YYYY-MM and by category',
          'Normalizes category casing/whitespace before grouping',
          'Handles an empty expense list without crashing',
          'Uses standard-library dict/defaultdict idioms',
        ],
        starterNote: 'Include both monthly totals and category totals in your pasted snippet.',
      },
    ],
  },
  {
    id: 2,
    title: 'CSV persistence',
    storageLabel: 'expenses.csv via csv & pathlib',
    stdlibModules: 'csv · pathlib · os',
    summary:
      'Persist expenses between runs using the csv module and pathlib.Path. Handle missing files on first launch, corrupted rows, and exact header names.',
    checkpointQuestions: [
      'Why do we pass newline="" when opening a CSV file in Python?',
      'What is the difference between csv.reader and csv.DictReader, and why does DictReader make refactors safer?',
      'How should your loader react if expenses.csv does not exist yet versus if row 4 has "abc" in the amount column?',
    ],
    tasks: [
      {
        id: '2-1',
        stageId: 2,
        orderLabel: 'Task 2.1',
        title: 'Save expenses to CSV',
        goal: 'Write the current in-memory list to a CSV file safely using pathlib and csv.DictWriter.',
        prompt:
          'Write a save_expenses(expenses, path) function using with open(..., mode="w", newline="", encoding="utf-8") and csv.DictWriter to persist date, category, description, and amount.',
        newConceptTitle: 'Context managers (with) & pathlib',
        newConceptSummary:
          'Think of Python with open(...) as try/finally auto-closing the file handle even if an exception happens mid-write. pathlib.Path replaces string path concatenation (like Node path.join).',
        conceptExample: `# Unrelated example: saving high scores to CSV
import csv
from pathlib import Path

def save_scores(rows: list[dict], path: Path) -> None:
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["player", "score"])
        writer.writeheader()
        writer.writerows(rows)`,
        jsComparison: {
          topic: 'Writing files safely',
          jsTsLabel: 'Node.js / TS',
          jsTsCode: `import fs from "node:fs";\nfs.writeFileSync(path, csvText, "utf8");`,
          pythonLabel: 'Python',
          pythonCode: `with path.open("w", newline="", encoding="utf-8") as f:\n    writer = csv.DictWriter(f, fieldnames=...)`,
          takeaway:
            'Always pass encoding="utf-8" and newline="" for CSV so line endings work identically on Windows, macOS, and Linux.',
        },
        checks: [
          'Uses with context manager and explicit encoding="utf-8"',
          'Passes newline="" when opening CSV file',
          'Writes header row with csv.DictWriter',
          'Serializes date and Decimal cleanly as strings',
        ],
        starterNote: 'Focus on the save function first; you will wire loading in Task 2.2.',
      },
      {
        id: '2-2',
        stageId: 2,
        orderLabel: 'Task 2.2',
        title: 'Load expenses from CSV',
        goal: 'Read expenses back on startup, returning an empty list if the file does not exist and skipping/reporting bad rows.',
        prompt:
          'Write load_expenses(path) using csv.DictReader. Handle FileNotFoundError by returning an empty list, and guard against malformed numbers or dates in individual rows.',
        newConceptTitle: 'EAFP: Ask forgiveness, not permission',
        newConceptSummary:
          'JS devs often write if (fs.existsSync(file)) first. Python often prefers try: open ... except FileNotFoundError: return [], avoiding race conditions between checking and opening.',
        conceptExample: `# Unrelated example: reading lines with EAFP
from pathlib import Path

def load_lines(path: Path) -> list[str]:
    try:
        return path.read_text(encoding="utf-8").splitlines()
    except FileNotFoundError:
        return []`,
        jsComparison: {
          topic: 'Missing file handling',
          jsTsLabel: 'Node.js / TS',
          jsTsCode: `if (!fs.existsSync(path)) return [];\nconst raw = fs.readFileSync(path, "utf8");`,
          pythonLabel: 'Python',
          pythonCode: `try:\n    with path.open("r", newline="", encoding="utf-8") as f:\n        ...\nexcept FileNotFoundError:\n    return []`,
          takeaway:
            'Catching FileNotFoundError directly avoids checking twice and makes your intent explicit.',
        },
        checks: [
          'Handles FileNotFoundError cleanly with an empty list',
          'Converts string columns back to date and Decimal/float safely',
          'Handles bad or corrupt CSV rows without crashing the entire load',
          'Uses csv.DictReader with with context manager',
        ],
        starterNote: 'What should happen if someone edits the CSV in Excel and accidentally puts "N/A" in an amount cell?',
      },
    ],
  },
  {
    id: 3,
    title: 'SQLite storage',
    storageLabel: 'expenses.db via sqlite3',
    stdlibModules: 'sqlite3 · pathlib',
    summary:
      'Replace full-file CSV rewrites with ACID SQLite queries using parameterized SQL, integer cents or DECIMAL text, and SQL GROUP BY totals.',
    checkpointQuestions: [
      'Why must you always use ? placeholders instead of f-strings in SQL queries?',
      'What is the difference between a database connection context manager (with conn:) committing vs closing in Python sqlite3?',
      'Why is computing monthly and category totals with SQL GROUP BY helpful once you have thousands of expenses?',
    ],
    tasks: [
      {
        id: '3-1',
        stageId: 3,
        orderLabel: 'Task 3.1',
        title: 'Initialize schema and connection',
        goal: 'Create an expenses table with an autoincrement primary key, amount_cents (or text), category, description, and date.',
        prompt:
          'Write a function init_db(db_path) that opens a sqlite3 connection, sets row_factory = sqlite3.Row, and runs CREATE TABLE IF NOT EXISTS expenses (...).',
        newConceptTitle: 'sqlite3.Connection & parameterized schema setup',
        newConceptSummary:
          'Python ships SQLite in its standard library—no npm install better-sqlite3 needed. Setting conn.row_factory = sqlite3.Row lets you access columns by name (row["category"]) like a JS object.',
        conceptExample: `# Unrelated example: initializing a notes table
import sqlite3
from pathlib import Path

def init_notes_db(db_path: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    with conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
    return conn`,
        jsComparison: {
          topic: 'Embedded SQL setup',
          jsTsLabel: 'Node.js (3rd-party)',
          jsTsCode: `import Database from "better-sqlite3";\nconst db = new Database("notes.db");\ndb.exec("CREATE TABLE IF NOT EXISTS ...");`,
          pythonLabel: 'Python (stdlib)',
          pythonCode: `import sqlite3\nconn = sqlite3.connect("notes.db")\nconn.row_factory = sqlite3.Row`,
          takeaway:
            'In Python sqlite3, `with conn:` commits or rolls back the transaction—it does NOT close the connection. Close explicitly or use contextlib.closing.',
        },
        checks: [
          'Uses CREATE TABLE IF NOT EXISTS so re-running is safe',
          'Includes INTEGER PRIMARY KEY AUTOINCREMENT id column',
          'Stores money safely (e.g. amount_cents INTEGER with CHECK > 0)',
          'Sets row_factory or clearly maps tuple columns',
        ],
        starterNote: 'Think about storing rands as integer cents (R 12.50 → 1250) so SQL SUM() is exact!',
      },
      {
        id: '3-2',
        stageId: 3,
        orderLabel: 'Task 3.2',
        title: 'CRUD with ? placeholders',
        goal: 'Implement add, list, delete-by-id, and SQL GROUP BY totals using parameterized queries.',
        prompt:
          'Write functions to insert an expense, select all expenses ordered by date, delete by id (checking cursor.rowcount), and aggregate totals by month (strftime("%Y-%m", date)) and by category using ? placeholders.',
        newConceptTitle: 'Parameterized SQL queries & cursor.rowcount',
        newConceptSummary:
          'Never interpolate user strings into SQL with f-strings (SQL injection risk!). Pass values as a tuple to conn.execute("... WHERE id = ?", (expense_id,)). Note the trailing comma for a 1-element tuple!',
        conceptExample: `# Unrelated example: deleting a note by id safely
def delete_note(conn: sqlite3.Connection, note_id: int) -> bool:
    with conn:
        cur = conn.execute("DELETE FROM notes WHERE id = ?", (note_id,))
    return cur.rowcount > 0`,
        jsComparison: {
          topic: '1-element tuple trap in Python',
          jsTsLabel: 'JavaScript',
          jsTsCode: `stmt.run(noteId); // single value argument`,
          pythonLabel: 'Python',
          pythonCode: `conn.execute("... WHERE id = ?", (note_id,))\n# note the comma! (note_id) is just an int`,
          takeaway:
            'Without the trailing comma, `(note_id)` evaluates to a plain int and sqlite3 raises TypeError/ProgrammingError.',
        },
        checks: [
          'Uses ? parameter placeholders on every query with inputs',
          'Uses a proper 1-element tuple (expense_id,) for delete',
          'Checks cursor.rowcount to report when an ID does not exist',
          'Aggregates month and category totals in SQL with GROUP BY',
        ],
        starterNote: 'Paste your SQLite insert, delete, and totals functions for rubric feedback.',
      },
    ],
  },
];

export function getTaskById(taskId: string): MentorTask {
  for (const stage of CURRICULUM_STAGES) {
    const found = stage.tasks.find((t) => t.id === taskId);
    if (found) return found;
  }
  return CURRICULUM_STAGES[0].tasks[0];
}
