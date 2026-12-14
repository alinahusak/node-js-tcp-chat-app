import { createConnection } from "node:net";
import { clearLine, createInterface, cursorTo } from "node:readline";
import { createLineSplitter, HOST, PORT, WELCOME_PREFIX } from "./shared.js";

let myId: string | undefined;
let inputClosed = false;

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
});

/**
 * Print an incoming line without breaking what the user is typing:
 * wipe the prompt line, print the text, then redraw the prompt
 * together with the unfinished input.
 */
function show(text: string): void {
  clearLine(process.stdout, 0);
  cursorTo(process.stdout, 0);
  console.log(text);

  // A closed readline interface must not be used again.
  if (myId !== undefined && !inputClosed) rl.prompt(true);
}

const socket = createConnection({ host: HOST, port: PORT }, () => {
  show(`Connected to ${HOST}:${PORT}`);
});
socket.setEncoding("utf-8");

socket.on(
  "data",
  createLineSplitter((line) => {
    // The very first line from the server tells us who we are.
    if (myId === undefined && line.startsWith(WELCOME_PREFIX)) {
      myId = line.slice(WELCOME_PREFIX.length);
      rl.setPrompt(`you (#${myId}) > `);
      show(`You joined the chat as user ${myId}. Type a message and press Enter.`);
      return;
    }

    show(line);
  }),
);

rl.on("line", (input) => {
  const message = input.trim();

  if (message !== "" && myId !== undefined) {
    socket.write(`${message}\n`);
  }

  rl.prompt();
});

// Closing the terminal input (Ctrl+C / Ctrl+D) ends the connection,
// and a closed connection ends the program.
rl.on("SIGINT", () => rl.close());
rl.on("close", () => {
  inputClosed = true;
  socket.end();
});
socket.on("close", () => {
  show("Disconnected from the server.");
  rl.close();
});
