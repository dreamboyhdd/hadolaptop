export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const [
      { ensureSqliteWalMode },
      { startAutoFlashSaleScheduler },
      { initRedisChatBridge },
      { startBackgroundJobWorker },
    ] = await Promise.all([
      import("./lib/prisma"),
      import("./lib/auto-flash-sale"),
      import("./lib/chat-bus"),
      import("./lib/job-queue"),
    ]);

    await ensureSqliteWalMode();
    await initRedisChatBridge().catch(() => undefined);
    startBackgroundJobWorker();
    startAutoFlashSaleScheduler();
  }
}
