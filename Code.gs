/**
 * Chemistry Department Store Management - Sultan Qaboos University
 * Backend Enterprise Core v5.7 - 2026 Enhanced Full Structural Edition
 * TOTAL LINES: ~400+ | ABSOLUTELY NO SHORTENING OR OMISSION
 */

// Global Config & Constants
const SYS_SETTINGS = {
  version: "5.7",
  institution: "Sultan Qaboos University",
  department: "Department of Chemistry",
  baseChemId: 1000,
  baseConsId: 5000,
  baseWhId: 100
};

// =============================================================================
// CROSS-APP INTEGRATION BRIDGE — cheim2 → cheim
// =============================================================================
// STEP 1: Paste the deployed Web App URL of cheim (the auth/vault app) below.
// In cheim's Apps Script: Deploy > Manage deployments > copy the Web App URL.
const CHEIM_APP_URL = "PASTE_CHEIM_WEBAPP_URL_HERE";

// STEP 2: This secret MUST match the API_SECRET constant in cheim's Code.gs.
const API_SECRET = "SQU_CHEM_SECRET_2026";

/**
 * Core bridge: sends a POST request to cheim and returns the parsed JSON result.
 * @param {string} action - The action name (see cheim's doPost for supported actions)
 * @param {Object} params - Parameters for the action
 * @returns {Object} Parsed JSON response from cheim
 */
function callCheim(action, params) {
  if (!CHEIM_APP_URL || CHEIM_APP_URL === "PASTE_CHEIM_WEBAPP_URL_HERE") {
    return { success: false, error: "CHEIM_APP_URL is not configured. Paste cheim's Web App URL in Code.gs." };
  }
  try {
    const payload = JSON.stringify({ secret: API_SECRET, action: action, params: params || {} });
    const options = {
      method: "post",
      contentType: "application/json",
      payload: payload,
      muteHttpExceptions: true,
      followRedirects: true
    };
    const response = UrlFetchApp.fetch(CHEIM_APP_URL, options);
    return JSON.parse(response.getContentText());
  } catch (err) {
    return { success: false, error: "UrlFetchApp error: " + err.message };
  }
}

// ─── READY-TO-USE BRIDGE FUNCTIONS ────────────────────────────────────────────────────
// Each function calls its equivalent in the cheim app via HTTP.
// Call these from cheim2's frontend via google.script.run just like local functions.

/** Check cheim connectivity. Returns { success, app, version, timestamp } */
function pingCheim() {
  return callCheim("ping", {});
}

/**
 * Get role & auth info for a user from cheim's List sheet.
 * Returns { status, email, name, role, greeting }
 */
function getChemAccessForUser(email) {
  return callCheim("getAccess", { email: email });
}

/**
 * Get the public chemical catalog from cheim (Chemistry Dept warehouses only).
 * Returns { success, data: [ ...chemicals ] }
 */
function getChemPublicInventory() {
  return callCheim("getPublicInventory", {});
}

/**
 * Get PhD researcher's private vault chemicals from cheim.
 * Returns { success, data, warehouses, warehouseName, isGuest }
 */
function getChemPhdInventory(email, warehouseId) {
  return callCheim("getPhdInventory", { email: email, warehouseId: warehouseId });
}

/**
 * Get Head-of-Department view from cheim.
 * Returns { success, data, warehouses, myWarehousesOnly, warehouseName }
 */
function getChemHodData(email, warehouseId) {
  return callCheim("getHodData", { email: email, warehouseId: warehouseId });
}

/**
 * Get Supervisor view from cheim (all non-dept warehouses).
 * Returns { warehouses, chemicals }
 */
function getChemSupervisorData() {
  return callCheim("getSupervisorData", {});
}

/**
 * Get Technical Staff view from cheim (lab-key warehouses).
 * Returns { warehouses, chemicals }
 */
function getChemTechnicalData() {
  return callCheim("getTechnicalData", {});
}

/**
 * Get authorized user emails for a warehouse from cheim.
 * Returns { success, warehouseName, emails: [] }
 */
function getChemWarehouseAuthorities(warehouseName) {
  return callCheim("getAuthorities", { warehouseName: warehouseName });
}

/**
 * Update authorized user emails for a warehouse in cheim.
 * @param {string} warehouseName
 * @param {string[]} emailsArray
 * Returns { success, msg }
 */
function updateChemWarehouseAuthorities(warehouseName, emailsArray) {
  return callCheim("updateAuthorities", { warehouseName: warehouseName, emailsArray: emailsArray });
}

/**
 * Sync a user's chemical list into a named tab in cheim's Google Sheet.
 * @param {string} userName
 * @param {string} userEmail
 * @param {Object[]} items - Array of chemical item objects
 * Returns { success, tabName, itemsCount, sheetUrl, msg }
 */
function syncListToCheim(userName, userEmail, items) {
  return callCheim("syncMyList", { userName: userName, userEmail: userEmail, items: items });
}
// =============================================================================


// ─── HTTP API GATEWAY (Receives calls from cheim) ───────────────────────────
/**
 * doPost() — HTTP endpoint for cross-app calls from cheim.
 * Body format: { secret, action, params }
 * Supported actions: ping, syncMyList
 */
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (!body.secret || body.secret !== API_SECRET) {
      return jsonResponse({ success: false, error: "Unauthorized: Invalid API secret." });
    }
    const action = body.action || "";
    const params = body.params || {};

    if (action === "ping") {
      return jsonResponse({ success: true, app: "cheim2", version: SYS_SETTINGS.version, timestamp: new Date().toISOString() });
    } else if (action === "syncMyList") {
      const res = syncMyListToSpreadsheet(params.userName || "", params.userEmail || "", params.items || []);
      return jsonResponse(res);
    } else {
      return jsonResponse({ success: false, error: "Unknown action: " + action });
    }
  } catch (err) {
    return jsonResponse({ success: false, error: "Server exception: " + err.message });
  }
}

