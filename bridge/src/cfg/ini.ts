export type Ini = ReadonlyMap<string, ReadonlyMap<string, string>>;

export const parseIni = (text: string): Ini => {
  const sections = new Map<string, Map<string, string>>();
  let section: Map<string, string> | null = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.split(";")[0].trim();
    const header = line.match(/^\[([^\]]*)\]/);
    if (header) {
      const name = header[1].trim().toUpperCase();
      section = sections.get(name) ?? new Map<string, string>();
      sections.set(name, section);
      continue;
    }
    const equals = line.indexOf("=");
    if (!section || equals < 1) continue;
    section.set(
      line.slice(0, equals).trim().toUpperCase(),
      line.slice(equals + 1).trim(),
    );
  }
  return sections;
};
