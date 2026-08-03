// temp/check-jobs.ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function checkMessage() {
  try {
    const msg = await prisma.message.findUnique({
      where: { id: "cmsawkdec000hmwqms9kyh7yg" },
      include: {
        conversation: {
          include: {
            lead: true,
            client: {
              include: {
                whatsAppConfig: true
              }
            }
          }
        }
      }
    });
    console.log("Message details from database:");
    console.log(JSON.stringify(msg, null, 2));
  } catch (error) {
    console.error("Failed to query message:", error);
  } finally {
    await prisma.$disconnect();
  }
}

checkMessage();
