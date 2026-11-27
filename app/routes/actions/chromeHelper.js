module.exports = { open };

async function open(req, res) {
    const { execFile } = require('child_process');

    const chromePath = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';

    const { domain, options } = req.body;

    execFile(chromePath, [
        '--user-data-dir=C:\\chrome-test-profile',
        options,
        `http://${domain}`
    ], (error) => {
        if (error) {
            console.error('Ошибка запуска Chrome:', error.message);
        }
    });

    res.send(options)
}
