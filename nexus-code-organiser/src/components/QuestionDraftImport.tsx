"use client";

import { useState, type ChangeEvent } from "react";
import { Download, Upload } from "lucide-react";
import { downloadCsv, MAX_QUESTION_CSV_BYTES, QUESTION_CSV_TEMPLATE } from "../lib/csv";
import type { ImportedQuestion } from "../lib/questionImport";

export function QuestionDraftImport({ onImport, replaceExamples }: {
  onImport: (questions: ImportedQuestion[]) => string | undefined;
  replaceExamples: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [questions, setQuestions] = useState<ImportedQuestion[]>([]);
  const [message, setMessage] = useState<{ text: string; error: boolean }>();

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setMessage(undefined);
    setQuestions([]);
    if (file.size > MAX_QUESTION_CSV_BYTES) {
      setMessage({ text: "The CSV must be 1 MB or smaller.", error: true });
      return;
    }

    setReading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/contests/questions/parse", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not read the CSV.");
      setQuestions(result.questions);
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Could not read the CSV.", error: true });
    } finally {
      setReading(false);
    }
  };

  const addToDraft = () => {
    const error = onImport(questions);
    if (error) {
      setMessage({ text: error, error: true });
      return;
    }
    const caseCount = questions.reduce((count, question) => count + question.testCases.length, 0);
    setMessage({ text: `Added ${questions.length} ${questions.length === 1 ? "question" : "questions"} and ${caseCount} ${caseCount === 1 ? "test case" : "test cases"} to the draft.`, error: false });
    setQuestions([]);
    setOpen(false);
  };

  return (
    <div>
      <div className="problem-actions">
        <button type="button" className="problem-button" aria-expanded={open} disabled={reading} onClick={() => setOpen(!open)}>
          <Upload size={15} aria-hidden="true" /> Import problems from CSV
        </button>
        {open && (
          <button type="button" className="problem-button" onClick={() => downloadCsv("question-import-template.csv", QUESTION_CSV_TEMPLATE)}>
            <Download size={15} aria-hidden="true" /> Download CSV template
          </button>
        )}
      </div>

      {open && (
        <div className="problem-editor">
          <p className="text-xs text-zinc-300">Use the template headers. Repeat the question details for each test case, or leave the test-case columns blank to add cases later.</p>
          {replaceExamples && <p className="text-xs text-zinc-300">Imported questions will replace the unedited examples.</p>}
          <label>Problem CSV<input type="file" accept=".csv,text/csv" onChange={readFile} disabled={reading} /></label>
          {reading && <p className="text-xs text-zinc-300" role="status">Checking the CSV…</p>}
          {questions.length > 0 && (
            <>
              <ul className="csv-preview-list" aria-label="Questions found in the CSV">
                {questions.map(question => (
                  <li key={question.code}><strong>{question.code}</strong><span>{question.title}</span><small>{question.testCases.length} {question.testCases.length === 1 ? "case" : "cases"}</small></li>
                ))}
              </ul>
              <div className="problem-actions"><button type="button" className="portal-primary" onClick={addToDraft}>Add questions to draft</button></div>
            </>
          )}
        </div>
      )}

      {message && <p className="problem-feedback" role={message.error ? "alert" : "status"}>{message.text}</p>}
    </div>
  );
}
