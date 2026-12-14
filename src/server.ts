import { createServer, type Socket } from "node:net";
import { createLineSplitter, HOST, PORT, WELCOME_PREFIX } from "./shared.js";

/** Connected users: id -> socket. */
const users = new Map<number, Socket>();
let lastId = 0;

/** Send one line to every connected user, optionally skipping one of them. */
function broadcast(text: string, exceptId?: number): void {
  for (const [id, socket] of users) {
    if (id === exceptId || !socket.writable) continue;
    socket.write(`${text}\n`);
  }
}

const server = createServer((socket) => {
  const id = ++lastId;
  socket.setEncoding("utf-8");

  console.log(`[+] user ${id} connected from ${socket.remoteAddress}:${socket.remotePort}`);

  // Tell the newcomer its id, then let everybody else know about it.
  socket.write(`${WELCOME_PREFIX}${id}\n`);
  broadcast(`* User ${id} joined the chat (online: ${users.size + 1})`);
  users.set(id, socket);

  // Every line a client sends is one chat message.
  // The sender already sees what it typed, so it gets nothing back.
  socket.on(
    "data",
    createLineSplitter((line) => {
      const message = line.trim();
      if (message === "") return;

      console.log(`[msg] user ${id}: ${message}`);
      broadcast(`User ${id}: ${message}`, id);
    }),
  );

  socket.on("close", () => {
    // delete() returns false if the user is already gone
    // (for example, after the server shutdown cleared the map).
    if (!users.delete(id)) return;

    console.log(`[-] user ${id} disconnected`);
    broadcast(`* User ${id} left the chat (online: ${users.size})`);
  });

  // Without an "error" listener a client that drops the connection
  // (ECONNRESET) would crash the whole server.
  socket.on("error", (error) => {
    console.error(`[!] user ${id}: ${error.message}`);
  });
});

server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Stop the other process or set CHAT_PORT.`);
  } else {
    console.error(`Server error: ${error.message}`);
  }
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`Chat server is listening on ${HOST}:${PORT}`);
  console.log("Press Ctrl+C to stop it.");
});

// Ctrl+C: warn everybody, close all connections, then stop listening.
process.once("SIGINT", () => {
  console.log("\nShutting down...");
  broadcast("* The server is shutting down. Bye!");

  for (const socket of users.values()) socket.end();
  users.clear();

  server.close(() => {
    console.log("Server stopped.");
  });

  // Don't wait forever for clients that don't hang up.
  setTimeout(() => process.exit(0), 2000).unref();
});
