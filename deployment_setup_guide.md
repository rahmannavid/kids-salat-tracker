# My Salat Tracker – Setup & Deployment Guide

Follow these simple steps to deploy **My Salat Tracker** for free using **Google Sheets**, **Google Apps Script**, and **GitHub Pages**.

---

## Step 1: Create the Google Sheet
1. Go to [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet.
2. Rename the spreadsheet to **My Salat Tracker Database**.
3. Open **Extensions → Apps Script**.

---

## Step 2: Add the Backend Code (`Code.gs`)
1. Delete any placeholder code in the Apps Script editor.
2. Paste the entire contents of `Code.gs`.
3. (Optional) If you created a standalone Apps Script project instead of opening it from inside the sheet, paste your Sheet's ID into `const SPREADSHEET_ID = 'YOUR_SHEET_ID';`.
4. Click **Save** (Ctrl+S / Cmd+S).
5. In the function dropdown at the top, select **`setupSheet`** and click **Run** to automatically create and format the `SalatRecords` tab with headers.

---

## Step 3: Deploy the Apps Script Web App
1. Click **Deploy → New deployment**.
2. Click the gear icon beside *Select type* and choose **Web app**.
3. Configure:
   - **Description**: My Salat Tracker API v1
   - **Execute as**: Me
   - **Who has access**: Anyone
4. Click **Deploy**, authorize the app when prompted, and **copy the Web App URL** (it ends with `/exec`).

---

## Step 4: Connect the Frontend (`index.html`)
You have two easy options:
- **Option A (In-app setup)**: Open `index.html`, click **Sheets Setup (⚙️)** in the top right corner, paste your Web App URL, and click **Save & Connect**.
- **Option B (Pre-configured)**: Open `index.html`, find `const DEFAULT_API_URL = '';`, and paste your Web App URL between the quotes so it is automatically connected on every device.

---

## Step 5: Export to GitHub & Host Free with GitHub Pages

### A. Create a GitHub Repository
1. Log in to [GitHub](https://github.com) and click the **`+`** icon in the top-right corner → **New repository**.
2. Name your repository (for example: `my-salat-tracker`).
3. Choose **Public** (required for free GitHub Pages hosting).
4. Click **Create repository**.

### B. Upload the Project Files
**Easiest Method (Browser Upload — No coding tools needed):**
1. Save all three files (`index.html`, `Code.gs`, and `README.md`) to a folder on your computer.
2. On your new GitHub repository page, click **uploading an existing file**.
3. Drag and drop `index.html`, `Code.gs`, and `README.md` into the upload area.
4. Click **Commit changes** at the bottom.

*(Optional) Using Git in Terminal:*
```bash
git init
git add index.html Code.gs README.md
git commit -m "Initial commit: My Salat Tracker"
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/my-salat-tracker.git
git push -u origin main
```

### C. Turn On GitHub Pages (Live Website URL)
1. In your GitHub repository, click the **Settings** tab.
2. In the left sidebar, click **Pages**.
3. Under **Build and deployment → Branch**, select **`main`** (and **`/ (root)`**).
4. Click **Save**.
5. Wait 1–2 minutes and refresh the page. GitHub will show your live app link:
   `https://<YOUR-USERNAME>.github.io/my-salat-tracker/`

---

## Step 6: Access from Mobile Phones & Tablets
1. Open your GitHub Pages link on your child's phone or tablet.
2. Tap **Share → Add to Home Screen** (iOS Safari) or **Menu → Add to Home Screen** (Android Chrome) so it opens like a native app!

---

## Timezone & Daily Reset
- All date keys (`YYYY-MM-DD`) and resets are strictly calculated using **`Asia/Dhaka` (GMT+6)**.
- Previous days' records are never deleted or overwritten.
- Tapping any row on the **Prayer History** tab jumps directly to that date so you can view or update past prayers.