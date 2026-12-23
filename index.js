// KINISIYA BOT - Un bot superhéroe con un toque de Yurichi × Song
// *لا تلعب هنا عشان لا تخرب لبوت ياحبيبي*

process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1';
import { createIdleWatcher } from "./lib/idle-watch.js"
import './config.js';
import './lib/globals.js';
import cfonts from 'cfonts';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
import { platform } from 'process';
import * as ws from 'ws';
import fs, { 
    readdirSync, 
    statSync, 
    unlinkSync, 
    existsSync, 
    mkdirSync, 
    readFileSync, 
    rmSync, 
    watch 
} from 'fs';
import yargs from 'yargs';
import { spawn, execSync } from 'child_process';
import lodash from 'lodash';
import chalk from 'chalk';
import syntaxerror from 'syntax-error';
import pino from 'pino';
import Pino from 'pino';
import path, { join, dirname } from 'path';
import { Boom } from '@hapi/boom';
import { makeWASocket, protoType, serialize } from './lib/simple.js';
import './lib/config.js';
import { ensureFfmpegBinaries } from './lib/ffmpeg.js';
import { resolvePluginExports, unloadPlugin as unloadPluginFile } from './lib/plugin-loader.js';
import { loadPlugin, DEFAULT_PLUGIN_TIMEOUT } from './lib/plugin-load.js';
import { selfHeal, installConsoleMonitor, announceRestart, flushSelfHeal } from './lib/self-heal.js';
import { isDecryptError, noteDecryptFailure, getDecryptGuard } from './lib/decrypt-guard.js';
import { assertCoreIntegrity } from './lib/core/guard.js';
import { startupGreeting, validatePersona } from './lib/core/persona.js';
import { acquireSessionLock, disconnectPolicy, requestPairingCodeSafe } from './lib/session-guard.js';
import { announceStartup } from './lib/startup.js';
import { Low, JSONFile } from 'lowdb';
import store from './lib/store.js';
const { proto } = await import('@whiskeysockets/baileys');
import pkg from 'google-libphonenumber';
const { PhoneNumberUtil } = pkg;
const phoneUtil = PhoneNumberUtil.getInstance();
const { 
    DisconnectReason, 
    useMultiFileAuthState, 
    fetchLatestBaileysVersion, 
    makeCacheableSignalKeyStore, 
    jidNormalizedUser 
} = await import('@whiskeysockets/baileys');
import readline, { createInterface } from 'readline';
import NodeCache from 'node-cache';
import QRCode from 'qrcode';
import os from 'os';
import cp from 'child_process';

const { CONNECTING } = ws;
const { chain } = lodash;
const PORT = process.env.PORT || process.env.SERVER_PORT || 3000;

// Definicion de variables globales con valores por defecto
global.sessions = global.sessions || 'sessions';
global.jadi = global.jadi || 'jadi';
global.ch = global.ch || {};
global.nameqr = global.nameqr || 'KINISIYA-BOT';

global.format = function(err) {
    if (err instanceof Error) {
        return err.stack || err.message;
    }
    return String(err);
};

// الحماية: أي تعديل على ملفات lib/core يوقف البوت قبل أي اتصال أو تحميل.
try {
    assertCoreIntegrity();
    validatePersona();
} catch (error) {
    console.error(chalk.redBright(error?.message || error));
    throw error;
}

// قفل الجلسة: يمنع نسختين من البوت من استخدام نفس الجهاز المرتبط، لأن
// الاتصال المزدوج يسبب 440/401 وقد يجعل واتساب يزيل الجهاز.
const releaseSessionLock = acquireSessionLock(global.sessions);
global.releaseSessionLock = releaseSessionLock;

// Mostrar banner de inicio
let { say } = cfonts;
console.log(chalk.magentaBright('\nLOADING........'));
say('KINISIYA BOT', {
    font: 'simple',
    align: 'left',
    gradient: ['green', 'white']
});
say('By: yertchi', {
    font: 'console',
    align: 'center',
    colors: ['cyan', 'magenta', 'yellow']
});

protoType();
serialize();

