import { prisma } from "../lib/prisma.js";
import { payoutCycle } from "../modules/cycles/cycles.service.js";
import { changeTrust, DEFAULT_PENALTY } from "../modules/trust/trust.service.js";
import { audit } from "../modules/audit/audit.service.js";

// JOB 1: remind members who have not paid and whose due date is within 24 hours.
export async function sendReminders() {
  const now = new Date();
  const soon = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const cycles = await prisma.cycle.findMany({
    where: { status: "COLLECTING", dueDate: { gte: now, lte: soon } },
    include: {
      group: { include: { members: { include: { user: true } } } },
      contributions: { select: { userId: true } },
    },
  });

  for (const cycle of cycles) {
    const paid = new Set(cycle.contributions.map((c) => c.userId));
    for (const m of cycle.group.members.filter((m) => !paid.has(m.userId))) {
      // Prevent sending duplicate reminders every hour during the 24h window
      const key = `${cycle.id}:${m.userId}`;
      const alreadySent = await prisma.auditLog.findFirst({
        where: { action: "REMINDER_SENT", entityId: key },
      });
      if (alreadySent) continue;

      // Plug a real email or SMS provider in here (Resend, Nodemailer, Termii).
      console.log(
        `[reminder] ${m.user.email}: pay ${cycle.group.contributionAmount} kobo`,
      );
      await audit(null, "REMINDER_SENT", "Cycle", key, {
        cycleId: cycle.id,
        userId: m.userId,
      });
    }
  }
}

// JOB 2: members who missed the due date lose trust, ONCE per cycle.
export async function processOverdue() {
  const cycles = await prisma.cycle.findMany({
    where: { status: "COLLECTING", dueDate: { lt: new Date() } },
    include: {
      group: { include: { members: true } },
      contributions: { select: { userId: true } },
    },
  });

  for (const cycle of cycles) {
    const paid = new Set(cycle.contributions.map((c) => c.userId));
    for (const m of cycle.group.members.filter((m) => !paid.has(m.userId))) {
      // This job runs every hour. The audit log is our "already penalised?" memory,
      // otherwise a member would lose 20 points every single hour.
      const key = `${cycle.id}:${m.userId}`;
      const done = await prisma.auditLog.findFirst({
        where: { action: "DEFAULT_PENALTY", entityId: key },
      });
      if (done) continue;

      await prisma.$transaction(async (tx) => {
        await changeTrust(tx, m.userId, DEFAULT_PENALTY);
      });
      await audit(null, "DEFAULT_PENALTY", "Cycle", key, {
        cycleId: cycle.id,
        userId: m.userId,
      });
    }
  }
}

// JOB 3: pay out any cycle that is ready, so the admin does not have to remember.
export async function autoPayout() {
  const ready = await prisma.cycle.findMany({
    where: { status: "READY_FOR_PAYOUT" },
  });

  for (const cycle of ready) {
    try {
      await payoutCycle(cycle.id, "SYSTEM");
    } catch (err) {
      // One failing cycle must not stop the others.
      console.error(`[auto-payout] cycle ${cycle.id} failed`, err);
    }
  }
}
