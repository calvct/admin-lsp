import { db } from "./src/db";
import { users, lsps, skemas } from "./src/db/schema";
import { createLetterCore, setStatusCore } from "./src/lib/letter-service";
import { eq } from "drizzle-orm";
const add = (iso: string, n: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
(async () => {
  const a = (
    await db.select().from(users).where(eq(users.username, "po001-a"))
  )[0] as any;
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  const mk = async (code: string, tuk: string, days: number) => {
    const [l] = await db.select().from(lsps).where(eq(lsps.code, code));
    const [s] = await db.select().from(skemas).where(eq(skemas.lspId, l.id));
    return createLetterCore(a, {
      lspId: l.id,
      skemaId: s.id,
      tukName: tuk,
      tukLetterNo: "1/X",
      tukLetterDate: today,
      letterDate: today,
      examDate: add(today, days),
      timeStart: "08:00",
      untilDone: true,
      participants: 2,
      lateAck: true,
    }) as any;
  };
  await mk("EDUTRAIN", "PT. Nusantara Traisser", 5);
  const r = await mk("ENERGI", "PT. Cendekia Azza Cemerlang", 9);
  await mk("K3", "PT Sinergi Safetypreneur Multiusaha", 15);
  await setStatusCore(a, r.id, "ditunda", "tes");
  console.log(today);
  process.exit(0);
})();
