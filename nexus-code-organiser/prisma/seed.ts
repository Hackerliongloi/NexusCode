import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Seeding database...");

  // 1. Ensure Users exist
  const usersData = [
    {
      id: "cmt8zk3li00001w17s0fkcd5u",
      name: "CS24I1025 KARTHIK KAVURI",
      email: "cs24i1025@iiitdm.ac.in",
      role: "ORGANIZER",
    },
    {
      id: "u-1",
      name: "Arun Kumar",
      email: "arun@softwarewing.org",
      role: "PARTICIPANT",
    },
    {
      id: "u-2",
      name: "Karthik Raja",
      email: "karthik@softwarewing.org",
      role: "PARTICIPANT",
    },
    {
      id: "u-3",
      name: "Priya Sharma",
      email: "priya@softwarewing.org",
      role: "PARTICIPANT",
    },
    {
      id: "u-4",
      name: "Rahul Verma",
      email: "rahul@softwarewing.org",
      role: "PARTICIPANT",
    },
    {
      id: "u-5",
      name: "Ananya Roy",
      email: "ananya@softwarewing.org",
      role: "PARTICIPANT",
    },
    {
      id: "u-6",
      name: "Rohan Gupta",
      email: "rohan@softwarewing.org",
      role: "PARTICIPANT",
    },
    {
      id: "u-7",
      name: "Dev Patel",
      email: "dev@softwarewing.org",
      role: "PARTICIPANT",
    },
    {
      id: "u-8",
      name: "Sneha Reddy",
      email: "sneha@softwarewing.org",
      role: "PARTICIPANT",
    },
    {
      id: "u-9",
      name: "Vikram Singh",
      email: "vikram@softwarewing.org",
      role: "PARTICIPANT",
    },
    {
      id: "u-10",
      name: "Divya Nair",
      email: "divya@softwarewing.org",
      role: "PARTICIPANT",
    },
  ];

  for (const u of usersData) {
    await prisma.user.upsert({
      where: { id: u.id },
      update: { name: u.name, email: u.email, role: u.role },
      create: u,
    });
  }

  // 2. Fetch SWE5 Contest or ensure it exists
  let swe5 = await prisma.contest.findUnique({
    where: { code: "SW-6RLFN" },
    include: { problems: true },
  });

  if (!swe5) {
    swe5 = await prisma.contest.create({
      data: {
        id: "cmt9o66rx000hver3exa3cein",
        code: "SW-6RLFN",
        name: "SWE5",
        title: "SWE5",
        description: "Just Follow Time - Software Engineering Sprint 5",
        status: "ENDED",
        startTime: new Date("2026-08-26T07:00:00Z"),
        endTime: new Date("2026-08-26T09:00:00Z"),
        durationMinutes: 120,
        durationFormatted: "2 hours",
        totalParticipants: 10,
        creatorEmail: "cs24i1025@iiitdm.ac.in",
        creatorId: "cmt8zk3li00001w17s0fkcd5u",
        problems: {
          create: [
            {
              id: "cmt9o66rx000iver32llo7dwz",
              code: "A",
              name: "Array Sum & Target Check",
              title: "Array Sum & Target Check",
              description: "Find if any pair in the given array sums to target K.",
              timeLimit: 1.0,
              memoryLimit: 256,
              maxScore: 100,
              score: 100,
            },
            {
              id: "cmt9o66rx000lver3wlryx85x",
              code: "B",
              name: "Longest Unique Substring",
              title: "Longest Unique Substring",
              description: "Given a string S, return length of longest substring without repeating characters.",
              timeLimit: 1.0,
              memoryLimit: 256,
              maxScore: 150,
              score: 150,
            },
          ],
        },
      },
      include: { problems: true },
    });
  }

  // Ensure problems for SWE5 exist
  let probA = swe5.problems.find((p) => p.code === "A");
  let probB = swe5.problems.find((p) => p.code === "B");

  if (!probA) {
    probA = await prisma.problem.create({
      data: {
        id: "cmt9o66rx000iver32llo7dwz",
        contestId: swe5.id,
        code: "A",
        name: "Array Sum & Target Check",
        title: "Array Sum & Target Check",
        description: "Find if any pair in the given array sums to target K.",
        timeLimit: 1.0,
        memoryLimit: 256,
        maxScore: 100,
        score: 100,
      },
    });
  }

  if (!probB) {
    probB = await prisma.problem.create({
      data: {
        id: "cmt9o66rx000lver3wlryx85x",
        contestId: swe5.id,
        code: "B",
        name: "Longest Unique Substring",
        title: "Longest Unique Substring",
        description: "Given a string S, return length of longest substring without repeating characters.",
        timeLimit: 1.0,
        memoryLimit: 256,
        maxScore: 150,
        score: 150,
      },
    });
  }

  // 3. Register Participants in ContestParticipant table
  for (const u of usersData) {
    try {
      await prisma.contestParticipant.upsert({
        where: {
          userId_contestId: {
            userId: u.id,
            contestId: swe5.id,
          },
        },
        update: {},
        create: {
          userId: u.id,
          contestId: swe5.id,
        },
      });
    } catch (e) {
      // Ignore unique constraint error if any
    }
  }

  // Update totalParticipants on contest
  await prisma.contest.update({
    where: { id: swe5.id },
    data: { totalParticipants: usersData.length },
  });

  // 4. Delete previous submissions for swe5 to re-seed cleanly
  await prisma.submission.deleteMany({
    where: { contestId: swe5.id },
  });

  // 5. Seed realistic Submissions for SWE5
  const baseTime = new Date("2026-08-26T07:05:00Z").getTime();

  const swe5Submissions = [
    // Arun Kumar (Rank 1: Solved A and B -> 250 pts)
    {
      userId: "u-1",
      userName: "Arun Kumar",
      contestId: swe5.id,
      problemId: probA.id,
      problemCode: "A",
      language: "C++20",
      verdict: "ACCEPTED",
      status: "ACCEPTED",
      score: 100,
      scoreAwarded: 100,
      passedCases: 2,
      executionTime: 0.012,
      execTimeMs: 12,
      timeFormatted: "10:08",
      timestamp: new Date(baseTime + 3 * 60 * 1000),
      sourceCode: `#include <iostream>\n#include <unordered_set>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n, target;\n    if (!(cin >> n >> target)) return 0;\n    vector<int> nums(n);\n    unordered_set<int> seen;\n    bool found = false;\n    for(int i=0; i<n; ++i){\n        cin >> nums[i];\n        if (seen.count(target - nums[i])) found = true;\n        seen.insert(nums[i]);\n    }\n    cout << (found ? "YES" : "NO") << endl;\n    return 0;\n}`,
    },
    {
      userId: "u-1",
      userName: "Arun Kumar",
      contestId: swe5.id,
      problemId: probB.id,
      problemCode: "B",
      language: "C++20",
      verdict: "ACCEPTED",
      status: "ACCEPTED",
      score: 150,
      scoreAwarded: 150,
      passedCases: 1,
      executionTime: 0.024,
      execTimeMs: 24,
      timeFormatted: "10:22",
      timestamp: new Date(baseTime + 17 * 60 * 1000),
      sourceCode: `#include <iostream>\n#include <string>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    string s;\n    if (cin >> s) {\n        vector<int> last(256, -1);\n        int maxLen = 0, start = 0;\n        for (int i = 0; i < s.length(); i++) {\n            if (last[s[i]] >= start) start = last[s[i]] + 1;\n            last[s[i]] = i;\n            maxLen = max(maxLen, i - start + 1);\n        }\n        cout << maxLen << endl;\n    }\n    return 0;\n}`,
    },

    // Karthik Kavuri (Rank 2: Solved A and B after 1 WA -> 250 pts)
    {
      userId: "cmt8zk3li00001w17s0fkcd5u",
      userName: "CS24I1025 KARTHIK KAVURI",
      contestId: swe5.id,
      problemId: probA.id,
      problemCode: "A",
      language: "Python 3.11",
      verdict: "ACCEPTED",
      status: "ACCEPTED",
      score: 100,
      scoreAwarded: 100,
      passedCases: 2,
      executionTime: 0.038,
      execTimeMs: 38,
      timeFormatted: "10:10",
      timestamp: new Date(baseTime + 5 * 60 * 1000),
      sourceCode: `import sys\n\ndef solve():\n    lines = sys.stdin.read().split()\n    if not lines: return\n    n, target = int(lines[0]), int(lines[1])\n    nums = [int(x) for x in lines[2:2+n]]\n    seen = set()\n    for x in nums:\n        if (target - x) in seen:\n            print("YES")\n            return\n        seen.add(x)\n    print("NO")\n\nsolve()`,
    },
    {
      userId: "cmt8zk3li00001w17s0fkcd5u",
      userName: "CS24I1025 KARTHIK KAVURI",
      contestId: swe5.id,
      problemId: probB.id,
      problemCode: "B",
      language: "Python 3.11",
      verdict: "WRONG_ANSWER",
      status: "WRONG_ANSWER",
      score: 0,
      scoreAwarded: 0,
      passedCases: 0,
      executionTime: 0.045,
      execTimeMs: 45,
      timeFormatted: "10:28",
      timestamp: new Date(baseTime + 23 * 60 * 1000),
      sourceCode: `s = input().strip()\nprint(len(set(s))) # Bug: set size is not max contiguous substring!`,
    },
    {
      userId: "cmt8zk3li00001w17s0fkcd5u",
      userName: "CS24I1025 KARTHIK KAVURI",
      contestId: swe5.id,
      problemId: probB.id,
      problemCode: "B",
      language: "Python 3.11",
      verdict: "ACCEPTED",
      status: "ACCEPTED",
      score: 150,
      scoreAwarded: 150,
      passedCases: 1,
      executionTime: 0.041,
      execTimeMs: 41,
      timeFormatted: "10:35",
      timestamp: new Date(baseTime + 30 * 60 * 1000),
      sourceCode: `s = input().strip()\nseen = {}\nstart = 0\nmax_len = 0\nfor i, char in enumerate(s):\n    if char in seen and seen[char] >= start:\n        start = seen[char] + 1\n    seen[char] = i\n    max_len = max(max_len, i - start + 1)\nprint(max_len)`,
    },

    // Priya Sharma (Rank 3: Solved A and B -> 250 pts)
    {
      userId: "u-3",
      userName: "Priya Sharma",
      contestId: swe5.id,
      problemId: probA.id,
      problemCode: "A",
      language: "Java 21",
      verdict: "ACCEPTED",
      status: "ACCEPTED",
      score: 100,
      scoreAwarded: 100,
      passedCases: 2,
      executionTime: 0.11,
      execTimeMs: 110,
      timeFormatted: "10:14",
      timestamp: new Date(baseTime + 9 * 60 * 1000),
      sourceCode: `import java.util.*;\npublic class Solution {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int target = sc.nextInt();\n        Set<Integer> seen = new HashSet<>();\n        boolean found = false;\n        for (int i=0; i<n; i++) {\n            int x = sc.nextInt();\n            if (seen.contains(target - x)) found = true;\n            seen.add(x);\n        }\n        System.out.println(found ? "YES" : "NO");\n    }\n}`,
    },
    {
      userId: "u-3",
      userName: "Priya Sharma",
      contestId: swe5.id,
      problemId: probB.id,
      problemCode: "B",
      language: "Java 21",
      verdict: "TIME_LIMIT_EXCEEDED",
      status: "TIME_LIMIT_EXCEEDED",
      score: 0,
      scoreAwarded: 0,
      passedCases: 0,
      executionTime: 2.005,
      execTimeMs: 2005,
      timeFormatted: "10:40",
      timestamp: new Date(baseTime + 35 * 60 * 1000),
      sourceCode: `// O(N^3) nested loop checking substring uniqueness`,
    },
    {
      userId: "u-3",
      userName: "Priya Sharma",
      contestId: swe5.id,
      problemId: probB.id,
      problemCode: "B",
      language: "Java 21",
      verdict: "ACCEPTED",
      status: "ACCEPTED",
      score: 150,
      scoreAwarded: 150,
      passedCases: 1,
      executionTime: 0.13,
      execTimeMs: 130,
      timeFormatted: "10:48",
      timestamp: new Date(baseTime + 43 * 60 * 1000),
      sourceCode: `import java.util.*;\npublic class Solution {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNext()) return;\n        String s = sc.next();\n        Map<Character, Integer> map = new HashMap<>();\n        int maxLen = 0, l = 0;\n        for (int r = 0; r < s.length(); r++) {\n            char c = s.charAt(r);\n            if (map.containsKey(c)) l = Math.max(l, map.get(c) + 1);\n            map.put(c, r);\n            maxLen = Math.max(maxLen, r - l + 1);\n        }\n        System.out.println(maxLen);\n    }\n}`,
    },

    // Rahul Verma (Rank 4: Solved A -> 100 pts)
    {
      userId: "u-4",
      userName: "Rahul Verma",
      contestId: swe5.id,
      problemId: probA.id,
      problemCode: "A",
      language: "C++20",
      verdict: "ACCEPTED",
      status: "ACCEPTED",
      score: 100,
      scoreAwarded: 100,
      passedCases: 2,
      executionTime: 0.008,
      execTimeMs: 8,
      timeFormatted: "10:16",
      timestamp: new Date(baseTime + 11 * 60 * 1000),
      sourceCode: `#include <iostream>\n#include <set>\nusing namespace std;\nint main(){\n    int n, k; cin >> n >> k;\n    set<int> st;\n    bool ok=false;\n    while(n--){\n        int x; cin >> x;\n        if(st.count(k-x)) ok=true;\n        st.insert(x);\n    }\n    cout << (ok?"YES":"NO") << endl;\n}`,
    },
    {
      userId: "u-4",
      userName: "Rahul Verma",
      contestId: swe5.id,
      problemId: probB.id,
      problemCode: "B",
      language: "C++20",
      verdict: "COMPILATION_ERROR",
      status: "COMPILATION_ERROR",
      score: 0,
      scoreAwarded: 0,
      passedCases: 0,
      executionTime: 0,
      execTimeMs: 0,
      timeFormatted: "10:30",
      timestamp: new Date(baseTime + 25 * 60 * 1000),
      sourceCode: `#include <iostream>\nint main() {\n    string s; // missing #include <string> or std::string\n    cin >> s;\n}`,
    },
    {
      userId: "u-4",
      userName: "Rahul Verma",
      contestId: swe5.id,
      problemId: probB.id,
      problemCode: "B",
      language: "C++20",
      verdict: "WRONG_ANSWER",
      status: "WRONG_ANSWER",
      score: 0,
      scoreAwarded: 0,
      passedCases: 0,
      executionTime: 0.015,
      execTimeMs: 15,
      timeFormatted: "10:33",
      timestamp: new Date(baseTime + 28 * 60 * 1000),
      sourceCode: `#include <iostream>\n#include <string>\nusing namespace std;\nint main() {\n    string s; cin >> s;\n    cout << s.length() << endl; // incorrect\n}`,
    },

    // Ananya Roy (Rank 5: Solved A -> 100 pts)
    {
      userId: "u-5",
      userName: "Ananya Roy",
      contestId: swe5.id,
      problemId: probA.id,
      problemCode: "A",
      language: "Go 1.22",
      verdict: "ACCEPTED",
      status: "ACCEPTED",
      score: 100,
      scoreAwarded: 100,
      passedCases: 2,
      executionTime: 0.006,
      execTimeMs: 6,
      timeFormatted: "10:20",
      timestamp: new Date(baseTime + 15 * 60 * 1000),
      sourceCode: `package main\nimport (\n    "fmt"\n)\nfunc main() {\n    var n, target int\n    if _, err := fmt.Scan(&n, &target); err != nil { return }\n    seen := make(map[int]bool)\n    found := false\n    for i := 0; i < n; i++ {\n        var x int\n        fmt.Scan(&x)\n        if seen[target-x] { found = true }\n        seen[x] = true\n    }\n    if found { fmt.Println("YES") } else { fmt.Println("NO") }\n}`,
    },
    {
      userId: "u-5",
      userName: "Ananya Roy",
      contestId: swe5.id,
      problemId: probB.id,
      problemCode: "B",
      language: "Go 1.22",
      verdict: "RUNTIME_ERROR",
      status: "RUNTIME_ERROR",
      score: 0,
      scoreAwarded: 0,
      passedCases: 0,
      executionTime: 0.004,
      execTimeMs: 4,
      timeFormatted: "10:42",
      timestamp: new Date(baseTime + 37 * 60 * 1000),
      sourceCode: `package main\nimport "fmt"\nfunc main() {\n    var s string\n    fmt.Scan(&s)\n    fmt.Println(s[100]) // panic: index out of range\n}`,
    },

    // Rohan Gupta (Rank 6: Solved A -> 100 pts)
    {
      userId: "u-6",
      userName: "Rohan Gupta",
      contestId: swe5.id,
      problemId: probA.id,
      problemCode: "A",
      language: "Python 3.11",
      verdict: "ACCEPTED",
      status: "ACCEPTED",
      score: 100,
      scoreAwarded: 100,
      passedCases: 2,
      executionTime: 0.042,
      execTimeMs: 42,
      timeFormatted: "10:25",
      timestamp: new Date(baseTime + 20 * 60 * 1000),
      sourceCode: `n, k = map(int, input().split())\narr = list(map(int, input().split()))\ns = set()\nans = "NO"\nfor x in arr:\n    if k - x in s:\n        ans = "YES"\n        break\n    s.add(x)\nprint(ans)`,
    },

    // Sneha Reddy (Rank 7: Solved A after 1 CE -> 100 pts)
    {
      userId: "u-8",
      userName: "Sneha Reddy",
      contestId: swe5.id,
      problemId: probA.id,
      problemCode: "A",
      language: "C++20",
      verdict: "COMPILATION_ERROR",
      status: "COMPILATION_ERROR",
      score: 0,
      scoreAwarded: 0,
      passedCases: 0,
      executionTime: 0,
      execTimeMs: 0,
      timeFormatted: "10:12",
      timestamp: new Date(baseTime + 7 * 60 * 1000),
      sourceCode: `#include <iostream>\nint main() { std::cout << "hello" } // syntax error missing semicolon`,
    },
    {
      userId: "u-8",
      userName: "Sneha Reddy",
      contestId: swe5.id,
      problemId: probA.id,
      problemCode: "A",
      language: "C++20",
      verdict: "ACCEPTED",
      status: "ACCEPTED",
      score: 100,
      scoreAwarded: 100,
      passedCases: 2,
      executionTime: 0.01,
      execTimeMs: 10,
      timeFormatted: "10:24",
      timestamp: new Date(baseTime + 19 * 60 * 1000),
      sourceCode: `#include <iostream>\n#include <unordered_set>\nusing namespace std;\nint main() {\n    int n, target;\n    if (cin >> n >> target) {\n        unordered_set<int> s;\n        bool ok = false;\n        for (int i = 0; i < n; i++) {\n            int val; cin >> val;\n            if (s.count(target - val)) ok = true;\n            s.insert(val);\n        }\n        cout << (ok ? "YES" : "NO") << endl;\n    }\n    return 0;\n}`,
    },

    // Vikram Singh (Rank 8: Solved A -> 100 pts)
    {
      userId: "u-9",
      userName: "Vikram Singh",
      contestId: swe5.id,
      problemId: probA.id,
      problemCode: "A",
      language: "C++20",
      verdict: "ACCEPTED",
      status: "ACCEPTED",
      score: 100,
      scoreAwarded: 100,
      passedCases: 2,
      executionTime: 0.014,
      execTimeMs: 14,
      timeFormatted: "10:27",
      timestamp: new Date(baseTime + 22 * 60 * 1000),
      sourceCode: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main() {\n    int n, k; cin >> n >> k;\n    vector<int> a(n);\n    for(int i=0; i<n; i++) cin >> a[i];\n    sort(a.begin(), a.end());\n    int l=0, r=n-1;\n    bool found = false;\n    while(l < r) {\n        int sum = a[l] + a[r];\n        if(sum == k) { found = true; break; }\n        else if(sum < k) l++;\n        else r--;\n    }\n    cout << (found ? "YES" : "NO") << endl;\n}`,
    },

    // Dev Patel (Rank 9: WA attempt only)
    {
      userId: "u-7",
      userName: "Dev Patel",
      contestId: swe5.id,
      problemId: probA.id,
      problemCode: "A",
      language: "Python 3.11",
      verdict: "WRONG_ANSWER",
      status: "WRONG_ANSWER",
      score: 0,
      scoreAwarded: 0,
      passedCases: 0,
      executionTime: 0.05,
      execTimeMs: 50,
      timeFormatted: "10:18",
      timestamp: new Date(baseTime + 13 * 60 * 1000),
      sourceCode: `n, k = map(int, input().split())\nprint("YES") # hardcoded guess`,
    },

    // Divya Nair (Rank 10: WA attempt only)
    {
      userId: "u-10",
      userName: "Divya Nair",
      contestId: swe5.id,
      problemId: probA.id,
      problemCode: "A",
      language: "Java 21",
      verdict: "WRONG_ANSWER",
      status: "WRONG_ANSWER",
      score: 0,
      scoreAwarded: 0,
      passedCases: 0,
      executionTime: 0.105,
      execTimeMs: 105,
      timeFormatted: "10:30",
      timestamp: new Date(baseTime + 25 * 60 * 1000),
      sourceCode: `import java.util.*;\npublic class Solution {\n    public static void main(String[] args) {\n        System.out.println("NO");\n    }\n}`,
    },
  ];

  for (const s of swe5Submissions) {
    await prisma.submission.create({
      data: s,
    });
  }

  // 6. Ensure Contest c-1, c-2, c-3 exist in DB as well
  const c1 = await prisma.contest.upsert({
    where: { code: "SW-7K29X" },
    update: {},
    create: {
      id: "c-1",
      code: "SW-7K29X",
      name: "Software Wing Coding Sprint #4",
      title: "Software Wing Coding Sprint #4",
      description: "Bi-weekly competitive coding contest hosted by Software Wing featuring algorithmic & data structure challenges.",
      status: "LIVE",
      startTime: new Date("2026-08-26T00:00:00Z"),
      endTime: new Date("2026-08-27T23:59:59Z"),
      durationMinutes: 120,
      durationFormatted: "2 hours",
      totalParticipants: 87,
      creatorEmail: "lead@softwarewing.org",
      creatorId: "cmt8zk3li00001w17s0fkcd5u",
      problems: {
        create: [
          {
            id: "p-a",
            code: "A",
            name: "Array Equilibrium Index",
            title: "Array Equilibrium Index",
            score: 100,
            maxScore: 100,
            timeLimit: 1.0,
            memoryLimit: 256,
            description: "Given an array of integers nums, return the equilibrium index.",
          },
          {
            id: "p-b",
            code: "B",
            name: "Valid Parentheses String",
            title: "Valid Parentheses String",
            score: 150,
            maxScore: 150,
            timeLimit: 1.0,
            memoryLimit: 256,
            description: "Given a string containing parentheses and wildcards, check validity.",
          },
          {
            id: "p-c",
            code: "C",
            name: "Shortest Path Grid Stream",
            title: "Shortest Path Grid Stream",
            score: 200,
            maxScore: 200,
            timeLimit: 2.0,
            memoryLimit: 512,
            description: "Find shortest path in a dynamic grid.",
          },
          {
            id: "p-d",
            code: "D",
            name: "Subtree Frequency Queries",
            title: "Subtree Frequency Queries",
            score: 250,
            maxScore: 250,
            timeLimit: 2.0,
            memoryLimit: 512,
            description: "Process subtree frequency range queries on a weighted tree.",
          },
        ],
      },
    },
    include: { problems: true },
  });

  // Seed submissions for c-1 if empty
  const c1SubsCount = await prisma.submission.count({ where: { contestId: c1.id } });
  if (c1SubsCount === 0 && c1.problems.length >= 4) {
    const pA = c1.problems.find((p) => p.code === "A")!;
    const pB = c1.problems.find((p) => p.code === "B")!;
    const pC = c1.problems.find((p) => p.code === "C")!;
    const pD = c1.problems.find((p) => p.code === "D")!;

    const c1Subs = [
      { userId: "u-1", userName: "Arun Kumar", contestId: c1.id, problemId: pA.id, problemCode: "A", verdict: "ACCEPTED", status: "ACCEPTED", score: 100, scoreAwarded: 100, language: "C++20", execTimeMs: 14, timeFormatted: "10:08", timestamp: new Date(baseTime + 8 * 60 * 1000) },
      { userId: "u-1", userName: "Arun Kumar", contestId: c1.id, problemId: pB.id, problemCode: "B", verdict: "ACCEPTED", status: "ACCEPTED", score: 150, scoreAwarded: 150, language: "C++20", execTimeMs: 28, timeFormatted: "10:22", timestamp: new Date(baseTime + 22 * 60 * 1000) },
      { userId: "u-1", userName: "Arun Kumar", contestId: c1.id, problemId: pC.id, problemCode: "C", verdict: "ACCEPTED", status: "ACCEPTED", score: 200, scoreAwarded: 200, language: "C++20", execTimeMs: 65, timeFormatted: "10:41", timestamp: new Date(baseTime + 41 * 60 * 1000) },
      { userId: "u-1", userName: "Arun Kumar", contestId: c1.id, problemId: pD.id, problemCode: "D", verdict: "ACCEPTED", status: "ACCEPTED", score: 250, scoreAwarded: 250, language: "C++20", execTimeMs: 112, timeFormatted: "11:18", timestamp: new Date(baseTime + 78 * 60 * 1000) },
      { userId: "u-2", userName: "Karthik Raja", contestId: c1.id, problemId: pA.id, problemCode: "A", verdict: "ACCEPTED", status: "ACCEPTED", score: 100, scoreAwarded: 100, language: "Python 3.11", execTimeMs: 42, timeFormatted: "10:14", timestamp: new Date(baseTime + 14 * 60 * 1000) },
      { userId: "u-2", userName: "Karthik Raja", contestId: c1.id, problemId: pB.id, problemCode: "B", verdict: "ACCEPTED", status: "ACCEPTED", score: 150, scoreAwarded: 150, language: "Python 3.11", execTimeMs: 58, timeFormatted: "10:31", timestamp: new Date(baseTime + 31 * 60 * 1000) },
      { userId: "u-2", userName: "Karthik Raja", contestId: c1.id, problemId: pC.id, problemCode: "C", verdict: "WRONG_ANSWER", status: "WRONG_ANSWER", score: 0, scoreAwarded: 0, language: "Python 3.11", execTimeMs: 80, timeFormatted: "10:42", timestamp: new Date(baseTime + 42 * 60 * 1000) },
      { userId: "u-2", userName: "Karthik Raja", contestId: c1.id, problemId: pC.id, problemCode: "C", verdict: "ACCEPTED", status: "ACCEPTED", score: 200, scoreAwarded: 200, language: "Python 3.11", execTimeMs: 71, timeFormatted: "10:49", timestamp: new Date(baseTime + 49 * 60 * 1000) },
      { userId: "u-3", userName: "Priya Sharma", contestId: c1.id, problemId: pA.id, problemCode: "A", verdict: "ACCEPTED", status: "ACCEPTED", score: 100, scoreAwarded: 100, language: "Java 21", execTimeMs: 120, timeFormatted: "10:18", timestamp: new Date(baseTime + 18 * 60 * 1000) },
      { userId: "u-3", userName: "Priya Sharma", contestId: c1.id, problemId: pB.id, problemCode: "B", verdict: "ACCEPTED", status: "ACCEPTED", score: 150, scoreAwarded: 150, language: "Java 21", execTimeMs: 145, timeFormatted: "10:38", timestamp: new Date(baseTime + 38 * 60 * 1000) },
      { userId: "u-3", userName: "Priya Sharma", contestId: c1.id, problemId: pC.id, problemCode: "C", verdict: "TIME_LIMIT_EXCEEDED", status: "TIME_LIMIT_EXCEEDED", score: 0, scoreAwarded: 0, language: "Java 21", execTimeMs: 2005, timeFormatted: "10:55", timestamp: new Date(baseTime + 55 * 60 * 1000) },
    ];
    for (const sub of c1Subs) {
      await prisma.submission.create({ data: sub });
    }
  }

  console.log("Database successfully seeded!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
