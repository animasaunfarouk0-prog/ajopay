import { Worker } from "bullmq";
import { connection, scheduleRecurringJobs } from "./queue.js";
import { sendReminders, processOverdue, autoPayout } from "./tasks.js";

const worker = new Worker(
  "maintenance",
  async (job) => {
    switch (job.name) {
      case "send-reminders":
        return sendReminders();
      case "process-overdue":
        return processOverdue();
      case "auto-payout":
        return autoPayout();
      default:
        throw new Error(`Unknown job ${job.name}`);
    }
  },
  { connection },
);

worker.on("completed", (job) => console.log(`[worker] ${job.name} done`));
worker.on("failed", (job, err) =>
  console.error(`[worker] ${job?.name} failed:`, err.message),
);

async function shutdown() {
  await worker.close();
  await connection.quit();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await scheduleRecurringJobs();
console.log("Worker started");
