import type { LeaderboardEntry } from "../types/contest";

type CsvCell = string | number;

export const QUESTION_CSV_HEADERS = [
  "code", "title", "description", "time_limit_seconds", "memory_limit_mb", "max_score",
  "input", "expected_output", "is_hidden", "points", "explanation",
] as const;

export const MAX_QUESTION_CSV_BYTES = 1024 * 1024;

export function writeCsv(rows: readonly (readonly CsvCell[])[], protectFormulas = false) {
  const encode = (cell: CsvCell) => {
    const text = String(cell);
    const value = protectFormulas && typeof cell === "string" &&
      /^(?:\s*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]|[\t\r\n])/.test(text)
      ? "'" + text
      : text;
    return /[",\r\n]/.test(value) ? '"' + value.replaceAll('"', '""') + '"' : value;
  };

  return rows.map((row) => row.map(encode).join(",")).join("\r\n") + "\r\n";
}

export const QUESTION_CSV_TEMPLATE = writeCsv([
  QUESTION_CSV_HEADERS,
  ["A", "Sum two numbers", "Read two integers, then print their sum.", 1, 256, 100, "2 3", "5", "false", 25, "Add 2 and 3."],
  ["A", "Sum two numbers", "Read two integers, then print their sum.", 1, 256, 100, "-2 2", "0", "true", 75, ""],
]);

export function writeStandingsCsv(problemCodes: readonly string[], leaderboard: readonly LeaderboardEntry[]) {
  return writeCsv([
    ["Rank", "Participant", "Email", ...problemCodes.map((code) => `Problem ${code}`), "Solved", "Total score"],
    ...leaderboard.map((entry) => [
      entry.rank, entry.userName, entry.userEmail || "",
      ...problemCodes.map((code) => entry.problemSummaries[code]?.scoreAwarded ?? 0),
      entry.solvedCount, entry.totalScore,
    ]),
  ], true);
}

export function downloadCsv(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
