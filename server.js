/**
 * Chemistry Department Store Management - Sultan Qaboos University
 * Local Node.js Express Backend & Storage Engine
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'store.json');

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Ensure data directory exists
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
}

// Global System Settings matching Code.gs
const SYS_SETTINGS = {
  version: "5.7",
  institution: "Sultan Qaboos University",
  department: "Department of Chemistry",
  baseChemId: 1000,
  baseConsId: 5000,
  baseWhId: 100
};

// Initial Seed Data with SQU Chemistry Department Context
function getInitialData(baseUrl) {
  const qr = (text) => `https://quickchart.io/qr?text=${encodeURIComponent(baseUrl + text)}&size=250`;

  return {
    chemicals: [
      ["Chemical ID", "Chemical QR code", "Chemical Name", "Scientific Name", "CAS No.", "Chemical Formula", "Physical State", "Container Capacity (Unit)", "Current Stock", "Storage Location", "(Shelf / Rack)", "Critical Level", "Stock Status"],
      ["SQU-CHEM-1001", qr("?id=SQU-CHEM-1001"), "Hydrochloric Acid 37%", "Hydrogen Chloride aqueous", "7647-01-0", "HCl", "Liquid", "2.5 L", 14, "Main Chemical Store Room", "Acid Cabinet A1", 5, "In Stock"],
      ["SQU-CHEM-1002", qr("?id=SQU-CHEM-1002"), "Sodium Hydroxide Pellets", "Sodium Hydroxide", "1310-73-2", "NaOH", "Solid", "500 g", 2, "Main Chemical Store Room", "Base Cabinet B2", 5, "Low Stock"],
      ["SQU-CHEM-1003", qr("?id=SQU-CHEM-1003"), "Ethanol Absolute 99.8%", "Ethyl Alcohol", "64-17-5", "C2H5OH", "Liquid", "5 L", 8, "Organic Chemistry Lab Store", "Flammables Cabinet F1", 3, "In Stock"],
      ["SQU-CHEM-1004", qr("?id=SQU-CHEM-1004"), "Acetone HPLC Grade", "Propan-2-one", "67-64-1", "CH3COCH3", "Liquid", "2.5 L", 0, "Organic Chemistry Lab Store", "Flammables Cabinet F2", 3, "Out of Stock"],
      ["SQU-CHEM-1005", qr("?id=SQU-CHEM-1005"), "Copper(II) Sulfate Pentahydrate", "Cupric Sulfate", "7758-99-8", "CuSO4·5H2O", "Solid", "1 kg", 6, "Analytical Chemistry Lab Store", "Shelf C3", 4, "In Stock"],
      ["SQU-CHEM-1006", qr("?id=SQU-CHEM-1006"), "Sulfuric Acid 98%", "Dihydrogen Sulfate", "7664-93-9", "H2SO4", "Liquid", "2.5 L", 3, "Main Chemical Store Room", "Acid Cabinet A2", 5, "Low Stock"]
    ],
    consumables: [
      ["Consumables QR code", "Consumables ID", "Consumables Name", "Capacity Unit", "Current Stock", "Storage Location", "(Shelf / Rack)", "Critical Level", "Stock Status"],
      [qr("?id=SQU-CONS-5001"), "SQU-CONS-5001", "Borosilicate Glass Pipette 10 mL", "10 mL", "120 PCS", "General Consumables Central Store", "Rack G1", 20, "In Stock"],
      [qr("?id=SQU-CONS-5002"), "SQU-CONS-5002", "Nitrile Examination Gloves Medium", "100 BOX", "4 BOX", "General Consumables Central Store", "Shelf G4", 10, "Low Stock"],
      [qr("?id=SQU-CONS-5003"), "SQU-CONS-5003", "Glass Beaker 250 mL", "250 mL", "45 PCS", "Organic Chemistry Lab Store", "Rack B1", 15, "In Stock"],
      [qr("?id=SQU-CONS-5004"), "SQU-CONS-5004", "Whatman Filter Paper Grade 1", "100 BOX", "0 BOX", "Analytical Chemistry Lab Store", "Cabinet P2", 5, "Out of Stock"],
      [qr("?id=SQU-CONS-5005"), "SQU-CONS-5005", "Magnetic Stirrer Bars 25mm", "10 PCS", "18 PCS", "Organic Chemistry Lab Store", "Drawer D1", 5, "In Stock"]
    ],
    warehouses: [
      ["WH ID", "WH Name", "Default Crit", "WH QR", "Owner"],
      ["WH-101", "Main Chemical Store Room", 5, qr("?wh=WH-101"), "Chemistry Department"],
      ["WH-102", "Organic Chemistry Lab Store", 3, qr("?wh=WH-102"), "Dr. Salim Al-Harthi"],
      ["WH-103", "Analytical Chemistry Lab Store", 4, qr("?wh=WH-103"), "Dr. Fatima Al-Maamari"],
      ["WH-104", "General Consumables Central Store", 10, qr("?wh=WH-104"), "Store Keeper Mohammed"]
    ],
    owners: [
      "Chemistry Department",
      "Dr. Salim Al-Harthi",
      "Dr. Fatima Al-Maamari",
      "Store Keeper Mohammed"
    ],
    requests: [
      {
        id: "REQ-101",
        date: new Date(Date.now() - 86400000).toLocaleString(),
        requester: "Ahmed Al-Balushi (PhD Student)",
        item: "Ethanol Absolute 99.8%",
        itemId: "SQU-CHEM-1003",
        qty: 2,
        warehouse: "Organic Chemistry Lab Store",
        urgency: "High",
        purpose: "Organic Synthesis Research",
        status: "Approved",
        reviewedBy: "Dr. Salim Al-Harthi"
      },
      {
        id: "REQ-102",
        date: new Date(Date.now() - 3600000 * 5).toLocaleString(),
        requester: "Maryam Al-Shehhi (Lab Tech)",
        item: "Nitrile Examination Gloves Medium",
        itemId: "SQU-CONS-5002",
        qty: 2,
        warehouse: "General Consumables Central Store",
        urgency: "Normal",
        purpose: "Undergraduate Lab Prep Session 4",
        status: "Pending",
        reviewedBy: null
      }
    ],
    logs: [
      ["Date", "Type", "ID", "Item Detail", "Location", "Qty Change", "Old Stock", "New Stock", "User"],
      [new Date(Date.now() - 86400000 * 2).toLocaleString(), "Deposit", "SQU-CHEM-1001", "Hydrochloric Acid 37% [2.5 L]", "Main Chemical Store Room", 4, "10", "14", "Store Keeper Mohammed"],
      [new Date(Date.now() - 86400000).toLocaleString(), "Withdraw", "SQU-CHEM-1002", "Sodium Hydroxide Pellets [500 g]", "Main Chemical Store Room", 3, "5", "2", "Lab Technician Team"],
      [new Date(Date.now() - 3600000 * 4).toLocaleString(), "Withdraw", "SQU-CONS-5002", "[100 BOX] Nitrile Examination Gloves Medium", "General Consumables Central Store", 6, "10 BOX", "4 BOX", "Safety Officer"]
    ]
  };
}

// Helper to load or initialize database
function loadDatabase(baseUrl) {
  if (!fs.existsSync(DATA_FILE)) {
    const initial = getInitialData(baseUrl);
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const loaded = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (!loaded.requests) loaded.requests = [];
    return loaded;
  } catch (err) {
    console.error('Failed to parse database, re-initializing...', err);
    const initial = getInitialData(baseUrl);
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function saveDatabase(db) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
}

// Update Alerts
function updateAlerts(db) {
  // Alerts are derived dynamically
}

// Build getFullData payload matching Code.gs
function buildFullData(db, webAppUrl) {
  const chemData = db.chemicals;
  const consData = db.consumables;
  const whData = db.warehouses;
  const logData = db.logs;
  const ownersData = db.owners || [];

  const countsByLocation = {};
  const chemStockValue = {};
  const consStockValue = {};

  const whOwnersMap = {};
  const uniqueOwners = new Set();

  whData.slice(1).forEach(row => {
    const owner = row[4] ? row[4].trim() : "Unassigned";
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
    uniqueOwners: Array.from(uniqueOwners),
    whOwnersMap: whOwnersMap,
    metrics: {
      countsByLocation: countsByLocation,
      chemStockValue: chemStockValue,
      consStockValue: consStockValue,
      totalChemicalsCount: Math.max(0, chemData.length - 1),
      totalConsumablesCount: Math.max(0, consData.length - 1),
      totalWarehousesCount: Math.max(0, whData.length - 1),
      serverTimestamp: new Date().toLocaleString()
    },
    requests: db.requests || [],
    webAppUrl: webAppUrl
  };
}

// Duplicate Checks
function checkChemicalDuplicate(db, form) {
  const data = db.chemicals;
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] !== form.id &&
        (data[i][2] || '').toString().trim().toLowerCase() === (form.name || '').toString().trim().toLowerCase() &&
        (data[i][5] || '').toString().trim().toLowerCase() === (form.formula || '').toString().trim().toLowerCase() &&
        (data[i][9] || '').toString().trim().toLowerCase() === (form.location || '').toString().trim().toLowerCase()) {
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

function checkConsumableDuplicate(db, form) {
  const data = db.consumables;
  const combinedName = `${form.name || ''} ${form.capacity || ''} ${form.unit || ''}`.trim().toLowerCase();
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] !== form.id &&
        (data[i][2] || '').toString().trim().toLowerCase() === combinedName &&
        (data[i][5] || '').toString().trim().toLowerCase() === (form.location || '').toString().trim().toLowerCase()) {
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

// API Routes
app.post('/api/getFullData', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const data = buildFullData(db, baseUrl);
  res.json(data);
});

app.post('/api/checkChemicalDuplicate', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const form = (req.body.args && req.body.args[0]) || req.body;
  res.json(checkChemicalDuplicate(db, form));
});

app.post('/api/checkConsumableDuplicate', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const form = (req.body.args && req.body.args[0]) || req.body;
  res.json(checkConsumableDuplicate(db, form));
});

app.post('/api/saveOrUpdateChemical', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const args = req.body.args || [req.body.form, req.body.isEdit, req.body.forceSave];
  const form = args[0] || {};
  const isEdit = !!args[1];
  const forceSave = !!args[2];

  if (!isEdit && !forceSave) {
    const check = checkChemicalDuplicate(db, form);
    if (check.duplicate) return res.json({ status: "duplicate_found", details: check.item });
  }

  let id = (isEdit && form.id) ? form.id : form.generated_id;
  if (!id) {
    id = "SQU-CHEM-" + (db.chemicals.length + SYS_SETTINGS.baseChemId);
  }

  const qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(baseUrl + '?id=' + id)}&size=250`;

  let crit = Number(form.critValue || 5);
  if (form.critType === "Store") {
    const storeWh = db.warehouses.find(w => w[1] === form.location);
    crit = storeWh ? Number(storeWh[2]) : 5;
  }

  const stockNum = parseFloat(form.stock || 0);
  const status = (stockNum <= 0) ? "Out of Stock" : (stockNum <= crit ? "Low Stock" : "In Stock");

  const rowData = [
    id, qrUrl, form.name || "", form.scientific || "", form.cas || "",
    form.formula || "", form.state || "", `${form.capacity || ""} ${form.unit || ""}`.trim(),
    stockNum, form.location || "", form.shelf || "", crit, status
  ];

  if (isEdit) {
    let updated = false;
    for (let i = 1; i < db.chemicals.length; i++) {
      if (db.chemicals[i][0] === id) {
        db.chemicals[i] = rowData;
        updated = true;
        break;
      }
    }
    if (!updated) db.chemicals.push(rowData);
  } else {
    db.chemicals.push(rowData);
  }

  saveDatabase(db);
  res.json({ status: "success", id: id });
});

app.post('/api/saveOrUpdateConsumable', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const args = req.body.args || [req.body.form, req.body.isEdit, req.body.forceSave];
  const form = args[0] || {};
  const isEdit = !!args[1];
  const forceSave = !!args[2];

  if (!isEdit && !forceSave) {
    const check = checkConsumableDuplicate(db, form);
    if (check.duplicate) return res.json({ status: "duplicate_found", details: check.item });
  }

  let id = (isEdit && form.id) ? form.id : form.generated_id;
  if (!id) {
    id = "SQU-CONS-" + (db.consumables.length + SYS_SETTINGS.baseConsId);
  }

  const qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(baseUrl + '?id=' + id)}&size=250`;

  let crit = Number(form.critValue || 5);
  if (form.critType === "Store") {
    const storeWh = db.warehouses.find(w => w[1] === form.location);
    crit = storeWh ? Number(storeWh[2]) : 5;
  }

  const stockNum = parseFloat(form.stock || 0);
  const status = (stockNum <= 0) ? "Out of Stock" : (stockNum <= crit ? "Low Stock" : "In Stock");

  const combinedName = `${form.name || ""} ${form.capacity || ""} ${form.unit || ""}`.trim();
  const combinedStockStr = `${stockNum} ${form.package || ""}`.trim();

  const rowData = [
    qrUrl, id, combinedName, `${form.capacity || ""} ${form.unit || ""}`.trim(),
    combinedStockStr, form.location || "", form.shelf || "", crit, status
  ];

  if (isEdit) {
    let updated = false;
    for (let i = 1; i < db.consumables.length; i++) {
      if (db.consumables[i][1] === id) {
        db.consumables[i] = rowData;
        updated = true;
        break;
      }
    }
    if (!updated) db.consumables.push(rowData);
  } else {
    db.consumables.push(rowData);
  }

  saveDatabase(db);
  res.json({ status: "success", id: id });
});

app.post('/api/saveOrUpdateWarehouse', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const args = req.body.args || [req.body.form, req.body.isEdit];
  const form = args[0] || {};
  const isEdit = !!args[1];

  let id = (isEdit && form.id) ? form.id : "WH-" + (db.warehouses.length + SYS_SETTINGS.baseWhId);
  const qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(baseUrl + '?wh=' + id)}&size=250`;

  const rowData = [id, form.name || "", Number(form.crit || 5), qrUrl, form.owner || ""];

  if (isEdit) {
    let updated = false;
    for (let i = 1; i < db.warehouses.length; i++) {
      if (db.warehouses[i][0] === id) {
        db.warehouses[i] = rowData;
        updated = true;
        break;
      }
    }
    if (!updated) db.warehouses.push(rowData);
  } else {
    db.warehouses.push(rowData);
  }

  // Ensure owner is added to owners list if missing
  if (form.owner && !db.owners.includes(form.owner)) {
    db.owners.push(form.owner);
  }

  saveDatabase(db);
  res.json({ status: "success" });
});

app.post('/api/performOperation', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const args = req.body.args || [req.body.id, req.body.amount, req.body.type, req.body.user];
  const id = args[0];
  const amount = args[1];
  const type = args[2];
  const user = args[3] || "System Operator";

  const isChem = id.includes("SQU-CHEM");
  const dataset = isChem ? db.chemicals : db.consumables;

  const idIdx = isChem ? 0 : 1;
  const nameIdx = 2;
  const stockIdx = isChem ? 8 : 4;
  const locIdx = isChem ? 9 : 5;
  const capIdx = isChem ? 7 : 3;
  const critIdx = isChem ? 11 : 7;
  const statIdx = isChem ? 12 : 8;

  for (let i = 1; i < dataset.length; i++) {
    if (dataset[i][idIdx] === id) {
      const oldStockStr = dataset[i][stockIdx].toString();
      const oldS = parseFloat(oldStockStr) || 0;
      const packageType = oldStockStr.replace(/[0-9.\-]/g, '').trim();
      const change = parseFloat(amount);
      const newS = (type === 'Deposit' || type === 'Add' || type === 'Return') ? oldS + change : oldS - change;

      if (newS < 0) {
        return res.status(400).json({
          status: "error",
          message: "Critical Stop: Stock depletion violates non-negative physical bounds!"
        });
      }

      const crit = Number(dataset[i][critIdx]);
      const status = (newS <= 0) ? "Out of Stock" : (newS <= crit ? "Low Stock" : "In Stock");
      const newStockStr = packageType ? `${newS} ${packageType}` : newS;

      dataset[i][stockIdx] = newStockStr;
      dataset[i][statIdx] = status;

      const itemName = dataset[i][nameIdx];
      const itemDetail = isChem ? `${itemName} [${dataset[i][capIdx]}]` : `[${dataset[i][capIdx]}] ${itemName}`;

      db.logs.push([
        new Date().toLocaleString(),
        type,
        id,
        itemDetail,
        dataset[i][locIdx],
        change,
        oldStockStr,
        newStockStr,
        user
      ]);

      saveDatabase(db);
      return res.json({ status: "success", newStock: newStockStr, item: itemDetail });
    }
  }

  res.status(404).json({ status: "error", message: "Target Unique Identifier not registered in active datasets." });
});

app.post('/api/deleteItem', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const id = (req.body.args && req.body.args[0]) || req.body.id;

  if (id.startsWith('SQU-CHEM')) {
    const idx = db.chemicals.findIndex((r, i) => i > 0 && r[0] === id);
    if (idx !== -1) {
      db.chemicals.splice(idx, 1);
      saveDatabase(db);
      return res.json("Deleted");
    }
  } else if (id.startsWith('SQU-CONS')) {
    const idx = db.consumables.findIndex((r, i) => i > 0 && r[1] === id);
    if (idx !== -1) {
      db.consumables.splice(idx, 1);
      saveDatabase(db);
      return res.json("Deleted");
    }
  } else if (id.startsWith('WH-')) {
    const idx = db.warehouses.findIndex((r, i) => i > 0 && r[0] === id);
    if (idx !== -1) {
      db.warehouses.splice(idx, 1);
      saveDatabase(db);
      return res.json("Deleted");
    }
  }

  res.json("Not Found");
});

// Database Export & Reset
app.post('/api/getListedChemicals', (req, res) => {
  // Local-dev stand-in: derive the "Listed Chemical" view from the chemicals table
  const headers = ["Chemical ID", "Listed Chemical ID", "Chemical Name", "Scientific Name", "CAS No.", "Chemical Formula", "Physical State", "Container Capacity", "Current Stock", "Storage Location", "Shelf / Rack", "Critical Level", "Stock Status"];
  const rows = (db.chemicals || []).slice(1).map(r => [r[0], 'SQU-D-' + String(r[0]).replace('SQU-', '') + '-1', r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11], r[12]]);
  res.json({ found: true, sheetName: 'Listed Chemical', headers, rows });
});

app.get('/api/export-json', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  res.setHeader('Content-Disposition', 'attachment; filename=squ_store_backup.json');
  res.json(db);
});

app.post('/api/reset-data', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const initial = getInitialData(baseUrl);
  saveDatabase(initial);
  res.json({ status: "success", message: "Database reset to factory defaults." });
});


// ==========================================
// ADVANCED FEATURES BACKEND ENDPOINTS
// ==========================================

// Transfer stock / relocation between warehouses
app.post('/api/transferStock', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const args = req.body.args || [req.body.id, req.body.toWarehouse, req.body.amount, req.body.user, req.body.shelf];
  const id = args[0];
  const toWh = args[1];
  const amount = parseFloat(args[2]) || 0;
  const user = args[3] || "System Operator";
  const newShelf = args[4] || "";

  const isChem = id.includes("SQU-CHEM");
  const dataset = isChem ? db.chemicals : db.consumables;
  const idIdx = isChem ? 0 : 1;
  const nameIdx = 2;
  const stockIdx = isChem ? 8 : 4;
  const locIdx = isChem ? 9 : 5;
  const shelfIdx = isChem ? 10 : 6;
  const capIdx = isChem ? 7 : 3;

  const item = dataset.slice(1).find(r => r[idIdx] === id);
  if (!item) return res.status(404).json({ status: "error", message: "Target item node not found." });

  const oldWh = item[locIdx];
  const oldShelf = item[shelfIdx];
  item[locIdx] = toWh;
  if (newShelf) item[shelfIdx] = newShelf;

  const itemName = item[nameIdx];
  const itemDetail = isChem ? `${itemName} [${item[capIdx]}]` : `[${item[capIdx]}] ${itemName}`;

  db.logs.push([
    new Date().toLocaleString(),
    "Transfer",
    id,
    itemDetail,
    `${oldWh} → ${toWh}`,
    amount || 0,
    oldShelf ? `Shelf: ${oldShelf}` : "-",
    newShelf ? `Shelf: ${newShelf}` : "-",
    user
  ]);

  saveDatabase(db);
  res.json({ status: "success", message: `Successfully transferred ${itemName} to ${toWh}`, newLocation: toWh, newShelf });
});

// Batch inventory operations
app.post('/api/batchOperation', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const args = req.body.args || [req.body.operations, req.body.user];
  const operations = args[0] || [];
  const user = args[1] || "Batch Operator";

  const results = [];
  operations.forEach(op => {
    const { id, amount, type } = op;
    const isChem = id.includes("SQU-CHEM");
    const dataset = isChem ? db.chemicals : db.consumables;
    const idIdx = isChem ? 0 : 1;
    const nameIdx = 2;
    const stockIdx = isChem ? 8 : 4;
    const locIdx = isChem ? 9 : 5;
    const capIdx = isChem ? 7 : 3;
    const critIdx = isChem ? 11 : 7;
    const statIdx = isChem ? 12 : 8;

    for (let i = 1; i < dataset.length; i++) {
      if (dataset[i][idIdx] === id) {
        const oldStockStr = dataset[i][stockIdx].toString();
        const oldS = parseFloat(oldStockStr) || 0;
        const packageType = oldStockStr.replace(/[0-9.\-]/g, '').trim();
        const change = parseFloat(amount) || 0;
        const newS = (type === 'Deposit' || type === 'Add' || type === 'Return') ? oldS + change : Math.max(0, oldS - change);
        const crit = Number(dataset[i][critIdx]);
        const status = (newS <= 0) ? "Out of Stock" : (newS <= crit ? "Low Stock" : "In Stock");
        const newStockStr = packageType ? `${newS} ${packageType}` : newS;

        dataset[i][stockIdx] = newStockStr;
        dataset[i][statIdx] = status;

        const itemName = dataset[i][nameIdx];
        const itemDetail = isChem ? `${itemName} [${dataset[i][capIdx]}]` : `[${dataset[i][capIdx]}] ${itemName}`;

        db.logs.push([
          new Date().toLocaleString(),
          type,
          id,
          itemDetail,
          dataset[i][locIdx],
          change,
          oldStockStr,
          newStockStr,
          user
        ]);
        results.push({ id, status: "success", newStock: newStockStr });
        break;
      }
    }
  });

  saveDatabase(db);
  res.json({ status: "success", count: results.length, results });
});

// Undo last operation
app.post('/api/undoLastOperation', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  if (!db.logs || db.logs.length <= 1) {
    return res.status(400).json({ status: "error", message: "No operations in ledger history to undo." });
  }

  const lastLog = db.logs[db.logs.length - 1];
  const [date, type, id, itemDetail, loc, qtyChange, oldStock, newStock, user] = lastLog;

  if (type === 'UNDO') {
    return res.status(400).json({ status: "error", message: "Cannot undo an UNDO transaction." });
  }

  const isChem = id.includes("SQU-CHEM");
  const dataset = isChem ? db.chemicals : db.consumables;
  const idIdx = isChem ? 0 : 1;
  const stockIdx = isChem ? 8 : 4;
  const statIdx = isChem ? 12 : 8;
  const critIdx = isChem ? 11 : 7;

  const item = dataset.slice(1).find(r => r[idIdx] === id);
  if (item) {
    item[stockIdx] = oldStock;
    const oldNum = parseFloat(oldStock) || 0;
    const crit = Number(item[critIdx]);
    item[statIdx] = (oldNum <= 0) ? "Out of Stock" : (oldNum <= crit ? "Low Stock" : "In Stock");
  }

  db.logs.pop(); // remove the undone log
  db.logs.push([
    new Date().toLocaleString(),
    "UNDO",
    id,
    `[REVERTED ${type}] ${itemDetail}`,
    loc,
    `-${qtyChange}`,
    newStock,
    oldStock,
    `Reverted by ${user || "Operator"}`
  ]);

  saveDatabase(db);
  res.json({ status: "success", message: `Successfully reverted ${type} of ${qtyChange} for ${id}`, revertedStock: oldStock });
});

// Chemical Request & Requisition endpoints
app.post('/api/saveRequest', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const form = (req.body.args && req.body.args[0]) || req.body;
  
  if (!db.requests) db.requests = [];
  const newReq = {
    id: "REQ-" + (db.requests.length + 101),
    date: new Date().toLocaleString(),
    requester: form.requester || "Lab Member",
    item: form.item || "Chemical Item",
    itemId: form.itemId || "",
    qty: parseFloat(form.qty) || 1,
    warehouse: form.warehouse || "Main Chemical Store Room",
    urgency: form.urgency || "Normal",
    purpose: form.purpose || "Laboratory Analysis",
    status: "Pending",
    reviewedBy: null
  };
  db.requests.unshift(newReq);
  saveDatabase(db);
  res.json({ status: "success", request: newReq });
});

app.post('/api/updateRequestStatus', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const args = req.body.args || [req.body.id, req.body.status, req.body.user];
  const id = args[0];
  const newStatus = args[1];
  const user = args[2] || "Store Keeper Mohammed";

  if (!db.requests) db.requests = [];
  const reqItem = db.requests.find(r => r.id === id);
  if (!reqItem) return res.status(404).json({ status: "error", message: "Request profile not found." });

  reqItem.status = newStatus;
  reqItem.reviewedBy = user;
  saveDatabase(db);
  res.json({ status: "success", request: reqItem });
});

// CSV Bulk Import
app.post('/api/importCsv', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const db = loadDatabase(baseUrl);
  const rows = (req.body.args && req.body.args[0]) || req.body.rows || [];
  
  let importedCount = 0;
  rows.forEach(r => {
    if (!r.name) return;
    const id = "SQU-CHEM-" + (db.chemicals.length + SYS_SETTINGS.baseChemId);
    const qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(baseUrl + '?id=' + id)}&size=250`;
    const stockNum = parseFloat(r.stock) || 0;
    const crit = parseFloat(r.crit) || 5;
    const status = (stockNum <= 0) ? "Out of Stock" : (stockNum <= crit ? "Low Stock" : "In Stock");

    db.chemicals.push([
      id, qrUrl, r.name, r.scientific || r.name, r.cas || "",
      r.formula || "", r.state || "Liquid", r.capacity || "1 L",
      stockNum, r.location || "Main Chemical Store Room", r.shelf || "General", crit, status
    ]);
    importedCount++;
  });

  saveDatabase(db);
  res.json({ status: "success", importedCount });
});

// Serve frontend with dynamic query parameter injection
app.get(['/', '/index.html'], (req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  if (!fs.existsSync(indexPath)) {
    return res.status(404).send('public/index.html not found');
  }
  let html = fs.readFileSync(indexPath, 'utf8');
  // Inject query parameters so deep linking works seamlessly
  const queryJson = JSON.stringify(req.query || {});
  html = html.replace(/<\?!=\s*(?:typeof query !== 'undefined' \? )?JSON\.stringify\(query\)(?: : "\{\}")?\s*\?>/g, queryJson);
  res.send(html);
});

// Serve public directory static files
app.use(express.static(path.join(__dirname, 'public')));

// Start server
app.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(` SQU Chemistry Store Management System - Enterprise Core v5.7 `);
  console.log(` Local Server running at: http://localhost:${PORT}             `);
  console.log(` Open http://localhost:${PORT} in your browser to get started!  `);
  console.log(`================================================================`);
});
