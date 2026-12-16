# SQU Chemistry Store Management System
### Sultan Qaboos University — Department of Chemistry (v5.7)

An enterprise laboratory inventory management architecture for managing chemical reagents, lab consumables, warehouse facilities, hazardous substance alerts, and ledger operations with QR code integration.

---

## 🚀 Quick Start (Running Locally)

You can run this project locally in two easy ways:

### Option 1: Double-Click Launcher (Windows)
Double-click [`start.bat`](file:///c:/Users/ALMUTAZ%20AlGHAFRI/Desktop/cheim2/start.bat) in the project folder.  
It will automatically install packages (if needed), launch the local server, and open `http://localhost:3000` in your default browser.

### Option 2: Using the Command Line
In PowerShell or Terminal:
```bash
# 1. Install dependencies (first time only)
npm install

# 2. Start the local server
npm start
```
Then open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 📦 What Was Fixed & Added

1. **Fixed File Corruption / Truncation**:
   - `index.html.txt` previously contained a duplicated incomplete version appended to the complete file. This has been cleaned and restored into [`public/index.html`](file:///c:/Users/ALMUTAZ%20AlGHAFRI/Desktop/cheim2/public/index.html) and [`index.html`](file:///c:/Users/ALMUTAZ%20AlGHAFRI/Desktop/cheim2/index.html).
2. **Fixed Consumables Field Inversion**:
   - Corrected mismatched column mappings between `Current Stock` (Column 4) and `Storage Location` (Column 5) in consumables view, editing form, search, and deep discovery.
3. **Local Express Server & REST Engine**:
   - Created [`server.js`](file:///c:/Users/ALMUTAZ%20AlGHAFRI/Desktop/cheim2/server.js) which provides full local persistence via [`data/store.json`](file:///c:/Users/ALMUTAZ%20AlGHAFRI/Desktop/cheim2/data/store.json).
   - Replicated all backend logic (`getFullData`, `saveOrUpdateChemical`, `saveOrUpdateConsumable`, `saveOrUpdateWarehouse`, `performOperation`, `deleteItem`, `checkDuplicate`, and auto-updating stock alerts).
4. **Universal Client Compatibility Shim**:
   - Added a transparent browser proxy for `google.script.run`. When running locally on `localhost:3000`, all calls seamlessly route to the local Node.js server. If deployed to Google Apps Script, it continues using Google's native environment without requiring code changes.
5. **Pre-populated SQU Chemistry Lab Data**:
   - Pre-loaded with realistic chemical reagents (Hydrochloric Acid, Sodium Hydroxide, Ethanol, Acetone, etc.), consumables (Pipettes, Gloves, Beakers, etc.), warehouses, and owners.

---

## 🗂️ Project Structure

```text
cheim2/
├── data/
│   └── store.json          # Persistent local database (JSON)
├── public/
│   └── index.html          # Cleaned frontend web application
├── Code.gs                 # Google Apps Script backend file
├── server.js               # Node.js Express server & REST API
├── start.bat               # One-click Windows startup script
├── start.ps1               # PowerShell startup script
├── package.json            # Project configuration & npm scripts
├── build.js                # Build script for HTML assets
└── validate.js             # Script syntax validation test
```

---

## 🌐 Deploying to Google Apps Script (Cloud)

If you also wish to deploy this to Google Sheets as a Google Apps Script Web App:
1. Open your Google Spreadsheet.
2. Go to **Extensions > Apps Script**.
3. Copy the contents of [`Code.gs`](file:///c:/Users/ALMUTAZ%20AlGHAFRI/Desktop/cheim2/Code.gs) into your script editor (`Code.gs`).
4. Click **+ > HTML** and name the file `Index`.
5. Copy the contents of [`index.html`](file:///c:/Users/ALMUTAZ%20AlGHAFRI/Desktop/cheim2/index.html) into `Index.html`.
6. Click **Deploy > New deployment > Web app**, set access permissions to "Anyone with link", and click **Deploy**.
