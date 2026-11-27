module.exports = {
    getDirsInDir,
    validateKey,
    getDiskList,
    updateFile,
    createFile,
    addToFile,
    updateTestDataJSON,
    formatTestDataJSON,
    getTestsList
};
const config = require('../../../config/main_config');
let fs = require("fs");
const child = require('child_process');

function getDirsInDir(req, res) {
    if (config.pcFsKey === req.params.pcFsKey) {
        const dirs = fs.readdirSync(req.params.path, {withFileTypes: true }).filter(x => x.isDirectory()).map(x => x.name);
        res.send(dirs);
    } else {
        res.send(["ERROR: WRONG KEY: " + req.params.pcFsKey]);
    }
}

function validateKey(req, res) {
    res.send(config.pcFsKey === req.params.pcFsKey);
}

function getDiskList(res) {
    child.exec('powershell -NoProfile -Command "Get-CimInstance Win32_LogicalDisk | Select-Object -ExpandProperty DeviceID"',
        (error, stdout, stderr) => {
            let drives = stdout.split('\r\n').filter(x => /[A-Za-z]:/.test(x)).map(disk => disk.trim())
            res.send(drives);
        });
}

function updateFile(req, res) {
    if (config.pcFsKey === req.params.pcFsKey) {
        let contents = fs.readFileSync(req.params.path, 'utf8');
        contents = contents.split(req.params.oldValue).join(req.params.newValue);
        fs.writeFileSync(req.params.path, contents);
        res.send("File updated");
    } else {
        res.send("ERROR: WRONG KEY: " + req.params.pcFsKey);
    }
}

function createFile(req, res) {
    if (config.pcFsKey === req.params.pcFsKey) {
        let pathArray = req.params.path.split("\\");
        let tempPath = pathArray[0];
        for (let i = 1; i < pathArray.length - 1; i++) {
            tempPath += "\\" + pathArray[i];
            try {
                fs.statSync(tempPath);
            } catch(e) {
                fs.mkdirSync(tempPath);
            }
        }
        fs.writeFileSync(req.params.path, decodeContent(req.params.content));
        res.send("SUCCESS: File added");
    } else {
        res.send("ERROR: WRONG KEY: " + req.params.pcFsKey);
    }
}

function addToFile(req, res) {
    if (config.pcFsKey === req.params.pcFsKey) {
        fs.appendFileSync(req.params.path, decodeContent(req.params.content));
        res.send("SUCCESS: Content added to File");
    } else {
        res.send("ERROR: WRONG KEY: " + req.params.pcFsKey);
    }
}

function decodeContent(content) {
    return content
        .split(";;;1;;;").join("\\")
        .split(";;;2;;;").join("/")
        .split(";;;3;;;").join("*")
        .split(";;;4;;;").join("?")
        .split(";;;5;;;").join("#");
}

function formatTestDataJSON(req, res) {
    if (config.pcFsKey === req.params.pcFsKey) {
        let name = req.params.name;
        name = name.replace("WEB-", "web") + ".testdata.json";
        // findTestDataAndUpdate(req.params.path + "\\tests-src", name, res);
        findTestDataAndFormat("D:\\Workspace\\web-tests\\tests-src", name, res);
    } else {
        res.send("ERROR: WRONG KEY: " + req.params.pcFsKey);
    }
}

function findTestDataAndFormat(dir, name, res) {
    const files = fs.readdirSync(dir, {withFileTypes: true});
    let testData = files.filter(x => x.name.includes(name));
    if (testData.length > 0) {
        formatTestData(dir + "\\" + testData[0].name, res);
    } else {
        for (let file of files) {
            if (file.isDirectory()) {
                testData = findTestDataAndFormat(dir + "\\" + file.name, name, res);
                if (testData) {
                    break;
                }
            }
        }
    }
    return testData.length > 0;
}

function formatTestData(path, res) {
    let contents = fs.readFileSync(path, 'utf8');
    let indexTags = contents.indexOf('"tags"');
    contents = smartReplace(contents, indexTags, '[', ']', /",\s*"/g, '", "');
    contents = smartReplace(contents, indexTags, '[', ']', /"\s*:\s*\[\s*"/, '": ["');
    contents = smartReplace(contents, indexTags, '[', ']', /"\s*]/, '"]');
    let testdataIndex = contents.indexOf('"testData"');
    let testdataEndIndex = findEnd(contents, testdataIndex, '[', ']');
    let epIndex = contents.indexOf('{', testdataIndex);
    while (epIndex !== -1 && epIndex < testdataEndIndex) {
        contents = smartReplace(contents, epIndex, '{', '}', /,\s*"/g, ', "');
        contents = smartReplace(contents, epIndex, '{', '}', /{\s*"/g, '{"');
        contents = smartReplace(contents, epIndex, '{', '}', /"\s*:\s*/g, '": ');
        contents = smartReplace(contents, epIndex, '{', '}', /\[\s*/g, '[');
        contents = smartReplace(contents, epIndex, '{', '}', /\s*]/g, ']');
        contents = smartReplace(contents, epIndex, '{', '}', /\s*}/g, '}');
        let epEndIndex = findEnd(contents, epIndex, '{', '}');
        testdataEndIndex = findEnd(contents, testdataIndex, '[', ']');
        epIndex = contents.indexOf('{', epEndIndex);
    }
    fs.writeFileSync(path, contents);
    console.log("File updated: " + path);
    res.send("File updated");
}

function smartReplace(str, startIndex, open, end, reg, newVal) {
    let endIndexTags = findEnd(str, startIndex, open, end);
    return str.replace(reg, (match, offset) => {
        if (offset >= startIndex && offset <= endIndexTags) {
            return newVal;
        }
        return match;
    });
}

function findEnd(str, start, open, close, index = -1) {
    let openIndex = str.indexOf(open, start);
    let closeIndex = str.indexOf(close, start);
    if (openIndex !== -1 && openIndex < closeIndex) {
        return findEnd(str, openIndex + 1, open, close, ++index);
    } else if (index === 0) {
        return closeIndex;
    }
    return findEnd(str, closeIndex + 1, open, close, --index);
}

function updateTestDataJSON(req, res) {
    if (config.pcFsKey === req.params.pcFsKey) {
        let name = req.params.name;
        name = name.replace("WEB-", "web") + ".testdata.json";
        // findTestDataAndUpdate(req.params.path + "\\tests-src", name, res);
        findTestDataAndUpdate("D:\\Workspace\\web-tests\\tests-src", name, res);
    } else {
        res.send("ERROR: WRONG KEY: " + req.params.pcFsKey);
    }
}

function findTestDataAndUpdate(dir, name, res) {
    const files = fs.readdirSync(dir, {withFileTypes: true});
    let testData = files.filter(x => x.name.includes(name));
    if (testData.length > 0) {
        updateTestData(dir + "\\" + testData[0].name, res);
    } else {
        for (let file of files) {
            if (file.isDirectory()) {
                testData = findTestDataAndUpdate(dir + "\\" + file.name, name, res);
                if (testData) {
                    break;
                }
            }
        }
    }
    return testData.length > 0;
}

function updateTestData(path, res) {
    let contents = fs.readFileSync(path, 'utf8');
    for (let tier in packageIds) {
        contents = contents.split(`"tierId": ${tier}`).join(`"packageId": ${packageIds[tier][0]}, "packageVersion": ${packageIds[tier][1]}`);
        contents = contents.split(`"tierId":${tier}`).join(`"packageId": ${packageIds[tier][0]}, "packageVersion": ${packageIds[tier][1]}`);
        contents = contents.split(`"tierId":"${tier}"`).join(`"packageId": ${packageIds[tier][0]}, "packageVersion": ${packageIds[tier][1]}`);
        contents = contents.split(`"tierId": "${tier}"`).join(`"packageId": ${packageIds[tier][0]}, "packageVersion": ${packageIds[tier][1]}`);
    }
    fs.writeFileSync(path, contents);
    console.log("File updated: " + path);
    res.send("File updated");
}

function getTestsList(req, res) {
    if (config.pcFsKey === req.params.pcFsKey) {
        let tests = searchAllTests("H:\\Workspace\\web-tests\\tests-src", req);
        res.send(tests);
    } else {
        res.send("ERROR: WRONG KEY: " + req.params.pcFsKey);
    }
}

function searchAllTests(dir, req) {
    let allTests = [];
    const files = fs.readdirSync(dir, {withFileTypes: true});
    for (let file of files) {
        if (file.isDirectory()) {
            let tests = searchAllTests(dir + "\\" + file.name, req);
            allTests = [...allTests, ...tests];
        } else {
            if (isIncludeSearch(dir + "\\" + file.name, req)) {
                let test = file.name.split(".")[0].replace("web", "WEB-");
                if (!allTests.includes(test)) allTests.push(test);
            }
        }
    }
    return allTests;
}

function isIncludeSearch(path, req) {
    let contents = fs.readFileSync(path, 'utf8');
    let search = req.params.search;
    let orSearch = req.body.orSearch || [];
    let include = req.body.include || [];
    let excude = req.body.excude || [];

    return (contents.includes(search) || orSearch.some(x => contents.includes(x))) &&
        include.every(x => contents.includes(x)) &&
        excude.every(x => !contents.includes(x));
}

packageIds = {
    "4480": [5, 1],
    "4500": [5, 1],
    "4511": [5, 1],
    "4512": [5, 1],
    "4461": [5, 2],
    "4462": [5, 2],
    "4463": [5, 2],
    "4464": [5, 2],
    "4780": [5, 3],
    "4800": [5, 3],
    "4811": [5, 3],
    "4812": [5, 3],
    "4481": [23, 1],
    "4482": [23, 1],
    "4483": [23, 1],
    "4484": [23, 1],
    "4501": [23, 2],
    "4513": [23, 2],
    "4514": [23, 2],
    "4515": [23, 2],
    "4801": [23, 3],
    "4813": [23, 3],
    "4814": [23, 3],
    "4815": [23, 3],
    "4485": [26, 1],
    "4486": [26, 1],
    "4487": [26, 1],
    "4488": [26, 1],
    "4465": [26, 1],
    "4466": [26, 1],
    "4467": [26, 1],
    "4468": [26, 1],
    "4516": [27, 1],
    "4517": [27, 1],
    "4518": [27, 1],
    "4519": [27, 1],
    "4634": [30, 1],
    "4635": [30, 1],
    "4636": [30, 1],
    "4816": [27, 2],
    "4817": [27, 2],
    "4818": [27, 2],
    "4819": [27, 2],
    "4890": [21, 1],
    "4891": [22, 1],
    "5100": [18, 1],
    "5101": [18, 1],
    "5102": [18, 1],
    "5103": [18, 1],
    "5104": [24, 1],
    "5105": [24, 1],
    "5106": [24, 1],
    "5107": [24, 1],
    "5108": [28, 1],
    "5109": [28, 1],
    "5110": [28, 1],
    "5111": [28, 1],
    "5141": [19, 1],
    "5144": [19, 1],
    "5147": [19, 1],
    "5143": [29, 1],
    "5146": [29, 1],
    "4564": [19, 1],
    "4565": [19, 1],
    "4566": [19, 1],
    "4567": [19, 1],
    "4568": [25, 1],
    "4569": [25, 1],
    "4570": [25, 1],
    "4571": [25, 1],
    "4572": [29, 1],
    "4573": [29, 1],
    "4574": [29, 1],
    "5149": [29, 1],
    "4560": [29, 1],
    "4561": [29, 1],
    "4562": [29, 1],
    "4563": [29, 1],
    "4575": [29, 1],  // US
    "5142": [25, 1],
    "5145": [25, 1],
    "5160": [20, 1],
    "5161": [20, 1],
    "5170": [40, 1],
    "5171": [40, 1],
    "4990": [41, 1],
    "4991": [42, 1],
    "4600": [35, 1],
    "4601": [35, 1],
    "4602": [35, 1],
    "4603": [35, 1],
    "4622": [35, 2],
    "4623": [35, 2],
    "4624": [35, 2],
    "4625": [35, 2],
    "4922": [35, 3],
    "4923": [35, 3],
    "4924": [35, 3],
    "4925": [35, 3],
    "5120": [38, 1],
    "5121": [38, 1],
    "5122": [38, 1],
    "5123": [38, 1],
    "5151": [39, 1],
    "5154": [39, 1],
    "4667": [39, 1],
    "4666": [39, 1],
    "4665": [39, 1],
    "4664": [39, 1],
    "4471": [39, 1],
    "4472": [39, 1],
    "4473": [39, 1],
    "4474": [39, 1],
    "5157": [39, 1], // CA Standard
    "4604": [43, 1],
    "4605": [43, 1],
    "4606": [43, 1],
    "4607": [43, 1],
    "4626": [43, 2],
    "4627": [43, 2],
    "4628": [43, 2],
    "4629": [43, 2],
    "4926": [43, 3],
    "4927": [43, 3],
    "4928": [43, 3],
    "4929": [43, 3],
    "5124": [44, 1],
    "5125": [44, 1],
    "5126": [44, 1],
    "5127": [44, 1],
    "5152": [45, 1],
    "5155": [45, 1],
    "4671": [45, 1],
    "4670": [45, 1],
    "4669": [45, 1],
    "4668": [45, 1],
    "5158": [45, 1], // CA Premium
    "5128": [48, 1],
    "5129": [48, 1],
    "5130": [48, 1],
    "5131": [48, 1],
    "5153": [49, 1],
    "5156": [49, 1],
    "4675": [49, 1],
    "4475": [49, 1],
    "4476": [49, 1],
    "4477": [49, 1],
    "4478": [49, 1],
    "4674": [49, 1],
    "4673": [49, 1],
    "4672": [49, 1],
    "4608": [49, 1],
    "4609": [49, 1],
    "4610": [49, 1],
    "4611": [49, 1],
    "4630": [49, 1],
    "4631": [49, 1],
    "4632": [49, 1],
    "4633": [49, 1],
    "4930": [49, 1],
    "4931": [49, 1],
    "4932": [49, 1],
    "4933": [49, 1],
    "5159": [49, 1],  // CA Unlimited
    "4637": [50, 1],
    "4638": [50, 1],
    "4639": [50, 1],
    "5021": [70, 1],
    "5022": [70, 1],
    "5061": [71, 1],
    "5031": [73, 1],
    "5032": [73, 1],
    "5033": [73, 1],
    "5034": [73, 1],
    "5041": [74, 1],
    "5042": [74, 1],
    "5043": [74, 1],
    "5044": [74, 1],
    "5051": [78, 1],
    "5052": [78, 1],
    "5053": [78, 1],
    "5054": [78, 1],
    "5055": [78, 1],
    "5056": [78, 1],
    "5057": [78, 1],
    "2090": [61, 1],
    "2021": [65, 1],
    "2022": [65, 1],
    "2023": [65, 1],
    "2024": [65, 1],
    "2031": [63, 1],
    "2032": [63, 1],
    "2033": [63, 1],
    "2034": [63, 1],
    "2051": [68, 1],
    "2052": [68, 1],
    "2053": [68, 1],
    "2054": [68, 1],
    "4311": [80, 1],
    "4312": [80, 1],
    "4313": [80, 1],
    "4314": [80, 1],
    "4211": [80, 1],
    "4212": [80, 1],
    "4213": [80, 1],
    "4214": [80, 1],
    "4390": [81, 1],
    "3921": [84, 1],
    "3922": [84, 1],
    "3923": [84, 1],
    "3924": [84, 1],
    "4221": [85, 1],
    "4222": [85, 1],
    "4223": [85, 1],
    "4224": [85, 1],
    "4321": [85, 2],
    "4322": [85, 2],
    "4323": [85, 2],
    "4324": [85, 2],
    "5722": [89, 1],
    "5723": [89, 1],
    "5724": [89, 1],
    "3931": [92, 1],
    "3932": [92, 1],
    "3933": [92, 1],
    "3934": [92, 1],
    "4231": [93, 1],
    "4232": [93, 1],
    "4233": [93, 1],
    "4234": [93, 1],
    "4331": [93, 2],
    "4332": [93, 2],
    "4333": [93, 2],
    "4334": [93, 2],
    "5732": [95, 1],
    "5733": [95, 1],
    "5734": [95, 1],
    "3951": [97, 1],
    "3952": [97, 1],
    "3953": [97, 1],
    "3954": [97, 1],
    "4351": [98, 1],
    "4352": [98, 1],
    "4353": [98, 1],
    "4354": [98, 1],
    "5742": [99, 1],
    "5743": [99, 1],
    "5744": [99, 1],
    "4251": [99, 1],
    "4252": [99, 1],
    "4253": [99, 1], // UK
    "4254": [99, 1],
};
