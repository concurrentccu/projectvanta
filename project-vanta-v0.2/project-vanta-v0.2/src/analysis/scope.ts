import type { Binding, Scope, Token } from "../types.js";


export interface ScopeAnalysis {
  scopes: Scope[];
  replacements: Map<number, string>;
  bindings: Binding[];
  warnings: string[];
  errors: string[];
}

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed: string): () => number {
  let x = hashSeed(seed) || 0x9e3779b9;
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return x >>> 0; };
}
function makeName(next: () => number, used: Set<string>): string {
  const chars = "Il1O0";
  for (;;) {
    let n = next(), name = "_";
    for (let j = 0; j < 10; j++) { name += chars[n % chars.length]!; n = Math.floor(n / chars.length); }
    if (!used.has(name)) { used.add(name); return name; }
  }
}

function isTrivia(t: Token | undefined): boolean {
  return !t || t.kind === "whitespace" || t.kind === "comment";
}

export function analyzeScopes(tokens: Token[], seed: string): ScopeAnalysis {
  const scopes: Scope[] = [{ id: 0, parentId: null, startToken: 0, endToken: tokens.length, bindings: new Map() }];
  const stack: number[] = [0];
  const replacements = new Map<number, string>();
  const bindings: Binding[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];
  const used = new Set(tokens.filter(t => t.kind === "identifier").map(t => t.value));
  const next = rng(seed);
  let bindingId = 0;
  let pendingForDo = false;
  const blockStack: Array<"if" | "function" | "for" | "do" | "repeat"> = [];
  const ifBranchStates: boolean[] = [];

  const scope = () => scopes[stack[stack.length - 1]!]!;
  const addBinding = (name: string, tokenIndex: number) => {
    const current = scope();
    const generatedName = makeName(next, used);
    const binding: Binding = { id: bindingId++, originalName: name, generatedName, declarationToken: tokenIndex, scopeId: current.id };
    current.bindings.set(name, binding);
    bindings.push(binding);
    replacements.set(tokenIndex, generatedName);
  };
  const resolve = (name: string): Binding | undefined => {
    for (let p = stack.length - 1; p >= 0; p--) {
      const found = scopes[stack[p]!]!.bindings.get(name);
      if (found) return found;
    }
    return undefined;
  };
  const nextSig = (i: number): number => {
    for (let j = i + 1; j < tokens.length; j++) if (!isTrivia(tokens[j])) return j;
    return -1;
  };
  const prevSig = (i: number): number => {
    for (let j = i - 1; j >= 0; j--) if (!isTrivia(tokens[j])) return j;
    return -1;
  };
  const pushScope = (at: number) => {
    const id = scopes.length;
    scopes.push({ id, parentId: scope().id, startToken: at, endToken: tokens.length, bindings: new Map() });
    stack.push(id);
  };
  const popScope = (at: number) => {
    if (stack.length <= 1) { errors.push(`Unexpected block terminator at line ${tokens[at]!.line}.`); return; }
    scopes[stack.pop()!]!.endToken = at;
  };

  // Conservative unsupported-syntax detection: type declarations can change identifier roles.
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i]!.kind === "keyword" && tokens[i]!.value === "local") {
      const declared: string[] = [];
      let cursor = i + 1;
      while (cursor < tokens.length && isTrivia(tokens[cursor])) cursor++;
      if (tokens[cursor]?.value === "function") continue;
      while (cursor < tokens.length && tokens[cursor]!.kind === "identifier") {
        declared.push(tokens[cursor]!.value);
        cursor++;
        while (cursor < tokens.length && isTrivia(tokens[cursor])) cursor++;
        if (tokens[cursor]?.value !== ",") break;
        cursor++;
        while (cursor < tokens.length && isTrivia(tokens[cursor])) cursor++;
      }
      if (tokens[cursor]?.value === "=") {
        let depth = 0;
        for (let j = cursor + 1; j < tokens.length; j++) {
          const t = tokens[j]!;
          if (t.value === ";" && depth === 0) break;
          if (t.kind === "whitespace" && t.value.includes("\n") && depth === 0) break;
          if (t.value === "(" || t.value === "{" || t.value === "[") depth++;
          if (t.value === ")" || t.value === "}" || t.value === "]") depth = Math.max(0, depth - 1);
          if (t.kind === "identifier" && declared.includes(t.value)) {
            warnings.push("A local initializer references a variable declared in the same statement. Renaming is disabled to preserve Lua's declaration-scope semantics.");
            return { scopes, replacements: new Map(), bindings: [], warnings, errors };
          }
        }
      }
    }
    if (tokens[i]!.kind === "keyword" && tokens[i]!.value === "type") {
      warnings.push("Type declarations detected. Local renaming is disabled to avoid changing type-level identifiers.");
      return { scopes, replacements: new Map(), bindings: [], warnings, errors };
    }
    if (tokens[i]!.value === ":") {
      let next = i + 1;
      while (next < tokens.length && isTrivia(tokens[next])) next++;
      let after = next + 1;
      while (after < tokens.length && isTrivia(tokens[after])) after++;
      if (tokens[next]?.kind === "identifier" && tokens[after]?.value !== "(") {
        warnings.push("Type annotations detected. Local renaming is disabled to avoid changing type-level identifiers.");
        return { scopes, replacements: new Map(), bindings: [], warnings, errors };
      }
    }
  }

  let tableDepth = 0;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    if (token.value === "{") tableDepth++;
    if (token.value === "}") tableDepth = Math.max(0, tableDepth - 1);
    if (token.kind === "keyword" && token.value === "end") {
      const block = blockStack.pop();
      if (!block) errors.push(`Unexpected 'end' at line ${token.line}.`);
      else if (block === "if") {
        const branchOpen = ifBranchStates.pop() ?? false;
        if (branchOpen) popScope(i);
      } else popScope(i);
      continue;
    }
    if (token.kind === "keyword" && token.value === "until") {
      const block = blockStack.pop();
      if (block !== "repeat") errors.push(`Unexpected 'until' at line ${token.line}.`);
      else popScope(i);
      continue;
    }

    if (token.kind === "keyword" && token.value === "local") {
      let cursor = nextSig(i);
      if (cursor < 0) continue;
      if (tokens[cursor]!.value === "function") {
        const nameIndex = nextSig(cursor);
        if (nameIndex >= 0 && tokens[nameIndex]!.kind === "identifier") addBinding(tokens[nameIndex]!.value, nameIndex);
        continue;
      }
      const declarationIndices: number[] = [];
      while (cursor >= 0 && tokens[cursor]!.kind === "identifier") {
        declarationIndices.push(cursor);
        const separator = nextSig(cursor);
        if (separator >= 0 && tokens[separator]!.value === ",") cursor = nextSig(separator);
        else break;
      }
      if (declarationIndices.length === 0) continue;
      for (const declarationIndex of declarationIndices) addBinding(tokens[declarationIndex]!.value, declarationIndex);
      continue;
    }

    if (token.kind === "keyword" && token.value === "function") {
      // Parameters are bindings in the function's lexical scope.
      pushScope(i);
      blockStack.push("function");
      let openParen = -1;
      for (let j = i + 1; j < tokens.length; j++) {
        if (tokens[j]!.kind === "symbol" && tokens[j]!.value === "(") { openParen = j; break; }
        if (tokens[j]!.kind === "keyword" && ["end", "then", "do"].includes(tokens[j]!.value)) break;
      }
      if (openParen >= 0) {
        let depth = 1;
        let expectParameter = true;
        for (let j = openParen + 1; j < tokens.length && depth > 0; j++) {
          const t = tokens[j]!;
          if (t.value === "(") depth++;
          else if (t.value === ")") depth--;
          else if (depth === 1 && t.value === ",") expectParameter = true;
          else if (depth === 1 && t.kind === "identifier" && expectParameter) {
            addBinding(t.value, j);
            expectParameter = false;
          } else if (depth === 1 && t.value === "...") expectParameter = false;
        }
      }
      continue;
    }

    if (token.kind === "keyword" && token.value === "for") {
      pushScope(i);
      blockStack.push("for");
      pendingForDo = true;
      let cursor = nextSig(i);
      while (cursor >= 0 && tokens[cursor]!.kind === "identifier") {
        addBinding(tokens[cursor]!.value, cursor);
        const separator = nextSig(cursor);
        if (separator >= 0 && tokens[separator]!.value === ",") cursor = nextSig(separator);
        else break;
      }
      continue;
    }

    if (token.kind === "keyword" && token.value === "if") {
      blockStack.push("if");
      ifBranchStates.push(false);
      continue;
    }

    if (token.kind === "keyword" && token.value === "elseif") {
      const top = ifBranchStates.length - 1;
      if (top >= 0 && ifBranchStates[top]) popScope(i);
      if (top >= 0) ifBranchStates[top] = false;
      continue;
    }

    if (token.kind === "keyword" && token.value === "else") {
      const top = ifBranchStates.length - 1;
      if (top >= 0 && ifBranchStates[top]) popScope(i);
      pushScope(i);
      if (top >= 0) ifBranchStates[top] = true;
      continue;
    }

    if (token.kind === "keyword" && token.value === "then") {
      pushScope(i);
      const top = ifBranchStates.length - 1;
      if (top >= 0) ifBranchStates[top] = true;
      continue;
    }

    if (token.kind === "keyword" && token.value === "do") {
      if (pendingForDo) pendingForDo = false;
      else { pushScope(i); blockStack.push("do"); }
      continue;
    }

    if (token.kind === "keyword" && token.value === "repeat") {
      pushScope(i);
      blockStack.push("repeat");
      continue;
    }

    if (token.kind === "identifier") {
      const beforeIndex = prevSig(i), afterIndex = nextSig(i);
      const before = beforeIndex >= 0 ? tokens[beforeIndex]!.value : "";
      const after = afterIndex >= 0 ? tokens[afterIndex]!.value : "";
      const isMember = before === "." || before === ":";
      const isLabelOrKey = (tableDepth > 0 && after === "=") || before === "::";
      const isDeclaration = before === "local" || before === "function" || before === "for";
      if (!isMember && !isLabelOrKey && !isDeclaration) {
        const found = resolve(token.value);
        if (found) replacements.set(i, found.generatedName);
      }
    }
  }

  if (stack.length !== 1 || blockStack.length !== 0) warnings.push("Unclosed or unsupported block structure detected; validate output with the Luau compiler.");
  return { scopes, replacements, bindings, warnings, errors };
}