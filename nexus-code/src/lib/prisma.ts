import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';

const url = process.env.DATABASE_URL || 'libsql://cs-club-hackerliongloi.aws-ap-south-1.turso.io';
const authToken = process.env.TURSO_AUTH_TOKEN || 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3ODc3NjIyNDgsImlkIjoiMDFhMDNlZWUtNmUwMS03Y2ZlLTgxNjEtMDkwNzMzNGY2MGI4Iiwia2lkIjoiZ2dBTUtEbWhTRGQ1a3E2SXBFOTdObVlhWjVBMHNxMU9jLW90anpWdHBmSSIsInJpZCI6ImQyYzJmODI3LWY1MGYtNDcwNi05OTNlLTI1YzU1ZjNjMDA0MyJ9.VbtbdgG4O6xQ0_Zi-BITKmVGeEVmSYGDZj1dX8j4Px5YJzfdtxJZ9aivRTYwsf9GMzjpgUQD6jaj9vJrtvpkBg';

const adapter = new PrismaLibSql({ url, authToken });

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;


