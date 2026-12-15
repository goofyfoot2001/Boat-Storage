import type { CapacitorConfig } from "@capacitor/cli";

// The Android app (Play Store). Its web part is the same app, built in local-only mode
// (`npm run build:android`): no sign-in, and every boat is saved on the phone itself.
const config: CapacitorConfig = {
  appId: "com.boatstoragemanager.app",
  appName: "Boat Storage Manager",
  webDir: "dist",
  android: {
    // Release builds are made by .github/workflows/android.yml.
    allowMixedContent: false,
  },
};

export default config;
