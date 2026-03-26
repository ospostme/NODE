# Node.js / TypeScript Budget Tracker — Lab Notes

## Table of Contents

- [Part 1 — Background](#part-1--background-read-this-first)
  - [1.1 Node.js, JavaScript, TypeScript — three different things](#11-nodejs-javascript-typescript--three-different-things)
  - [1.2 npm — what it actually is](#12-npm--what-it-actually-is)
  - [1.3 ESM vs CommonJS — why two module systems exist](#13-esm-vs-commonjs--why-two-module-systems-exist)
  - [1.4 TypeScript fundamentals](#14-typescript-fundamentals)
  - [1.5 Error handling — throw, not return](#15-error-handling--throw-not-return)
  - [1.6 Vitest — why it replaced Jest](#16-vitest--why-it-replaced-jest)
  - [1.7 Neovim plugins for Node.js/TypeScript dev](#17-neovim-plugins-for-nodejs-typescript-dev)
  - [1.8 Claude + Nvim MCP — what it is and how to use it](#18-claude--nvim-mcp--what-it-is-and-how-to-use-it)
- [Part 2 — Project Reference](#part-2--project-reference)
- [Part 3 — Workflows](#part-3--workflows)
- [Part 4 — Bug Fixing Guide](#part-4--bug-fixing-guide)
- [Part 5 — Command Reference](#part-5--command-reference)

---

## Part 1 — Background (read this first)

### 1.1 Node.js, JavaScript, TypeScript — three different things

These three terms are closely related but distinct. Confusing them is one of the
most common stumbling blocks for developers coming from other ecosystems.

**JavaScript** is a programming language. It was originally created to run inside
web browsers. It has no types: `let x = 42` and `x = "hello"` are both valid.

**Node.js** is a *runtime* — a program that executes JavaScript code outside the
browser. It is built on V8, the same JavaScript engine that Chrome uses. Think of
it like this: JavaScript is the language, Node.js is what runs it. This is analogous
to Python (language) and CPython (runtime).

**TypeScript** is a *superset* of JavaScript — it adds static type annotations on
top of JavaScript. TypeScript is **not** executed directly. Before running, it must
be *compiled* (also called *transpiled*) down to plain JavaScript. Node.js then
runs that JavaScript. TypeScript files use the `.ts` extension.

```
You write:       validators.ts      (TypeScript)
Compiled to:     validators.js      (JavaScript, emitted by tsc or tsx)
Node.js runs:    validators.js
```

**Why TypeScript?** JavaScript finds type errors at runtime — your program crashes.
TypeScript finds them at compile time — before you ship. Example:

```typescript
// TypeScript catches this before the code runs:
function greet(name: string): string {
  return "Hello, " + name;
}
greet(42); // ← ERROR: Argument of type 'number' is not assignable to parameter of type 'string'
```

In plain JavaScript, `greet(42)` runs fine and returns `"Hello, 42"` — silently wrong.

**Analogy from other languages:**

| This language | Is like TypeScript |
| ------------- | ------------------ |
| C++           | TypeScript is to JS as C++ is to C |
| Python + mypy | TypeScript is like mypy — optional static checks on top of dynamic language |
| Go            | Go has types built in; TypeScript adds them retroactively |

**In 2025**: over 70% of new Node.js projects use TypeScript. It is the industry default.

**The compilation pipeline in this project:**

```
npm run dev   →  tsx src/index.ts   →  tsx compiles on-the-fly → Node.js executes
npm test      →  vitest run         →  vitest compiles via esbuild → runs tests
npm run build →  tsc --noEmit       →  type-check only, no files emitted
```

`tsx` is a tool that compiles TypeScript and runs it immediately — no separate
build step for development. `tsc --noEmit` checks types without producing files.

---

### 1.2 npm — what it actually is

**npm = Node Package Manager.** It ships pre-installed with every Node.js installation.
You never install npm separately.

**`package.json`** is the project manifest — it describes the project and its
dependencies. Every Node.js project has one. It is the equivalent of:

| Language  | Equivalent file |
| --------- | --------------- |
| Rust      | `Cargo.toml`    |
| Go        | `go.mod`        |
| Python    | `pyproject.toml`|
| C++       | `vcpkg.json` + `CMakeLists.txt` |

**`node_modules/`** is the directory where npm installs all dependencies on disk.
It lives inside your project directory. This is different from most other ecosystems:

```
Rust:   ~/.cargo/registry/     ← shared global cache
Go:     ~/go/pkg/mod/          ← shared global cache
Python: ~/.venv/ or ~/.local/  ← per-project venv OR global
npm:    ./node_modules/        ← always LOCAL to the project
```

This is why `node_modules/` is often huge (hundreds of MB) and always in
`.gitignore` — you regenerate it with `npm install`. It is never committed to git.

**`package-lock.json`** records the exact version of every installed package,
including transitive dependencies (dependencies of dependencies). Like `Cargo.lock`
or `go.sum` — never edit it manually, never delete it.

**npm scripts** are commands defined in `package.json` under `"scripts"`:

```json
{
  "scripts": {
    "test":     "vitest run",
    "coverage": "vitest run --coverage",
    "build":    "tsc --noEmit"
  }
}
```

Run them with `npm run <name>`. The `test` script is special — `npm test` works
(no `run`). These are the Node.js equivalent of `cargo build`, `go test`, `make`.

**`devDependencies` vs `dependencies`**:

```json
"dependencies": {
  "express": "^5.0.0"      // needed at RUNTIME (production)
},
"devDependencies": {
  "typescript": "^5.8.0",  // needed only in development (not shipped)
  "vitest": "^3.0.0"       // test framework — not in production
}
```

In this lab everything is in `devDependencies` — it's a pure development project
with no production runtime.

---

### 1.3 ESM vs CommonJS — why two module systems exist

Node.js was created in 2009. JavaScript had no standard for modules at the time,
so Node.js invented its own: **CommonJS (CJS)**.

```javascript
// CommonJS — the original (2009–present, still widely used)
const fs = require("fs");              // import
module.exports = { myFunction };       // export
```

In 2015, JavaScript itself (the language standard) gained a native module system:
**ES Modules (ESM)**, using `import` and `export`.

```javascript
// ES Modules — the modern standard (2015–present)
import fs from "fs";                   // import
export function myFunction() { ... }   // export
```

**The problem**: these two systems are NOT compatible. You cannot `require()` an
ESM module from a CJS file (without a compatibility shim). Mixing them in the same
file causes runtime errors like `"require is not defined in ES module scope"`.

The original `index.js` in this project was broken for exactly this reason:

```javascript
module.exports = { greet };    // CommonJS export  ← WRONG in ESM mode
export function greet(name) {  // ESM export       ← correct
```

It had `"type": "module"` in `package.json` (ESM mode) but used `module.exports`
(CJS syntax) — Node.js refused to run it.

**`"type": "module"` in `package.json`** tells Node.js to treat all `.js` files
as ESM. Without it, `.js` files default to CommonJS.

**2025 guidance**: always use ESM for new projects. The entire ecosystem has moved
to ESM. CJS still works but is considered legacy.

**With TypeScript**, the module format is controlled by `tsconfig.json`:

```json
{ "compilerOptions": { "module": "NodeNext" } }
```

`NodeNext` tells TypeScript to emit ESM-compatible JavaScript and require
explicit `.js` extensions on imports (even in `.ts` files):

```typescript
import { BudgetError } from "./models.js"; // ← .js extension, not .ts — this is intentional
```

This looks strange, but it is correct: TypeScript resolves `.js` imports by looking
for the corresponding `.ts` file. The emitted JavaScript imports `.js` files, which
actually exist at runtime.

---

### 1.4 TypeScript fundamentals

You do not need to know TypeScript deeply to read this project. Here is just enough.

**Type annotations** — added with `:` after a variable or parameter:

```typescript
const name: string = "Alice";
const amount: number = 42.5;
const valid: boolean = true;
function add(a: number, b: number): number { return a + b; }
```

**`type` aliases** — give a name to a shape:

```typescript
type Category = {
  readonly name: string;      // readonly = cannot be changed after creation
  readonly budgetLimit: number;
};
```

**`interface`** — similar to `type`, preferred for object shapes in some styles.
This project uses `type` throughout (industry convention for simple shapes).

**Optional fields** with `?`:

```typescript
type Config = {
  timeout?: number;  // may be undefined
};
```

**Union types** — a value can be one of several types:

```typescript
type Kind = "InvalidAmount" | "CategoryNotFound";  // only these two strings allowed
```

**`enum`** — maps names to values:

```typescript
enum TransactionType {
  Income = "income",
  Expense = "expense",
}
// Usage:
const t = TransactionType.Income; // value is the string "income"
```

**`tsconfig.json`** is the TypeScript project configuration:

```json
{
  "compilerOptions": {
    "strict": true,         // enables ALL safety checks (always use this)
    "target": "ES2022",     // what JavaScript version to emit
    "module": "NodeNext",   // ESM with Node.js resolution
    "outDir": "./dist"      // where compiled .js files go
  }
}
```

`"strict": true` enables several checks: no implicit `any`, strict null checks,
strict function types, etc. This is industry standard for new TypeScript projects.

**Type errors vs logic bugs**: TypeScript checks *types* at compile time.
It does NOT verify that your logic is correct. The 4 bugs in this project are
all *logic bugs* — the types are correct, so `npm run build` passes even with
all 4 bugs present. Only `npm test` reveals them.

---

### 1.5 Error handling — throw, not return

JavaScript and TypeScript use exceptions for error handling — `throw` and `try/catch`.
This is the same model as Python and Java, and different from Go and Rust.

```
Go:    func foo() (int, error) { return 0, errors.New("bad") }  // explicit return
Rust:  fn foo() -> Result<i32, MyError> { Err(MyError::Bad) }   // Result type
JS/TS: function foo(): number { throw new Error("bad"); }        // exception
```

**Custom error classes** extend the built-in `Error`:

```typescript
class BudgetError extends Error {
  constructor(
    public readonly kind: "InvalidAmount" | "CategoryNotFound",
    message: string
  ) {
    super(message);       // sets this.message
    this.name = "BudgetError";  // overrides the default "Error" name
  }
}
```

The `kind` field lets callers distinguish error types without string-matching
the `message`:

```typescript
try {
  tracker.addExpense(-50, "Food", "test", 2025, 1, 1);
} catch (err) {
  if (err instanceof BudgetError) {
    console.log(err.kind);    // "InvalidAmount"
    console.log(err.message); // "Amount must be positive, got -50"
  }
}
```

In tests, use `expect(() => ...).toThrow(BudgetError)` to assert an exception:

```typescript
it("rejects negative amounts", () => {
  expect(() => validateAmount(-50)).toThrow(BudgetError);
});
```

**Unhandled exceptions** in Node.js crash the process. Always wrap risky operations
in `try/catch` in production code. In tests, `expect(...).toThrow()` handles it.

---

### 1.6 Vitest — why it replaced Jest

**Jest** was the dominant JavaScript test framework for ~10 years (Facebook, 2014).
It still works and is widely used.

**Vitest** was released in 2021 and has become the recommended choice for new projects.

| Feature | Jest | Vitest |
| --- | --- | --- |
| Speed | Baseline | 10–20x faster in watch mode |
| TypeScript | Requires `ts-jest` or `babel-jest` config | Native, no config needed |
| ESM support | Experimental, needs workarounds | Full native support |
| API | `test()`, `expect()`, `describe()` | Identical API — drop-in compatible |
| Config | `jest.config.js` + babel setup | One `vitest.config.ts` |
| Coverage | Istanbul (separate install) | Built-in via `@vitest/coverage-v8` |

**The API is nearly identical** — if you know Jest you already know Vitest:

```typescript
import { describe, expect, it, beforeEach } from "vitest";

describe("group of related tests", () => {
  beforeEach(() => {
    // runs before each `it` block
  });

  it("does something", () => {
    expect(1 + 1).toBe(2);
  });

  it("throws an error", () => {
    expect(() => riskyFunction()).toThrow(MyError);
  });
});
```

**Run modes**:
- `vitest run` — one-shot run, exits when done (for CI, `npm test`)
- `vitest` — watch mode, re-runs on file changes (for development)

**Coverage** via `@vitest/coverage-v8`:
- No extra tools — just `vitest run --coverage`
- Generates `coverage/lcov.info` directly (what `crazy-coverage.nvim` reads)
- Also generates `coverage/index.html` for a browser-viewable report

---

### 1.7 Neovim plugins for Node.js/TypeScript dev

Your nvim config already has everything configured. No changes needed except
the ftplugin and project_markers that were added as part of this setup.

| Plugin | Role | Config file | vs other languages |
| --- | --- | --- | --- |
| `vtsls` (LSP server) | Types, hover, go-to-def, diagnostics | `lsp.lua` | like clangd (C++), gopls (Go), rust-analyzer (Rust) |
| `neotest-vitest` | Runs Vitest tests inline via neotest | `debug.lua` line 438 | like neotest-gtest (C++), rustaceanvim.neotest (Rust) |
| `js-debug-adapter` (pwa-node) | DAP adapter for Node.js debugging | `debug.lua` | same role as codelldb (C++/Rust), Delve (Go) |
| `eslint_d` | Linting (ESLint as a daemon) | `lint.lua` | like clang-tidy (C++), golangci-lint (Go) |
| `prettier` via `conform.nvim` | Formatting | `autoformat.lua` | like clang-format (C++), gofumpt (Go) |
| `crazy-coverage.nvim` | Inline coverage display | `debug.lua` line 1190 | same plugin across all languages |

**vtsls** reads `tsconfig.json` to understand the project. Errors appear inline
as you type. Unlike clangd (which needs `compile_commands.json`), vtsls only
needs `package.json` and optionally `tsconfig.json` in the project root.

**Why `pwa-node`?** Node.js does not use the Debug Adapter Protocol (DAP) natively.
It uses Chrome DevTools Protocol (CDP) — the same protocol your browser DevTools use.
`js-debug-adapter` (from Microsoft, the same team behind VS Code) translates between
DAP (what nvim-dap speaks) and CDP (what Node.js speaks). This is why debugging JS
requires a different setup than C++ or Go.

**DAP launch config (already in debug.lua)**:
```lua
{ type = "pwa-node", request = "launch", name = "Launch file",
  program = "${file}", cwd = "${workspaceFolder}" }
```
When you run `<leader>td` on a test, nvim-dap launches the test file via `pwa-node`,
which connects to Node.js's built-in debugger.

**`crazy-coverage.nvim` now recognises `package.json`** as a project root marker
(added as part of this setup). Without this, it could not find the project root
when opening `.ts` files.

---

### 1.8 Claude + Nvim MCP — what it is and how to use it

**MCP = Model Context Protocol.** It is an open protocol (created by Anthropic)
that lets AI models connect to external tools and data sources.

**In this workflow**, there are two separate MCP setups — they go in opposite directions:

```
Direction 1:  Claude Code → [MCP server] → Neovim
              (Claude reads/writes your open buffers)

Direction 2:  Neovim plugin → [MCP server] → AI service
              (nvim plugins get AI completions)
              This is what mcphub.nvim does — a different purpose.
```

**Direction 1 is already active.** Claude Code (this CLI) has `mcp__nvim__` tools
available right now:

| Tool | What it does |
| --- | --- |
| `mcp__nvim__get_current_buffer` | Read the file you currently have open in nvim |
| `mcp__nvim__get_buffer_content` | Read any open buffer by path |
| `mcp__nvim__list_nvim_buffers` | List all open buffers |
| `mcp__nvim__open_file` | Open a file in nvim |
| `mcp__nvim__update_buffer` | Write content directly to an open buffer |
| `mcp__nvim__reload_buffer` | Reload a buffer from disk |

**What this enables in practice:**

You can work in nvim and ask Claude to assist with what you're looking at — without
copying and pasting:

```
You (in terminal running Claude Code):
  "Look at my current buffer and explain the bug."

Claude:
  → calls mcp__nvim__get_current_buffer
  → reads src/budget.ts
  → explains BUG #2 in getBalance()
```

```
You: "Fix the bug in the file I have open — write it directly."

Claude:
  → reads the buffer
  → fixes the `+` to `-` in getBalance()
  → calls mcp__nvim__update_buffer to write the fix
  → the change appears in your nvim window immediately
```

**Practical workflows:**

1. **"Look at this"**: Open a file in nvim, ask Claude to review/explain it.
2. **"Fix this"**: Describe a bug; Claude reads the file, writes the fix back.
3. **"Run the failing test and fix it"**: Claude reads the test output from context,
   reads the implementation file, writes a targeted fix.
4. **"I got an error"**: Paste the error message; Claude reads the relevant file and
   explains what went wrong.

**mcphub.nvim** (in your nvim config) is Direction 2 — it lets nvim *plugins*
connect to MCP servers. It is currently configured with an empty `servers.json`.
This is separate from Claude Code's MCP tools and serves a different purpose.

---

## Part 2 — Project Reference

### Bug index

| # | File | Bug | Failing test |
| - | ---- | --- | ------------ |
| 1 | `src/validators.ts:23` | Missing `amount <= 0` guard | `validateAmount > rejects a negative amount` |
| 2 | `src/budget.ts:96` | `incomeTotal + expenseTotal` (not `-`) | `BudgetTracker > deducts expenses from income` |
| 3 | `src/budget.ts:108` | `spending > budgetLimit` (not `>=`) | `BudgetTracker > returns true at exact limit` |
| 4 | `src/reports.ts:43` | `t.year === month` (not year + month) | `monthlySummary > includes correct month` |

### Expected test results

```
npm test
  validators.test.ts:   10 pass, 1 FAIL  (BUG #1)
  budget.test.ts:       13 pass, 2 FAIL  (BUG #2, BUG #3)
  reports.test.ts:       5 pass, 2 FAIL  (BUG #4 breaks two subtests)
  integration.test.ts:   6 pass          (skips buggy assertions)

  Total: 34 passed, 5 failed
```

### Project structure

```
NODE/
├── package.json          ← manifest: scripts, devDependencies
├── package-lock.json     ← locked versions (never edit)
├── tsconfig.json         ← TypeScript: strict, NodeNext, ES2022
├── vitest.config.ts      ← vitest: coverage provider, lcov output path
├── eslint.config.js      ← ESLint 9 flat config + typescript-eslint
├── .prettierrc           ← prettier formatting rules
├── .gitignore            ← ignores node_modules/, dist/, coverage/
├── node_modules/         ← installed dependencies (gitignored)
├── coverage/             ← generated by `npm run coverage` (gitignored)
│   └── lcov.info         ← consumed by crazy-coverage.nvim
└── src/
    ├── models.ts         ← TransactionType, Category, Transaction, BudgetError
    ├── validators.ts     ← validateAmount [BUG #1], validateCategoryName
    ├── budget.ts         ← BudgetTracker [BUG #2, #3]
    ├── reports.ts        ← ReportGenerator [BUG #4]
    ├── index.ts          ← re-exports + demo (run with `npm run dev`)
    └── __tests__/
        ├── validators.test.ts
        ├── budget.test.ts
        ├── reports.test.ts
        └── integration.test.ts  ← includes 1.5 s Overseer practice test
```

---

## Part 3 — Workflows

### Workflow 1 — Project Setup

**First-time setup (one time):**

```bash
node --version    # verify Node.js is installed (18+ recommended)
npm --version     # npm ships with Node.js — always available
```

**CLI**

```bash
cd NODE
npm install       # reads package.json, installs all devDependencies to node_modules/
npm test          # run all tests — expect 5 failures (4 bugs)
npm run build     # TypeScript type check (passes even with bugs — they're logic bugs)
npm run dev       # run the demo binary (shows bug effects in output)
```

**Neovim** — `vtsls` activates automatically when you open any `.ts` file.
No setup step required (unlike C++ which needs `<leader>cg` to configure).

---

### Workflow 2 — Development (LSP)

**Neovim**

| Feature | How it appears |
| --- | --- |
| Type errors | Red underline + inline virtual text (vtsls) |
| Missing properties | Error: property does not exist on type |
| Wrong argument types | Error: number is not assignable to string |
| Go-to-definition | `gd` |
| Hover type info | `K` |
| Rename symbol | `<leader>rn` |
| Format on save | automatic via prettier (`autoformat.lua`) |
| Lint on save | eslint_d runs on `BufWritePost` (`lint.lua`) |
| Manual lint | `<leader>L` |

Unlike the logic bugs (which TypeScript doesn't catch), actual type errors show
instantly. Try changing `amount: number` to `amount: string` in a function call —
vtsls underlines it red before you even save.

---

### Workflow 3 — Testing

**CLI**

```bash
npm test                                    # all tests (vitest run)
npm run test:watch                          # watch mode — re-runs on save
npx vitest run validators                   # filter by filename
npx vitest run --reporter=verbose           # detailed output
npx vitest run src/__tests__/budget.test.ts # specific file
```

**Neovim**

| Key | Action |
| --- | --- |
| `<leader>tn` | Run nearest test via neotest-vitest |
| `<leader>td` | Debug nearest test via DAP (pwa-node) |
| `<leader>tt` | Run all tests in current file |
| `<leader>ts` | Neotest summary panel |
| `<leader>to` | Neotest output panel |
| `<leader>tv` | Run via Overseer task runner |

**`<leader>T` — Neotest Hydra:**

| Key | Action |
| --- | --- |
| `n` | Test nearest |
| `d` | Debug nearest |
| `v` | Run via Overseer |
| `f` | Run file |
| `l` | Run last |
| `t` | Run suite |
| `o` | Open output |
| `s` | Summary panel |
| `w` | Watch submenu |
| `q` / `<Esc>` | Quit hydra |

---

### Workflow 4 — Debugging

Node.js uses Chrome DevTools Protocol (CDP) rather than DAP directly.
`js-debug-adapter` (pwa-node) bridges them. The same DAP keymaps work as in
C++ and Rust — the adapter difference is invisible from inside nvim.

**Neovim** — individual DAP keymaps (always available):

| Key | Action |
| --- | --- |
| `\b` | Toggle breakpoint |
| `\c` | Continue |
| `\n` | Step over |
| `\s` | Step into |
| `\f` | Step out |
| `\r` | DAP REPL |
| `\?` | Eval expression at cursor |

**`<leader>D` — DAP Hydra** (extended sessions):

| Key | Action |
| --- | --- |
| `c` | Continue |
| `n` | Step over |
| `s` | Step into |
| `f` | Step out |
| `b` | Toggle breakpoint |
| `C` | Conditional breakpoint |
| `?` | Eval at cursor |
| `e` | Eval input |
| `r` | REPL |
| `U` | DAP UI toggle |
| `J` / `K` | Navigate call stack |
| `q` | Quit + disconnect + clear BPs |
| `<Esc>` | Exit hydra (session stays alive) |

**Step-by-step: debug BUG #2**

1. Open `src/budget.ts`, set breakpoint on `return incomeTotal + expenseTotal` with `\b`
2. Open `src/__tests__/budget.test.ts`, find "deducts expenses" test, press `<leader>td`
3. pwa-node DAP launches; execution stops at breakpoint
4. Press `\n` to step; watch `incomeTotal` and `expenseTotal` in the DAP variables panel
5. You'll see `100 + 30 = 130` — change `+` to `-` to fix

---

### Workflow 5 — Coverage

**How it works:**

```
npm run coverage
   → vitest run --coverage
   → @vitest/coverage-v8 instruments the code using Node.js V8 built-in coverage
   → generates coverage/lcov.info  ← crazy-coverage.nvim reads this
   → generates coverage/index.html ← browser-viewable report
```

No external tool needed (unlike Go which needs `gcov2lcov`).

**CLI**

```bash
npm run coverage                            # generate coverage/lcov.info + HTML
open coverage/index.html                    # view in browser
```

**Neovim**

| Key | Action |
| --- | --- |
| `<leader>Nc` | Run `npm run coverage` + reload crazy-coverage |
| `<leader>tct` | Toggle inline coverage display |
| `<leader>tcs` | Coverage summary panel |
| `]cu` | Jump to next uncovered line |
| `[cu` | Jump to previous uncovered line |

`<leader>Nc` is defined in `~/.config/nvim/ftplugin/typescript.lua` (created during
this setup). It runs `npm run coverage` in the background and calls `:CoverageLoad`
when done. Green = covered, red = not covered.

---

### Workflow 6 — Linting and Formatting

**CLI**

```bash
npm run lint       # eslint src/ — shows errors and warnings
npm run format     # prettier --write src/ — formats all .ts files in place
```

**Neovim**

| Action | Trigger |
| --- | --- |
| Format current file | `<leader>f` (conform.nvim + prettier) |
| Lint current file | automatic on `BufWritePost` (eslint_d) |
| Manual lint | `<leader>L` |

`eslint_d` runs as a persistent background daemon — much faster than invoking
`eslint` fresh for every file save. It starts on first lint, stays running.

**ESLint rules in this project** (`eslint.config.js`):
- Unused variables → error
- `any` type annotation → error (forces proper typing)
- Missing return type → warning
- `console.log` → warning (allowed in test files)

---

### Workflow 7 — npm Scripts via Overseer

Instead of switching to a terminal, run npm scripts from inside nvim via Overseer.

```
:OverseerRun     → picker → shell command → type `npm run coverage`
:OverseerToggle  → show/hide the output dock
```

The `slow end-to-end workflow` test in `integration.test.ts` sleeps 1.5 s.
Run it with `<leader>tv` to watch the Overseer dock update in real time.

---

### Workflow 8 — Claude + Nvim MCP

**What's already working:** Claude Code has `mcp__nvim__` tools active in this session.
You do not need to install or configure anything.

**Practical examples — type these in the terminal where you run `claude`:**

```
"Look at my current buffer and identify the bug."
  → Claude calls get_current_buffer, reads your open .ts file, explains the issue.

"The test 'deducts expenses from income' fails — fix the bug."
  → Claude reads budget.ts, finds the + vs - issue, writes the fix via update_buffer.
  → The change appears in your nvim window immediately.

"What test is nearest to my cursor?"
  → Claude reads the buffer and inspects the structure around your cursor position.

"List my open buffers and find the one with BUG #3."
  → Claude lists all buffers and reads the relevant file.
```

**The workflow loop:**
1. Work in nvim as normal
2. Hit a wall — ask Claude in the terminal
3. Claude reads your buffers directly, no copy-paste needed
4. Claude writes fixes back — they appear in nvim instantly
5. Use `<leader>tn` to re-run the test and verify the fix

---

## Part 4 — Bug Fixing Guide

### BUG #1 — Missing amount guard (`validators.ts`)

```
Failing test: validateAmount > rejects a negative amount
```

**Symptom**: `validateAmount(-50)` returns without throwing.

**Find it**: `src/validators.ts` line 23, the commented block.

**Fix**: uncomment lines 23–25:
```typescript
if (amount <= 0) {
  throw new BudgetError("InvalidAmount", `Amount must be positive, got ${amount}`);
}
```

---

### BUG #2 — Balance adds instead of subtracts (`budget.ts`)

```
Failing test: BudgetTracker > deducts expenses from income in the balance
```

**Symptom**: `getBalance()` returns `income + expenses` (e.g. 130 instead of 70).

**Find it**: `src/budget.ts` line 96, the `// BUG #2` comment.

**Fix**: change `+` to `-`:
```typescript
return incomeTotal - expenseTotal; // was: +
```

---

### BUG #3 — Strict over-budget check (`budget.ts`)

```
Failing test: BudgetTracker > returns true when spending equals the exact limit
```

**Symptom**: spending === limit returns `false` instead of `true`.

**Find it**: `src/budget.ts` line 108, the `// BUG #3` comment.

**Fix**: change `>` to `>=`:
```typescript
return spending >= cat.budgetLimit; // was: >
```

---

### BUG #4 — Wrong month filter (`reports.ts`)

```
Failing tests: monthlySummary > includes only transactions from the correct month
               monthlySummary > excludes transactions from other months
```

**Symptom**: `monthlySummary(2025, 1)` returns zero income and expenses.

**Why**: `t.year === month` compares year (2025) against month number (1) — always
`false` for any real year. All transactions are filtered out.

**Find it**: `src/reports.ts` line 43, the `// BUG #4` comment.

**Fix**:
```typescript
if (t.year === year && t.month === month) { // was: t.year === month
```

---

## Part 5 — Command Reference

### npm scripts

```bash
npm install            # install all devDependencies from package.json
npm test               # vitest run (one-shot, exits with 0/1)
npm run test:watch     # vitest (watch mode, re-runs on save)
npm run coverage       # vitest run --coverage → coverage/lcov.info
npm run build          # tsc --noEmit (type check only, no files emitted)
npm run lint           # eslint src/
npm run format         # prettier --write src/
npm run dev            # tsx src/index.ts (run demo without compiling first)
```

### Vitest directly

```bash
npx vitest run                              # all tests
npx vitest run validators                   # filter by filename
npx vitest run --reporter=verbose           # show each test name
npx vitest run --coverage                   # with coverage
npx vitest                                  # watch mode
```

### TypeScript directly

```bash
npx tsc --noEmit                            # type check
npx tsc --noEmit --watch                    # type check in watch mode
npx tsx src/index.ts                        # run without compiling
```

### Neovim keymaps summary

| Key | Action |
| --- | --- |
| `<leader>tn` | Neotest: run nearest test |
| `<leader>td` | Neotest: debug nearest test (pwa-node DAP) |
| `<leader>tt` | Neotest: run all tests in file |
| `<leader>ts` | Neotest: summary panel |
| `<leader>to` | Neotest: output panel |
| `<leader>tv` | Neotest: run via Overseer |
| `<leader>T` | Neotest Hydra (full test menu) |
| `<leader>Nc` | Node: generate coverage + reload inline display |
| `<leader>tct` | Toggle inline coverage display |
| `<leader>tcs` | Coverage summary |
| `]cu` / `[cu` | Jump between uncovered lines |
| `<leader>f` | Format with prettier |
| `<leader>L` | Lint with eslint_d |
| `\b` | Toggle DAP breakpoint |
| `\c` | DAP continue |
| `\n` | DAP step over |
| `\s` | DAP step into |
| `\f` | DAP step out |
| `\r` | DAP REPL |
| `\?` | DAP eval at cursor |
| `<leader>D` | DAP Hydra (extended debug sessions) |

### Comparison with other lab languages

| Topic | Node.js / TS | Python | Rust | Go | C++ |
| --- | --- | --- | --- | --- | --- |
| Run language | Node.js (runtime) | CPython | compiled binary | compiled binary | compiled binary |
| Type system | Optional (TS adds types to JS) | Optional (mypy) | Built-in, strict | Built-in | Built-in |
| Package manager | npm | uv / pip | cargo | go get | vcpkg |
| Manifest | package.json | pyproject.toml | Cargo.toml | go.mod | CMakeLists.txt |
| Lock file | package-lock.json | uv.lock | Cargo.lock | go.sum | vcpkg.lock |
| Test framework | Vitest | pytest | built-in (`#[test]`) | built-in (`testing.T`) | GTest |
| Test command | `npm test` | `uv run pytest` | `cargo test` | `go test ./...` | `ctest --preset` |
| Coverage tool | @vitest/coverage-v8 | pytest-cov | cargo-llvm-cov | gcov2lcov | llvm-cov (cmake) |
| Coverage output | coverage/lcov.info | lcov.info | coverage/lcov.info | coverage/lcov.info | coverage/lcov.info |
| LSP server | vtsls | pylsp/pyright | rust-analyzer | gopls | clangd |
| DAP adapter | pwa-node (via CDP) | debugpy | codelldb | Delve | codelldb |
| Formatter | prettier | ruff | rustfmt | gofumpt | clang-format |
| Linter | eslint | ruff | clippy | golangci-lint | clang-tidy |
| Error handling | throw / try-catch | raise / try-except | Result\<T,E\> | (value, error) | exceptions |
| Module system | ESM / CommonJS | import | mod + use | package | #include |
| deps in project | node_modules/ (local) | .venv/ (local) | ~/.cargo (global) | ~/go/pkg (global) | vcpkg/ (submodule) |
