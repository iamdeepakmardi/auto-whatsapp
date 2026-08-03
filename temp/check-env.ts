// temp/check-env.ts
import * as dotenv from "dotenv";
import * as path from "path";
import { PrismaClient } from "@prisma/client";

dotenv.config({ path: path.join(process.cwd(), ".env") });

async function check() {
  console.log("DATABASE_URL from env:", process.env.DATABASE_URL?.slice(0, 30));
  
  const prisma = new PrismaClient();
  try {
    const count = await prisma.$queryRawUnsafe("SELECT count(*) FROM pgboss_dev.job;");
    console.log("Count of jobs in pgboss_dev.job:", count);
  } catch (e: any) {
    console.log("Failed to query pgboss_dev.job:", e.message);
  } finally {
    await prisma.$disconnect();
  }
}

check();
