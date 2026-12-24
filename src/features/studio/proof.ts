export function checks(text: string) {
  const out: { index: number; value: string; label: string; fix?: string }[] =
    [];
  for (const m of text.matchAll(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b/g)) {
    const [, d, n, y] = m.map(Number);
    if (
      n < 1 ||
      n > 12 ||
      d < 1 ||
      d > new Date(Date.UTC(y, n, 0)).getUTCDate()
    )
      out.push({
        index: m.index!,
        value: m[0],
        label: 'Invalid date · verify day and month',
      });
  }
  for (const m of text.matchAll(
    /\b([A-Z]{2})([0-9IO]{2})([A-Z]{1,3}\d{4})\b/g,
  )) {
    if (/[IO]/.test(m[2]))
      out.push({
        index: m.index!,
        value: m[0],
        label: 'Possible vehicle number · check I/1 and O/0',
        fix: m[1] + m[2].replaceAll('I', '1').replaceAll('O', '0') + m[3],
      });
  }
  for (const m of text.matchAll(
    /^(?:[^\n]*(?:पत्रांक|दिनांक|Reg\s*No)|[^\n]*[£�]|[^\n]*[A-Za-z]{4,} [A-Za-z]{4,})[^\n]*/gim,
  )) {
    out.push({
      index: m.index!,
      value: m[0],
      label: 'Compare with scan · check handwriting and strikeouts',
    });
  }
  return out.slice(0, 25);
}
export function letterLines(s: string) {
  const lines: string[] = [];
  for (const raw of s.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const prev = lines.at(-1);
    if (
      prev &&
      prev.length > 45 &&
      !/[।:?!,]$/.test(prev) &&
      !/^(विषय|सेवा|प्रेषक|महोदय|महाशय|सादर|विश्वास|अतः|पत्रांक|दिनांक)/.test(
        line,
      ) &&
      !/^(विषय|पत्रांक|दिनांक)/.test(prev)
    ) {
      lines[lines.length - 1] += (prev.endsWith('-') ? '' : ' ') + line;
    } else lines.push(line);
  }
  return lines;
}
