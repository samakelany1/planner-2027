import admin from "firebase-admin";

const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
if (!raw) throw new Error("Missing FIREBASE_SERVICE_ACCOUNT_JSON secret");

const serviceAccount = JSON.parse(raw);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();
const messaging = admin.messaging();

const now = new Date();
const lowerBound = new Date(now.getTime() - 60 * 60 * 1000);
const isoDay = (date) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit"
}).format(date);
const dueDate = (date, time) => {
  // Construct the scheduled wall-clock time in Riyadh (UTC+3).
  return new Date(`${date}T${time}:00+03:00`);
};

const snapshots = await db.collectionGroup("planner").get();
let sentCount = 0;
let skippedCount = 0;

for (const snap of snapshots.docs) {
  if (snap.id !== "current") continue;
  const ownerRef = snap.ref.parent.parent;
  if (!ownerRef) continue;
  const data = snap.data();
  const reminders = Array.isArray(data.reminders) ? data.reminders : [];
  if (!reminders.length) continue;

  const tokenSnap = await ownerRef.collection("pushTokens").where("enabled", "==", true).get();
  const tokens = tokenSnap.docs.map((d) => ({ ref: d.ref, token: d.get("token") })).filter((x) => x.token);
  if (!tokens.length) continue;

  let changed = false;
  const updatedReminders = [...reminders];

  for (let i = 0; i < reminders.length; i++) {
    const reminder = reminders[i];
    if (!reminder?.date || !reminder?.time || !reminder?.title) continue;
    const key = `${reminder.date} ${reminder.time}`;
    if (reminder.sentKey === key) continue;
    const due = dueDate(reminder.date, reminder.time);
    if (Number.isNaN(due.getTime()) || due > now || due < lowerBound) continue;

    const message = {
      tokens: tokens.map((x) => x.token),
      notification: { title: "بلانر 2027 🔔", body: String(reminder.title) },
      data: { url: "/", reminderId: String(reminder.id ?? "") },
      webpush: { fcmOptions: { link: "/" }, notification: { icon: "/icon-192.png", badge: "/icon-192.png" } }
    };
    const result = await messaging.sendEachForMulticast(message);
    sentCount += result.successCount;
    skippedCount += result.failureCount;

    // Remove expired/invalid device tokens so future runs do not keep retrying them.
    const invalidCodes = new Set(["messaging/invalid-registration-token", "messaging/registration-token-not-registered"]);
    for (let j = 0; j < result.responses.length; j++) {
      const code = result.responses[j].error?.code;
      if (code && invalidCodes.has(code)) {
        await tokens[j].ref.delete().catch(() => {});
      }
    }

    if (result.successCount > 0) {
      updatedReminders[i] = { ...reminder, sentKey: key };
      changed = true;
    }
  }

  if (changed) await snap.ref.update({ reminders: updatedReminders });
}

console.log(`Push run complete. Sent: ${sentCount}; failed: ${skippedCount}; checked at ${now.toISOString()} (Riyadh day ${isoDay(now)}).`);
