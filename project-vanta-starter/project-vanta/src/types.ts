export interface Token {
  kind: "identifier" | "keyword" | "number" | "string" | "symbol" | "comment" | "whitespace";
  value: string;
  start: number;
  end: number;
}

export interface VantaOptions {
  renameLocals?: boolean;
  seed?: string;
}

export interface VantaResult {
  code: string;
  renamed: Record<string, string>;
  warnings: string[];
}