/**
 * Offline migration generator (SQLite).
 *
 * Normally you create migrations with `npx prisma migrate dev`. That command
 * needs Prisma's native schema engine, which is downloaded from
 * binaries.prisma.sh. Some locked-down environments (CI sandboxes, corporate
 * networks) cannot reach that host. This script reads prisma/schema.prisma and
 * writes the equivalent SQLite DDL in the same format Prisma emits, so the
 * project can always be bootstrapped.
 *
 * Usage:  npm run db:gen-migration -- <name>
 *
 * It writes prisma/migrations/<timestamp>_<name>/migration.sql containing a
 * FULL schema creation script, and is therefore only meant for the initial
 * migration. Later schema changes should use `prisma migrate dev`.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";

type Field = {
  name: string;
  type: string;
  optional: boolean;
  list: boolean;
  attrs: string;
};
type Model = { name: string; fields: Field[]; blockAttrs: string[] };

const root = path.resolve(__dirname, "..");
const schemaPath = path.join(root, "prisma/schema.prisma");
const src = readFileSync(schemaPath, "utf8");

const enums = new Set<string>();
for (const m of src.matchAll(/^enum\s+(\w+)\s*\{/gm)) enums.add(m[1]);

const models: Model[] = [];
for (const m of src.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)) {
  const fields: Field[] = [];
  const blockAttrs: string[] = [];
  for (const raw of m[2].split("\n")) {
    const line = raw.replace(/\/\/.*$/, "").trim();
    if (!line) continue;
    if (line.startsWith("@@")) {
      blockAttrs.push(line);
      continue;
    }
    const f = line.match(/^(\w+)\s+(\w+)(\[\])?(\?)?\s*(.*)$/);
    if (!f) throw new Error(`Cannot parse line in model ${m[1]}: ${line}`);
    fields.push({
      name: f[1],
      type: f[2],
      list: !!f[3],
      optional: !!f[4],
      attrs: f[5] ?? "",
    });
  }
  models.push({ name: m[1], fields, blockAttrs });
}
const modelNames = new Set(models.map((m) => m.name));

const SQL_TYPES: Record<string, string> = {
  String: "TEXT",
  Int: "INTEGER",
  BigInt: "BIGINT",
  Boolean: "BOOLEAN",
  DateTime: "DATETIME",
  Float: "REAL",
};

const q = (s: string) => `"${s}"`;
const isScalar = (f: Field) =>
  !f.list && (f.type in SQL_TYPES || enums.has(f.type));

function defaultSql(f: Field): string {
  const d = f.attrs.match(/@default\(((?:[^()]|\([^()]*\))*)\)/);
  if (!d) return "";
  const v = d[1].trim();
  if (/^(cuid|uuid|autoincrement)\(/.test(v)) return "";
  if (v === "now()") return " DEFAULT CURRENT_TIMESTAMP";
  if (/^".*"$/.test(v)) return ` DEFAULT '${v.slice(1, -1).replace(/'/g, "''")}'`;
  if (v === "true" || v === "false" || /^-?\d+(\.\d+)?$/.test(v)) return ` DEFAULT ${v}`;
  if (enums.has(f.type) && /^\w+$/.test(v)) return ` DEFAULT '${v}'`;
  throw new Error(`Unsupported default ${v} on ${f.name}`);
}

function listArg(attr: string, key: string): string[] {
  const m = attr.match(new RegExp(`${key}:\\s*\\[([^\\]]*)\\]`));
  return m ? m[1].split(",").map((s) => s.trim()).filter(Boolean) : [];
}

const tables: string[] = [];
const indexes: string[] = [];

for (const model of models) {
  const cols: string[] = [];
  const pkFields: string[] = [];
  const constraints: string[] = [];
  const scalarFields = model.fields.filter(isScalar);

  const compositeId = model.blockAttrs.find((a) => a.startsWith("@@id"));
  const compositePk = compositeId ? listArg(compositeId, "") : [];
  void compositePk;

  for (const f of scalarFields) {
    const isId = /@id\b/.test(f.attrs);
    const auto = /@default\(autoincrement\(\)\)/.test(f.attrs);
    let col = `${q(f.name)} ${enums.has(f.type) ? "TEXT" : SQL_TYPES[f.type]}`;
    if (!f.optional) col += " NOT NULL";
    if (isId) {
      if (auto) col = `${q(f.name)} INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT`;
      else col += " PRIMARY KEY";
    }
    col += defaultSql(f);
    cols.push(col);
    if (isId) pkFields.push(f.name);
  }

  for (const f of model.fields) {
    const rel = f.attrs.match(/@relation\(([^)]*)\)/);
    if (!rel || !modelNames.has(f.type) || f.list) continue;
    const fromFields = listArg(rel[1], "fields");
    const toFields = listArg(rel[1], "references");
    if (!fromFields.length) continue;
    const onDelete = rel[1].match(/onDelete:\s*(\w+)/)?.[1];
    const od =
      onDelete === "Cascade"
        ? "CASCADE"
        : onDelete === "SetNull"
          ? "SET NULL"
          : onDelete === "Restrict"
            ? "RESTRICT"
            : f.optional
              ? "SET NULL"
              : "RESTRICT";
    constraints.push(
      `CONSTRAINT ${q(`${model.name}_${fromFields.join("_")}_fkey`)} FOREIGN KEY (${fromFields
        .map(q)
        .join(", ")}) REFERENCES ${q(f.type)} (${toFields.map(q).join(", ")}) ON DELETE ${od} ON UPDATE CASCADE`,
    );
  }

  tables.push(
    `-- CreateTable\nCREATE TABLE ${q(model.name)} (\n    ${[...cols, ...constraints].join(",\n    ")}\n);`,
  );

  for (const f of scalarFields) {
    if (/@unique\b/.test(f.attrs)) {
      indexes.push(
        `-- CreateIndex\nCREATE UNIQUE INDEX ${q(`${model.name}_${f.name}_key`)} ON ${q(model.name)}(${q(f.name)});`,
      );
    }
  }
  for (const a of model.blockAttrs) {
    const cols2 = listArg(a, "").length ? listArg(a, "") : (a.match(/\(\[([^\]]*)\]/)?.[1].split(",").map((s) => s.trim()) ?? []);
    if (a.startsWith("@@unique")) {
      indexes.push(
        `-- CreateIndex\nCREATE UNIQUE INDEX ${q(`${model.name}_${cols2.join("_")}_key`)} ON ${q(model.name)}(${cols2.map(q).join(", ")});`,
      );
    } else if (a.startsWith("@@index")) {
      indexes.push(
        `-- CreateIndex\nCREATE INDEX ${q(`${model.name}_${cols2.join("_")}_idx`)} ON ${q(model.name)}(${cols2.map(q).join(", ")});`,
      );
    }
  }
}

const name = (process.argv[2] ?? "init").replace(/[^a-z0-9_]/gi, "_");
const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const migrationsDir = path.join(root, "prisma/migrations");
if (existsSync(migrationsDir) && readdirSync(migrationsDir).some((d) => /^\d{14}_/.test(d))) {
  console.error(
    "prisma/migrations already contains a migration. This offline generator only creates the initial schema.\n" +
      "Use `npx prisma migrate dev` for further changes, or delete prisma/migrations to regenerate.",
  );
  process.exit(1);
}
const dir = path.join(migrationsDir, `${stamp}_${name}`);
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, "migration.sql"), [...tables, ...indexes].join("\n\n") + "\n");
writeFileSync(
  path.join(migrationsDir, "migration_lock.toml"),
  "# Please do not edit this file manually\n# It should be added in your version-control system (e.g., Git)\nprovider = \"sqlite\"\n",
);
console.log(`Created ${path.relative(root, dir)}/migration.sql (${models.length} tables)`);
