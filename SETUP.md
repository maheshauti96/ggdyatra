# GGD VOICE Alumni Yatra 2027 — Coordinator Setup & Deployment Guide

This is a **zero-build static website** (`index.html`, `styles.css`, `app.js`, `config.js`) designed so any GGD VOICE Seva Coordinator can connect a live Master Google Sheet and publish the site in under 5 minutes.

---

## 1. Connect Your Master Google Sheet (3 Minutes)

Every family registration is automatically flattened into **one row per devotee** (with Full Name per Aadhaar, Age, Gender, 12-Digit Aadhaar formatted safely as text, Mobile, Travel Mode, and Seva Volunteering) — ready for TTD multi-ID batching and IRCTC CRS bulk railway booking.

1. Open [Google Sheets](https://sheets.new) and create a new spreadsheet titled **`GGD VOICE Alumni Yatra 2027 — Master List`**.
2. In the top menu, click **Extensions → Apps Script**.
3. Delete the default `myFunction()` code and paste the full contents of [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
4. Press **Save** (💾) and name the project **`GGD Yatra Receiver`**.
5. Click **Deploy → New deployment**:
   - Select type: **Web app**
   - Description: `Yatra 2027 Registration`
   - Execute as: **Me**
   - Who has access: **Anyone** *(required so alumni can submit without signing into Google)*
6. Click **Deploy**, authorize permissions when prompted, and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).
7. Open **`config.js`** and paste that URL into `googleSheetWebhookUrl`:
   ```js
   googleSheetWebhookUrl: "https://script.google.com/macros/s/YOUR_DEPLOY_ID/exec",
   ```
8. Once saved, the subtle yellow **Preview Mode** banner automatically disappears and all submissions write straight into the `Yatri_Master_List` tab!

> **Privacy Note:** Because the Google Sheet contains Aadhaar numbers, restrict your Google Sheet's **Share** permissions strictly to the **Finance & Registration** and **TTD Darshan** coordinators (never set the Google Sheet itself to "Anyone with the link").

---

## 2. Update UPI ID, WhatsApp Group Link, Guides & Contacts

Open **`config.js`** to review or update:
- `payment.upiId` & `payment.accountName`: Replace `ggdyatra@upi` with the real Yatra UPI ID for the **₹5,000/- advance per person**.
- `whatsappGroupUrl`: Paste your real 2027 GGD Yatra WhatsApp Group invite link.
- `spiritualGuides`: Pre-populated from your previous GGD Yatra site (**HG Amshu Prabhu**, **HG Kadamba Kanan Prabhu**, **HG Subal Priya Prabhu**).
- `managementContacts`: Pre-populated with **Mohan Sakha Prabhu**, **Satyanarayan Sahoo Prabhu**, and **Mahesh Auti** (tap-to-call & WhatsApp buttons).
- `sevaTeams`: Add individual team lead names/numbers once volunteers step up.

---

## 3. Publish Free in 1 Minute (Choose Any Option)

### Option A — Netlify Drop (Fastest, No Git Required)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag and drop the entire `GGD TirupatiYatra` folder onto the page.
3. Rename the site URL (e.g., `ggd-voice-tirupati-yatra.netlify.app`) and share in WhatsApp!

### Option B — GitHub Pages
1. Push this folder to a GitHub repository.
2. Go to **Settings → Pages → Deploy from branch (`main` / root)**.
3. Share the live `https://<username>.github.io/<repo>/` URL in the alumni WhatsApp group.

### Option C — Vercel
1. Run `npx vercel` inside this folder (or import the GitHub repo at [vercel.com](https://vercel.com)).

> **WhatsApp Rich Preview Tip:** Once you have your live HTTPS URL (e.g., `https://ggd-voice-tirupati-yatra.netlify.app`), update `<meta property="og:image" content="https://YOUR-DOMAIN/assets/images/hero-tirumala.jpg" />` in `index.html` to the absolute HTTPS URL so WhatsApp renders the golden Tirumala dawn image in group chats!
