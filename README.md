# node-js-tcp-chat-app

A tiny group chat that runs in the terminal. One process is the server, every other
terminal window is a chat participant. Everything is built on two built-in Node.js
modules, `node:net` (raw TCP sockets) and `node:readline` (interactive console input),
written in TypeScript and without any runtime dependencies.

```
┌──────────────┐   "hi all\n"    ┌──────────────┐   "User 1: hi all\n"   ┌──────────────┐
│  client #1   │ ──────────────► │    server    │ ─────────────────────► │  client #2   │
│  (readline)  │ ◄────────────── │  (net, :4020)│ ◄───────────────────── │  (readline)  │
└──────────────┘  "* User 2 ..." └──────────────┘                        └──────────────┘
```

## What it can do

- Any number of clients can join; each one gets a sequential id (`#1`, `#2`, ...).
- A message from one user is delivered to everybody else.
- Join and leave events are announced together with the number of users online.
- Incoming messages don't mess up the line you are currently typing.
- Readable errors: "port already in use" on the server, "is the server running?" on the client.
- Clean shutdown: `Ctrl+C` on the server warns and disconnects every client;
  `/quit` or `Ctrl+C` on a client leaves the chat.

## Requirements

- Node.js 20 or newer
- npm

## Getting started

```bash
npm install

# terminal 1
npm run server

# terminal 2, 3, ...
npm run client
```

Host and port default to `127.0.0.1:4020` and can be changed with environment variables
(set them for both the server and the clients):

```powershell
$env:CHAT_PORT = "5000"; npm run server
```

## npm scripts

| Script                 | Description                                        |
| ---------------------- | -------------------------------------------------- |
| `npm run server`       | Start the server from TypeScript sources (via tsx) |
| `npm run client`       | Start a client from TypeScript sources (via tsx)   |
| `npm run typecheck`    | Type-check the project without emitting files      |
| `npm run build`        | Compile `src/` to JavaScript in `dist/`            |
| `npm run start:server` | Run the compiled server (`dist/server.js`)         |
| `npm run start:client` | Run the compiled client (`dist/client.js`)         |

## Project layout

```
src/
├── shared.ts   host/port settings and the line splitter used by both sides
├── server.ts   accepts connections, keeps the user list, broadcasts messages
└── client.ts   connects to the server, reads input with readline, prints the chat
```

## Protocol

TCP delivers a stream of bytes, not separate messages: a single `data` event can hold
half a message or several of them. That's why every message is one UTF-8 line ending
with `\n`, and both sides use `createLineSplitter` to cut the stream back into lines.

| Direction       | Line                      | Meaning                          |
| --------------- | ------------------------- | -------------------------------- |
| server → client | `welcome:<id>`            | first line: the client's own id  |
| server → client | `User <id>: <text>`       | a chat message from another user |
| server → client | `* User <id> joined ...`  | someone joined or left           |
| client → server | `<text>`                  | a chat message                   |

The client never sends its id: the server already knows which socket the data came from.
