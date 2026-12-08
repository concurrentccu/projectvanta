import { readFile, writeFile } from "node:fs/promises";
import { obfuscate } from "./engine.js";

function argument(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main(): Promise<void> {
  const input = argument("--input");
  const output = argument("--output");
  const seed = argument("--seed");
  const renameLocals = !process.argv.includes("--no-rename-locals");

  if (!input || !output) {
    process.stderr.write("Usage: npm run vanta -- --input <file.lua> --output <file.lua> [--seed <text>] [--no-rename-locals]\n");
    process.exitCode = 2;
    return;
  }

  const source = await readFile(input, "utf8");
  const result = obfuscate(source, { ...(seed ? { seed } : {}), renameLocals });
  await writeFile(output, result.code, "utf8");

  process.stdout.write(`Vanta completed. Renamed ${Object.keys(result.renamed).length} local binding(s).\n`);
  for (const warning of result.warnings) process.stdout.write(`Warning: ${warning}\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});