const fs = require('fs');
const path = require('path');

// Ensure public directory exists
if (!fs.existsSync('public')) fs.mkdirSync('public', { recursive: true });

// Read original index.html.txt
const raw = fs.readFileSync('index.html.txt', 'utf8');
const lines = raw.split('\n');

// Part 2 starts at line 953 (0-indexed 952)
let part2 = lines.slice(952).join('\n');

// 1. Insert universal shim before first script tag
const shimCode = `
<!-- Compatibility Shim for Local Execution & Google Apps Script -->
<script>
if (typeof google === 'undefined' || !google.script || !google.script.run) {
  window.google = window.google || {};
  window.google.script = window.google.script || {};
  
  function createScriptRunner(successCb, failureCb) {
    return new Proxy({}, {
      get(target, prop) {
        if (prop === 'withSuccessHandler') {
          return function(handler) {
            return createScriptRunner(handler, failureCb);
          };
        }
        if (prop === 'withFailureHandler') {
          return function(handler) {
            return createScriptRunner(successCb, handler);
          };
        }
        return function(...args) {
          fetch('/api/' + prop, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ args })
          })
          .then(async res => {
            if (!res.ok) {
              const err = await res.json().catch(() => ({ message: res.statusText }));
              throw new Error(err.message || 'Server error ' + res.status);
            }
            return res.json();
          })
          .then(data => {
            if (typeof successCb === 'function') successCb(data);
          })
          .catch(err => {
            console.error('API Error (' + prop + '):', err);
            if (typeof failureCb === 'function') failureCb(err);
            else if (typeof Swal !== 'undefined') Swal.fire('Error', err.message || 'Server Communication Error', 'error');
          });
        };
      }
    });
  }
  
  window.google.script.run = createScriptRunner();
}
</script>
`;

part2 = part2.replace('<script>', shimCode + '\n<script>');

// 2. Fix queryParams line
part2 = part2.replace(
  /const queryParams = <\?!=[^;]*;/,
  `const queryParams = (() => {
  try {
    const raw = \`<?!= typeof query !== 'undefined' ? JSON.stringify(query) : "{}" ?>\`;
    if (raw && !raw.startsWith('<?') && raw !== '{}') return JSON.parse(raw);
  } catch(e) {}
  try {
    const sp = new URLSearchParams(window.location.search);
    return Object.fromEntries(sp.entries());
  } catch(e) { return {}; }
})();`
);

// 3. Fix editConsRow row[5] vs row[4]
part2 = part2.replace(
  /let stockDataStr = row\[5\]\.toString\(\);[\s\S]*?document\.getElementById\('c-loc'\)\.value = row\[4\];/,
  `let stockDataStr = (row[4] || "0").toString(); 
let pureNum = parseFloat(stockDataStr) || "0"; 
let purePkg = stockDataStr.replace(/[0-9.\\-]/g, '').trim(); 
document.getElementById('c-stock').value = pureNum; 
document.getElementById('c-package').value = purePkg || "PCS"; 
document.getElementById('c-loc').value = row[5] || "";`
);

// 4. Fix buildConsumablesRowsHtml columns 4 & 5
part2 = part2.replace(
  /<td><span class=\"badge bg-dark px-2 py-1\">\$\{r\[5\]\}<\/span><\/td>[\s\r\n]*<td><span class=\"badge bg-light text-dark border\">\$\{r\[4\]\}<\/span><\/td>/,
  `<td><span class="badge bg-light text-dark border">\${r[4]}</span></td> 
<td><span class="badge bg-dark px-2 py-1">\${r[5]}</span></td>`
);

// 5. Fix triggerWhQrDeepDiscovery consumables indexing
part2 = part2.replace(
  /if\(r\[4\] === matchedWh\[1\]\) \{\s*activeWhContentData\.push\(\{ type: 'Consumable', id: r\[1\], name: r\[2\], specs: r\[3\], stock: r\[5\], shelf: r\[6\], status: r\[8\] \}\);\s*\}/,
  `if(r[5] === matchedWh[1]) { 
activeWhContentData.push({ type: 'Consumable', id: r[1], name: r[2], specs: r[3], stock: r[4], shelf: r[6], status: r[8] }); 
}`
);

// 6. Fix cardsArray in renderQrCenterView
part2 = part2.replace(
  /gData\.consumables\.slice\(1\)\.forEach\(r => cardsArray\.push\(\{ id: r\[1\], name: r\[2\], qr: r\[0\], info: `Specification: \$\{r\[3\]\} \| Loc: \$\{r\[4\]\}`, cluster: 'Consumable' \}\)\);/,
  `gData.consumables.slice(1).forEach(r => cardsArray.push({ id: r[1], name: r[2], qr: r[0], info: \`Specification: \${r[3]} | Loc: \${r[5]}\`, cluster: 'Consumable' }));`
);

// 7. Fix universal search for consumables
part2 = part2.replace(
  /if\(r\[1\]\.toLowerCase\(\)\.includes\(q\) \|\| r\[2\]\.toLowerCase\(\)\.includes\(q\) \|\| r\[4\]\.toLowerCase\(\)\.includes\(q\)\)/,
  `if((r[1]||'').toLowerCase().includes(q) || (r[2]||'').toLowerCase().includes(q) || (r[5]||'').toLowerCase().includes(q))`
);
part2 = part2.replace(
  /<div class=\"col-6\"><strong>Location:<\/strong> \$\{r\[4\]\}<\/div><div class=\"col-6\"><strong>Stock Qty:<\/strong> <span class=\"badge bg-dark\">\$\{r\[5\]\}<\/span><\/div>/,
  `<div class="col-6"><strong>Location:</strong> \${r[5]}</div><div class="col-6"><strong>Stock Qty:</strong> <span class="badge bg-dark">\${r[4]}</span></div>`
);

// 8. Fix operations scan
part2 = part2.replace(
  /let currentStock = isChem \? match\[8\] : match\[5\];\s*let facility = isChem \? match\[9\] : match\[4\];/,
  `let currentStock = isChem ? match[8] : match[4]; 
let facility = isChem ? match[9] : match[5];`
);

// 9. Fix alerts view consumables
part2 = part2.replace(
  /gData\.consumables\.slice\(1\)\.forEach\(r => \{\s*if\(r\[8\] !== \"In Stock\" && \(selectedWhs\.length === 0 \|\| selectedWhs\.includes\(r\[4\]\)\)\) \{[\s\S]*?consTbody\.innerHTML \+= `[\s\S]*?<td>\$\{r\[4\]\}<\/td><td>\$\{r\[6\]\}<\/td><td><span class=\"badge bg-dark\">\$\{r\[5\]\}<\/span><\/td>[\s\S]*?<\/tr>`;\s*\}\s*\}\);/,
  `gData.consumables.slice(1).forEach(r => { 
if(r[8] !== "In Stock" && (selectedWhs.length === 0 || selectedWhs.includes(r[5]))) { 
consTbody.innerHTML += \` 
<tr class="table-danger alert-cons-tr"> 
<td><strong>\${r[1]}</strong></td><td><b>\${r[2]}</b></td><td>\${r[3]}</td> 
<td>\${r[5]}</td><td>\${r[6]}</td><td><span class="badge bg-dark">\${r[4]}</span></td> 
<td><span class="badge bg-danger">\${r[8]}</span></td> 
</tr>\`; 
} 
});`
);

// Write to public/index.html and index.html
fs.writeFileSync('public/index.html', part2, 'utf8');
fs.writeFileSync('index.html', part2, 'utf8');
console.log('Successfully generated public/index.html and index.html! Length:', part2.length);
