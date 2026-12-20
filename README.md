# 🕌 Kid Salat Tracker

![HTML5](https://img.shields.io/badge/Frontend-HTML5%20%7C%20TailwindCSS-059669?style=for-the-badge)
![Backend](https://img.shields.io/badge/Backend-Google%20Apps%20Script-0D9488?style=for-the-badge)
![Database](https://img.shields.io/badge/Database-Google%20Sheets-34A853?style=for-the-badge)
![Hosting](https://img.shields.io/badge/Hosted%20on-GitHub%20Pages-181717?style=for-the-badge)

A colorful, interactive, child-friendly web application to help children build a joyful habit of performing their five daily **Salah** (prayers). Powered by **Google Sheets** as a free, private database and hosted effortlessly on **GitHub Pages**.

---

## ✨ Features

- **👦👧 Multiple Kids Profile Management**
  - Support multiple children under one family account with unique `ProfileID`s (`KID001`, `KID002`, etc.).
  - Child-friendly avatars and a dedicated **Profile Selection Screen** before tracking.
  - Strict per-child data separation—every prayer, streak, badge, and history row is linked to the child's `ProfileID`.
- **🕌 Interactive Daily Salat Dashboard**
  - Five large, tap-friendly cards for **Fajr, Dhuhr, Asr, Maghrib, and Isha**.
  - Automatic daily reset based on the **`Asia/Dhaka` (GMT+6)** timezone.
  - Ability to revisit any earlier date without losing or overwriting historical records.
- **🎉 Fun Animations & Gentle Sound Effects**
  - Pleasant **Tone.js** chime and confetti celebration when a prayer is checked off.
  - Special trophy banner and big celebration when all **5/5 prayers** are completed!
  - One-tap mute/unmute toggle in the header.
- **📊 Prayer History & Report Page**
  - Filterable by **Month** and **Year** with newest dates first.
  - Clear visual indicators: **Green ✓** (Done), **Red ✕** (Missed), **Grey •** (Pending).
  - Automatic totals for Completed Prayers, Missed Prayers, and Overall Completion Rate.
- **🌟 Progress, Streaks & Badges**
  - Visual progress bar, current streak counter, 7-day completion rate, and total completed days.
  - Encouraging milestone badges (*First Complete Day*, *3-Day Streak*, *7-Day Streak*, *30-Day Streak*).
- **👨‍👩‍👧‍👦 Parent Dashboard**
  - Add, edit, deactivate, or reactivate child profiles (deactivated profiles keep all historical records).
  - Compare weekly and monthly completion percentages and streaks across all children.
- **🔌 Demo / Local Mode Fallback**
  - Works out-of-the-box with `localStorage` so you can preview and test immediately before connecting Google Sheets.

---

## 🗂️ Project Structure

```text
my-salat-tracker/
├── index.html   # Complete single-file responsive frontend web app
├── Code.gs      # Google Apps Script backend API & sheet initializer
└── README.md    # Project overview & setup guide
```

---

## 📊 Google Sheets Database Schema

Running `setupSheets()` in `Code.gs` automatically creates and formats two worksheets:

### 1. `KidsProfiles`
| ProfileID | ChildName | Avatar | DateOfBirth | Status | CreatedAt |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `KID001` | Ahmed | 👦 | `2018-05-10` | Active | Timestamp |
| `KID002` | Fatima | 👧 | `2020-08-15` | Active | Timestamp |

### 2. `SalatRecords`
| RecordID | ProfileID | Date | Fajr | Dhuhr | Asr | Maghrib | Isha | CompletedCount | CompletionPercentage | UpdatedAt |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `REC001` | `KID001` | `2026-12-19` | Done | Done | Missed | Done | Pending | `3` | `60%` | Timestamp |
| `REC002` | `KID002` | `2026-12-19` | Done | Done | Done | Done | Done | `5` | `100%` | Timestamp |

> **Data Integrity:** `Code.gs` uses Google Apps Script `LockService` to prevent duplicate rows for the same `(ProfileID + Date)` combination and validates every `ProfileID` and prayer name on the backend.

---

## 🚀 Quick Setup & Deployment Guide

### Step 1: Set Up Google Sheets & Backend (`Code.gs`)
1. Go to [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet named **`My Salat Tracker Database`**.
2. Open **Extensions → Apps Script**.
3. Delete any starter code, paste the full contents of **`Code.gs`**, and click **Save**.
4. Select **`setupSheets`** from the function dropdown at the top and click **Run** (authorize when prompted).
   - Confirm that both `KidsProfiles` and `SalatRecords` tabs were created.

### Step 2: Deploy as a Web App
1. Click **Deploy → New deployment**.
2. Select type: **Web app**.
3. Configure:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy**, authorize access, and copy your **Web App URL** (ends in `/exec`).

### Step 3: Host Free on GitHub Pages
1. Create a **Public** repository on [GitHub](https://github.com) (e.g., `my-salat-tracker`).
2. Upload `index.html`, `Code.gs`, and `README.md` to the `main` branch.
3. Go to **Settings → Pages → Build and deployment**.
4. Under **Branch**, select **`main`** and folder **`/ (root)`**, then click **Save**.
5. After 1–2 minutes, your app will be live at:
   ```text
   https://<YOUR-USERNAME>.github.io/my-salat-tracker/
   ```

### Step 4: Connect the Frontend to Google Sheets
- Open your live app URL, click the **⚙️** (Settings) icon in the top-right header, paste your **Web App URL**, and click **Save & Connect**.
- *(Optional)* Hardcode the URL in `index.html` by setting `const DEFAULT_API_URL = 'YOUR_WEB_APP_URL';` so every device connects automatically.

---

## 📱 Add to Mobile Phones & Tablets

Make it feel like a native app for your children:
- **Android (Chrome):** Open the live link → tap the **⋮ Menu** → **Add to Home screen**.
- **iPhone / iPad (Safari):** Open the live link → tap **Share** → **Add to Home Screen**.

---

## 🔄 Usage Workflow

1. Open the app → children see the **Profile Selection** screen.
2. Each child taps their own avatar/name to load their personal dashboard.
3. Tap each prayer card as it is completed to hear a gentle chime and watch the progress bar grow.
4. Visit **Prayer History** to view individual monthly/yearly stats.
5. Tap **Switch Profile** when another child wants to log their prayers.
6. Parents can tap **Parent** anytime to manage profiles and compare progress.

---

## 📄 License

This project is free to use, customize, and share for personal and family use. May it be a source of beneficial habit-building for your children! 🤲
