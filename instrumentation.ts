// instrumentation.ts
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      console.log("🏁 Initializing backend services on server boot...");
      const { startQueue } = await import("@/lib/queues/boss");
      const { registerWorkers } = await import("@/lib/queues/workers");

      // Start the task queue and register worker event handlers
      await startQueue();
      await registerWorkers();
      console.log("🏁 Backend services initialized successfully.");
    } catch (error) {
      console.error(
        "❌ Failed to run instrumentation server-start hook:",
        error,
      );
    }
  }
}
