// instrumentation.ts
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Only run workers inside Next.js process in production.
    // In development, we run them in a separate terminal via scripts/run-workers.ts
    // to prevent Next.js Turbopack compiler worker threads from hijacking queue jobs.
    try {
      console.log("🏁 Initializing backend queue on server boot...");
      const { startQueue } = await import("@/lib/queues/boss");

      // Start the task queue so boss.send() works (opens database connection)
      await startQueue();

      // Only run worker handlers inside Next.js process in production.
      // In development, we run them in a separate terminal via scripts/run-workers.ts
      if (process.env.NODE_ENV === "production") {
        const { registerWorkers } = await import("@/lib/queues/workers");
        await registerWorkers();
        console.log("🏁 Backend workers registered successfully (production).");
      } else {
        console.log(
          "🏁 Queue active. Workers disabled in Next.js process for dev mode.",
        );
      }
    } catch (error) {
      console.error(
        "❌ Failed to run instrumentation server-start hook:",
        error,
      );
    }
  }
}
