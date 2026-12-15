import { Capacitor } from "@capacitor/core";

/**
 * The Play Store app ("local edition"): no account and no cloud. Every boat lives only on the
 * device, in the app's own storage, so clearing a web browser's data never touches it.
 * Built with `npm run build:android`, which sets VITE_LOCAL_ONLY (see .env.android).
 */
export const LOCAL_ONLY = import.meta.env.VITE_LOCAL_ONLY === "true";

/** Running inside the installed Android app (not a browser). */
export const isNativeApp = Capacitor.isNativePlatform();
