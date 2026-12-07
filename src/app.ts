import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { TodoStore, ValidationError } from "./todos.js";

const MAX_BODY_BYTES = 64 * 1024;

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) throw new ValidationError("body too large");
    chunks.push(chunk as Buffer);
  }
  if (size === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ValidationError("body must be valid JSON");
  }
}

async function route(req: IncomingMessage, res: ServerResponse, store: TodoStore): Promise<void> {
  const url = new URL(req.url ?? "/", "http://localhost");
  const method = req.method ?? "GET";

  if (method === "GET" && url.pathname === "/health") {
    return send(res, 200, { status: "ok", version: process.env.APP_VERSION ?? "dev" });
  }

  if (url.pathname === "/todos") {
    if (method === "GET") return send(res, 200, store.list());
    if (method === "POST") {
      const body = (await readJson(req)) as { title?: unknown };
      return send(res, 201, store.add(body.title));
    }
    return send(res, 405, { error: "method not allowed" });
  }

  const match = /^\/todos\/(\d+)$/.exec(url.pathname);
  if (match) {
    const id = Number(match[1]);
    if (method === "GET") {
      const todo = store.get(id);
      return todo ? send(res, 200, todo) : send(res, 404, { error: "not found" });
    }
    if (method === "PATCH") {
      const todo = store.toggle(id);
      return todo ? send(res, 200, todo) : send(res, 404, { error: "not found" });
    }
    return send(res, 405, { error: "method not allowed" });
  }

  send(res, 404, { error: "not found" });
}

export function createApp(store: TodoStore = new TodoStore()): Server {
  return createServer((req, res) => {
    route(req, res, store).catch((err: unknown) => {
      if (err instanceof ValidationError) return send(res, 400, { error: err.message });
      console.error(err);
      send(res, 500, { error: "internal error" });
    });
  });
}
