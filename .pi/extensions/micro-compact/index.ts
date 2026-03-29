import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";

export default function (pi: ExtensionAPI) {
  pi.on("context", async (event, ctx) => {
    const messages = event.messages;
    if (messages.length === 0) return;

    // Find the index of the last user message — everything before it is n-1
    let lastUserIdx = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        lastUserIdx = i;
        break;
      }
    }

    // Nothing to compact if there's no user message or it's the first message
    if (lastUserIdx <= 0) return;

    const sessionFile = ctx.sessionManager.getSessionFile() ?? "session file";

    // Compact all toolResult messages before the last user message
    for (let i = 0; i < lastUserIdx; i++) {
      const msg = messages[i];
      if (msg.role === "toolResult") {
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
