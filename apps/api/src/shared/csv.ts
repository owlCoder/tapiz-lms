/**
 * Minimal RFC4180-ish CSV parser. No external dependency.
 *
 * Supports:
 *  - quoted fields with `"`
 *  - commas inside quoted fields
 *  - escaped quotes inside quoted fields (`""` -> `"`)
 *  - CRLF and LF line endings (mixed)
 *  - a trailing newline (does not emit a phantom empty record)
 *
 * Returns one string[] per record. Whitespace is preserved as-is; callers are
 * responsible for trimming/normalising individual fields. Rows may be "ragged"
 * (different field counts) — the parser does not pad or enforce a column count.
 */
export function parseCsv(input: string): string[][] {
  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let inQuotes = false;
  let fieldStarted = false; // whether the current record has consumed any char

  const pushField = (): void => {
    record.push(field);
    field = "";
  };
  const pushRecord = (): void => {
    pushField();
    records.push(record);
    record = [];
    fieldStarted = false;
  };

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++; // consume the escaped quote
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      fieldStarted = true;
      continue;
    }
    if (ch === ",") {
      pushField();
      fieldStarted = true;
      continue;
    }
    if (ch === "\r") {
      // handle CRLF: skip the \n that follows
      if (input[i + 1] === "\n") i++;
      pushRecord();
      continue;
    }
    if (ch === "\n") {
      pushRecord();
      continue;
    }
    field += ch;
    fieldStarted = true;
  }

  // Flush the final record unless the input ended with a clean newline and
  // nothing else was buffered (avoids a phantom trailing empty record).
  if (fieldStarted || field.length > 0 || record.length > 0) {
    pushRecord();
  }

  return records;
}

/**
 * Minimal RFC4180-ish CSV serializer — the inverse of parseCsv(). Quotes a field
 * only if it contains a comma, quote, or newline; escapes embedded quotes as `""`.
 */
export function stringifyCsv(rows: string[][]): string {
  const quoteField = (value: string): string =>
    /["\n\r,]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

  return rows.map((row) => row.map(quoteField).join(",")).join("\r\n") + "\r\n";
}
