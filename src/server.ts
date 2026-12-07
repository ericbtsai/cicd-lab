import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 3000);
const server = createApp();

server.listen(port, () => {
  console.log(`todo api listening on http://localhost:${port}`);
});

// Let the platform stop us cleanly during a deploy.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
