import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

let server: Server;
let base: string;

beforeEach(async () => {
  server = createApp();
  await new Promise<void>((resolve) => server.listen(0, resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe("HTTP API", () => {
  it("GET /health reports ok", async () => {
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: "ok" });
  });

  it("creates and lists todos", async () => {
    const created = await fetch(`${base}/todos`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "write pipeline" }),
    });
    expect(created.status).toBe(201);

    const list = await (await fetch(`${base}/todos`)).json();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ title: "write pipeline", done: false });
  });

  it("returns 400 for an empty title", async () => {
    const res = await fetch(`${base}/todos`, { method: "POST", body: JSON.stringify({ title: "" }) });
    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid JSON", async () => {
    const res = await fetch(`${base}/todos`, { method: "POST", body: "{not json" });
    expect(res.status).toBe(400);
  });

  it("toggles a todo with PATCH", async () => {
    await fetch(`${base}/todos`, { method: "POST", body: JSON.stringify({ title: "ship it" }) });
    const res = await fetch(`${base}/todos/1`, { method: "PATCH" });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: 1, done: true });
  });

  it("returns 404 for unknown routes and ids", async () => {
    expect((await fetch(`${base}/nope`)).status).toBe(404);
    expect((await fetch(`${base}/todos/42`)).status).toBe(404);
  });
});
