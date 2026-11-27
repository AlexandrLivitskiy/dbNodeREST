module.exports = {
    getAllNotSuberSube, getFollowers, getFollowing, getIMG, getUserInfo, getInstaPage
};
let request = require('request');
const config = require('../../../config/main_config');

async function pause(timeout) {
    return new Promise(res => setTimeout(res, timeout));
}

function getAllSubscribes(res, after = null, type = "subscribes", customRes = false) {
    let subType = {
        subscribes: "d04b0a864b4b54837c0d870b0e77e076",
        subscribers: "c76146de99bb02f6415203be841dd25a"
    };
    let propertiesObject = {
        query_hash: subType[type],
        variables: `{"id":"6912966503","include_reel":false,"fetch_mutual":false,"first":100,"after":${after}}`
    };
    request({
        headers: {
            'Content-Type': 'application/json',
            'Cookie': config.instaCookie
        },
        uri: 'https://www.instagram.com/graphql/query/',
        qs: propertiesObject,
        method: 'GET'
    }, function (err, result, body) {
        if (customRes) {
            customRes(err, result, body);
        } else {
            if (err) {
                res.send({'error': 'An error has occurred'});
            } else {
                res.send(body);
            }
        }
    });
}

// https://i.instagram.com/api/v1/friendships/28575637528/followers/?count=12&search_surface=follow_list_page
// https://i.instagram.com/api/v1/friendships/28575637528/following/?count=12
// https://i.instagram.com/api/v1/users/<USER_ID>/info/
function getFollowers(req, res) {
    getUsers(req, res, 'followers')
}

function getFollowing(req, res) {
    getUsers(req, res, 'following')
}

function getUsers(req, res, type, users = [], maxID = '0') {
    let max_id = maxID === '0' ? '' : `&max_id=${encodeURIComponent(maxID)}`
    let uri = `https://i.instagram.com/api/v1/friendships/${getPK(req)}/${type}/?count=100${max_id}`
    request({
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cookie': config.instaCookie,
            'user-agent': `Mozilla/5.0 (iPhone; CPU iPhone OS 12_3_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 105.0.0.11.118 (iPhone11,8; iOS 12_3_1; en_US; en-US; scale=2.00; 828x1792; 165586599)`
        },
        uri: uri,
        method: 'GET'
    }, async function (err, result, body) {
        if (err) {
            res.send({'error': 'An error has occurred'});
        } else {
            let parsedBody = JSON.parse(body);
            users = [...users, ...parsedBody.users];
            if (parsedBody.next_max_id) {
                getUsers(req, res, type, users, parsedBody.next_max_id)
            } else {
                parsedBody.users = users;
                res.send(parsedBody);
            }
        }
    });
}

function getUserInfo(req, res) {
    let userId = req.body.userId || config.instaCookie.split("ds_user_id=")[1].split(";")[0];
    getUserInfoById(res, userId)
}

function getUserInfoById(res, userId) {
    let uri = `https://i.instagram.com/api/v1/users/${userId}/info/`
    console.log(uri);
    request({
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cookie': config.instaCookie,
            'user-agent': `Mozilla/5.0 (iPhone; CPU iPhone OS 12_3_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 105.0.0.11.118 (iPhone11,8; iOS 12_3_1; en_US; en-US; scale=2.00; 828x1792; 165586599)`
        },
        uri: uri,
        method: 'GET'
    }, async function (err, result, body) {
        if (err) {
            res.send({'error': 'An error has occurred'});
        } else {
            res.send(body);
        }
    });
}

function getInstaPage(req, res) {
    let userName = req.body.userName;
    let uri = `https://www.instagram.com/${userName}/?__a=1`
    request({
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cookie': config.instaCookie,
            'user-agent': `Mozilla/5.0 (iPhone; CPU iPhone OS 12_3_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 105.0.0.11.118 (iPhone11,8; iOS 12_3_1; en_US; en-US; scale=2.00; 828x1792; 165586599)`
        },
        uri: uri,
        method: 'GET'
    }, async function (err, result, body) {
        if (err) {
            res.send({'error': 'An error has occurred'});
        } else {
            res.send(body);
        }
    });
}

async function getIMG(req, res) {
    request({
        headers: {
            'Content-Type': 'image/jpeg',
            'user-agent': `Mozilla/5.0 (iPhone; CPU iPhone OS 12_3_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 105.0.0.11.118 (iPhone11,8; iOS 12_3_1; en_US; en-US; scale=2.00; 828x1792; 165586599)`
        },
        encoding: null,
        uri: req.body.uri,
        method: 'GET'
    }, function (err, result, body) {
        if (err) {
            res.send({'error': 'An error has occurred', 'err': err});
        } else {
            res.send({img: Buffer.from(body, "binary").toString("base64")});
        }
    });
}

function getPK(req) {
    return req.body.pk || '28575637528';
}

function getAllNotSuberSube(res, after = null, subscribesEdges = []) {
    getAllSubscribes(res, after, "subscribes", (err, result, body) => {
        let edges = JSON.parse(body).data.user.edge_follow.edges;
        for (let i = 0; i < edges.length; i++) {
            subscribesEdges.push(edges[i]);
        }
        if (JSON.parse(body).data.user.edge_follow.page_info.has_next_page) {
            getAllNotSuberSube(res, '"' + JSON.parse(body).data.user.edge_follow.page_info.end_cursor + '"', subscribesEdges);
        } else {
            getAllSuberAndComp(res, null, subscribesEdges);
        }
    });
}

function getAllSuberAndComp(res, after, subscribesEdges, subscribersEdgesId = []) {
    getAllSubscribes(res, after, "subscribers", (err, result, body) => {
        let edges = JSON.parse(body).data.user.edge_followed_by.edges;
        for (let i = 0; i < edges.length; i++) {
            subscribersEdgesId.push(edges[i].node.id);
        }
        if (JSON.parse(body).data.user.edge_followed_by.page_info.has_next_page) {
            getAllSuberAndComp(res, '"' + JSON.parse(body).data.user.edge_followed_by.page_info.end_cursor + '"', subscribesEdges, subscribersEdgesId);
        } else {
            let resultList = subscribesEdges.filter(node => subscribersEdgesId.filter(id => id === node.node.id).length === 0);
            res.send(resultList);
        }
    })
}
