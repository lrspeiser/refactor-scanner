# Refactor Scanner

A fast, focused tool to find duplicate code, dead code, and refactoring opportunities in your codebase.

## What It Does

1. **Scans your code** - Extracts all functions, imports, and exports (no LLM needed)
2. **Finds exact duplicates** - Functions with identical code in different files
3. **Finds dead code** - Exports that are never imported, functions never called
4. **Finds similar names** - Functions that might be doing the same thing
5. **Generates a cheat sheet** - A markdown file that gives LLMs a complete picture
6. **Optional: Claude analysis** - Deep analysis of similar-but-not-identical code

## Usage

```bash
# Basic scan (no LLM)
npm run scan /path/to/your/project

# With Claude analysis
npm run scan /path/to/your/project --llm
```

## Output

Creates `.refactor/` directory with:

- `cheat-sheet.md` - Overview of your codebase structure and issues
- `refactor-plan.md` - Actionable refactoring recommendations

## Quick Start

```bash
cd refactor-scanner
npm install
npm run build
npm run scan ../your-project
```

## Example Output

```
═══════════════════════════════════════════════════════════
  REFACTOR SCANNER
═══════════════════════════════════════════════════════════
Target: /Users/you/your-project

📁 Scanning files...
   Found 45 files, 89 functions, 3200 lines
   Scan time: 42ms

🔍 Finding duplicates...
   Exact duplicates: 3 groups
   Similar names: 8 groups
   Potential savings: 120 lines

💀 Finding dead code...
   Unused exports: 5
   Unreachable functions: 2
   Dead lines: 87

═══════════════════════════════════════════════════════════
  SUMMARY
═══════════════════════════════════════════════════════════
POTENTIAL REDUCTION:  207 lines (6.5%)
```

## Supported Languages

- TypeScript (.ts, .tsx)
- JavaScript (.js, .jsx)
- Python (.py) - basic support
- Go (.go) - basic support

## LLM Setup

See [README-ANTHROPIC.md](./README-ANTHROPIC.md) for Claude API key setup.

## How It Scales

- **Small projects** (< 50 files): Full scan in < 1 second, no LLM needed
- **Medium projects** (50-500 files): Full scan in < 5 seconds
- **Large projects** (500+ files): Scan still fast, LLM analysis focuses on top issues

The cheat sheet is designed to give any LLM the context it needs to help with refactoring, without sending all your code.
