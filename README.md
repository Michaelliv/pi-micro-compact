# pi-micro-compact

Reduces context usage by compacting tool output from previous turns while preserving the current turn's full output.

All tool results from turns before the current user message are replaced with:

```
[Compacted: <tool_name>. Full output in <session_file>]
```

This preserves:
- **Tool trajectory** — what tools were called, in what order, whether they errored
- **Prefix cache** — older messages stay stable, only the compaction marker changes once
- **Current turn** — full tool output for the active turn is untouched

## Install

```bash
pi install npm:pi-micro-compact
```

## How it works

On every LLM call, the `context` event fires. The extension finds the last user message and replaces all `toolResult` content before it with a compact marker. The model can refer to the session file if it needs the full output.

## License

MIT
