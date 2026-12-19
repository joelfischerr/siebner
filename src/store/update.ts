import { useSyncExternalStore } from "react";

const CHECK_EVERY_MS = 60 * 60 * 1000;

/** A newer version that is fully downloaded and waiting to take over. */
let waiting: ServiceWorker | null = null;
const listeners = new Set<() => void>();

function found(worker: ServiceWorker | null) {
  // Without a controller this is the very first install, not an update.
  if (!worker || !navigator.serviceWorker.controller) return;
  waiting = worker;
  listeners.forEach((l) => l());
}

/** Makes the app work offline and looks for new versions, on opening and when someone returns to it. */
export function watchForUpdates(): () => void {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return () => {};
  let registration: ServiceWorkerRegistration | undefined;
  let checked = Date.now();

  navigator.serviceWorker.register(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/sw.js`).then((r) => {
    registration = r;
    found(r.waiting);
    r.addEventListener("updatefound", () => {
      const worker = r.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed") found(worker);
      });
    });
  }, () => {});

  const onReturn = () => {
    if (document.visibilityState !== "visible" || Date.now() - checked < CHECK_EVERY_MS) return;
    checked = Date.now();
    registration?.update().catch(() => {}); // Offline. It tries again later.
  };
  document.addEventListener("visibilitychange", onReturn);
  return () => document.removeEventListener("visibilitychange", onReturn);
}

/** Only true once the new version is ready, so updating is instant and works offline. */
export const useUpdateReady = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => waiting !== null,
    () => false,
  );

export function applyUpdate() {
  let done = false;
  const reload = () => {
    if (done) return;
    done = true;
    window.location.reload();
  };
  navigator.serviceWorker.addEventListener("controllerchange", reload);
  waiting?.postMessage("update");
  setTimeout(reload, 3000); // In case the browser never reports the change.
}
