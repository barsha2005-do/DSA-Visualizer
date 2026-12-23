/**
 * Displayed code carries `//@name` markers. They are removed before the code is
 * sent out, and traces refer to lines by name, so editing the code can't
 * silently shift the highlighted line.
 */
export function source(text: string) {
  const lines = new Map<string, number>();
  const code = text
    .trim()
    .split("\n")
    .map((raw, index) => {
      const match = raw.match(/^(.*?)\s*\/\/@(\w+)$/);
      if (!match) return raw;
      lines.set(match[2], index + 1);
      return match[1];
    });

  const at = (name: string): number => {
    const line = lines.get(name);
    if (line === undefined) throw new Error(`No code line is marked @${name}`);
    return line;
  };
  return { code, at };
}
