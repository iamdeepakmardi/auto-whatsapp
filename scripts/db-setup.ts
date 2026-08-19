// scripts/db-setup.ts
import { Client } from "pg";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("❌ DATABASE_URL is not set in environment variables");
  process.exit(1);
}

async function runSetup() {
  const client = new Client({ connectionString });

  try {
    console.log("🔌 Connecting to Supabase database...");
    await client.connect();
    console.log("✅ Connected.");

    // 1. Enable pgvector extension (should already be done by Prisma, but let's double check)
    console.log("checking pgvector extension...");
    await client.query("CREATE EXTENSION IF NOT EXISTS vector;");
    console.log("✅ pgvector extension verified.");

    // 2. Create the index for vector search
    console.log("Creating cosine similarity index on knowledge_base_docs...");
    try {
      await client.query(`
        CREATE INDEX IF NOT EXISTS kb_docs_embedding_idx 
        ON "knowledge_base_docs" 
        USING ivfflat (embedding vector_cosine_ops) 
        WITH (lists = 50);
      `);
      console.log("✅ Vector index verified.");
    } catch (e) {
      const errMessage = e instanceof Error ? e.message : String(e);
      console.log(`⚠️ Notice on index creation: ${errMessage}`);
    }

    // 3. Configure Supabase Realtime replication publication
    console.log("Checking and configuring Supabase Realtime publication...");
    try {
      // Create publication if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
            CREATE PUBLICATION supabase_realtime;
          END IF;
        END $$;
      `);

      // Add tables to publication. Since pg doesn't have a clean "ADD TABLE IF NOT EXISTS",
      // we check first or run them individually and catch errors.
      const tables = ["leads", "conversations", "messages"];
      for (const table of tables) {
        try {
          await client.query(
            `ALTER PUBLICATION supabase_realtime ADD TABLE "${table}";`,
          );
          console.log(
            `✅ Added table "${table}" to supabase_realtime publication.`,
          );
        } catch (err) {
          const error = err instanceof Error ? err : new Error(String(err));
          if (error.message.includes("already exists in publication")) {
            console.log(
              `ℹ️ Table "${table}" is already in supabase_realtime publication.`,
            );
          } else {
            console.warn(
              `⚠️ Warning adding table "${table}" to replication: ${error.message}`,
            );
          }
        }
      }
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      console.error(`❌ Failed to configure Realtime: ${error.message}`);
    }

    // 4. Create Supabase Storage bucket "kb-media" and setup RLS policies
    console.log("Checking and configuring Supabase Storage bucket...");
    try {
      // Ensure the bucket exists
      await client.query(`
        INSERT INTO storage.buckets (id, name, public)
        VALUES ('kb-media', 'kb-media', true)
        ON CONFLICT (id) DO NOTHING;
      `);
      console.log("✅ Storage bucket 'kb-media' verified.");
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      console.error(
        `⚠️ Failed to verify/create 'kb-media' bucket: ${error.message}`,
      );
    }

    // Attempt to configure policies individually
    const policies = [
      {
        name: "Public Read Access on kb-media",
        sql: `CREATE POLICY "Public Read Access on kb-media" ON storage.objects FOR SELECT TO public USING (bucket_id = 'kb-media')`,
      },
      {
        name: "Public Insert Access on kb-media",
        sql: `CREATE POLICY "Public Insert Access on kb-media" ON storage.objects FOR INSERT TO public WITH CHECK (bucket_id = 'kb-media')`,
      },
      {
        name: "Public Update Access on kb-media",
        sql: `CREATE POLICY "Public Update Access on kb-media" ON storage.objects FOR UPDATE TO public USING (bucket_id = 'kb-media')`,
      },
      {
        name: "Public Delete Access on kb-media",
        sql: `CREATE POLICY "Public Delete Access on kb-media" ON storage.objects FOR DELETE TO public USING (bucket_id = 'kb-media')`,
      },
    ];

    for (const policy of policies) {
      try {
        console.log(`Configuring policy: ${policy.name}...`);
        await client.query(
          `DROP POLICY IF EXISTS "${policy.name}" ON storage.objects;`,
        );
        await client.query(policy.sql);
        console.log(`✅ Policy '${policy.name}' verified.`);
      } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        console.warn(
          `⚠️ Failed to set policy '${policy.name}': ${error.message}`,
        );
      }
    }

    console.log("🎉 Database setup complete!");
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("❌ Database setup failed:", error.message);
  } finally {
    await client.end();
  }
}

runSetup();
