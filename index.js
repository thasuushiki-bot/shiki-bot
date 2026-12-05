const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session');
    
    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        auth: state,
        printQRInTerminal: false,
        browser: ['SHIKI-BOT', 'Chrome', '1.0.0']
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed, reconnecting:', shouldReconnect);
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log('Shiki-Bot Connected!');
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const from = msg.key.remoteJid;
        const body = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
        const cmd = body.trim().toLowerCase();

        console.log(`Message: ${body} From: ${from}`);

        // ===== MENU WITH LOGO =====
        if (cmd === '.menu' || cmd === '.help' || cmd === 'menu') {
            const menuText = `╭─「 *SHIKI-BOT* 」─
│
│  *OWNER:* SHIKI
│  *PREFIX:* .
│  *STATUS:* ONLINE ✅
│
├─「 *MAIN MENU* 」
│
│  ▸ .ping - Speed Check
│  ▸ .menu - This Menu
│  ▸ .alive - Bot Alive?
│  ▸ .owner - Owner Info
│
╰───────────────
> *SHIKI-BOT © 2026*`;
            try {
                await sock.sendMessage(from, {
                    image: { url: 'https://files.catbox.moe/u5pqpt.jpg' },
                    caption: menuText
                });
                console.log('Menu with Logo Sent!');
            } catch (e) {
                console.log('Logo Failed, Sending Text Only:', e.message);
                await sock.sendMessage(from, { text: menuText });
            }
        }

        // ===== PING =====
        if (cmd === '.ping') {
            await sock.sendMessage(from, { text: 'Pong! 🏓\nBot is Working!' });
        }

        // ===== ALIVE =====
        if (cmd === '.alive') {
            await sock.sendMessage(from, { text: 'SHIKI-BOT is Alive! 🤖✅' });
        }

        // ===== OWNER =====
        if (cmd === '.owner') {
            await sock.sendMessage(from, { text: 'Owner: SHIKI 👑' });
        }
    });
}

startBot();