global.__filename = function filename(pathURL = import.meta.url, rmPrefix = platform !== 'win32') {
    return rmPrefix ? /file:\/\/\//.test(pathURL) ? fileURLToPath(pathURL) : pathURL : pathToFileURL(pathURL).toString();
};
global.__dirname = function dirname(pathURL) {
    return path.dirname(global.__filename(pathURL, true));
};
global.__require = function require(dir = import.meta.url) {
    return createRequire(dir);
};
global.timestamp = { start: new Date() };
const __dirname = global.__dirname(import.meta.url);
global.opts = new Object(yargs(process.argv.slice(2)).exitProcess(false).parse());
global.prefix = new RegExp('^[#!./-]');

// 🛠️ نظام التصحيح الذاتي: راقب console.error منذ بداية التشغيل.
if (!global.opts['no-selfheal']) installConsoleMonitor();

// Configuracion de base de datos LowDB
global.db = new Low(/https?:\/\//.test(global.opts['db'] || '') ? new cloudDBAdapter(global.opts['db']) : new JSONFile('database.json'));
global.DATABASE = global.db;

global.loadDatabase = async function loadDatabase() {
    if (global.db.READ) {
        return new Promise((resolve) => setInterval(async function() {
            if (!global.db.READ) {
                clearInterval(this);
                resolve(global.db.data == null ? global.loadDatabase() : global.db.data);
            }
        }, 1 * 1000));
    }
    if (global.db.data !== null) return;
    global.db.READ = true;
    await global.db.read().catch(console.error);
    global.db.READ = null;
    global.db.data = {
        users: {},
        chats: {},
        settings: {},
        ...(global.db.data || {}),
    };
    global.db.chain = chain(global.db.data);
};
await global.loadDatabase();

// Sistema de autenticacion
const forcePair = process.argv.includes('relink') || process.env.RELINK === '1';
const credsPath = `./${global.sessions}/creds.json`;
if (forcePair && fs.existsSync(credsPath)) {
    const backup = `${credsPath}.bak-${Date.now()}`;
    fs.renameSync(credsPath, backup);
    console.log(chalk.yellow(`[relink] existing credentials backed up to ${backup}`));
}
const { state, saveState, saveCreds } = await useMultiFileAuthState(global.sessions);
const msgRetryCounterMap = new Map();
const msgRetryCounterCache = new NodeCache({ stdTTL: 0, checkperiod: 0 });
const userDevicesCache = new NodeCache({ stdTTL: 0, checkperiod: 0 });
const { version } = await fetchLatestBaileysVersion();

const cliNumber = process.argv.slice(2).find((arg) => /^\+?\d{8,15}$/.test(arg));
let phoneNumber = global.botNumber || cliNumber;
const methodCodeQR = process.argv.includes("qr");
const methodCode = !!phoneNumber || process.argv.includes("code");
const MethodMobile = process.argv.includes("mobile");
const colors = chalk.bold.white;
const qrOption = chalk.blueBright;
const textOption = chalk.cyan;
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (texto) => new Promise((resolver) => rl.question(texto, resolver));

const readRegistered = () => {
    try { return JSON.parse(readFileSync(credsPath, 'utf8')).registered === true; } catch { return false; }
};
const hasRegisteredCreds = fs.existsSync(credsPath) && readRegistered();

let opcion;
if (methodCodeQR) {
    opcion = '1';
}
if (!methodCodeQR && !methodCode && !hasRegisteredCreds) {
    do {
        opcion = await question(colors("Choose an option:\n") +
            qrOption("1. Using QR Code\n") +
            textOption("2. Using 8-digit text code\n--> "));
        
        if (!/^[1-2]$/.test(opcion)) {
            console.log(chalk.bold.redBright(`Only numbers 1 or 2 are allowed. Letters or special characters are not valid.`));
        }
    } while ((opcion !== '1' && opcion !== '2') || hasRegisteredCreds);
}

console.info = () => {};

// Opciones de conexion para Baileys
const connectionOptions = {
    logger: pino({ level: 'silent' }),
    mobile: MethodMobile,
    browser: opcion == '1' ? [`${global.nameqr}`, 'Edge', '20.0.04'] : methodCodeQR ? [`${global.nameqr}`, 'Edge', '20.0.04'] : ['Ubuntu', 'Edge', '110.0.1587.56'],
    auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, Pino({ level: "fatal" }).child({ level: "fatal" })),
    },
    markOnlineOnConnect: true,
    generateHighQualityLinkPreview: true,
    getMessage: async (clave) => {
        let jid = jidNormalizedUser(clave.remoteJid);
        let msg = await store.loadMessage(jid, clave.id);
        return msg?.message || "";
    },
    msgRetryCounterCache,
    msgRetryCounterMap,
    defaultQueryTimeoutMs: undefined,
    version,
};

