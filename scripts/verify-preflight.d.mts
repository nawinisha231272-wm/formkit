export function verifyPreflight(options?: {
  platform?: string;
  read?: (args: string[]) => string;
  now?: () => string;
  log?: (message: string) => void;
  warn?: (message: string) => void;
}): void;
export function verifyTestPorts(options?: {
  ports?: Readonly<Record<string, number>>;
  isolated?: boolean;
  findListeners?: (port: number) => string;
  log?: (message: string) => void;
  warn?: (message: string) => void;
}): void;
