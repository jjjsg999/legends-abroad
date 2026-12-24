// Remakes art/reference. Needs Playwright. Start the game with "npm run dev", then: node tools/reference.cjs http://127.0.0.1:8787
const { chromium } = require('playwright'), fs = require('fs'), at = process.argv[2] || 'http://127.0.0.1:8787', out = __dirname + '/../art/reference/';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1100 } }), shot = async (url, name) => { await p.goto(at + url); await p.waitForFunction('window.ready'); await p.locator('#c').screenshot({ path: out + name }); };
  for (const f of ['boxer', 'striker', 'archer', 'wizard']) {
    await shot('/artsheet?f=' + f, f + '-sheet.png'); fs.writeFileSync(out + f + '-sheet.json', JSON.stringify(await p.evaluate('window.cells'), null, 1) + '\n');
    await shot('/artcheck?plain=1&f=' + f, f + '-poses.png'); await shot('/artcheck?plain=1&bones=1&f=' + f, f + '-joints.png');
  }
  await b.close();
})();
