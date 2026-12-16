const fs = require('fs');
const html = fs.readFileSync('public/index.html', 'utf8');
const scripts = [...html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)];
console.log('Total scripts found:', scripts.length);
scripts.forEach((s, idx) => {
  const code = s[1].trim();
  if (code) {
    fs.writeFileSync(`temp_script_${idx}.js`, code);
    try {
      require('child_process').execSync(`node -c temp_script_${idx}.js`);
      console.log(`Script ${idx + 1}: VALID SYNTAX`);
    } catch(err) {
      console.log(`Script ${idx + 1}: SYNTAX ERROR:\n` + err.stderr.toString());
    } finally {
      if (fs.existsSync(`temp_script_${idx}.js`)) fs.unlinkSync(`temp_script_${idx}.js`);
    }
  } else {
    console.log(`Script ${idx + 1}: External src`);
  }
});
