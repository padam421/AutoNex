const { chromium } = require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1105-1297-0_26.1105.1297.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1500, height: 960 }, deviceScaleFactor: 1 });
    page.on('pageerror', error => console.log(error.message.slice(0, 120)));
    for (const [name, hash] of [['map', 'live_map'], ['delay', 'delay_analytics'], ['options', 'rescheduling']]) {
      await page.goto('http://127.0.0.1:5198/pages/dashboard.html#' + hash, { waitUntil: 'commit', timeout: 8000 });
      await page.locator('#activeSubTabContainer').waitFor({ state: 'attached', timeout: 12000 }).catch(() => {});
      await page.waitForTimeout(3000);
      await page.screenshot({ path: 'scratch/nsa6_pitch_build/' + name + '.jpg', type: 'jpeg', quality: 91, timeout: 7000 });
      console.log(name, (await page.locator('body').innerText({timeout:2000})).slice(0, 100));
    }
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });


