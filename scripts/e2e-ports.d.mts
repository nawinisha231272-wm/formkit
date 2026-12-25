export type E2eServerName =
  | "playground"
  | "preview"
  | "vanilla"
  | "react"
  | "angular"
  | "angular21"
  | "scriptTag"
  | "angularCli"
  | "benchmark"
  | "counts"
  | "authorTrial";

export declare const e2ePorts: Readonly<Record<E2eServerName, number>>;
export declare const e2eUrl: (name: E2eServerName, path?: string) => string;
