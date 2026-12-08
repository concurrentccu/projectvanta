import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { obfuscate } from "./engine.js";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main(): Promise<void> {
  const input = arg("--input"), output = arg("--output"), seed = arg("--seed"), reportPath = arg("--report");
  const renameLocals = !process.argv.includes("--no-rename-locals");
  if (!input || !output) {
    process.stderr.write("Usage: npm run vanta -- --input <file.lua> --output <file.lua> [--seed <text>] [--report <report.json>] [--no-rename-locals]\n");
    process.exitCode = 2; return;
  }
  const source = await readFile(input, "utf8");
  const result = obfuscate(source, { ...(seed ? { seed } : {}), renameLocals });
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, result.code, "utf8");
  if (reportPath) {
    await mkdir(dirname(reportPath), { recursive: true });
    await writeFile(reportPath, JSON.stringify({
      stats: result.stats, renamed: result.renamed, warnings: result.warnings, errors: result.errors
    }, null, 2), "utf8");
  }
  process.stdout.write(`Vanta finished: ${result.stats.renamedBindings} bindings renamed; ${result.stats.tokens} tokens processed.\n`);
  for (const warning of result.warnings) process.stdout.write(`Warning: ${warning}\n`);
  for (const error of result.errors) process.stderr.write(`Error: ${error}\n`);
}
main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
  process.exitCode = 1;
});