// حالة إعادة الاتصال: لازم تكون معرّفة قبل makeWASocket، لأن الـsocket
// كيرمي connection.update (مثلاً فشل الإقران) قبل ما توصل السطور اللي
// تحت، وكتطلع ReferenceError: Cannot access 'loggedOut' before initialization.
let reconnectAttempts = 0;
let reconnectTimer = null;
let loggedOut = false;

global.conn = makeWASocket(connectionOptions);
// اربط حرس فك التشفير بمخزن المفاتيح الحيّ. مهم جداً: بدون ذلك يقتصر الحرس
// على حذف ملف الجلسة من القرص، بينما Baileys يقرأ الجلسة التالفة من كاش
// الذاكرة (NodeCache، TTL 5 دقائق) فيعيد Bad MAC إلى ما لا نهاية ولا يرسل.
// نمرّر دالة (لا كائناً) لأن reloadHandler يستبدل global.conn بسوكِت جديد.
getDecryptGuard().setStore(() => global.conn?.authState?.keys || null);
// سجّل مستمع اتصال مباشرةً بعد إنشاء الجلسة، لأن حدث QR/الاتصال يصل
// بسرعة (أقل من ثانية) بينما تحميل البلوجنات يستغرق وقتاً طويلاً.
conn.connectionUpdate = connectionUpdate;
conn.ev.on('connection.update', conn.connectionUpdate);
conn.ev.on("creds.update", saveCreds);

// Manejador del codigo de emparejamiento (pairing code)
if (!hasRegisteredCreds) {
    if (opcion === '2' || methodCode) {
        opcion = '2';
        if (!conn.authState.creds.registered) {
            let addNumber;
            if (!!phoneNumber) {
                addNumber = phoneNumber.replace(/[^0-9]/g, '');
            } else {
                do {
                    phoneNumber = await question(chalk.bgBlack(chalk.bold.greenBright(`Please enter the WhatsApp number.\n${chalk.bold.magentaBright('---> ')}`)));
                    phoneNumber = phoneNumber.replace(/\D/g, '');
                    if (!phoneNumber.startsWith('+')) {
                        phoneNumber = `+${phoneNumber}`;
                    }
                } while (!await isValidPhoneNumber(phoneNumber));
                rl.close();
                addNumber = phoneNumber.replace(/\D/g, '');
            }
            try {
                // Official Baileys sends the registration IQ before the Noise
                // handshake finishes, which WhatsApp answers with 401/405.
                let codeBot = await requestPairingCodeSafe(conn, addNumber);
                codeBot = codeBot.match(/.{1,4}/g)?.join("-") || codeBot;
                console.log(chalk.bold.white(chalk.bgMagenta(`CODE:`)), chalk.bold.white(chalk.white(codeBot)));
            } catch (error) {
                console.error(chalk.red(`Pairing code request failed: ${error?.message || error}`));
            }
        }
    }
}

conn.isInit = false;
conn.well = false;
conn.logger.info(`DONE ✅\n`);

if (!opts['test']) {
    if (global.db) setInterval(async () => {
        if (global.db.data) await global.db.write();
        if (opts['autocleartmp'] && (global.support || {}).find) {
            const tmp = [os.tmpdir(), 'tmp', `${global.jadi}`];
            tmp.forEach((filename) => cp.spawn('find', [filename, '-amin', '3', '-type', 'f', '-delete']));
        }
    }, 30 * 1000);
}


