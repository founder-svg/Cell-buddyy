# Cell Buddyy Lock APK (`com.cellbuddyy.emilock`)

Tamper-proof Android **Device Owner (DPC)** lock app for **Cell Buddyy CRM**.

## Features
- **3+3 Escalation & Remote Lock:** Receives FCM push commands (`PRE_DUE_REMINDER`, `POST_DUE_REMINDER`, `LOCK_DEVICE`, `UNLOCK_DEVICE`, `RELEASE_NOC`) from Cell Buddyy CRM.
- **3-Language Big-Text Kiosk Lock Screen:** Displays clear overdue payment instructions in **English, Hindi (हिन्दी), and Gujarati (ગુજરાતી)**, plus Store UPI ID, Call Store button, and **6-digit Offline Unlock PIN**.
- **Hack-Free Device Owner Protections:** Blocks Uninstall, Factory Reset (Settings), Safe Mode, USB Debugging (ADB), Guest Users, and SD Card mount, plus Direct Boot (`LOCKED_BOOT_COMPLETED`) and `WorkManager` offline due-date checks.

## How to Build & Enroll (100% Free)
1. Open `cell-buddyy-lock-apk/` in **Android Studio**.
2. Create a free Firebase project at [console.firebase.google.com](https://console.firebase.google.com), add Android app `com.cellbuddyy.emilock`, download `google-services.json`, and place it in `cell-buddyy-lock-apk/app/google-services.json`.
3. Build Release APK (`Build > Build Bundle(s) / APK(s) > Build APK(s)`).
4. **Enroll on Customer Phone before handover:**
   - **Fresh phone:** Tap Welcome Screen 6 times → scan the QR Provisioning payload from Cell Buddyy CRM.
   - **Already setup phone (via USB/Wireless ADB):**
     ```bash
     adb install app-release.apk
     adb shell dpm set-device-owner com.cellbuddyy.emilock/.DeviceAdminReceiver
     ```
