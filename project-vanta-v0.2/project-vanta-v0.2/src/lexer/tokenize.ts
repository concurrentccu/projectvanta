import type { Token } from "../types.js";

const KEYWORDS = new Set([
  "and", "break", "continue", "do", "else", "elseif", "end", "export",
  "false", "for", "function", "if", "in", "local", "nil", "not", "or",
  "repeat", "return", "then", "true", "type", "typeof", "until", "while"
]);

const OPERATORS = [
  "...", "..=", "//=", "<<=", ">>=", "==", "~=", "<=", ">=", "::",
  "//", "..", "+=", "-=", "*=", "/=", "%=", "^=", "<<", ">>",
  "->", "=", "+", "-", "*", "/", "%", "^", "#", "<", ">", "&",
  "|", "~", "(", ")", "{", "}", "[", "]", ";", ":", ",", "."
].sort((a, b) => b.length - a.length);

function isAlpha(c: string): boolean { return /[A-Za-z_]/.test(c); }
function isDigit(c: string): boolean { return /[0-9]/.test(c); }
function isAlphaNumeric(c: string): boolean { return /[A-Za-z0-9_]/.test(c); }

function longBracketOpen(source: string, index: number): { equals: number; length: number } | null {
  if (source[index] !== "[") return null;
  let cursor = index + 1;
  while (source[cursor] === "=") cursor++;
  if (source[cursor] !== "[") return null;
  return { equals: cursor - index - 1, length: cursor - index + 1 };
}

function readLongBracket(source: string, start: number, equals: number, openingLength: number): number {
  const close = "]" + "=".repeat(equals) + "]";
  const found = source.indexOf(close, start + openingLength);
  return found === -1 ? source.length : found + close.length;
}

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0, line = 1, column = 1;

  const push = (kind: Token["kind"], start: number, end: number, startLine: number, startColumn: number) => {
    tokens.push({ kind, value: source.slice(start, end), start, end, line: startLine, column: startColumn });
    for (let p = start; p < end; p++) {
      if (source[p] === "\n") { line++; column = 1; } else column++;
    }
  };

  while (i < source.length) {
    const start = i, startLine = line, startColumn = column;
    const c = source[i]!, next = source[i + 1] ?? "";

    if (/\s/.test(c)) {
      i++;
      while (i < source.length && /\s/.test(source[i]!)) i++;
      push("whitespace", start, i, startLine, startColumn); continue;
    }

    if (c === "-" && next === "-") {
      const bracket = longBracketOpen(source, i + 2);
      if (bracket) i = readLongBracket(source, i + 2, bracket.equals, bracket.length);
      else { i += 2; while (i < source.length && source[i] !== "\n") i++; }
      push("comment", start, i, startLine, startColumn); continue;
    }

    const bracket = longBracketOpen(source, i);
    if (bracket) {
      i = readLongBracket(source, i, bracket.equals, bracket.length);
      push("string", start, i, startLine, startColumn); continue;
    }

    if (c === "'" || c === '"') {
      const quote = c; i++;
      while (i < source.length) {
        if (source[i] === "\\") { i = Math.min(i + 2, source.length); continue; }
        if (source[i] === quote) { i++; break; }
        if (source[i] === "\n") break;
        i++;
      }
      push("string", start, i, startLine, startColumn); continue;
    }

    if (isAlpha(c)) {
      i++; while (i < source.length && isAlphaNumeric(source[i]!)) i++;
      const value = source.slice(start, i);
      push(KEYWORDS.has(value) ? "keyword" : "identifier", start, i, startLine, startColumn); continue;
    }

    if (isDigit(c) || (c === "." && isDigit(next))) {
      i++;
      while (i < source.length && /[A-Za-z0-9_.]/.test(source[i]!)) i++;
      if ((source[i] === "+" || source[i] === "-") && /[eEpP]/.test(source[i - 1] ?? "")) {
        i++; while (i < source.length && /[0-9]/.test(source[i]!)) i++;
      }
      push("number", start, i, startLine, startColumn); continue;
    }

    const operator = OPERATORS.find(candidate => source.startsWith(candidate, i));
    if (operator) { i += operator.length; push("symbol", start, i, startLine, startColumn); continue; }

    i++; push("symbol", start, i, startLine, startColumn);
  }

  return tokens;
}

export function significantIndices(tokens: Token[]): number[] {
  const result: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i]!.kind !== "whitespace" && tokens[i]!.kind !== "comment") result.push(i);
  }
  return result;
}