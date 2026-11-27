const Imap = require('imap');
const xmlDom = require( 'xmldom');
const simpleParser = require('mailparser').simpleParser;

const GCI_MAIL = {
    USER: "user",
    PASS: "pass",
    HOST: "host"
}
const AMR_UP_POD1 = {
    USER: "user",
    PASS: "pass",
    HOST: "host"
}
const LOG_PREFIX = 'IMAP: ';

let imapInstance = null;
let connected = null

async function getImapClientReady(config = GCI_MAIL, reconnect = false) {
    if (connected && !reconnect) {
        return imapInstance;
    }

    if (imapInstance && reconnect) {
        imapInstance.end();
        imapInstance.destroy();
        imapInstance = null;
    }

    return new Promise((resolve, reject) => {
        const imap = new Imap({
            user: config.USER,
            password: config.PASS,
            host: config.HOST
        });

        imap.once('ready', () => {
            imapInstance = imap;
            connected = true;
            console.log(`IMAP has connected to ${config.HOST} as user ${config.USER}`);
            resolve(imap);
        });

        imap.on('error', (err) => {
            console.log(LOG_PREFIX + err);
            reject(err);
        });

        imap.connect();
    });
}

async function searchMessages(options = {}, config = GCI_MAIL) {
    const mails = [];
    const defaults = {
        reconnect: false,
        quantity: 1
    };

    const fullOptions = {
        ...defaults,
        ...options
    };

    if (!fullOptions.to) {
        console.log(LOG_PREFIX + 'Parameter "TO" is required!');
        return mails;
    }

    const imap = await getImapClientReady(config, fullOptions.reconnect);

    const searchParams = [
        'ALL',
        ['TO', fullOptions.to]
    ];

    if (fullOptions.subject) {
        searchParams.push(['SUBJECT', fullOptions.subject]);
    }

    if (fullOptions.body) {
        searchParams.push(['BODY', fullOptions.body]);
    }

    if (fullOptions.from) {
        searchParams.push(['FROM', fullOptions.from]);
    }

    return new Promise((resolve, reject) => {
        imap.openBox('INBOX', true, (err) => {
            if (err) {
                console.log(LOG_PREFIX + err);
                imap.closeBox(false);
                reject(err);
            }

            imap.search(searchParams, (err, UIDs) => {
                if (err) {
                    console.log(LOG_PREFIX + err);
                    imap.closeBox(false);
                    reject(err);
                }

                const UIDsToFetch = UIDs.slice(-1 * fullOptions.quantity);

                if (UIDsToFetch.length === 0) {
                    imap.closeBox(false, (error) => {
                        if (error) {
                            reject(error);
                        } else {
                            resolve(mails);
                        }
                    });
                } else {
                    const imapFetched = imap.fetch(UIDsToFetch, {bodies: ''});

                    imapFetched.on('message', (msg) => {
                        msg.on('body', async (stream) => {
                            const rawMail = await parseMail(stream);

                            mails.push(rawMail);

                            if (mails.length === UIDsToFetch.length) {
                                imap.closeBox(false, (error) => {
                                    if (error) {
                                        reject(error);
                                    } else {
                                        resolve(mails);
                                    }
                                });
                            }
                        });
                    });
                    imapFetched.once('error', (err) => {
                        imap.closeBox(false);
                        console.log(LOG_PREFIX + err);
                        resolve(err);
                    });
                }
            });
        });
    });
}

async function parseMail(stream) {
    return await simpleParser(stream);
}

function normalizeFields(mail) {
    const body = mail.html
        ? htmlToText.fromString(mail.html, {wordwrap: false})
        : mail.text;

    return {
        attachments: (mail.attachments || []).map(({contentType, filename, size}) => ({
            contentType,
            filename,
            size
        })),
        from: mail.headers.get('from').text,
        to: mail.headers.get('to').text,
        date: mail.date,
        subject: mail.subject,
        body: body || '',
        html: mail.html || '',
        text: mail.text || '',
        rawMail: mail
    };
}

async function getEmails() {
    const mails = await searchMessages({
        to: "email@example.com"
    }, AMR_UP_POD1);
    let parsedHTML = new xmlDom.DOMParser().parseFromString(mails[0].html, 'text/html');
    console.log(mails)
}

getEmails();
