import { tokenize } from "./lexer/tokenize.js";
import { analyzeScopes } from "./analysis/scope.js";
import type { VantaOptions, VantaResult } from "./types.js";

export function obfuscate(source: string, options: VantaOptions = {}): VantaResult {
  if (!source.trim()) throw new Error("Input source is empty.");
  const tokens = tokenize(source);
  const warnings: string[] = [];
  const errors: string[] = [];
  let code = source;
  let renamed: Record<string, string> = {};

  if (options.renameLocals !== false) {
    const analysis = analyzeScopes(tokens, options.seed ?? "vanta-default-seed");
    warnings.push(...analysis.warnings);
    errors.push(...analysis.errors);
    if (analysis.errors.length === 0) {
      const chunks: string[] = [];
      for (let i = 0; i < tokens.length; i++) chunks.push(analysis.replacements.get(i) ?? tokens[i]!.value);
      code = chunks.join("");
      for (const binding of analysis.bindings) renamed[`${binding.originalName}#${binding.id}`] = binding.generatedName;
    } else {
      code = source;
      renamed = {};
    }
  }

  return {
    code, renamed, warnings, errors,
    stats: {
      tokens: tokens.length,
      renamedBindings: Object.keys(renamed).length,
      inputBytes: Buffer.byteLength(source),
      outputBytes: Buffer.byteLength(code)
    }
  };
}