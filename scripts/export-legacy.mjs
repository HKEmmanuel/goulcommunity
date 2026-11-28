/**
 * Exports every table of the legacy SQLite database to JSON.
 *
 * The Laravel importer (`php artisan goul:import-legacy`) consumes the result,
 * preserving every identifier and relationship. Read-only with respect to the
 * legacy database.
 *
 * Usage: node scripts/export-legacy.mjs
 */
import { PrismaClient } from '@prisma/client';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const prisma = new PrismaClient();

// Dependency order: parents before children.
const TABLES = [
  ['users', () => prisma.user.findMany()],
  ['categories', () => prisma.category.findMany()],
  ['institutions', () => prisma.institution.findMany()],
  ['clubs', () => prisma.club.findMany()],
  ['roles', () => prisma.role.findMany()],
  ['permissions', () => prisma.permission.findMany()],
  ['role_permissions', () => prisma.rolePermission.findMany()],
  ['user_page_roles', () => prisma.userPageRole.findMany()],
  ['user_page_role_permissions', () => prisma.userPageRolePermission.findMany()],
  ['club_affiliation_requests', () => prisma.clubAffiliationRequest.findMany()],
  ['subscriptions', () => prisma.subscription.findMany()],
  ['posts', () => prisma.post.findMany()],
  ['notifications', () => prisma.notification.findMany()],
  ['read_receipts', () => prisma.readReceipt.findMany()],
  ['reports', () => prisma.report.findMany()],
  ['audit_logs', () => prisma.auditLog.findMany()],
];

const output = {
  exportedAt: new Date().toISOString(),
  source: process.env.DATABASE_URL ?? 'file:./dev.db',
  tables: {},
};

for (const [name, query] of TABLES) {
  const rows = await query();
  output.tables[name] = rows;
  console.log(`${name.padEnd(30)} ${String(rows.length).padStart(6)} rows`);
}

const target = resolve(process.cwd(), 'backend/database/legacy/export.json');
await mkdir(dirname(target), { recursive: true });
await writeFile(target, JSON.stringify(output, null, 2), 'utf8');

console.log(`\nWritten to ${target}`);
await prisma.$disconnect();
