const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const pino = require('pino');

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session');
    
    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        auth: state,
        printQRInTerminal: false,
        browser: ['Shiki-Bot', 'Chrome', '1.0']
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
        if (qr) {
            console.log('QR CODE එක Scan කරන්න:');
            qrcode.generate(qr, { small: true });
        }
        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed, reconnecting...', shouldReconnect);
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log('✅ Shiki-Bot Connected!');
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        
        const from = msg.key.remoteJid;
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';

        console.log('Message:', text, 'from:', from);

        if (text === '.ping') {
            await sock.sendMessage(from, { text: '🏓 Pong! Shiki-Bot වැඩ!' });
        }
        if (text === '.menu' || text === '.help') {
            await sock.sendMessage(from, { text: `*SHIKI-BOT MENU* 🤖\n\n.ping - Bot වැඩද බලන්න\n.menu - මේ Menu එක\n.hi - Hello කියන්න` });
        }
        if (text === '.hi') {
            await sock.sendMessage(from, { text: 'Hi! 👋 මම Shiki-Bot' });
        }
    });
}

startBot();
