import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { LOCAL_ONLY } from "../lib/edition";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

if (!LOCAL_ONLY && (!url || !key)) {
  throw new Error("Missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY. See .env.example.");
}

/**
 * Opened from a "reset your password" email? Checked before the Supabase client reads (and then
 * clears) the sign-in details in the link, so the app knows to ask for a new password.
 */
export const openedFromPasswordReset = /type=recovery/.test(window.location.hash);

/** In the Play Store app (no cloud) any use of it is a mistake, so it fails loudly instead. */
export const supabase: SupabaseClient = LOCAL_ONLY
  ? new Proxy({} as SupabaseClient, { get() { throw new Error("There's no cloud in this app."); } })
  : createClient(url!, key!);
