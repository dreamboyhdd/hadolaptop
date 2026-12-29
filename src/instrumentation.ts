export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const [{ ensureSqliteWalMode }, { startAutoFlashSaleScheduler }, { initRedisChatBridge }] =
      await Promise.all([
        import("./lib/prisma"),
        import("./lib/auto-flash-sale"),
        import("./lib/chat-bus"),
      ]);

    await ensureSqliteWalMode();
    await initRedisChatBridge().catch(() => undefined);
    startAutoFlashSaleScheduler();
  }
}