// لما يجلس جروب بلا استخدام مدة طويلة، البوت كيصيفط تذكير: رسالة صوتية إلا
// كان IDLE_VOICE_URL/IDLE_VOICE_PATH مضبوط، وإلا رسالة نصية قصيرة.
function startIdleWatch(conn) {
    if (!conn) return null;
    try { global.__idleStop?.(); } catch {}
    const voice = process.env.IDLE_VOICE_URL || process.env.IDLE_VOICE_PATH || '';
    const text = process.env.IDLE_GROUP_TEXT || '🌙 الجروب هادي بزاف… واش كاين شي حاجة نقدر نعاون بيها؟';
    const watcher = createIdleWatcher({
        getChats: () => Object.keys(global.db?.data?.chats || {}),
        sendPresence: (state, jid) => { try { conn.sendPresenceUpdate(state, jid)?.catch?.(() => {}); } catch {} },
        sendMessage: async (jid) => {
            if (voice) {
                await conn.sendMessage(jid, { audio: { url: voice }, ptt: true, mimetype: 'audio/ogg; codecs=opus' });
            } else {
                await conn.sendMessage(jid, { text });
            }
        },
        thresholdMs: Number(process.env.IDLE_GROUP_AFTER_MS ?? 60 * 60 * 1000),
        cooldownMs: Number(process.env.IDLE_GROUP_COOLDOWN_MS ?? 6 * 60 * 60 * 1000),
        intervalMs: Number(process.env.IDLE_GROUP_CHECK_MS ?? 60 * 1000),
    });
    global.__idleWatcher = watcher;
    global.__idleStop = watcher.start();
    return watcher;
}

// Manejador de actualizaciones de conexion

async function connectionUpdate(update) {
    const { connection, lastDisconnect, isNewLogin } = update;
    const active = global.conn;
    global.stopped = connection;
    if (isNewLogin && active) active.isInit = true;
    const code = lastDisconnect?.error?.output?.statusCode || lastDisconnect?.error?.output?.payload?.statusCode;
    if (global.db.data == null) loadDatabase();
    if (update.qr && (opcion === '1' || methodCodeQR)) {
        console.log(chalk.green.bold(`[ 🌊 ]  Please scan this QR code`));
        try {
            console.log(await QRCode.toString(update.qr, { type: 'terminal', small: true }));
        } catch (e) {
            console.error('QR render error:', e.message);
        }
    }
    if (connection === "open") {
        reconnectAttempts = 0;
        loggedOut = false;
        const userName = active?.user?.name || active?.user?.verifiedName || "UNKNOWN";
        await joinChannels(active);
        console.log(chalk.green.bold(`[ 🐍 ]: ${userName} is Connected`));
        const greeting = startupGreeting({ name: userName });
        console.log(chalk.cyanBright(greeting));
        announceStartup(active, greeting).catch(() => {});
        announceRestart().catch(() => {});
        // أرسل تقارير التصحيح الذاتي التي وصلت قبل تسجيل الدخول.
        flushSelfHeal().catch(() => {});
        // كل رسالة أقدم من هاد اللحظة = backlog ديال وقت ما كان البوت مطفي.
        global.__connectionOpenedAt = Date.now();
        startIdleWatch(active);
        global.timestamp.connect = new Date();
    }
    if (connection === "close") {
        const reason = code || new Boom(lastDisconnect?.error)?.output?.statusCode || 0;
        if (loggedOut) {
            console.log(chalk.red(`→ (${reason}) › session is logged out; auto-reconnect is off.`));
            return;
        }
        const decision = disconnectPolicy(reason, reconnectAttempts);
        if (decision.action === 'stop') {
            loggedOut = true;
            console.log(chalk.red(`→ (${reason}) › ${decision.reason}. Auto-reconnect stopped.`));
            console.log(chalk.yellow('→ Pair the device again, then restart the bot.'));
            return;
        }
        if (decision.action === 'refresh-version') {
            try {
                const latest = await fetchLatestBaileysVersion();
                connectionOptions.version = latest.version;
                console.log(chalk.yellow(`→ protocol version updated to ${latest.version.join('.')}`));
            } catch (error) {
                console.error('version refresh failed:', error?.message || error);
            }
        }
        reconnectAttempts += 1;
        console.log(chalk.yellow(`→ (${reason}) › ${decision.reason}; reconnecting in ${decision.delay}ms (attempt ${reconnectAttempts})`));
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(async () => {
            reconnectTimer = null;
            try { await saveCreds(); } catch {}
            await global.reloadHandler(true).catch(console.error);
        }, decision.delay);
    }
}

