const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const pino = require('pino');

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session');
    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        auth: state,
        printQRInTerminal: true
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, qr } = update;
        if (qr) {
            console.log('SCAN QR INI:');
            qrcode.generate(qr, { small: true });
        }
        if (connection === 'close') {
            console.log('Koneksi putus, nyambung lagi...');
            startBot();
        }
        if (connection === 'open') {
            console.log('BOT UDAH ONLINE!');
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const from = msg.key.remoteJid;
        if (!from.endsWith('@g.us')) return;
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
        const lower = text.toLowerCase();

        if (lower === '!menu') {
            await sock.sendMessage(from, { text: 'MENU BOT:\n!promote - tag orangnya\n!kick - tag orangnya\n!tagall\n!halo' });
        }
        if (lower === '!halo') {
            await sock.sendMessage(from, { text: 'Halo! Botnya udah aktif nih' });
        }
        if (lower === '!tagall') {
            const metadata = await sock.groupMetadata(from);
            const mentions = metadata.participants.map(p => p.id);
            let teks = 'TAG SEMUA:\n';
            for (let p of metadata.participants) {
                teks += `@${p.id.split('@')[0]} `;
            }
            await sock.sendMessage(from, { text: teks, mentions });
        }
    });
}

startBot();