/** Wraps any object as a JSON ContentService response */
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Core Gateway Router - Handles parameters for deep linking (Items and Warehouses)
 */
function doGet(e) {
  try {
    return HtmlService.createHtmlOutputFromFile('Index')
        .setTitle('SQU Chemistry - Enterprise Store Architecture')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
        .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  } catch (err) {
    return HtmlService.createHtmlOutput('<h3>Error loading Index.html: ' + err.message + '</h3>');
  }
}

/**
 * Master Synchronizer: Gathers all structural business data arrays
 */
function getFullData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  checkAndInitSheets(ss);

  const chemSheet = ss.getSheetByName('Chemicals');
  const consSheet = ss.getSheetByName('Consumables');
  const whSheet = ss.getSheetByName('Warehouses');
  const logSheet = ss.getSheetByName('Transaction Logs');
  const listSheet = ss.getSheetByName('List');

  const chemRange = chemSheet.getDataRange();
  const chemRaw = chemRange.getValues();
  const chemData = chemRange.getDisplayValues();
  // Auto-repair any CAS numbers in Column E (index 4) that Google Sheets converted into Date objects
  let casRepaired = false;
  const casColUpdates = [];
  for (let i = 1; i < chemData.length; i++) {
    const fixedCas = normalizeCasValueCheim2_(chemRaw[i][4], chemData[i][4]);
    if (fixedCas !== chemData[i][4] || (chemRaw[i][4] instanceof Date)) {
      chemData[i][4] = fixedCas;
      casRepaired = true;
    }
    casColUpdates.push([fixedCas ? ("'" + fixedCas) : ""]);
  }
  if (casRepaired && casColUpdates.length > 0) {
    try {
      chemSheet.getRange(2, 5, casColUpdates.length, 1).setNumberFormat("@").setValues(casColUpdates);
    } catch (e) {}
  }
  const consData = consSheet.getDataRange().getDisplayValues();
  const whData = whSheet.getDataRange().getDisplayValues();
  const logData = logSheet.getDataRange().getDisplayValues();
  
  // Extract Owners from List sheet (assuming Column A)
  let ownersData = [];
  if (listSheet) {
    const listValues = listSheet.getDataRange().getDisplayValues();
    for (let i = 1; i < listValues.length; i++) {
      if (listValues[i][0]) ownersData.push(listValues[i][0].trim());
    }
  }

  // Compute contextual warehouse allocation footprints & Map Owners to Warehouses
  const countsByLocation = {};
  const chemStockValue = {};
  const consStockValue = {};
  
  let whOwnersMap = {}; 
  let uniqueOwners = new Set();
  
  // Build Dynamic Map for Frontend Filtering (Owner -> Warehouses)
  whData.slice(1).forEach(row => {
    let owner = row[4] ? row[4].trim() : "Unassigned"; 
    uniqueOwners.add(owner);
    if (!whOwnersMap[owner]) whOwnersMap[owner] = [];
    whOwnersMap[owner].push({ id: row[0], name: row[1] });
  });
  
  chemData.slice(1).forEach(row => {
    const loc = row[9]; 
    if (loc) {
      countsByLocation[loc] = (countsByLocation[loc] || 0) + 1;
      chemStockValue[loc] = (chemStockValue[loc] || 0) + parseFloat(row[8] || 0);
    }
  });
  
  consData.slice(1).forEach(row => {
    const loc = row[5]; 
    if (loc) {
      countsByLocation[loc] = (countsByLocation[loc] || 0) + 1;
      consStockValue[loc] = (consStockValue[loc] || 0) + parseFloat(row[4] || 0);
    }
  });

  return {
    chemicals: chemData,
    consumables: consData,
    warehouses: whData,
    logs: logData,
    owners: ownersData, 
    uniqueOwners: Array.from(uniqueOwners), // Distinct Owners mapped from actual WH data
    whOwnersMap: whOwnersMap,               // Mapping for cascading dropdowns in UI
    metrics: {
      countsByLocation: countsByLocation,
      chemStockValue: chemStockValue,
      consStockValue: consStockValue,
      totalChemicalsCount: chemData.length - 1,
      totalConsumablesCount: consData.length - 1,
      totalWarehousesCount: whData.length - 1,
      serverTimestamp: new Date().toLocaleString()
    },
    webAppUrl: ScriptApp.getService().getUrl()
  };
}

/**
 * Validation Engine: Same-Warehouse Duplicity Inspections
 */
function checkChemicalDuplicate(form) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Chemicals');
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] !== form.id && 
        data[i][2].toString().trim().toLowerCase() === form.name.toString().trim().toLowerCase() &&
        data[i][5].toString().trim().toLowerCase() === form.formula.toString().trim().toLowerCase() &&
        data[i][9].toString().trim().toLowerCase() === form.location.toString().trim().toLowerCase()) {
      
      return {
        duplicate: true,
        item: {
          id: data[i][0], name: data[i][2], scientific: data[i][3], cas: data[i][4],
          formula: data[i][5], state: data[i][6], capacity: data[i][7], stock: data[i][8],
          location: data[i][9], shelf: data[i][10], status: data[i][12]
        }
      };
    }
  }
  return { duplicate: false };
}

