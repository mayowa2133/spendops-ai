const API_URL = process.env.API_URL ?? "http://localhost:4000";
const CRON_INTERVAL_MS = Number(process.env.CRON_INTERVAL_MS ?? "600000");
const TOKEN = process.env.WORKER_TOKEN ?? "";

async function runReminderTick() {
  if (!TOKEN) {
    console.warn("[worker] WORKER_TOKEN not set; skipping reminders.");
    return;
  }

  try {
    const response = await fetch(`${API_URL}/approvals/reminders/run`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}` },
    });
    if (!response.ok) {
      console.warn("[worker] Reminder run failed", await response.text());
      return;
    }
    const payload = await response.json();
    console.log("[worker] reminders", payload.data);
  } catch (error) {
    console.error("[worker] reminder tick failed", error);
  }
}

console.log(
  `[worker] starting reminders loop every ${CRON_INTERVAL_MS / 1000}s`,
);
runReminderTick();
setInterval(runReminderTick, CRON_INTERVAL_MS);
