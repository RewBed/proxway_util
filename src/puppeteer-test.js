const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({
    headless: false,
    ignoreHTTPSErrors: true,
    args: ['--ignore-certificate-errors']
  });

  const page = await browser.newPage();

  await page.setViewport({ width: 1440, height: 900 });

  await page.goto('https://192.168.1.120', {
    waitUntil: 'domcontentloaded'
  });

    console.log('Page loaded');

    console.log('#logout');
    await page.click('#logout');

    await page.waitForSelector('#pmux_pwd', { timeout: 5000 });

    await page.type('#pmux_pwd', 'admin');

    await page.click('button');

    // await page.waitFor(1000);

    await page.waitForSelector('#ui-id-2', { timeout: 5000 });

    await page.click('#ui-id-2');

    await page.evaluate(() => {
        // ищем input по имени
        const input = document.querySelector('input[name="server[address1]"]');
        if (input) {
            input.value = '193.168.1.202'; // новое значение
        }
    });

    await page.waitForSelector('#settings_save', { timeout: 5000 });
    await page.click('#settings_save');

    await page.reload({ waitUntil: 'networkidle0' });

    await page.waitForSelector('#settings_restart', { timeout: 5000 });
    await page.click('#settings_restart');

    // для отладки — НЕ закрываем сразу
    // await browser.close();
})();
