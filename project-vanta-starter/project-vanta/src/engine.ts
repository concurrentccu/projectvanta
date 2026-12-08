import { tokenize } from "./lexer/tokenize.js";
import { renameLocals } from "./transform/rename-locals.js";
import type { VantaOptions, VantaResult } from "./types.js";

export function obfuscate(source: string, options: VantaOptions = {}): VantaResult {
  if (!source.trim()) throw new Error("Input source is empty.");

  const tokens = tokenize(source);
  const warnings: string[] = [];
  let code = source;
  let renamed: Record<string, string> = {};

  if (options.renameLocals !== false) {
    const result = renameLocals(tokens, options.seed ?? "vanta-default-seed");
    code = result.output;
    renamed = result.renamed;
    warnings.push(...result.warnings);
  }

  return { code, renamed, warnings };
}