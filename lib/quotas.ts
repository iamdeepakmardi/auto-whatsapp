// lib/quotas.ts
import { prisma } from "./db";
import { edgeCache } from "./cache";

/**
 * Checks if a client is active and has not expired.
 * Throws an error if invalid. (Cached for 60s)
 */
export async function validateClientStatus(clientId: string) {
  const client = await edgeCache.getOrSet(
    `client:status:${clientId}`,
    () =>
      prisma.client.findUnique({
        where: { id: clientId },
      }),
    { ttl: 60, tags: [`client:${clientId}`] },
  );

  if (!client) {
    throw new Error("Client account not found");
  }

  if (!client.isActive) {
    throw new Error("Client account is disabled");
  }

  if (client.expiresAt && client.expiresAt < new Date()) {
    throw new Error("Client account has expired");
  }

  return client;
}

/**
 * Verifies if the client can add another lead.
 * Throws an error if quota is exceeded.
 */
export async function checkLeadQuota(clientId: string, increment = 1) {
  const client = await validateClientStatus(clientId);

  if (client.maxLeads === null) return true;

  const currentCount = await prisma.lead.count({
    where: { clientId },
  });

  if (currentCount + increment > client.maxLeads) {
    throw new Error(
      `Lead quota limit reached (${client.maxLeads}). Cannot import or create more leads.`,
    );
  }

  return true;
}

/**
 * Verifies if the client can add another agent/user.
 * Throws an error if quota is exceeded.
 */
export async function checkAgentQuota(clientId: string) {
  const client = await validateClientStatus(clientId);

  if (client.maxAgents === null) return true;

  // Count users associated with client that are not super admin
  const currentCount = await prisma.user.count({
    where: {
      clientId,
      role: { in: ["CLIENT_ADMIN", "AGENT"] },
    },
  });

  if (currentCount >= client.maxAgents) {
    throw new Error(
      `Agent/User quota limit reached (${client.maxAgents}). Cannot add more users.`,
    );
  }

  return true;
}

/**
 * Verifies if the client can add another knowledge base document.
 * Throws an error if quota is exceeded.
 */
export async function checkKBDocQuota(clientId: string) {
  const client = await validateClientStatus(clientId);

  if (client.maxKBDocs === null) return true;

  const currentCount = await prisma.knowledgeBaseDoc.count({
    where: { clientId },
  });

  if (currentCount >= client.maxKBDocs) {
    throw new Error(
      `Knowledge Base Document limit reached (${client.maxKBDocs}). Cannot create more documents.`,
    );
  }

  return true;
}

/**
 * Verifies if the client has storage space left.
 * Throws an error if quota is exceeded.
 */
export async function checkStorageQuota(clientId: string, newFileSizeKB = 0) {
  const client = await validateClientStatus(clientId);

  if (client.maxStorageMB === null) return true;

  const docs = await prisma.knowledgeBaseDoc.findMany({
    where: { clientId },
    select: { fileSizeKB: true },
  });

  const currentSizeKB = docs.reduce(
    (acc, doc) => acc + (doc.fileSizeKB || 0),
    0,
  );
  const maxKB = client.maxStorageMB * 1024;

  if (currentSizeKB + newFileSizeKB > maxKB) {
    throw new Error(
      `Storage limit reached (${client.maxStorageMB} MB). Cannot upload more files.`,
    );
  }

  return true;
}
