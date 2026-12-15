# Google Play: Boat Storage Manager for Android

The Android app is this same app built in **local-only mode**: no sign-in, no cloud, and every boat,
photo and document is saved in the app's own storage on the phone. Clearing a web browser's data
never touches it. Only uninstalling the app (or "Clear storage" in Android's settings for the app) removes it,
which is why the app has **Backup** on its main screen.

- App ID (package name): `com.boatstoragemanager.app` (can never change once uploaded)
- App name: Boat Storage Manager
- Privacy policy: https://goofyfoot2001.github.io/Boat-Storage/privacy.html (live once this branch is merged to `main`)

## Files in this folder

| File | Where it goes in Play Console |
|---|---|
| `icon-512.png` | Store listing → App icon |
| `feature-graphic.png` | Store listing → Feature graphic (1024×500) |
| `screenshots/*.png` | Store listing → Phone screenshots (2–8 needed; these are 4) |

You can swap the screenshots for ones of your own boat any time.

## 1. Make the upload key (once)

Google Play only accepts app files signed with your upload key. Make it on your computer
(needs Java; Android Studio includes `keytool`):

```
keytool -genkeypair -v -keystore boat-storage-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

It asks for a password and your name. **Keep the `.jks` file and password somewhere safe**
(a password manager plus a backup copy). If it's ever lost, Google can reset it, but it takes a support request.

Then add four secrets to the GitHub repository (Settings → Secrets and variables → Actions → New repository secret):

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | the `.jks` file as base64: `base64 -w0 boat-storage-upload.jks` (Mac: `base64 -i boat-storage-upload.jks`) |
| `ANDROID_KEYSTORE_PASSWORD` | the password you chose |
| `ANDROID_KEY_ALIAS` | `upload` |
| `ANDROID_KEY_PASSWORD` | the same password (unless you chose a different key password) |

## 2. Build the app

GitHub → Actions → **Android app** → Run workflow → type the version (e.g. `1.0.0`).
(The button appears once `.github/workflows/android.yml` is on `main`. Before that, pushing a tag like
`android-v1.0.0` runs it too.)

When it finishes, the run's page has two downloads:
- **boat-storage-play-1.0.0**: `app-release.aab`, the file you upload to Google Play
- **boat-storage-test-1.0.0**: `app-debug.apk`, to install straight on your own phone and try it

Every run gets a higher version code automatically, which Google Play requires for each upload.

## 3. Create the app in Play Console

Play Console → Create app:
- App name: **Boat Storage Manager**
- Default language: English (United States)
- App or game: **App**
- Free or paid: **Free**

### Store listing (Grow users → Store presence → Main store listing)

**Short description** (80 characters max):

> Map every locker on your boat and find anything aboard, even with no signal.

**Full description:**

> Where the float is my stuff?
>
> Boat Storage Manager keeps track of everything stored on your boat, so you can find the spare impeller, the flare kit or the coffee press in seconds.
>
> • Add your boats and their decks, using the manufacturer's deck layout or a photo of your own
> • Drop color-coded pins on the layout for every locker, cabinet and under-berth space
> • List what's in each spot: quantity, price, notes and a photo
> • Group things in bags, bins and boxes, even boxes inside boxes
> • Attach manuals, receipts and spreadsheets to any item and open them right on your phone
> • Search the whole boat by name, part number, notes or price
> • Move items and containers between spots as things get rearranged
>
> Private by design
> Everything stays on your phone. There's no account to create, no ads and no tracking, and it works fully offline, whether you're at the dock, offshore or below decks.
>
> Back it up your way
> Make a backup file whenever you like and keep it in Google Drive, email it to yourself or save it on a computer. Restore it on this phone or a new one.

**Category:** Productivity (or "Tools"). **Tags:** boating, organization, inventory.
**Contact email:** your developer email (it's shown publicly on the store page).

### App content (Policy → App content)

| Section | Answer |
|---|---|
| Privacy policy | the privacy policy link above |
| Ads | **No**, the app doesn't contain ads |
| App access | **All functionality is available without special access** (no login) |
| Content rating | Fill in the questionnaire: category **Utility, Productivity, Communication, or Other**; answer **No** to everything (violence, sexual content, language, controlled substances, gambling; users can't interact or share content; no location sharing; no purchases) → rated Everyone |
| Target audience | **18 and over** (simplest; the app isn't made for children) |
| News app | No |
| Data safety | **Does your app collect or share any of the required user data types? → No.** (Everything stays on the device, and nothing is sent anywhere, so nothing counts as collected.) Encryption in transit: not applicable. Deletion: users delete data in the app or by uninstalling. |
| Government app | No |
| Financial features | None |
| Health | None |

## 4. Closed test (required for new personal developer accounts)

Before the app can go public, Google requires a closed test with **at least 12 testers** who stay opted in for **14 days in a row**.

1. Test and release → Testing → **Closed testing** → Create track (or use "Alpha").
2. Testers: create an email list with at least 12 Google accounts (friends, family, crew), or use a Google Group.
3. Create a release → upload `app-release.aab` → release notes (e.g. "First test version") → Review → Start rollout.
   The first time, choose **Use Google-generated key** for Play App Signing (recommended).
4. Copy the **opt-in link** and send it to the testers. They open it, tap "Become a tester", then install from Google Play.
5. After 14 days: Dashboard → **Apply for production access**. Google asks a few questions about the test.
   Once approved: Production → Create release → upload the latest `.aab` → roll out.

Google reviews each release; the first one can take several days.

## Updating the app later

Change the code → run the **Android app** workflow with a higher version (e.g. `1.0.1`) → upload the new `.aab`
in Play Console (testing track or production). People get the update through Google Play automatically.

## For developers

- `npm run build:android` builds the web part in local-only mode (`.env.android`) and copies it into `android/` (needs Node 24).
- `cd android && ./gradlew assembleDebug` builds a test APK (needs the Android SDK, platform 37).
- Local-only switches live in `src/lib/edition.ts` (`LOCAL_ONLY`, `isNativeApp`).
- Backups: `makeBackup` / `restoreBackup` in `src/data/store.ts` (a zip with `backup.json` and the files).