process.on('uncaughtException', (err) => {
    // خطأ فك تشفير (Bad MAC) لا يُسقط البوت: تجاهله وسجّل الفشل فقط.
    if (isDecryptError(err?.stack || err?.message || String(err))) {
        console.log('🛡️ فشل فك التشفير (uncaught) — تجاهل ولا إسقاط للبوت');
        noteDecryptFailure(err?.stack || err?.message || String(err));
        return;
    }
    selfHeal.capture(err, { type: 'uncaughtException' });
    console.error(err);
});

// Sistema de recarga del manejador
let isInit = true;
let handler = await import('./handler.js');

global.reloadHandler = async function(restatConn) {
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
    try {
        const Handler = await import(`./handler.js?update=${Date.now()}`).catch(console.error);
        if (Object.keys(Handler || {}).length) handler = Handler;
    } catch (e) {
        console.error(e);
    }
    if (restatConn) {
        const oldChats = global.conn?.chats || {};
        try {
            global.conn?.ws?.close();
        } catch {}
        try {
            global.conn?.ev?.removeAllListeners();
        } catch {}
        global.conn = makeWASocket(connectionOptions, { chats: oldChats });
        getDecryptGuard().setStore(() => global.conn?.authState?.keys || null);
        isInit = true;
    }
    const active = global.conn;
    // Replace only the listeners this function owns; plugin listeners on the
    // same events must survive a reconnect.
    active.ev.off('connection.update', connectionUpdate);
    if (typeof active.connectionUpdate === 'function') active.ev.off('connection.update', active.connectionUpdate);
    if (typeof active.handler === 'function') active.ev.off('messages.upsert', active.handler);
    active.ev.off('creds.update', saveCreds);
    if (typeof active.credsUpdate === 'function') active.ev.off('creds.update', active.credsUpdate);
    active.handler = handler.handler.bind(active);
    active.connectionUpdate = connectionUpdate.bind(active);
    active.credsUpdate = saveCreds.bind(active, true);
    active.ev.on('messages.upsert', active.handler);
    active.ev.on('connection.update', active.connectionUpdate);
    active.ev.on('creds.update', active.credsUpdate);
    isInit = false;
    return true;
};

process.on('unhandledRejection', (reason, promise) => {
    // فشل فك التشفير (Bad MAC) متوقّع ولا يُسقط البوت: تجاهله فقط.
    if (isDecryptError(reason?.stack || reason?.message || String(reason))) {
        console.log('🛡️ فشل فك التشفير (rejection) — تجاهل ولا إسقاط للبوت');
        noteDecryptFailure(reason?.stack || reason?.message || String(reason));
        return;
    }
    console.error("⚠️ Unhandled rejection detected • Fazbear Alert 🍷", reason);
    selfHeal.capture(reason instanceof Error ? reason : new Error(String(reason)), { type: 'unhandledRejection' });
});

// Sistema de sub-bots (JadiBot)
// sockets-serbot.js كان يُستورد في أعلى الملف استيراداً ثابتاً، فيُنفَّذ كامل
// جسمه (exec + fetchLatestBaileysVersion + useMultiFileAuthState) قبل حماية
// المهلة. الآن نحمّله بنفس حماية المهلة كأي بلوجن آخر: إن تعليق أو فشل يُتخطى
// ولا يُسقط البوت. لا نضع أي نداء شبكة في أعلى الملف (مصدر انتهاء المهلة).
let freddyJadiBot = null;
if (global.freddyJadibts) {
    const serbot = await loadPlugin(join(__dirname, 'plugins/sockets-serbot.js'), { name: 'sockets-serbot.js' });
    if (serbot.ok) freddyJadiBot = serbot.module.freddyJadiBot || serbot.module.default || null;
}
global.rutaJadiBot = join(__dirname, `./${global.jadi}`);
if (global.freddyJadibts) {
    if (!existsSync(global.rutaJadiBot)) {
        mkdirSync(global.rutaJadiBot, { recursive: true });
        console.log(chalk.bold.cyan(`🌊┊The folder: ${global.jadi} was created successfully 🍷`));
    } else {
        console.log(chalk.bold.cyan(`🌊┊The folder: ${global.jadi} is already created 🍷`));
    }
    const readRutaJadiBot = readdirSync(global.rutaJadiBot);
    if (readRutaJadiBot.length > 0) {
        const creds = 'creds.json';
        for (const gjbts of readRutaJadiBot) {
            const botPath = join(global.rutaJadiBot, gjbts);
            if (existsSync(botPath) && statSync(botPath).isDirectory()) {
                const readBotPath = readdirSync(botPath);
                if (readBotPath.includes(creds)) {
                    if (typeof freddyJadiBot !== 'function') {
                        console.error(`⚠️ تخطّي البوت الفرعي '${gjbts}': بلوجن sockets-serbot.js لم يُحمّل`);
                        continue;
                    }
                    Promise.resolve()
                        .then(() => freddyJadiBot({ pathfreddyJadiBot: botPath, m: null, conn, args: '', usedPrefix: '/', command: 'serbot' }))
                        .catch((e) => console.error(`⚠️ فشل تشغيل البوت الفرعي '${gjbts}':`, e?.message || e));
                }
            }
        }
    }
}