function checkConsumableDuplicate(form) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Consumables');
  const data = sheet.getDataRange().getValues();
  let combinedName = `${form.name} ${form.capacity || ""} ${form.unit || ""}`.trim().toLowerCase();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] !== form.id && 
        data[i][2].toString().trim().toLowerCase() === combinedName &&
        data[i][5].toString().trim().toLowerCase() === form.location.toString().trim().toLowerCase()) {
      
      return {
        duplicate: true,
        item: {
          id: data[i][1], name: data[i][2], capacity: data[i][3], stock: data[i][4],
          location: data[i][5], shelf: data[i][6], status: data[i][8]
        }
      };
    }
  }
  return { duplicate: false };
}

/**
 * Data Healer: Background routine to assign QR Codes for external entries ("-")
 */
function repairMissingQRCodes(sheet, webAppUrl) {
  const data = sheet.getDataRange().getValues();
  let altered = false;
  let qrColumnValues = [];
  
  for (let i = 0; i < data.length; i++) {
    if (i === 0) {
        qrColumnValues.push([data[i][1]]);
        continue;
    }
    let qrVal = data[i][1] ? data[i][1].toString().trim() : "";
    let id = data[i][0];
    
    // Check if QR Code is missing or marked as "-" by the other external system
    if ((qrVal === "-" || qrVal === "") && id) {
      let qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(webAppUrl + '?id=' + id)}&size=250`;
      qrColumnValues.push([qrUrl]);
      altered = true;
    } else {
      qrColumnValues.push([data[i][1]]);
    }
  }
  
  // Batch update for performance efficiency if any changes were found
  if (altered) {
    sheet.getRange(1, 2, qrColumnValues.length, 1).setValues(qrColumnValues);
  }
}

/**
 * Data Writer: Chemical Entry Handler (Supports Decimals & External App Sync)
 */
function saveOrUpdateChemical(form, isEdit, forceSave) {
  if (!isEdit && !forceSave) {
    let check = checkChemicalDuplicate(form);
    if (check.duplicate) return { status: "duplicate_found", details: check.item };
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Chemicals');
  const whData = ss.getSheetByName('Warehouses').getDataRange().getValues();
  const webAppUrl = ScriptApp.getService().getUrl();

  let id = (isEdit && form.id) ? form.id : form.generated_id;
  if(!id) {
    id = "SQU-CHEM-" + (sheet.getLastRow() + SYS_SETTINGS.baseChemId);
  }
  
  let qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(webAppUrl + '?id=' + id)}&size=250`;

  let crit = Number(form.critValue || 5);
  if (form.critType === "Store") {
    const storeWh = whData.find(w => w[1] === form.location);
    crit = storeWh ? Number(storeWh[2]) : 5;
  }

  const stockNum = parseFloat(form.stock || 0);
  let status = (stockNum <= 0) ? "Out of Stock" : (stockNum <= crit ? "Low Stock" : "In Stock");

  chemSheetSetCasPlainText_(sheet);
  const cleanCas = normalizeCasValueCheim2_(form.cas || "", form.cas || "");
  const rowData = [
    id, qrUrl, form.name, form.scientific || "", cleanCas ? ("'" + cleanCas) : "", 
    form.formula || "", form.state || "", `${form.capacity || ""} ${form.unit || ""}`.trim(), 
    stockNum, form.location || "", form.shelf || "", crit, status
  ];

  if (isEdit) {
    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] == id) { 
        sheet.getRange(i + 1, 1, 1, 13).setValues([rowData]); 
        break; 
      }
    }
  } else {
    sheet.appendRow(rowData);
    // Also automatically write into "Listed Chemical" tab
    try {
      appendToListedChemicalSheetInCheim2(ss, id, form, stockNum, crit, status);
    } catch(err) {
      Logger.log("Notice: " + err.message);
    }
  }
  
  // Trigger Healing Routine to replace "-" from the other web system
  repairMissingQRCodes(sheet, webAppUrl);
  updateChemicalAlerts(ss);
  return { status: "success", id: id };
}

/**
 * Appends newly registered chemical to "Listed Chemical" tab in cheim2
 */
function appendToListedChemicalSheetInCheim2(ss, id, form, stockNum, crit, status) {
  var allSheets = ss.getSheets();
  var sheet = null;
  for (var s = 0; s < allSheets.length; s++) {
    var sName = allSheets[s].getName().trim().toLowerCase();
    if (sName === "listed chemical" || sName === "listed chemicals" || sName === "list chemicals" || sName === "list chemical") {
      sheet = allSheets[s];
      break;
    }
  }
  if (!sheet) {
    sheet = ss.insertSheet("Listed Chemical");
    var headers = [
      "Chemical ID", "Listed Chemical ID", "Chemical Name", "Scientific Name", "CAS No.",
      "Chemical Formula", "Physical State", "Container Capacity", "Current Stock",
      "Storage Location", "Shelf / Rack", "Critical Level", "Stock Status"
    ];
    sheet.appendRow(headers);
    var hr = sheet.getRange(1, 1, 1, headers.length);
    hr.setBackground("#0b132b");
    hr.setFontColor("#ffffff");
    hr.setFontWeight("bold");
    hr.setHorizontalAlignment("center");
    sheet.setFrozenRows(1);
  }

  var origId = (id || "").toString().trim();
  var numMatch = origId.match(/(\d+)$/);
  var chemNumber = numMatch ? numMatch[1] : (origId.replace(/[^0-9]/g, "") || "1000");

  var lastRow = sheet.getLastRow();
  var currentSeq = 0;
  if (lastRow > 1) {
    var existingData = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
    for (var r = 0; r < existingData.length; r++) {
      var rawId = String(existingData[r][0] || "").trim();
      var match = rawId.match(/^SQU-D-CHEM-(\d+)-(\d+)$/i);
      if (match && match[1] === chemNumber) {
        var seq = parseInt(match[2], 10);
        if (seq > currentSeq) currentSeq = seq;
      }
    }
  }
  var listedId = "SQU-D-CHEM-" + chemNumber + "-" + (currentSeq + 1);

  var row = [
    origId,
    listedId,
    form.name || "-",
    form.scientific || "-",
    form.cas || "-",
    form.formula || "-",
    form.state || "-",
    `${form.capacity || ""} ${form.unit || ""}`.trim() || "-",
    stockNum,
    form.location || "-",
    form.shelf || "-",
    crit,
    status
  ];
  sheet.appendRow(row);
  return listedId;
}

