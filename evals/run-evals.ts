import Anthropic from "@anthropic-ai/sdk";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { judgeSummary } from "./judge.js";
import { MODEL } from "./llm.js";
import { triage, type Triage } from "./triage.js";

interface Case {
  id: string;
  title: string;
  diff: string;
  expect: { risk: Triage["risk"][]; labels: string[]; mustMention: string[] };
}

interface Result {
  id: string;
  trial: number;
  pass: boolean;
  checks: { risk: boolean; labels: boolean; judge: boolean };
  got?: Triage;
  judgeScore?: number;
  error?: string;
}

const THRESHOLD = Number(process.env.EVAL_THRESHOLD ?? 0.8);
const TRIALS = Number(process.env.EVAL_TRIALS ?? 1);
const JUDGE_MIN = 4;

const cases: Case[] = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8"));
const only = process.argv[2];
const selected = only ? cases.filter((c) => c.id === only) : cases;

const client = new Anthropic();

async function runCase(c: Case, trial: number): Promise<Result> {
  try {
    const got = await triage(client, c);
    const risk = c.expect.risk.includes(got.risk);
    const labels = c.expect.labels.every((l) => (got.labels as string[]).includes(l));
    const judgement = await judgeSummary(client, { ...c, summary: got.summary, mustMention: c.expect.mustMention });
    const judge = judgement.score >= JUDGE_MIN;
    return { id: c.id, trial, pass: risk && labels && judge, checks: { risk, labels, judge }, got, judgeScore: judgement.score };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    return { id: c.id, trial, pass: false, checks: { risk: false, labels: false, judge: false }, error };
  }
}

const jobs = selected.flatMap((c) => Array.from({ length: TRIALS }, (_, t) => runCase(c, t + 1)));
const results = await Promise.all(jobs);

const mark = (ok: boolean) => (ok ? "pass" : "FAIL");
const rows = results.map((r) =>
  [r.id, r.trial, mark(r.checks.risk), mark(r.checks.labels), r.judgeScore ?? "-", r.got?.risk ?? "-", r.error ?? ""].join(" | "),
);
const passed = results.filter((r) => r.pass).length;
const rate = results.length ? passed / results.length : 0;

console.log(`model: ${MODEL}   cases: ${selected.length}   trials: ${TRIALS}`);
console.log("case | trial | risk | labels | judge | got | error");
for (const row of rows) console.log(row);
console.log(`\npass rate ${(rate * 100).toFixed(0)}% (${passed}/${results.length}), threshold ${(THRESHOLD * 100).toFixed(0)}%`);

writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify({ model: MODEL, rate, results }, null, 2));

// In GitHub Actions, also write a table to the job summary page.
if (process.env.GITHUB_STEP_SUMMARY) {
  const md = [
    `### Triage evals: ${(rate * 100).toFixed(0)}% (${passed}/${results.length})`,
    "",
    "| case | trial | risk | labels | judge | got | error |",
    "|---|---|---|---|---|---|---|",
    ...rows.map((r) => `| ${r} |`),
    "",
  ].join("\n");
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
}

if (rate < THRESHOLD) {
  console.error("Eval pass rate is below the threshold. Failing the build.");
  process.exit(1);
}