// Sistema de plugins con recarga en caliente
// نظام البلوجنات مع إعادة تحميل حيّة.
// ملاحظة: لا نُغلّف المسار بـ global.__dirname() لأنها تنزع آخر مقطع من
// المسار (path.dirname)، فتحوّل ./plugins إلى جذر المشروع. جذر المشروع يضمّ
// index.js، فكان البوت يستورد نفسه كبلوجن ⇒ استيراد دائري ⇒ تعليق ⇒
// "plugin load timed out in index.js". هنا نأخذ مجلد plugins مباشرة.
const pluginFolder = join(__dirname, './plugins');
const pluginFilter = (filename) => /\.js$/.test(filename);
global.plugins = {};

// بلوجن واحد قد يُصدِّر أكثر من handler (مصفوفة)، أو يصدّر `handler` بالاسم
// بدل التصدير الافتراضي. نوحّد كل الأشكال هنا حتى لا تُهمَل أي أوامر.
function unloadPlugin(filename) {
    return unloadPluginFile(global.plugins, filename);
}

// مهلة قصوى لتحميل بلوجن واحد. بلوجن واحد معلّق (import لا ينتهي) يجب
// ألا يمنع تحميل بقية البلوجنات أبداً.
const PLUGIN_LOAD_TIMEOUT = DEFAULT_PLUGIN_TIMEOUT;

// بلوجنات تُعرّف globals يستخدمها غيرها (مثل global.lenguajeGB في
// _content.js) — تُحمَّل أولاً وبالتسلسل، وإلا اعتمد نجاح البلوجنات الأخرى
// على ترتيب التحميل المتوازي ورمت ReferenceError عشوائياً.
const PRIORITY_PLUGINS = ['_content.js'];

async function filesInit() {
    const files = readdirSync(pluginFolder).filter(pluginFilter);
    const priority = files.filter((f) => PRIORITY_PLUGINS.includes(f));
    const rest = files.filter((f) => !PRIORITY_PLUGINS.includes(f));
    for (const filename of priority) {
        const { ok, module } = await loadPlugin(join(pluginFolder, filename), {
            name: filename,
            timeoutMs: PLUGIN_LOAD_TIMEOUT,
        });
        if (!ok) unloadPlugin(filename);
        else Object.assign(global.plugins, resolvePluginExports(module, filename));
    }
    // حمّل كل البلوجنات بالتوازي، وكل بلوجن مستقل عن الآخر: فشل أو تعليق
    // بلوجن واحد لا يُسقط ولا يوقف البقية (لا await تسلسلي بين الدفعات).
    // loadPlugin لا يرمي أبداً: يُرجع { ok, module } أو { ok:false, error }،
    // ويطبع اسم البلوجن الفاشل في console.error (يلتقطه نظام التصحيح الذاتي).
    await Promise.all(rest.map(async (filename) => {
        const { ok, module } = await loadPlugin(join(pluginFolder, filename), {
            name: filename,
            timeoutMs: PLUGIN_LOAD_TIMEOUT,
        });
        if (!ok) {
            unloadPlugin(filename);
            return;
        }
        Object.assign(global.plugins, resolvePluginExports(module, filename));
    }));
}

await ensureFfmpegBinaries();
await filesInit().then((_) => Object.keys(global.plugins)).catch(console.error);

