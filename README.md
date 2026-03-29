# pi-micro-compact

Reduces context usage by compacting tool output from previous turns while preserving the current turn's full output.

All eligible tool results from turns before the current user message are replaced with:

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

## What gets compacted

By default, only **read-only** tool output is compacted:

| Tool | Compacted |
|------|-----------|
| `read` | ✓ Always |
| `web_search` | ✓ Always |
| `bash` | ✓ Only read-only commands (see below) |
| `write` | ✗ Never |
| `edit` | ✗ Never |

### Bash commands

By default, these bash command prefixes are compacted:

`cat`, `ls`, `find`, `grep`, `rg`, `head`, `tail`, `wc`, `file`, `stat`, `du`, `df`, `tree`, `echo`, `which`, `type`, `realpath`, `readlink`, `pwd`, `env`, `printenv`

Mutating commands (`git commit`, `npm install`, `rm`, etc.) are **not** compacted by default.

## Configuration

Create `.pi/micro-compact.json` (project) or `~/.pi/agent/micro-compact.json` (global):

```json
{
  "tools": ["read", "web_search"],
  "bashPatterns": ["cat ", "ls ", "grep ", "find "],
  "bashExclude": ["cat /important/file"],
  "bashCompactAll": false
}
```

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `tools` | `string[]` | `["read", "web_search"]` | Tool names to always compact |
| `bashPatterns` | `string[]` | *(see above)* | Bash command prefixes to compact |
| `bashExclude` | `string[]` | `[]` | Bash command prefixes to never compact |
| `bashCompactAll` | `boolean` | `false` | Compact all bash output (overrides `bashPatterns`) |

## License

MIT
