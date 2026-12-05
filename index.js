const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');

const BOT_NAME = "SHIKI-BOT";
const OWNER_NAME = "THE KIRA";
// මෙතනට ඔයාගේ Catbox Photo Link එක දාන්න
const MENU_IMAGE = "https://files.catbox.moe/PASTE_HERE.jpg";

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
            console.log('QR CODE Scan කරන්න:');
            qrcode.generate(qr, { small: true });
        }
        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect.error)?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed, reconnecting...', shouldReconnect);
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log('✅ Shiki-Bot Connected!');
        }
    });

    // ===== MENU & COMMANDS =====
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const m = messages[0];
        if (!m.message || m.key.fromMe) return;
        const text = m.message.conversation || m.message.extendedTextMessage?.text || "";
        const cmd = text.trim().toLowerCase();
        const from = m.key.remoteJid;

        if (cmd === '.menu' || cmd === '.help' || cmd === 'menu') {
            const uptime = process.uptime();
            const hours = Math.floor(uptime / 3600);
            const mins = Math.floor((uptime % 3600) / 60);
            const menuText = `
╭───〔 *${BOT_NAME}* 〕───
│
│  👤 *Owner :* ${OWNER_NAME}
│  🤖 *Bot :* ${BOT_NAME}
│  ⚡ *Prefix :* .
│  🕒 *Uptime :* ${hours}h ${mins}m
│  📊 *Version :* 1.0.0
│
╰─────────────────

╭───〔 *MAIN MENU* 〕───
│  • .menu - මේ Menu එක
│  • .ping - Speed එක බලන්න
│  • .hi - Hi කියන්න
│  • .owner - Owner ගේ Number එක
╰─────────────────

> *ᴘᴏᴡᴇʀᴇᴅ ʙʏ ${BOT_NAME} | ${OWNER_NAME}*
`;
            await sock.sendMessage(from, { image: { url: MENU_IMAGE }, caption: menuText }, { quoted: m });
        }

        if (cmd === '.ping') {
            await sock.sendMessage(from, { text: `🏓 *Pong!* \n> SHIKI-BOT is Online 🔥` }, { quoted: m });
        }
        if (cmd === '.hi' || cmd === 'hi') {
            await sock.sendMessage(from, { text: `👋 Hi! මම *SHIKI-BOT* \nOwner: *THE KIRA* \n.menu කියලා ගහලා බලන්න!` }, { quoted: m });
        }
    });
}

startBot();
