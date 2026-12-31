const ICON_URL = "/icons/icon.svg";

export function notificationSupport() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function notificationPermission() {
  return notificationSupport() ? Notification.permission : "unsupported";
}

export async function requestNotificationPermission() {
  if (!notificationSupport()) throw new Error("This browser does not support notifications.");
  if (!window.isSecureContext) throw new Error("Notifications need an https connection or localhost.");
  return Notification.requestPermission();
}

async function getRegistration() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.getRegistration();
  } catch (error) {
    return null;
  }
}

export async function showAppNotification(title, options = {}) {
  if (notificationPermission() !== "granted") return false;
  const registration = await getRegistration();
  if (registration?.showNotification) {
    try {
      await registration.showNotification(title, { icon: ICON_URL, badge: ICON_URL, ...options });
      return true;
    } catch (error) {
      /* fall through to the page-level Notification API */
    }
  }
  try {
    new Notification(title, { icon: ICON_URL, ...options });
    return true;
  } catch (error) {
    return false;
  }
}

export async function sendTestNotification() {
  if (notificationPermission() !== "granted") {
    throw new Error("Allow notifications in your browser first.");
  }
  const shown = await showAppNotification("Walk With Me reminders are on", {
    body: "Daily bread for the road. This is a test. You will get one gentle reminder each day at your chosen time.",
    tag: "selah-test",
  });
  if (!shown) throw new Error("The browser did not show the notification.");
}

/** Milliseconds from now until the next time-of-day ("HH:MM"). */
export function delayUntilNext(timeValue) {
  const [hours, minutes] = String(timeValue || "07:00")
    .split(":")
    .map(Number);
  const now = new Date();
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    Number.isFinite(hours) ? hours : 7,
    Number.isFinite(minutes) ? minutes : 0,
    0,
    0
  );
  if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
  return Math.max(1000, target.getTime() - now.getTime());
}
