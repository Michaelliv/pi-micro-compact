import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { readFileSync } from "node:fs";
import { join } from "node:path";

interface MicroCompactConfig {
  /** Tool names to compact (default: ["read", "web_search"]) */
  tools: string[];
  /** Bash command prefixes/patterns to compact (default: ["cat ", "ls ", "find ", "grep ", "rg ", "head ", "tail ", "wc ", "file ", "stat ", "du ", "df ", "tree "]) */
  bashPatterns: string[];
  /** Bash command prefixes/patterns to never compact */
  bashExclude: string[];
  /** Compact all bash commands (overrides bashPatterns) */
  bashCompactAll: boolean;
}

const DEFAULT_CONFIG: MicroCompactConfig = {
  tools: ["read", "web_search"],
  bashPatterns: [
    "cat ",
    "ls ",
    "ls\n",
    "find ",
    "grep ",
    "rg ",
    "head ",
    "tail ",
    "wc ",
    "file ",
    "stat ",
    "du ",
    "df ",
    "tree ",
    "echo ",
    "which ",
    "type ",
    "realpath ",
    "readlink ",
    "pwd",
    "env",
    "printenv",
  ],
  bashExclude: [],
  bashCompactAll: false,
};

function loadConfig(cwd: string): MicroCompactConfig {
  // Look for .pi/micro-compact.json in project, then global
  const paths = [
    join(cwd, ".pi", "micro-compact.json"),
    join(process.env.HOME ?? "~", ".pi", "agent", "micro-compact.json"),
  ];

  for (const p of paths) {
    try {
      const raw = readFileSync(p, "utf8");
      const userConfig = JSON.parse(raw);
      return { ...DEFAULT_CONFIG, ...userConfig };
    } catch {
      // Not found, try next
    }
  }

  return DEFAULT_CONFIG;
}

function shouldCompactBash(command: string, config: MicroCompactConfig): boolean {
  const trimmed = command.trim();

  // Check exclusions first
  for (const pattern of config.bashExclude) {
    if (trimmed.startsWith(pattern)) return false;
  }

  if (config.bashCompactAll) return true;

  // Check if command matches any pattern
  for (const pattern of config.bashPatterns) {
    if (trimmed.startsWith(pattern) || trimmed === pattern.trim()) return true;
  }

  // Multi-line: check first line
  const firstLine = trimmed.split("\n")[0].trim();
  for (const pattern of config.bashPatterns) {
    if (firstLine.startsWith(pattern) || firstLine === pattern.trim()) return true;
  }

  return false;
}

function shouldCompact(msg: any, config: MicroCompactConfig): boolean {
  const toolName = msg.toolName ?? "";

  // Bash: check command against patterns
  if (toolName === "bash") {
    const command = msg.details?.command ?? "";
    return shouldCompactBash(command, config);
  }

  // Other tools: check if in the tools list
  return config.tools.includes(toolName);
}

export default function (pi: ExtensionAPI) {
  pi.on("context", async (event, ctx) => {
    const messages = event.messages;
    if (messages.length === 0) return;

    const config = loadConfig(ctx.cwd);

    // Find the index of the last user message — everything before it is n-1
    let lastUserIdx = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        lastUserIdx = i;
        break;
      }
    }

    if (lastUserIdx <= 0) return;

    const sessionFile = ctx.sessionManager.getSessionFile() ?? "session file";

    for (let i = 0; i < lastUserIdx; i++) {
      const msg = messages[i];
      if (msg.role === "toolResult" && shouldCompact(msg, config)) {
        const toolName = msg.toolName ?? "unknown";
        const wasError = msg.isError ? " (error)" : "";
        msg.content = [
          {
            type: "text",
            text: `[Compacted: ${toolName}${wasError}. Full output in ${sessionFile}]`,
          },
        ];
      }
    }

    return { messages };
  });
}
