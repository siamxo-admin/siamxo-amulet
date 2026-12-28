import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const dbPassword = process.env.SUPABASE_DB_PASSWORD;
const directUrl = process.env.DATABASE_URL;

if (!directUrl && (!supabaseUrl || !dbPassword)) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_DB_PASSWORD in .env.local");
  process.exit(1);
}

const projectRef = supabaseUrl
  ? new URL(supabaseUrl).hostname.split(".")[0]
  : "";

const candidates = directUrl
  ? [{ label: "DATABASE_URL", config: { connectionString: directUrl, ssl: { rejectUnauthorized: false } } }]
  : [
      {
        label: "direct-db",
        config: {
          host: `db.${projectRef}.supabase.co`,
          port: 5432,
          database: "postgres",
          user: "postgres",
          password: dbPassword,
          ssl: { rejectUnauthorized: false },
          connectionTimeoutMillis: 8000,
        },
      },
      {
        label: "pooler-ap-southeast-2-aws0-session",
        config: {
          host: "aws-0-ap-southeast-2.pooler.supabase.com",
          port: 5432,
          database: "postgres",
          user: `postgres.${projectRef}`,
          password: dbPassword,
          ssl: { rejectUnauthorized: false },
          connectionTimeoutMillis: 8000,
        },
      },
      {
        label: "pooler-ap-southeast-1-aws0-session",
        config: {
          host: "aws-0-ap-southeast-1.pooler.supabase.com",
          port: 5432,
          database: "postgres",
          user: `postgres.${projectRef}`,
          password: dbPassword,
          ssl: { rejectUnauthorized: false },
          connectionTimeoutMillis: 8000,
        },
      },
      {
        label: "pooler-ap-southeast-1-aws1-session",
        config: {
          host: "aws-1-ap-southeast-1.pooler.supabase.com",
          port: 5432,
          database: "postgres",
          user: `postgres.${projectRef}`,
          password: dbPassword,
          ssl: { rejectUnauthorized: false },
          connectionTimeoutMillis: 8000,
        },
      },
      {
        label: "pooler-ap-southeast-1-aws0-tx",
        config: {
          host: "aws-0-ap-southeast-1.pooler.supabase.com",
          port: 6543,
          database: "postgres",
          user: `postgres.${projectRef}`,
          password: dbPassword,
          ssl: { rejectUnauthorized: false },
          connectionTimeoutMillis: 8000,
        },
      },
    ];

async function connectFirstWorking() {
  const errors = [];
  for (const item of candidates) {
    const client = new Client(item.config);
    try {
      await client.connect();
      console.log(`Connected to Supabase Postgres via ${item.label}`);
      return client;
    } catch (err) {
      errors.push(`${item.label}: ${err.message}`);
      try {
        await client.end();
      } catch {
        // ignore
      }
    }
  }
  throw new Error(`Could not connect to Supabase Postgres:\n  - ${errors.join("\n  - ")}`);
}

async function main() {
  const client = await connectFirstWorking();
  try {
    const dir = path.resolve("supabase");
    const files = fs
      .readdirSync(dir)
      .filter((f) => /^\d{3}_.+\.sql$/.test(f))
      .sort();

    // Auto-resolve any duplicate display_name before 004 unique index runs
    const dupRes = await client.query(`
      select lower(btrim(display_name)) as norm, array_agg(id order by created_at asc) as ids
      from public.profiles
      group by 1
      having count(*) > 1
    `);
    for (const row of dupRes.rows) {
      const ids = row.ids.slice(1);
      for (const dupId of ids) {
        await client.query(
          `update public.profiles set display_name = display_name || ' (' || left(id::text, 4) || ')' where id = $1`,
          [dupId]
        );
        console.log(`Disambiguated duplicate display_name for profile ${dupId}`);
      }
    }

    for (const file of files) {
      const sql = fs.readFileSync(path.join(dir, file), "utf8");
      console.log(`Running ${file}...`);
      await client.query(sql);
      console.log(`  OK: ${file}`);
    }

    // Verify key columns exist on profiles & reports
    const cols = await client.query(`
      select table_name, column_name
      from information_schema.columns
      where table_schema = 'public'
        and table_name in ('profiles', 'reports')
      order by table_name, ordinal_position
    `);
    const grouped = {};
    for (const r of cols.rows) {
      grouped[r.table_name] = grouped[r.table_name] || [];
      grouped[r.table_name].push(r.column_name);
    }
    console.log("Verified columns:");
    for (const [tbl, list] of Object.entries(grouped)) {
      console.log(`  ${tbl}: ${list.join(", ")}`);
    }

    // Notify PostgREST to reload schema cache
    await client.query("notify pgrst, 'reload schema'");
    console.log("Reloaded Supabase PostgREST schema cache.");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
