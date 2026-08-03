// temp/check-outbound.ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function check() {
  try {
    const jobs = await prisma.$queryRawUnsafe(`
      SELECT id, name, state, started_on, completed_on, output 
      FROM pgboss_dev.job 
      WHERE name = 'outbound-message'
      ORDER BY created_on DESC 
      LIMIT 5;
    `);
    console.log("pgboss_dev outbound-message jobs:");
    console.log(JSON.stringify(jobs, null, 2));

    const messages = await prisma.message.findMany({
      where: { conversationId: "cmsawkcx7000fmwqmzhxe5j8z" },
      orderBy: { timestamp: "desc" },
      take: 5,
    });
    console.log("Last 5 conversation messages in DB:");
    console.log(JSON.stringify(messages, null, 2));
  } catch (err) {
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
}

check();
