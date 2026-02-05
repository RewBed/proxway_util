const { exec } = require('child_process');
const xml2js = require('xml2js');
const fs = require('fs');
const puppeteer = require('puppeteer');

module.exports = class Pw400 {
    page;
    isLoaded = false;
    ip;

    constructor(ip) {
        this.ip = ip;
        console.log('Add: ' + this.ip);
    }


    async load() {
        let browser;
        let page;
        try {
            browser = await puppeteer.launch({
                headless: false,
                ignoreHTTPSErrors: true,
                args: ['--ignore-certificate-errors']
            });

            page = await browser.newPage();
            await page.setViewport({ width: 1440, height: 900 });

            console.log('https://' + this.ip);

            // пробуем загрузить страницу
            await page.goto('https://' + this.ip, { waitUntil: 'domcontentloaded', timeout: 10000 });
            console.log(`Page ${this.ip} loaded successfully`);

            // ждём элемент с id="header"
            await page.waitForSelector('#header', { timeout: 5000 });

            // читаем текст внутри элемента
            const headerText = await page.evaluate(() => {
                return document.querySelector('#header')?.innerText || '';
            });

            // проверяем, есть ли PW-400
            if (headerText.includes('PW-400')) {
                console.log(`${this.ip}: header contains PW-400`);

                await page.click('#logout');

                await page.waitForSelector('#pmux_pwd', { timeout: 5000 });

                await page.type('#pmux_pwd', 'admin');

                await page.click('button');

                await page.waitForSelector('#ui-id-2', { timeout: 5000 });

                await page.click('#ui-id-2');

                await page.evaluate(() => {
                    // ищем input по имени
                    const input = document.querySelector('input[name="server[address1]"]');
                    if (input) {
                        input.value = '193.168.1.203'; // новое значение
                    }
                });

                await page.waitForSelector('#settings_save', { timeout: 5000 });
                await page.click('#settings_save');

                await page.reload({ waitUntil: 'networkidle0' });

                await page.waitForSelector('#settings_restart', { timeout: 5000 });
                await page.click('#settings_restart');

                return true;
            } else {
                console.warn(`${this.ip}: header does NOT contain PW-400`);
                return false;
            }

        } catch (err) {
            // записываем в лог
            const msg = `[${new Date().toISOString()}] Failed to load ${this.ip}: ${err.message}\n`;
            console.error(msg);
            fs.appendFileSync('error.log', msg);

            return false; // возвращаем false при любой ошибке
        } finally {
            if (browser) await browser.close();
        }
    }

    async auth(password = 'admin') {

    }


    async changeServer(server = '192.168.1.250') {
        await this.page.waitForSelector('#ui-id-2', { timeout: 5000 });

        await this.page.click('#ui-id-2');

        await this.page.waitForSelector('input[name="server[address1]"]', { timeout: 5000 });

        await this.page.evaluate(() => {
            // ищем input по имени
            const input = document.querySelector('input[name="server[address1]"]');
            if (input) {
                input.value = server; // новое значение
            }
        });
    }

    async saveSettings() {
        await this.page.waitForSelector('#settings_save', { timeout: 5000 });
        await this.page.click('#settings_save');
    }

    async reloadAndRestart() {
        await this.page.reload({ waitUntil: 'networkidle0' });

        await this.page.waitForSelector('#settings_restart', { timeout: 5000 });
        await this.page.click('#settings_restart');
    }

    static scanNetwork(subnet = '192.168.1.0/24') {
        return new Promise((resolve, reject) => {
            // nmap с выводом в XML
            exec(`nmap -sn ${subnet} -oX -`, (err, stdout) => {
            if (err) return reject(err);

            xml2js.parseString(stdout, (err, result) => {
                if (err) return reject(err);

                const hosts = result.nmaprun.host || [];

                const devices = hosts
                .filter(h => h.status?.[0]?.$.state === 'up')
                .map(h => {
                    const address = h.address || [];

                    const ip = address.find(a => a.$.addrtype === 'ipv4')?.$.addr;
                    const macObj = address.find(a => a.$.addrtype === 'mac');

                    return {
                    ip,
                    mac: macObj?.$.addr || null,
                    vendor: macObj?.$.vendor || null
                    };
                });

                resolve(devices);
            });
            });
        });
    }
}