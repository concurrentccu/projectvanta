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

function isAlpha(c: string): boolean {
  return /[A-Za-z_]/.test(c);
}
function isDigit(c: string): boolean {
  return /[0-9]/.test(c);
}
function isAlphaNumeric(c: string): boolean {
  return /[A-Za-z0-9_]/.test(c);
}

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
  let i = 0;

  const push = (kind: Token["kind"], start: number, end: number) => {
    tokens.push({ kind, value: source.slice(start, end), start, end });
  };

  while (i < source.length) {
    const start = i;
    const c = source[i]!;
    const next = source[i + 1] ?? "";

    if (/\s/.test(c)) {
      i++;
      while (i < source.length && /\s/.test(source[i]!)) i++;
      push("whitespace", start, i);
      continue;
    }

    if (c === "-" && next === "-") {
      const bracket = longBracketOpen(source, i + 2);
      if (bracket) {
        i = readLongBracket(source, i + 2, bracket.equals, bracket.length);
      } else {
        i += 2;
        while (i < source.length && source[i] !== "\n") i++;
      }
      push("comment", start, i);
      continue;
    }

    const bracket = longBracketOpen(source, i);
    if (bracket) {
      i = readLongBracket(source, i, bracket.equals, bracket.length);
      push("string", start, i);
      continue;
    }

    if (c === "'" || c === '"') {
      const quote = c;
      i++;
      while (i < source.length) {
        if (source[i] === "\\") {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      if (i > source.length) i = source.length;
      push("string", start, i);
      continue;
    }

    if (isAlpha(c)) {
      i++;
      while (i < source.length && isAlphaNumeric(source[i]!)) i++;
      const value = source.slice(start, i);
      push(KEYWORDS.has(value) ? "keyword" : "identifier", start, i);
      continue;
    }

    if (isDigit(c) || (c === "." && isDigit(next))) {
      i++;
      while (i < source.length && /[A-Za-z0-9_.+-]/.test(source[i]!)) {
        const previous = source[i - 1]!;
        const current = source[i]!;
        if ((current === "+" || current === "-") && previous.toLowerCase() !== "e" && previous.toLowerCase() !== "p") break;
        i++;
      }
      push("number", start, i);
      continue;
    }

    const operator = OPERATORS.find((candidate) => source.startsWith(candidate, i));
    if (operator) {
      i += operator.length;
      push("symbol", start, i);
      continue;
    }

    i++;
    push("symbol", start, i);
  }

  return tokens;
}