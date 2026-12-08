import type { Token } from "../types.js";

interface Scope {
  parent: Scope | null;
  names: Map<string, string>;
}

const BLOCK_OPENERS = new Set(["then", "do", "function", "repeat"]);
const BLOCK_CLOSERS = new Set(["end", "until"]);

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function makeGenerator(seed: string): () => number {
  let state = hashSeed(seed) || 0x6d2b79f5;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state >>> 0;
  };
}

function generatedName(next: () => number, used: Set<string>): string {
  const alphabet = "Il1O0";
  for (;;) {
    let value = next();
    let name = "_";
    for (let i = 0; i < 9; i++) {
      name += alphabet[value % alphabet.length];
      value = Math.floor(value / alphabet.length);
    }
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
}

function previousSignificant(tokens: Token[], index: number): Token | undefined {
  for (let i = index - 1; i >= 0; i--) {
    if (tokens[i]!.kind !== "whitespace" && tokens[i]!.kind !== "comment") return tokens[i];
  }
  return undefined;
}

function nextSignificant(tokens: Token[], index: number): Token | undefined {
  for (let i = index + 1; i < tokens.length; i++) {
    if (tokens[i]!.kind !== "whitespace" && tokens[i]!.kind !== "comment") return tokens[i];
  }
  return undefined;
}

function isDeclarationPosition(tokens: Token[], index: number): boolean {
  const previous = previousSignificant(tokens, index);
  return previous?.value === "local";
}

export function renameLocals(tokens: Token[], seed: string): { output: string; renamed: Record<string, string>; warnings: string[] } {
  const root: Scope = { parent: null, names: new Map() };
  let scope = root;
  const scopes: Scope[] = [root];
  const bindings = new Map<number, string>();
  const used = new Set(tokens.filter(t => t.kind === "identifier").map(t => t.value));
  const next = makeGenerator(seed);
  const renamed: Record<string, string> = {};
  const warnings: string[] = [];

  const resolve = (name: string): string | undefined => {
    let current: Scope | null = scope;
    while (current) {
      const found = current.names.get(name);
      if (found) return found;
      current = current.parent;
    }
    return undefined;
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    if (token.kind === "keyword" && BLOCK_CLOSERS.has(token.value)) {
      if (scope.parent) scope = scope.parent;
      continue;
    }

    if (token.kind === "keyword" && token.value === "local") {
      const candidate = nextSignificant(tokens, i);
      if (candidate?.kind === "keyword" && candidate.value === "function") {
        const nameIndex = tokens.indexOf(candidate) + 1;
        const nameToken = nextSignificant(tokens, nameIndex);
        if (nameToken?.kind === "identifier") {
          const generated = generatedName(next, used);
          scope.names.set(nameToken.value, generated);
          renamed[nameToken.value] = generated;
          bindings.set(tokens.indexOf(nameToken), generated);
        }
        continue;
      }

      let cursor = i + 1;
      while (cursor < tokens.length) {
        const current = tokens[cursor]!;
        if (current.kind === "whitespace" || current.kind === "comment") { cursor++; continue; }
        if (current.kind !== "identifier") break;
        const before = previousSignificant(tokens, cursor);
        if (before?.value === ".") break;
        const generated = generatedName(next, used);
        scope.names.set(current.value, generated);
        renamed[current.value] = generated;
        bindings.set(cursor, generated);
        cursor++;
        const separator = nextSignificant(tokens, cursor - 1);
        if (separator?.value !== ",") break;
        cursor = tokens.indexOf(separator) + 1;
      }
      continue;
    }

    if (token.kind === "keyword" && BLOCK_OPENERS.has(token.value)) {
      const child: Scope = { parent: scope, names: new Map() };
      scope = child;
      scopes.push(child);
      continue;
    }

    if (token.kind === "identifier") {
      const previous = previousSignificant(tokens, i);
      const following = nextSignificant(tokens, i);
      const propertyName = previous?.value === "." || previous?.value === ":" || following?.value === "=" && previous?.value === "{";
      if (!propertyName && !isDeclarationPosition(tokens, i)) {
        const replacement = resolve(token.value);
        if (replacement) bindings.set(i, replacement);
      }
    }
  }

  if (scopes.length > 1) {
    warnings.push("Scope tracking is conservative; complex Luau declarations and type syntax should be tested before production use.");
  }

  let output = "";
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    output += bindings.get(i) ?? token.value;
  }
  return { output, renamed, warnings };
}