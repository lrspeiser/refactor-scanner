# Anthropic API Key Setup

The `--llm` flag uses Claude to analyze similar-but-not-identical code patterns.

## Setup

1. Get an API key from [console.anthropic.com](https://console.anthropic.com/)

2. Set the environment variable:

```bash
# Add to ~/.zshrc or ~/.bashrc
export ANTHROPIC_API_KEY="sk-ant-api03-your-key-here"
```

3. Reload your shell:
```bash
source ~/.zshrc
```

## Usage

```bash
# Run with LLM analysis
npm run scan /path/to/project --llm
```

## Without LLM

The scanner works great without an API key - it will still:
- Find exact duplicate functions
- Find unused exports and dead code
- Generate the cheat sheet

The `--llm` flag adds:
- Analysis of similar-but-not-identical code
- Prioritized refactoring recommendations
- Test coverage suggestions

## Cost

A typical scan costs ~$0.01-0.05 depending on codebase size. The scanner sends only the cheat sheet summary (not all your code) to minimize token usage.
