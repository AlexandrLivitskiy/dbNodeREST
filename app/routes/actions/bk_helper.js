module.exports = { send };

const http = require("http");

function _send(command) {
    const req = http.request({
        host:"127.0.0.1",
        port:5005,
        method:"POST",
        path:"/"
    });
    req.on("error", console.log);
    req.write(command);
    req.end();
}

async function send(req, res) {
    _send(req.body.data);
    res.json({ success: true });
}
