export type TokenKind = "identifier" | "keyword" | "number" | "string" | "symbol" | "comment" | "whitespace";

export interface Token {
  kind: TokenKind;
  value: string;
  start: number;
  end: number;
  line: number;
  column: number;
}

export interface VantaOptions {
  renameLocals?: boolean;
  seed?: string;
}

export interface VantaResult {
  code: string;
  renamed: Record<string, string>;
  warnings: string[];
  errors: string[];
  stats: {
    tokens: number;
    renamedBindings: number;
    inputBytes: number;
    outputBytes: number;
  };
}

export interface Binding {
  id: number;
  originalName: string;
  generatedName: string;
  declarationToken: number;
  scopeId: number;
}

export interface Scope {
  id: number;
  parentId: number | null;
  startToken: number;
  endToken: number;
  bindings: Map<string, Binding>;
}