global.reload = async (_ev, filename) => {
    if (pluginFilter(filename)) {
        const dir = global.__filename(join(pluginFolder, filename), true);
        if (filename in global.plugins || Object.keys(global.plugins).some(k => k.startsWith(`${filename}#`))) {
            if (existsSync(dir)) conn.logger.info(` updated plugin - '${filename}'`);
            else {
                conn.logger.warn(`deleted plugin - '${filename}'`);
                return unloadPlugin(filename);
            }
        } else conn.logger.info(`new plugin - '${filename}'`);
        const err = syntaxerror(readFileSync(dir), filename, {
            sourceType: 'module',
            allowAwaitOutsideFunction: true,
        });
        if (err) conn.logger.error(`syntax error while loading '${filename}'\n${global.format(err)}`);
        else {
            try {
                const module = (await import(`${global.__filename(dir)}?update=${Date.now()}`));
                unloadPlugin(filename);
                Object.assign(global.plugins, resolvePluginExports(module, filename));
            } catch (e) {
                conn.logger.error(`error in this plugin '${filename}\n${global.format(e)}'`);
            } finally {
                global.plugins = Object.fromEntries(Object.entries(global.plugins).sort(([a], [b]) => a.localeCompare(b)));
            }
        }
    }
};

Object.freeze(global.reload);
watch(pluginFolder, global.reload);
await global.reloadHandler();

// Verificacion de dependencias (ffmpeg, imagemagick, etc)
async function _quickTest() {
    // الحزم الاختيارية ffmpeg-static/ffprobe-static تُضاف إلى PATH هنا قبل
    // الفحص، حتى تعمل الملصقات وتحويل الصوت على استضافة بلا ffmpeg نظامي.
    await ensureFfmpegBinaries();
    const test = await Promise.all([
        spawn('ffmpeg'),
        spawn('ffprobe'),
        spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-filter_complex', 'color', '-frames:v', '1', '-f', 'webp', '-']),
        spawn('convert'),
        spawn('magick'),
        spawn('gm'),
        spawn('find', ['--version']),
    ].map((p) => {
        return Promise.race([
            new Promise((resolve) => {
                p.on('close', (code) => {
                    resolve(code !== 127);
                });
            }),
            new Promise((resolve) => {
                p.on('error', (_) => resolve(false));
            })
        ]);
    }));
    const [ffmpeg, ffprobe, ffmpegWebp, convert, magick, gm, find] = test;
    const s = global.support = { ffmpeg, ffprobe, ffmpegWebp, convert, magick, gm, find };
    Object.freeze(global.support);
}

// Limpieza periodica de la carpeta tmp
// نحذف فقط الملفات القديمة: الحذف الكامل كل 30 ثانية كان يمسح ملفات
// الملصقات/الصوت أثناء استخدامها، فتفشل بـ ENOENT ويُبلّغ التصحيح الذاتي.
const TMP_MAX_AGE_MS = 10 * 60 * 1000;
setInterval(async () => {
    const tmpDir = join(__dirname, 'tmp');
    try {
        const now = Date.now();
        const filenames = readdirSync(tmpDir);
        let deleted = 0;
        filenames.forEach(file => {
            const filePath = join(tmpDir, file);
            try {
                if (now - statSync(filePath).mtimeMs < TMP_MAX_AGE_MS) return;
                unlinkSync(filePath);
                deleted++;
            } catch {
                // ملف اختفى أو ما زال قيد الاستخدام: نتركه للدورة القادمة.
            }
        });
        if (deleted) console.log(chalk.gray(`→ TMP folder files deleted 🍷`));
    } catch {
        console.log(chalk.gray(`→ The files in the TMP folder could not be deleted 🍷`));
    }
}, 60 * 1000);

_quickTest().catch(console.error);

// Validacion de numeros de telefono
async function isValidPhoneNumber(number) {
    try {
        number = number.replace(/\s+/g, '');
        if (number.startsWith('+521')) {
            number = number.replace('+521', '+52');
        } else if (number.startsWith('+52') && number[4] === '1') {
            number = number.replace('+52 1', '+52');
        }
        const parsedNumber = phoneUtil.parseAndKeepRawInput(number);
        return phoneUtil.isValidNumber(parsedNumber);
    } catch (error) {
        return false;
    }
}

// Union automatica a canales y newsletters
async function joinChannels(sock) {
    for (const value of Object.values(global.ch)) {
        if (typeof value === 'string' && value.endsWith('@newsletter')) {
            await sock.newsletterFollow(value).catch(() => {});
        }
    }
}

export default conn;