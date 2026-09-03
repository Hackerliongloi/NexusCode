"use client";

import React, { useState } from "react";
import { Submission, Problem } from "../types/contest";
import { Code, Check, Copy, X, Terminal, Clock, CheckCircle2, XCircle, AlertTriangle, FileCode } from "lucide-react";

interface CodeViewerModalProps {
  submission: Submission;
  problem?: Problem;
  onClose: () => void;
}

export const CodeViewerModal: React.FC<CodeViewerModalProps> = ({
  submission,
  problem,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  // Generate fallback code if sourceCode is not provided
  const getDisplayCode = (): string => {
    if (submission.sourceCode && submission.sourceCode.trim().length > 0) {
      return submission.sourceCode;
    }

    const lang = submission.language.toLowerCase();
    const probCode = submission.problemCode;

    if (lang.includes("c++") || lang.includes("cpp")) {
      return `#include <bits/stdc++.h>
using namespace std;

// Solution for Problem ${probCode}
void solve() {
    int n;
    if (!(cin >> n)) return;
    vector<long long> a(n);
    long long totalSum = 0;
    for (int i = 0; i < n; i++) {
        cin >> a[i];
        totalSum += a[i];
    }
    
    long long leftSum = 0;
    for (int i = 0; i < n; i++) {
        if (leftSum == totalSum - leftSum - a[i]) {
            cout << i << "\\n";
            return;
        }
        leftSum += a[i];
    }
    cout << -1 << "\\n";
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    solve();
    return 0;
}`;
    } else if (lang.includes("python")) {
      return `# Solution for Problem ${probCode}
import sys

def solve():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    nums = [int(x) for x in input_data[1:n+1]]
    
    total_sum = sum(nums)
    left_sum = 0
    for idx, val in enumerate(nums):
        if left_sum == total_sum - left_sum - val:
            print(idx)
            return
        left_sum += val
    print(-1)

if __name__ == "__main__":
    solve()`;
    } else if (lang.includes("java")) {
      return `import java.util.*;

public class Solution {
    // Solution for Problem ${probCode}
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        long[] arr = new long[n];
        long totalSum = 0;
        for (int i = 0; i < n; i++) {
            arr[i] = sc.nextLong();
            totalSum += arr[i];
        }
        
        long leftSum = 0;
        for (int i = 0; i < n; i++) {
            if (leftSum == totalSum - leftSum - arr[i]) {
                System.out.println(i);
                return;
            }
            leftSum += arr[i];
        }
        System.out.println(-1);
    }
}`;
    } else {
      return `// Solution for Problem ${probCode}
function solve(input) {
    const lines = input.trim().split(/\\s+/);
    if (lines.length === 0) return;
    const nums = lines.slice(1).map(Number);
    const totalSum = nums.reduce((a, b) => a + b, 0);
    let leftSum = 0;
    
    for (let i = 0; i < nums.length; i++) {
        if (leftSum === totalSum - leftSum - nums[i]) {
            console.log(i);
            return;
        }
        leftSum += nums[i];
    }
    console.log(-1);
}
solve();`;
    }
  };

  const codeText = getDisplayCode();
  const codeLines = codeText.split("\n");

  const handleCopy = () => {
    navigator.clipboard.writeText(codeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isAccepted = submission.status === "ACCEPTED";
  const isWA = submission.status === "WRONG_ANSWER";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl flex flex-col max-h-[90vh] animate-slideUp">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-inner">
              <Code className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-base">
                  Problem {submission.problemCode} Source Code
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isAccepted
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : isWA
                      ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                      : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                  }`}
                >
                  {isAccepted ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                  {submission.status.replace("_", " ")}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Submitted by <strong className="text-zinc-200">{submission.userName}</strong> &nbsp;•&nbsp; {submission.timeFormatted}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white transition"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-zinc-400" />
                  <span>Copy Code</span>
                </>
              )}
            </button>

            <button
              onClick={onClose}
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Metadata Specs Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 bg-zinc-900/40 px-6 py-2.5 text-xs">
          <div className="flex items-center gap-4 text-zinc-400 font-mono">
            <span>Language: <strong className="text-indigo-400">{submission.language}</strong></span>
            <span>Exec Time: <strong className="text-emerald-400">{submission.execTimeMs ? `${submission.execTimeMs} ms` : "-"}</strong></span>
            <span>Score: <strong className="text-amber-400">+{submission.scoreAwarded}</strong></span>
          </div>

          {problem && (
            <span className="text-zinc-400 truncate max-w-xs text-[11px]">
              Title: <strong className="text-white">{problem.title}</strong>
            </span>
          )}
        </div>

        {/* Code Content Container */}
        <div className="flex-1 overflow-y-auto bg-zinc-950 p-4 font-mono text-xs leading-relaxed selection:bg-indigo-500 selection:text-white">
          <div className="flex rounded-xl border border-zinc-800/80 bg-zinc-900/50 overflow-hidden shadow-inner">
            {/* Line Numbers Column */}
            <div className="select-none bg-zinc-950/80 px-3 py-4 text-right text-zinc-600 border-r border-zinc-800/80 font-mono text-[11px] min-w-[40px]">
              {codeLines.map((_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>

            {/* Code Body Column */}
            <div className="overflow-x-auto p-4 text-zinc-200 font-mono text-xs leading-relaxed w-full whitespace-pre">
              <code>{codeText}</code>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-900/90 px-6 py-3">
          <span className="text-[11px] text-zinc-500 flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5 text-zinc-400" />
            Evaluated by CS Club Automated Judge System
          </span>

          <button
            onClick={onClose}
            className="rounded-xl bg-zinc-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 transition"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