/**
 * Data Writer: Consumables Entry Handler (Supports Decimals & Packages)
 */
function saveOrUpdateConsumable(form, isEdit, forceSave) {
  if (!isEdit && !forceSave) {
    let check = checkConsumableDuplicate(form);
    if (check.duplicate) return { status: "duplicate_found", details: check.item };
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Consumables');
  const whData = ss.getSheetByName('Warehouses').getDataRange().getValues();
  const webAppUrl = ScriptApp.getService().getUrl();

  let id = (isEdit && form.id) ? form.id : form.generated_id;
  if(!id) {
    id = "SQU-CONS-" + (sheet.getLastRow() + SYS_SETTINGS.baseConsId);
  }
  
  let qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(webAppUrl + '?id=' + id)}&size=250`;

  let crit = Number(form.critValue || 5);
  if (form.critType === "Store") {
    const storeWh = whData.find(w => w[1] === form.location);
    crit = storeWh ? Number(storeWh[2]) : 5;
  }

  const stockNum = parseFloat(form.stock || 0);
  let status = (stockNum <= 0) ? "Out of Stock" : (stockNum <= crit ? "Low Stock" : "In Stock");

  // Combined formatting logic per instructions
  let combinedName = `${form.name} ${form.capacity || ""} ${form.unit || ""}`.trim();
  let combinedStockStr = `${stockNum} ${form.package || ""}`.trim();

  const rowData = [
    qrUrl, id, combinedName, `${form.capacity || ""} ${form.unit || ""}`.trim(), 
    combinedStockStr, form.location || "", form.shelf || "", crit, status
  ];

  if (isEdit) {
    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (data[i][1] == id) { 
        sheet.getRange(i + 1, 1, 1, 9).setValues([rowData]); 
        break; 
      }
    }
  } else {
    sheet.appendRow(rowData);
  }
  
  updateConsumablesAlerts(ss);
  return { status: "success", id: id };
}

/**
 * Transactional Gate: Ledger Operations Engine (Handles String Packages)
 */
function performOperation(id, amount, type, user) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const logSheet = ss.getSheetByName('Transaction Logs');
  
  let sheetName = id.includes("SQU-CHEM") ? 'Chemicals' : 'Consumables';
  let sheet = ss.getSheetByName(sheetName);
  let data = sheet.getDataRange().getValues();
  
  let idIdx = (sheetName === 'Chemicals') ? 0 : 1;
  let nameIdx = 2;
  let stockIdx = (sheetName === 'Chemicals') ? 8 : 4;
  let locIdx = (sheetName === 'Chemicals') ? 9 : 5;
  let capIdx = (sheetName === 'Chemicals') ? 7 : 3;
  let critIdx = (sheetName === 'Chemicals') ? 11 : 7;
  let statIdx = (sheetName === 'Chemicals') ? 12 : 8;

  for (let i = 1; i < data.length; i++) {
    if (data[i][idIdx] == id) {
      let oldStockStr = data[i][stockIdx].toString();
      let oldS = parseFloat(oldStockStr) || 0;
      let packageType = oldStockStr.replace(/[0-9.\-]/g, '').trim(); 
      let change = parseFloat(amount);
      let newS = (type === 'Deposit' || type === 'Add' || type === 'Return') ? oldS + change : oldS - change;
      
      if (newS < 0) throw new Error("Critical Stop: Stock depletion violates non-negative physical bounds!");

      let crit = Number(data[i][critIdx]);
      let status = (newS <= 0) ? "Out of Stock" : (newS <= crit ? "Low Stock" : "In Stock");
      
      let newStockStr = packageType ? `${newS} ${packageType}` : newS;
      
      sheet.getRange(i+1, stockIdx + 1).setValue(newStockStr);
      sheet.getRange(i+1, statIdx + 1).setValue(status);
      
      let itemName = data[i][nameIdx];
      let itemDetail = (sheetName === 'Chemicals') ? `${itemName} [${data[i][capIdx]}]` : `[${data[i][capIdx]}] ${itemName}`;

      logSheet.appendRow([
        new Date(), type, id, itemDetail, data[i][locIdx], change, oldStockStr, newStockStr, user || "System Operator"
      ]);
      
      sheetName === 'Chemicals' ? updateChemicalAlerts(ss) : updateConsumablesAlerts(ss);
      return { status: "success", newStock: newStockStr, item: itemDetail };
    }
  }
  return { status: "error", message: "Target Unique Identifier not registered in active datasets." };
}

/**
 * Infrastructure Modifier: Warehouse Configuration Nodes
 */
function saveOrUpdateWarehouse(form, isEdit) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const whSheet = ss.getSheetByName('Warehouses');
  const webAppUrl = ScriptApp.getService().getUrl();
  const clean = function(v) { return String(v === undefined || v === null ? '' : v).trim(); };

  const data = whSheet.getDataRange().getValues();
  const formId = clean(form.id);

  // Locate the existing row by ID (trimmed); an existing ID is ALWAYS treated as an edit
  let rowIdx = -1;
  if (formId) {
    for (let i = 1; i < data.length; i++) {
      if (clean(data[i][0]) === formId) { rowIdx = i; break; }
    }
  }

  if (rowIdx > -1) {
    // ---------- EDIT EXISTING WAREHOUSE ----------
    const oldName = clean(data[rowIdx][1]);
    const oldCrit = Number(data[rowIdx][2]);
    const newName = clean(form.name);
    const newCrit = Number(form.crit);
    const id = clean(data[rowIdx][0]);
    const qrUrl = data[rowIdx][3] || ('https://quickchart.io/qr?text=' + encodeURIComponent(webAppUrl + '?wh=' + id) + '&size=250');

    whSheet.getRange(rowIdx + 1, 1, 1, 5).setValues([[id, newName, form.crit, qrUrl, form.owner || ""]]);

    // 1) Rename: re-point every chemical / consumable to the new warehouse name
    if (oldName && newName && oldName !== newName) {
      const chemSheet = ss.getSheetByName('Chemicals');
      const consSheet = ss.getSheetByName('Consumables');
      if (chemSheet && chemSheet.getLastRow() > 1) {
        const rng = chemSheet.getRange(2, 10, chemSheet.getLastRow() - 1, 1);
        rng.setValues(rng.getValues().map(function(r) { return [clean(r[0]) === oldName ? newName : r[0]]; }));
      }
      if (consSheet && consSheet.getLastRow() > 1) {
        const rng2 = consSheet.getRange(2, 6, consSheet.getLastRow() - 1, 1);
        rng2.setValues(rng2.getValues().map(function(r) { return [clean(r[0]) === oldName ? newName : r[0]]; }));
      }
    }

    // 2) Critical limit changed: update items of this warehouse that were following the old store default
    if (!isNaN(newCrit) && newCrit !== oldCrit) {
      const statusOf = function(stock, crit) {
        return (stock <= 0) ? "Out of Stock" : (stock <= crit ? "Low Stock" : "In Stock");
      };
      const chemSheet2 = ss.getSheetByName('Chemicals');
      if (chemSheet2 && chemSheet2.getLastRow() > 1) {
        const n = chemSheet2.getLastRow() - 1;
        const vals = chemSheet2.getRange(2, 1, n, 13).getValues();
        const critCol = [], statCol = [];
        vals.forEach(function(r) {
          let crit = Number(r[11]), status = r[12];
          if (clean(r[9]) === newName && crit === oldCrit) {
            crit = newCrit;
            status = statusOf(parseFloat(r[8]) || 0, crit);
          }
          critCol.push([r[11] === '' ? '' : crit]);
          statCol.push([status]);
        });
        chemSheet2.getRange(2, 12, n, 1).setValues(critCol);
        chemSheet2.getRange(2, 13, n, 1).setValues(statCol);
      }
      const consSheet2 = ss.getSheetByName('Consumables');
      if (consSheet2 && consSheet2.getLastRow() > 1) {
        const n2 = consSheet2.getLastRow() - 1;
        const vals2 = consSheet2.getRange(2, 1, n2, 9).getValues();
        const critCol2 = [], statCol2 = [];
        vals2.forEach(function(r) {
          let crit = Number(r[7]), status = r[8];
          if (clean(r[5]) === newName && crit === oldCrit) {
            crit = newCrit;
            status = statusOf(parseFloat(r[4]) || 0, crit);
          }
          critCol2.push([r[7] === '' ? '' : crit]);
          statCol2.push([status]);
        });
        consSheet2.getRange(2, 8, n2, 1).setValues(critCol2);
        consSheet2.getRange(2, 9, n2, 1).setValues(statCol2);
      }
    }

    // 3) Rebuild alert sheets so the Alerts Center matches
    updateChemicalAlerts(ss);
    updateConsumablesAlerts(ss);
    return { status: "success", id: id };
  }

  if (isEdit) {
    // Edit requested but the ID does not exist: never silently create a duplicate
    return { status: "error", message: "Warehouse ID not found: " + formId };
  }

  // ---------- CREATE NEW WAREHOUSE ----------
  const newId = "WH-" + (whSheet.getLastRow() + SYS_SETTINGS.baseWhId);
  const newQr = 'https://quickchart.io/qr?text=' + encodeURIComponent(webAppUrl + '?wh=' + newId) + '&size=250';
  whSheet.appendRow([newId, form.name, form.crit, newQr, form.owner || ""]);
  return { status: "success", id: newId };
}

/**
 * System Automation: Synchronization of Low Stock Registries
 */
function updateChemicalAlerts(ss) {
  const source = ss.getSheetByName('Chemicals');
  const target = ss.getSheetByName('Chemical Alerts');
  if(!target) return;
  const data = source.getDataRange().getValues();
  const header = ["Chemical ID", "Chemical QR code", "Chemical Name", "Scientific Name", "CAS No.", "Chemical Formula", "Physical State", "Container Capacity (Unit)", "Current Stock", "Storage Location", "(Shelf / Rack)", "Stock Status"];
  const rows = [header];
  data.slice(1).forEach(r => {
    if (r[12] !== "In Stock") {
      rows.push([r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[12]]);
    }
  });
  // Single batch write instead of one appendRow per row (very slow on large sheets)
  target.clear();
  target.getRange(1, 1, rows.length, header.length).setValues(rows);
}

function updateConsumablesAlerts(ss) {
  const source = ss.getSheetByName('Consumables');
  const target = ss.getSheetByName('Consumables Alerts');
  if(!target) return;
  const data = source.getDataRange().getValues();
  const header = ["Consumables QR code", "Consumables ID", "Consumables Name", "Capacity Unit", "Current Stock", "Storage Location", "(Shelf / Rack)", "Critical Level", "Stock Status"];
  const rows = [header];
  data.slice(1).forEach(r => {
    if (r[8] !== "In Stock") {
      rows.push([r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8]]);
    }
  });
  target.clear();
  target.getRange(1, 1, rows.length, header.length).setValues(rows);
}

/**
 * Destructive Commands: Secure Node Removal
 */
function deleteItem(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheetName = id.includes("SQU-CHEM") ? 'Chemicals' : (id.includes("SQU-CONS") ? 'Consumables' : 'Warehouses');
  const sheet = ss.getSheetByName(sheetName);
  if(!sheet) return "Sheet Error";
  const data = sheet.getDataRange().getValues();
  const idIdx = (sheetName === 'Warehouses' || sheetName === 'Chemicals') ? 0 : 1;

  for (let i = 1; i < data.length; i++) {
    if (data[i][idIdx] == id) {
      sheet.deleteRow(i + 1);
      if (sheetName === 'Chemicals') updateChemicalAlerts(ss);
      if (sheetName === 'Consumables') updateConsumablesAlerts(ss);
      return "Deleted";
    }
  }
  return "Not Found";
}

/**
 * Structural Architect: Pre-flight Verification of Ledger Tables
 */
function checkAndInitSheets(ss) {
  const sheets = {
    'Chemicals': ["Chemical ID", "Chemical QR code", "Chemical Name", "Scientific Name", "CAS No.", "Chemical Formula", "Physical State", "Container Capacity (Unit)", "Current Stock", "Storage Location", "(Shelf / Rack)", "Critical Level", "Stock Status"],
    'Consumables': ["Consumables QR code", "Consumables ID", "Consumables Name", "Capacity Unit", "Current Stock", "Storage Location", "(Shelf / Rack)", "Critical Level", "Stock Status"],
    'Warehouses': ["WH ID", "WH Name", "Default Crit", "WH QR", "Owner"],
    'List': ["Warehouses Owner"],
    'Transaction Logs': ["Date", "Type", "ID", "Item Detail", "Location", "Qty Change", "Old Stock", "New Stock", "User"],
    'Chemical Alerts': ["Chemical ID", "Chemical QR code", "Chemical Name", "Scientific Name", "CAS No.", "Chemical Formula", "Physical State", "Container Capacity (Unit)", "Current Stock", "Storage Location", "(Shelf / Rack)", "Stock Status"],
    'Consumables Alerts': ["Consumables QR code", "Consumables ID", "Consumables Name", "Storage Unit", "Current Stock", "Storage Location", "(Shelf / Rack)", "Critical Level", "Stock Status"],
    'Listed Chemical': ["Chemical ID", "Listed Chemical ID", "Chemical Name", "Scientific Name", "CAS No.", "Chemical Formula", "Physical State", "Container Capacity (Unit)", "Current Stock", "Storage Location", "Shelf / Rack", "Critical Level", "Stock Status", "User Name", "User Email", "Synced Date"]
  };

  for (let name in sheets) {
    if (!ss.getSheetByName(name)) {
      let s = ss.insertSheet(name);
      if (sheets[name].length > 0) s.appendRow(sheets[name]);
    }
  }
}

// -------------------------------------------------------------------
// 8. Personal Chemical Lists — Synced to "Listed Chemical" Sheet
// -------------------------------------------------------------------

/**
 * Appends a user's personal chemical list into the "Listed Chemical"
 * tab in this spreadsheet ("Chemistry Dep. store Management").
 * 
 * Column Mapping (matches exact spreadsheet columns):
 *   A: Chemical ID
 *   B: Listed Chemical ID (SQU-D-CHEM-{number}-{seq starting from 1})
 *   C: Chemical Name
 *   D: Scientific Name
 *   E: CAS No.
 *   F: Chemical Formula
 *   G: Physical State
 *   H: Container Capacity (Unit)
 *   I: Current Stock
 *   J: Storage Location
 *   K: Shelf / Rack
 *   L: Critical Level
 *   M: Stock Status
 *   N: User Name
 *   O: User Email
 *   P: Synced Date
 */
function syncMyListToSpreadsheet(userName, userEmail, myListItems) {
  try {
    if (!myListItems || !Array.isArray(myListItems) || myListItems.length === 0) {
      return { success: false, msg: 'Your list is empty. Add chemicals to your list before syncing.' };
    }

    const SPREADSHEET_ID = "1wIxkXEwLecnc3QkdAn1O1VlU4q3z4Q1JjRJW2Cy1XVI";
    var ss = null;
    try {
      ss = SpreadsheetApp.getActiveSpreadsheet();
    } catch(err) {}
    if (!ss) {
      ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    }

    // ── Get or create the "Listed Chemical" sheet (case/space-insensitive) ──
    var allSheets = ss.getSheets();
    var sheet = null;
    for (var s = 0; s < allSheets.length; s++) {
      var sName = allSheets[s].getName().trim().toLowerCase();
      if (sName === "listed chemical" || sName === "listed chemicals" || sName === "list chemicals" || sName === "list chemical") {
        sheet = allSheets[s];
        break;
      }
    }
    var isNewSheet = !sheet;
    if (isNewSheet) {
      sheet = ss.insertSheet("Listed Chemical");
    }

    // ── Headers matching exact spreadsheet screenshot + User Name & Email ───
    var headers = [
      'Chemical ID',                 // Col A: original Chemical ID (e.g. SQU-CHEM-1002)
      'Listed Chemical ID',          // Col B: SQU-D-CHEM-1002-(start from 1)
      'Chemical Name',               // Col C
      'Scientific Name',             // Col D
      'CAS No.',                     // Col E
      'Chemical Formula',            // Col F
      'Physical State',              // Col G
      'Container Capacity (Unit)',   // Col H
      'Current Stock',               // Col I
      'Storage Location',            // Col J
      'Shelf / Rack',                // Col K
      'Critical Level',              // Col L
      'Stock Status',                // Col M
      'User Name',                   // Col N: Name of user who listed it
      'User Email',                  // Col O: Email of user
      'Synced Date'                  // Col P: Timestamp
    ];

    if (isNewSheet) {
      sheet.appendRow(headers);
      var hr = sheet.getRange(1, 1, 1, headers.length);
      hr.setBackground('#0b132b');
      hr.setFontColor('#ffffff');
      hr.setFontWeight('bold');
      hr.setHorizontalAlignment('center');
      sheet.setFrozenRows(1);
    } else {
      // If sheet already has columns A-M, auto-append User Name, User Email, Synced Date headers in N, O, P
      var lastCol = sheet.getLastColumn();
      if (lastCol < 14 || !sheet.getRange(1, 14).getValue()) {
        sheet.getRange(1, 14, 1, 3).setValues([['User Name', 'User Email', 'Synced Date']]);
        var userHr = sheet.getRange(1, 14, 1, 3);
        userHr.setBackground('#0b132b');
        userHr.setFontColor('#ffffff');
        userHr.setFontWeight('bold');
        userHr.setHorizontalAlignment('center');
      }
    }

    // ── Determine per-chemical sequential numbering starting from 1 ─────────
    // Column B holds the Listed Chemical ID (SQU-D-CHEM-{number}-{seq})
    var countMap = {};
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      var checkCols = Math.min(sheet.getLastColumn(), 3);
      var existingData = sheet.getRange(2, 1, lastRow - 1, checkCols).getValues();
      for (var r = 0; r < existingData.length; r++) {
        // Check Column B (index 1), fallback to Column A (index 0)
        var rawId = String(existingData[r][1] || existingData[r][0] || '').trim();
        var match = rawId.match(/^SQU-D-CHEM-(\d+)-(\d+)$/i);
        if (match) {
          var cNum = match[1];
          var seq = parseInt(match[2], 10);
          if (!countMap[cNum] || seq > countMap[cNum]) {
            countMap[cNum] = seq;
          }
        }
      }
    }

    // ── Prepare timestamp and clean user info ─────────────────────────────────
    var nowStr = Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone() || 'GMT+4',
      'yyyy-MM-dd HH:mm:ss'
    );
    var cleanUserName  = (userName  || '').toString().trim() ||
                         ((userEmail || '').split('@')[0])    || 'Unknown';
    var cleanUserEmail = (userEmail || '').toString().trim()  || '-';

    // ── Build rows matching exact spreadsheet order ───────────────────────────
    var newRows = myListItems.map(function(item) {
      var originalId = (item.id || item.chemicalId || '').toString().trim();

      // Extract trailing number: 'SQU-CHEM-1002' → '1002'
      var numMatch   = originalId.match(/(\d+)$/);
      var chemNumber = numMatch ? numMatch[1] : (originalId.replace(/[^0-9]/g, '') || '1000');

      // Next sequence for this specific chemical (starts from 1)
      var currentSeq = (countMap[chemNumber] || 0) + 1;
      countMap[chemNumber] = currentSeq;

      // Unique Listed Chemical ID: SQU-D-CHEM-1002-1
      var listedId = 'SQU-D-CHEM-' + chemNumber + '-' + currentSeq;

      var stockVal = (item.qty !== undefined && item.qty !== '' && item.qty !== '—')
        ? item.qty
        : (item.stock !== undefined && item.stock !== '' ? item.stock : '-');

      return [
        originalId || '-',                          // Col A: Chemical ID
        listedId,                                   // Col B: Listed Chemical ID
        item.name       || '-',                     // Col C: Chemical Name
        item.scientific || '-',                     // Col D: Scientific Name
        item.cas        || '-',                     // Col E: CAS No.
        item.formula    || '-',                     // Col F: Chemical Formula
        item.state      || '-',                     // Col G: Physical State
        item.capacity   || '-',                     // Col H: Container Capacity (Unit)
        stockVal,                                   // Col I: Current Stock
        item.location   || '-',                     // Col J: Storage Location
        item.shelf      || item.shelfRack || '-',   // Col K: Shelf / Rack
        item.criticalLevel || item.critical || '-', // Col L: Critical Level
        item.status     || item.stockStatus || '-', // Col M: Stock Status
        cleanUserName,                              // Col N: User Name
        cleanUserEmail,                             // Col O: User Email
        nowStr                                      // Col P: Synced Date
      ];
    });

    // Append all rows in one batch for performance
    if (newRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, newRows.length, headers.length)
           .setValues(newRows);
    }

    // Auto-fit all columns
    for (var c = 1; c <= headers.length; c++) {
      sheet.autoResizeColumn(c);
    }

    var sheetUrl = ss.getUrl() + '#gid=' + sheet.getSheetId();

    return {
      success:    true,
      sheetName:  sheet.getName(),
      itemsCount: myListItems.length,
      sheetUrl:   sheetUrl,
      msg: 'Successfully added ' + myListItems.length + ' chemical(s) for "' +
           cleanUserName + '" into the "' + sheet.getName() + '" sheet!'
    };
  } catch (e) {
    return { success: false, msg: 'Failed to sync list: ' + e.message };
  }
}

/**
 * Listed Chemical tab reader: returns every column + row of the "Listed Chemical" sheet
 * (sheet name is matched case/space-insensitively).
 */
function getListedChemicals() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const names = ["listed chemical", "listed chemicals", "list chemicals", "list chemical"];
  let sheet = null;
  ss.getSheets().forEach(function(s) {
    if (!sheet && names.indexOf(s.getName().trim().toLowerCase()) > -1) sheet = s;
  });
  if (!sheet) return { found: false, sheetName: "", headers: [], rows: [] };
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 1 || lastCol < 1) return { found: true, sheetName: sheet.getName(), headers: [], rows: [] };
  const rng = sheet.getRange(1, 1, lastRow, lastCol);
  const rawVals = rng.getValues();
  const values = rng.getDisplayValues();
  const headers = values[0];
  let casIdx = -1;
  headers.forEach(function(h, idx) {
    if (casIdx === -1 && String(h).toLowerCase().indexOf("cas") !== -1) casIdx = idx;
  });
  const rows = values.slice(1).map(function(r, rIdx) {
    if (casIdx > -1) {
      r[casIdx] = normalizeCasValueCheim2_(rawVals[rIdx + 1][casIdx], r[casIdx]);
    }
    return r;
  }).filter(function(r) {
    return r.some(function(c) { return String(c).trim() !== ""; });
  });
  return { found: true, sheetName: sheet.getName(), headers: headers, rows: rows };
}

function computeCasCheckDigitCheim2_(part1, part2) {
  var digits = (String(part1) + String(part2)).replace(/[^0-9]/g, '');
  if (!digits) return -1;
  var sum = 0;
  var weight = 1;
  for (var i = digits.length - 1; i >= 0; i--) {
    sum += parseInt(digits.charAt(i), 10) * weight;
    weight++;
  }
  return sum % 10;
}

function normalizeCasValueCheim2_(rawVal, displayVal) {
  var disp = (displayVal !== undefined && displayVal !== null) ? String(displayVal).trim() : "";
  if (disp.charAt(0) === "'") disp = disp.substring(1).trim();
  if (/^\d{2,7}-\d{2}-\d$/.test(disp)) {
    return disp;
  }

  var d = null;
  if (rawVal instanceof Date && !isNaN(rawVal.getTime())) {
    d = rawVal;
  } else if (typeof rawVal === "string" && (rawVal.indexOf("GMT") !== -1 || /^[A-Z][a-z]{2}\s+[A-Z][a-z]{2}\s+\d{1,2}\s+\d{2,6}/i.test(rawVal))) {
    var parsed = new Date(rawVal);
    if (!isNaN(parsed.getTime())) d = parsed;
  } else if (disp && (disp.indexOf("GMT") !== -1 || /^[A-Z][a-z]{2}\s+[A-Z][a-z]{2}\s+\d{1,2}\s+\d{2,6}/i.test(disp) || /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,5}$/.test(disp))) {
    var parsed2 = new Date(disp);
    if (!isNaN(parsed2.getTime())) d = parsed2;
  }

  if (d) {
    var y = d.getFullYear();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    var mPad = (m < 10 ? "0" : "") + m;
    var dPad = (day < 10 ? "0" : "") + day;

    if (y > 2100 && day < 10) {
      return y + "-" + mPad + "-" + day;
    }

    var yy = y % 100;
    var yyPad = (yy < 10 ? "0" : "") + yy;
    var candidates = [];
    if (day < 10) {
      candidates.push({ p1: String(y), p2: mPad, c: day });
      if (y >= 1900 && y <= 2099) {
        candidates.push({ p1: String(yy >= 10 ? yy : yyPad), p2: mPad, c: day });
      }
    }
    if (yy < 10) {
      candidates.push({ p1: String(day), p2: mPad, c: yy });
      candidates.push({ p1: String(m), p2: dPad, c: yy });
    }
    for (var i = 0; i < candidates.length; i++) {
      var cand = candidates[i];
      if (cand.p1.length >= 2 && cand.p2.length === 2 && computeCasCheckDigitCheim2_(cand.p1, cand.p2) === cand.c) {
        return cand.p1 + "-" + cand.p2 + "-" + cand.c;
      }
    }
    if (day < 10) {
      var p1Fallback = (y >= 1950 && y <= 2050) ? yyPad : String(y);
      return p1Fallback + "-" + mPad + "-" + day;
    }
  }

  var str = disp || (rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : "");
  if (str.charAt(0) === "'") str = str.substring(1).trim();
  return str;
}

function chemSheetSetCasPlainText_(sheet) {
  try {
    if (sheet) sheet.getRange("E:E").setNumberFormat("@");
  } catch (e) {}
}
