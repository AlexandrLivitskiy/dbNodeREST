let ObjectID = require('mongodb').ObjectID;
let querystring = require('querystring');
let request = require('request');
let products = require("./actions/products");
let insta = require("./actions/insta");
let l4b = require("./actions/l4b");
let bkHelper = require("./actions/bk_helper");
let chromeHelper = require("./actions/chromeHelper");
let pcFS = require("./actions/pc_fs");
let jira = require("./actions/jira");
let taskman = require("./actions/taskman");

module.exports = function (app, db) {
    app.get('/products/:id', (req, res) => {
        const id = req.params.id;
        const details = {'_id': new ObjectID(id)};
        db.collection('products').findOne(details, (err, item) => {
            if (err) {
                res.send({'error': 'An error has occurred'});
            } else {
                res.send(item);
            }
        });
    });

    app.get('/products', (req, res) => {products.getAllProducts(res, db);});

    app.post('/products', (req, res) => {
        const note = {name: req.body.name, price: req.body.price, done: req.body.done};
        db.collection('products').insertOne(note, (err, result) => {
            if (err) {
                res.send({'error': 'An error has occurred'});
            } else {
                res.send(result.ops[0]);
            }
        });
    });

    app.delete('/products/:id', (req, res) => {
        const id = req.params.id;
        const details = {'_id': new ObjectID(id)};
        db.collection('products').removeOne(details, (err, item) => {
            if (err) {
                res.send({'error': 'An error has occurred'});
            } else {
                res.send('Note ' + id + ' deleted!');
            }
        });
    });

    app.put('/products/:id', (req, res) => {
        const id = req.params.id;
        const details = {'_id': new ObjectID(id)};
        const note = {name: req.body.name, price: req.body.price, done: req.body.done};
        db.collection('products').updateOne(details, note, (err, result) => {
            if (err) {
                res.send({'error': 'An error has occurred'});
            } else {
                res.send(note);
            }
        });
    });

    app.post('/testreq', (req, res) => {
        var form = {
            countryId: '224',
            checkNumberAvailability: 'true'
        };
        var formData = querystring.stringify(form);
        var contentLength = formData.length;
        var text = undefined;
        request({
            headers: {
                'Content-Length': contentLength,
                'Content-Type': 'application/json'
            },
            uri: 'http://gci03-p01-ags05.lab.nordigy.ru/mobile/api/proxy.html?cmd=numbers.getStatesWithNumbers',
            body: formData,
            method: 'POST'
        }, function (err, result, body) {
            if (err) {
                res.send({'error': 'An error has occurred'});
            } else {
                res.send(body);
            }
        });
    });

    app.post('/pcfs/:pcFsKey/:path', (req, res) => {
        pcFS.getDirsInDir(req, res);
    });

    app.post('/validateKey/:pcFsKey', (req, res) => {
        pcFS.validateKey(req, res);
    });

    app.get('/getDiskList', (req, res) => {
        pcFS.getDiskList(res);
    });

    app.post('/updateFile/:pcFsKey/:path/:oldValue/:newValue', (req, res) => {
        pcFS.updateFile(req, res);
    });

    app.post('/createFile/:pcFsKey/:path/:content', (req, res) => {
        pcFS.createFile(req, res);
    });

    app.post('/addToFile/:pcFsKey/:path/:content', (req, res) => {
        pcFS.addToFile(req, res);
    });

    app.post('/updateTestDataJSON/:pcFsKey/:name', (req, res) => {
        pcFS.updateTestDataJSON(req, res);
    });

    app.post('/formatTestDataJSON/:pcFsKey/:name', (req, res) => {
        pcFS.formatTestDataJSON(req, res);
    });

    app.get('/getTestsList/:pcFsKey/:search', (req, res) => {
        pcFS.getTestsList(req, res);
    });

    app.get('/instaComp', (req, res) => {
        insta.getAllNotSuberSube(res);
    });

    app.post('/getFollowers', (req, res) => {
        insta.getFollowers(req, res);
    });

    app.post('/getFollowing', (req, res) => {
        insta.getFollowing(req, res);
    });

    app.post('/getUserInfo', (req, res) => {
        insta.getUserInfo(req, res);
    });

    app.post('/getInstaPage', (req, res) => {
        insta.getInstaPage(req, res);
    });

    app.post('/getIMG', (req, res) => {
        insta.getIMG(req, res);
    });

    app.get('/jiraTest', (req, res) => {
        jira.jiraTest(req, res);
    });

    /* ---------------------- L4B ---------------------- */

    app.post('/l4b/addRiddle', (req, res) => {
        l4b.addRiddle(req, res);
    });

    app.put('/l4b/editRiddle', (req, res) => {
        l4b.editRiddle(req, res);
    });

    app.get('/l4b/getRiddle', (req, res) => {
        l4b.getRiddle(req, res);
    });

    app.get('/l4b/get/:id', (req, res) => {
        l4b.getRiddleById(req, res);
    });

    app.post('/l4b/sql', (req, res) => {
        l4b.sql(req, res);
    });

    /* ---------------------- BK Helper ---------------------- */

    app.post('/bkh/send', (req, res) => {
        bkHelper.send(req, res);
    });

    /* ---------------------- Chrome Helper ---------------------- */

    app.post('/chrome/open', (req, res) => {
        chromeHelper.open(req, res);
    });

    /* ---------------------- Task Man ---------------------- */

    app.get('/getTaskById/:id', (req, res) => {taskman.getTaskById(req, res, db);});
    app.get('/taskMan', (req, res) => {taskman.getAllTasks(res, db);});
    app.post('/addTask', (req, res) => {taskman.addTask(req, res, db);});
    app.post('/deleteTaskById/:id', (req, res) => {taskman.deleteTaskById(req, res, db);});
    app.post('/updateTaskById/:id', (req, res) => {taskman.updateTaskById(req, res, db);});

    app.get('/taskManFields', (req, res) => {taskman.getAllTaskFields(res, db);});
    app.post('/addTaskField', (req, res) => {taskman.addTaskField(req, res, db);});

    app.get('/getAllUsers', (req, res) => {taskman.getAllUsers(res, db);});
    app.post('/signUp', (req, res) => {taskman.signUp(req, res, db);});
    app.post('/logIn', (req, res) => {taskman.logIn(req, res, db);});
};
