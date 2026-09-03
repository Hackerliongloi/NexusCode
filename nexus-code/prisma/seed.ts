import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';

const url = process.env.DATABASE_URL || 'file:./dev.db';
const authToken = process.env.TURSO_AUTH_TOKEN || undefined;
const adapter = new PrismaLibSql({ url, authToken });
const prisma = new PrismaClient({ adapter });

async function main() {
  const contest = await prisma.contest.upsert({
    where: { code: 'SW2026A' },
    update: {},
    create: {
      code: 'SW2026A',
      name: 'Software Wing Selection 2026',
      title: 'Software Wing Selection 2026',
      description: 'Annual selection contest for the Software Wing.',
      startTime: new Date(),
      endTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // +2 hours
      problems: {
        create: [
          {
            code: 'A',
            name: 'Array Magic',
            title: 'Array Magic',
            description: 'You are given an array of N integers. You can perform a magical operation where you choose two adjacent elements and merge them into their sum. What is the minimum number of operations required to make all elements in the array equal?\n\n**Input Format:**\nThe first line contains T, the number of test cases.\nThe first line of each test case contains N.\nThe second line contains N space-separated integers.',
            timeLimit: 1.0,
            memoryLimit: 256,
            maxScore: 100,
            score: 100,
            testCases: {
              create: [
                { input: '2\n3\n1 2 3\n4\n2 2 2 2', expectedOutput: '2\n0', isHidden: false, points: 25 },
                { input: '1\n5\n1 1 1 1 1', expectedOutput: '0', isHidden: false, points: 25 },
                { input: '1\n4\n2 4 6 8', expectedOutput: '3', isHidden: true, points: 25 },
                { input: '1\n6\n1 2 3 1 2 3', expectedOutput: '4', isHidden: true, points: 25 }
              ]
            }
          },
          {
            code: 'B',
            name: 'Graph Escape',
            title: 'Graph Escape',
            description: 'You are trapped in a grid maze with N rooms. Calculate the minimum number of steps required to escape.\n\n**Input Format:**\nThe first line contains T, the number of test cases.\nEach test case starts with N, followed by N space-separated integers.',
            timeLimit: 2.0,
            memoryLimit: 512,
            maxScore: 100,
            score: 100,
            testCases: {
              create: [
                { input: '1\n3\n1 2 3', expectedOutput: '2', isHidden: false, points: 25 },
                { input: '1\n4\n1 2 3 4', expectedOutput: '3', isHidden: false, points: 25 },
                { input: '2\n2\n5 5\n5\n10 20 30 40 50', expectedOutput: '1\n4', isHidden: true, points: 25 },
                { input: '1\n1\n100', expectedOutput: '0', isHidden: true, points: 25 }
              ]
            }
          }
        ]
      }
    }
  });

  console.log('Seeded Contest:', contest.code);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
