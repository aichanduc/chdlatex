// Run after node tools/fetch-engine.mjs. Requires Playwright and Chromium.
// Example: CHROME=/path/to/chrome node tests/qa-engine/smoke.cjs
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { spawn, execFileSync } = require('node:child_process');
const server = process.env.QA_BASE ? null : spawn('python3', ['-m', 'http.server', '8846', '--bind', '127.0.0.1'], {
  cwd: path.resolve(__dirname, '../..'),
  stdio: 'ignore'
});
const base = process.env.QA_BASE || 'http://localhost:8846';
const permitted = new URL(base).origin;
const timeout = {timeout: 200_000};

(async () => {
  if (server) {
    let listening = false;
    for (let i=0; i<50; i++) {
      try { listening = (await fetch(base)).ok; } catch {}
      if (listening) break;
      await new Promise(r=>setTimeout(r,100));
    }
    assert(listening, 'Local QA server did not start');
  }
  const browser = await chromium.launch(process.env.CHROME ? {executablePath: process.env.CHROME} : {});
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'chdtex-qa-'));
  try {
    for (const parameters of ['?engine=pdflatex','?engine=pdflatex&studio=1']) {
      const page = await browser.newPage();
      const rejected = [];
      await page.route('**/*',route=>{
        const req = route.request(), url = new URL(req.url());
        if (url.origin !== permitted || !['GET','HEAD'].includes(req.method())) {
          rejected.push(req.method()+' '+req.url());
          return route.abort();
        }
        return route.continue();
      });
      await page.goto(base.replace(/\/$/,'')+'/tests/qa-engine/'+parameters);
      await page.waitForFunction(()=>window.qaDone,null,timeout);
      const report = await page.evaluate(()=>({status:window.qaDone,pdf:window.qaPdf}));
      assert.deepEqual(rejected,[], 'The browser must neither upload source nor request third-party assets');
      assert(report.status.success, JSON.stringify(report.status));
      assert(report.status.aborted, 'A hanging compile must abort');
      assert(report.pdf.length > 1000, 'PDF too short');
      const pdfPath = path.join(tempDir,'result.pdf');
      await fs.writeFile(pdfPath,Buffer.from(report.pdf));
      let extracted;
      try { extracted = execFileSync('pdftotext',['-layout',pdfPath,'-'],{encoding:'utf8'}); }
      catch(error){ if(error.code!=='ENOENT') throw error; }
      if(extracted) assert.match(extracted,/Đề Toán: Khảo sát hàm số|Đề mẫu: Đạo hàm và đồ thị/);
      console.log('PASS', parameters, report.status, 'same-origin GET/HEAD only');
      await page.close();
    }
  } finally {
    await browser.close();
    await fs.rm(tempDir,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{server?.kill();});
