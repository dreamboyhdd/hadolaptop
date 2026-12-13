export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startAutoFlashSaleScheduler } = await import("./lib/auto-flash-sale");
    startAutoFlashSaleScheduler();
  }
}
