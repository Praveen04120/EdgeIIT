# EdgeIIT Program Inquiry — Google Sheets Backend Integration

This folder contains the Google Apps Script backend that connects the EdgeIIT **Program Inquiry** form directly to the approved Google Sheet.

## Target Google Destination

- **File Name**: `EdgeIIT Program Enquires`
- **Spreadsheet ID**: `110kBszRcXF9K6NJXgGd7M9dbHAC1fkfrTDYfjvt8T3g`
- **Live Spreadsheet Link**: [Open Google Sheet](https://docs.google.com/spreadsheets/d/110kBszRcXF9K6NJXgGd7M9dbHAC1fkfrTDYfjvt8T3g/edit?usp=sharing)

---

## Destination Columns Structure

The script automatically initializes and verifies Row 1 with these exact headers:

| Col | Header | Type | Note |
|---|---|---|---|
| A | **Full Name** | Required string | Submitter's full name |
| B | **Mobile Number** | Required 10-digit string | Formatted with `'` to preserve leading zeroes |
| C | **Target Program** | Required select option | Validated against official EdgeIIT programs |
| D | **Current School/Institute** | Optional string | Empty string if not supplied |
| E | **Specific Questions** | Optional text | Empty string if not supplied |
| F | **Submission Timestamp** | Automatic timestamp | Recorded automatically in `yyyy-MM-dd HH:mm:ss IST` |

---

## 2-Minute Deployment Steps

### Step 1: Open Google Apps Script
1. Open the Google Spreadsheet: [https://docs.google.com/spreadsheets/d/110kBszRcXF9K6NJXgGd7M9dbHAC1fkfrTDYfjvt8T3g/edit?usp=sharing](https://docs.google.com/spreadsheets/d/110kBszRcXF9K6NJXgGd7M9dbHAC1fkfrTDYfjvt8T3g/edit?usp=sharing)
2. In the top menu bar, click **Extensions** → **Apps Script**.

### Step 2: Paste the Integration Script
1. In the Apps Script code editor, replace any existing code in `Code.gs` with the complete contents of [`google-apps-script/Code.gs`](./Code.gs).
2. Click the **Save** icon (diskette).

### Step 3: Initial Authorization (Run Once)
1. Select `doGet` from the function dropdown at the top.
2. Click **Run**.
3. A modal will pop up asking for authorization:
   - Click **Review permissions**.
   - Choose your Google account.
   - Click **Advanced** (at the bottom-left of the modal).
   - Click **Go to Untitled project (unsafe)**.
   - Click **Allow**.
4. Check your Google Sheet: Row 1 will now automatically have the formatted navy header bar!

### Step 4: Deploy as a Web App
1. In the top-right corner, click **Deploy** → **New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Configure the settings:
   - **Description**: `EdgeIIT Program Inquiry API`
   - **Execute as**: `Me` (your Google account)
   - **Who has access**: `Anyone` *(Crucial: allows the server to POST inquiry submissions)*
4. Click **Deploy**.
5. Copy the generated **Web app URL** (starts with `https://script.google.com/macros/s/.../exec`).

### Step 5: Configure Environment Variable
In your project's `.env.local` file (and in your Vercel Project Settings → Environment Variables):
```env
GOOGLE_APPS_SCRIPT_URL="https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec"
```
Restart your development server or redeploy to make the environment variable active.

---

## Security & Architecture Highlights

1. **No Sensitive Keys Exposed**: No Google Cloud Service Account JSON keys or private client credentials are leaked in browser bundles or git.
2. **Server-Side Relay & CORS Protection**: The frontend talks to Next.js `/api/inquiry`, which validates fields and forwards the payload to Google Apps Script, avoiding browser CORS and redirect issues.
3. **LockService Concurrency**: Apps Script uses `LockService.getScriptLock()` with a 15-second timeout to guarantee zero row collisions during simultaneous user submissions.
4. **Duplicate Submission Protection**: Rapid repeated clicks (within 15 seconds) with the same mobile number and program are deduplicated on the server.
5. **No False Success**: If the Google destination is unreachable or unconfigured, the form displays a styled error message and preserves the user's entered fields for retry.
