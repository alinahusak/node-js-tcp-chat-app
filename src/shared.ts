/**
 * Settings and helpers used by both the server and the client.
 */

export const HOST = process.env.CHAT_HOST ?? "127.0.0.1";
export const PORT = Number(process.env.CHAT_PORT ?? 4020);

/**
 * Prefix of the first line the server sends to a new client.
 * Example: "welcome:3" means "your id is 3".
 */
export const WELCOME_PREFIX = "welcome:";

/**
 * TCP is a stream, not a sequence of messages: one "data" event may hold
 * half a message or several messages at once. Every message in this app
 * ends with "\n", so we collect chunks and hand out complete lines only.
 */
export function createLineSplitter(onLine: (line: string) => void) {
  let pending = "";

  return (chunk: string): void => {
    pending += chunk;

    const lines = pending.split("\n");
    // The last element is an unfinished line (or "" if the chunk ended with "\n").
    pending = lines.pop() ?? "";

    for (const line of lines) {
      onLine(line.replace(/\r$/, ""));
    }
  };
}
