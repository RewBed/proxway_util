const { exec } = require('child_process');
const xml2js = require('xml2js');

const Pw400 = require('./pw_400/pw_400');


console.log('Start');

(async () => {
    try {
        const devices = await Pw400.scanNetwork('192.168.1.0/24');
        // console.log(devices);

        for (const element of devices) {   // <-- строго поочерёдно
            console.log(element);

            const pw = new Pw400(element.ip);

            let isLoad = await pw.load();

            // ждём, пока страница загрузится
            // const loaded = await pw.load();   // метод load() должен возвращать true/false
            /*
            if (isLoad) {
                await pw.auth();
                await pw.changeServer();
                await pw.saveSettings();
                await pw.reloadAndRestart();
            }
            */
        }

    } catch (err) {
        console.error('Scan error:', err);
    }
})();
