# KinisiyaBot-beta — repo notes

WhatsApp/Telegram bot (Arabic UI) built on Baileys. Entry point: `index.js`.

## Run
```
npm install
node index.js          # pairing code (method)
node index.js qr       # QR in terminal
```
Config lives in `config.js` (`global.owner`, `global.sessions`, etc.).

## Architecture
- `index.js` — boots Baileys, loads every `plugins/*.js` via `filesInit()`, sets up hot reload.
- `handler.js` — per-message pipeline: DB init, permission flags
  (`isROwner`/`isOwner`/`isPrems`/`isAdmin`), then plugin dispatch.
- `lib/simple.js` — Baileys wrapper: `makeWASocket`, `smsg`, `serialize`
  (adds `sender`, `senderPn`, `senderLid`, `fromMe` getters to `proto.WebMessageInfo`).
- `lib/identity.js` — **identity resolution**. WhatsApp addresses an account
  either by phone-number JID (`…@s.whatsapp.net`) or privacy LID (`…@lid`).
  `learnIdentity()`/`sameIdentity()`/`matchesAny()` keep an alias map so
  owner/elite/admin checks match across both forms. All checks fail closed
  when an identifier has no digits.
- `lib/n5bah/elite.js` — `eliteNumbers`, `isElite`, `generateNumbers`.
- `system.js` — AI session wrapper over the **offline** local engine
  (`lib/ai/local-engine.js`); `isProtectedUser` uses `matchesAny`.

## Conventions / gotchas
- **Never compare raw JID strings** for privilege. Use `matchesAny` / `sameIdentity`
  from `lib/identity.js`; device suffixes (`212…:4@s.whatsapp.net`) and LIDs break `===`.
- `proto.WebMessageInfo.fromObject()` drops unknown key fields, so `participantPn`
  / `senderPn` / `…Lid` are copied back manually in `smsg`.
- Only files ending in `.js` in `plugins/` are loaded; a non-JS file with a `.js`
  name aborts that plugin (renamed such junk to `.js.txt`).
- Baileys is `@whiskeysockets/baileys` (not `baileys-pro`); `printQRInTerminal`
  is removed — render `update.qr` yourself.
- The `connection.update` listener must be registered before the slow
  `filesInit()` plugin scan, otherwise the first QR event is missed.
- Runtime data (`session/`, `jadi/`, `memory.json`) is gitignored.
- Buttons: `plugins/_templateResponse.js` converts a button/list tap back into a
  text command and re-emits `messages.upsert`. It delegates the matching to
  `lib/button-router.js` (`routeButtonReply`), which handles all four reply
  shapes (`interactiveResponseMessage`, `listResponseMessage`,
  `templateButtonReplyMessage`, `buttonsResponseMessage`), accepts ids with or
  without a prefix, and replies with a clear message when no command matches
  instead of staying silent. Menu buttons only work if their target command id
  is registered by some plugin, so keep ids in sync with `handler.command`
  values (e.g. `.قسم_<id>`, `.menu_<lang>`).
- **WhatsApp shows 3 buttons inline; the rest go in a `bottom_sheet`, they are
  NOT dropped.** `messageParamsJson.bottom_sheet` (with
  `in_thread_buttons_limit`, `list_title`, `button_title`) is what makes the
  extra buttons reachable — the old bot shipped 5 buttons this way and all of
  them worked. An earlier change here truncated every message to 3 buttons,
  which silently deleted real buttons (notably `cta_url` ones, which carry no
  command id) and made them look broken. `normalizeMessageButtons()` in
  `lib/interactive.js` now leaves the button array alone and only fills in a
  `bottom_sheet` when there are more than 3; an existing sheet keeps its own
  labels (`menu.js` sets precise ones). It runs inside
  `prepareInteractiveMessage()`, applied by the `relayMessage` override, so
  every send path is covered. `npm run audit:buttons` fails on any button id
  with no registered command and lists plugins that rely on a sheet.
- **Native-flow buttons must be sent as
  `viewOnceMessage.message.interactiveMessage` with `messageContextInfo` at
  that inner level.** This is the shape the old working bot (baileys-pro)
  produced and what WhatsApp actually renders. An `interactiveMessage` at the
  top level reaches the recipient as a silent card with no buttons.
  `lib/interactive.js`'s `wrapInteractiveMessage()` builds it; `lib/simple.js`'s
  `sendMessage` override uses it for every `interactiveButtons` send.
  `prepareRelayMessage()` keeps any wrapper a plugin used, adds
  `bottom_sheet`/`messageContextInfo`, and never strips `viewOnceMessage`.
- **The `biz` node is what makes a native-flow button tappable.** Official
  `@whiskeysockets/baileys` does not inject it (modified forks do). Without it
  WhatsApp renders the card but ignores the tap. `nativeFlowNodes(jid)` returns
  `[biz, {tag:'bot',attrs:{biz_bot:'1'}}]` for a DM and `[biz]` for a group;
  `biz` contains `interactive(type=native_flow,v=1)` → `native_flow(v=9,
  name=mixed)` plus `quality_control(source_type=third_party)` with a random
  20-byte `decision_id` and a `<decision_source value="df"/>` child — the same
  shape the official client/modified Baileys emit. A caller that already
  supplied a `biz` node is left alone. `messageContextInfo` is what makes the
  buttons render; the `biz` node is what makes the tap work. Send both. Read
  incoming taps with `readInteractiveReply(m.message)` (handles plain and
  wrapped).
- External HTTP APIs: the base URL is centralized in `lib/config.js`
  (`global.API_BASE`) and can be overridden with the `API_BASE` env var. Do not
  hardcode host URLs in plugins — reference `global.API_BASE`.
- `lib/i18n.js` holds menu strings for Arabic/English/Spanish; `plugins/menu.js`
  shows a language picker on first use and builds sections dynamically from the
  plugins that actually register a `.قسم_<id>` command.

- **Changing the API base**: it lives in exactly one place — `lib/config.js`
  (`DEFAULT_API_BASE`), exposed as `global.API_BASE` and overridable with the
  `API_BASE` env var. 37 plugins read it; do not hardcode hosts in plugins.
  The default host (apex) is dead (HTTP 402), so it must be repointed.
- **Command names must be unique across plugins.** The dispatcher runs *every*
  matching plugin (no `break`), so a name registered twice replies twice. Run
  `npm run audit:plugins` after adding/renaming commands — it fails on load
  errors and lists duplicate command names.
- A plugin may `export default` a single handler, an array of handlers, or a
  named `handler`; `lib/plugin-loader.js` normalizes all three.

- **API contract**: every plugin that calls the external service and the exact
  response shape it expects is documented in `docs/API.md`. Update it when you
  add or change an API-backed plugin.

- **Self-heal**: `lib/self-heal.js` watches console.error + process errors,
  notifies owners with a 5-minute yes/no confirmation, and on "yes" reloads the
  offending plugin and restarts the process. Owner confirmation is handled by
  `plugins/التصحيح-الذاتي.js`. Disable with `--no-selfheal`.
  Notifications are **deferred until login**: Baileys exposes `conn.user` as a
  getter over `authState.creds.me`, which is `undefined` until pairing/login
  completes, so any `sendMessage` before then throws
  `Cannot read properties of undefined (reading 'id')` (inside `relayMessage`).
  `sendToOwners()` checks `connectionReady(conn)` (`conn.user?.id`) and queues
  pre-login reports; `index.js` calls `flushSelfHeal()` on `connection === 'open'`
  to deliver them. The interactive-send override in `lib/simple.js` likewise
  skips the interactiveMessage path (falls back to plain text) until
  `conn.user.id` exists, so it never spams `console.error` during boot.

- **Bad MAC / failed decryption is non-fatal**: `lib/decrypt-guard.js` owns the
  policy. A message that libsignal cannot decrypt arrives as a `CIPHERTEXT`
  stub (`messageStubType == 2`) with no `message`; `handler.js` skips it early
  (logs `🛡️ فشل فك التشفير، تخطي الرسالة`) so no plugin runs and the bot never
  exits. `index.js`'s `uncaughtException` / `unhandledRejection` handlers route
  decrypt errors to the same guard instead of self-heal. When the *same phone
  number* fails MAC more than `DEFAULT_THRESHOLD` (5) times, the guard
  **invalidates that number's Signal session** — never `creds.json`, never the
  whole session. Counters are per-number and reset after a cleanup. Pure +
  injectable, tested in `tests/decrypt-guard.test.js`.

- **Deleting the session file is NOT enough — you must invalidate the live key
  store.** Baileys wraps the auth key store in `makeCacheableSignalKeyStore`,
  which keeps every session in an in-memory `NodeCache` (TTL = 5 min). Deleting
  `session-<number>.json` from disk leaves the corrupt session alive in that
  cache, so Baileys keeps re-decrypting with it and re-emitting `Bad MAC` in an
  endless loop (the bot never sends). The fix is
  `authState.keys.set({ session: { '<number>.<device>': null } })`, which clears
  the cache **and** the file. `createDecryptGuard` therefore reads the live store
  via `getDecryptGuard().setStore(() => global.conn?.authState?.keys)` (wired in
  `index.js` right after `makeWASocket`) and calls `invalidateStore(addresses)`.
  The address key is `'<number>.<device>'` (from the `session-<addr>.json` file
  name), not a JID. Regression test with real Baileys (no mocks):
  `tests/decrypt-guard-store.test.js` — it fails if the guard ever goes back to
  deleting only the file.

- **Never pass `interactiveButtons`/`title`/`subtitle`/`product` to Baileys
  as-is.** Baileys' `generateWAMessageContent` ignores unknown keys and throws
  `Invalid media type` for `caption`/`title` with no media, so a failed
  interactive send followed by a raw retry produces *nothing* (silent no-send).
  `lib/simple.js`'s `sendMessage` routes through `deliverMessage`, which always
  falls back to `buildPlainFallback(content)` (from `lib/interactive.js`) — a
  plain `{ text }` that keeps text/title/subtitle/footer. Tested with real
  Baileys in `tests/interactive-send-fallback.test.js`.

- **Plugin loading is guarded and named**: `lib/plugin-load.js` loads one
  plugin with a timeout and never throws — it returns `{ ok, module }` or
  `{ ok: false, error }`, and on failure logs the plugin's *file name* via
  `console.error` (which `lib/self-heal.js` picks up). `filesInit()` in
  `index.js` runs all plugins in parallel through it, so one hanging/failing
  plugin is skipped and never blocks boot or the other plugins. Tests:
  `tests/plugin-load.test.js`.
- **Never call `timer.unref()` on the plugin-load timeout timer.** `unref()`
  lets Node exit while the timer is still pending; when a plugin hangs there is
  no other scheduled work, so the event loop looks empty and the process exits
  *before* the timeout fires (`Detected unsettled top-level await`) — the bot
  dies instead of skipping the plugin. This only shows on Node 22 (the CI
  version), where `node --test` reports the timeout tests as `cancelledByParent`.
  `tests/plugin-load-timer.test.js` fails if `timer.unref()` reappears.

- **`pluginFolder` must NOT be wrapped in `global.__dirname()`**:
  `global.__dirname()` calls `path.dirname()`, which strips the last path
  segment. `global.__dirname(join(__dirname, './plugins'))` therefore resolves
  to the **project root**, not `plugins/`. The root contains `index.js`, so the
  loader imported the bot's own entry point as a plugin → circular self-import →
  hang → `plugin load timed out in index.js`. Use `join(__dirname, './plugins')`
  directly. (The original source used `./plugins/index`, which is why the old
  wrapper happened to work.)

- **No network calls at the top of `index.js`**: static `import` of a plugin
  file executes its whole module body *before* the plugin guard. `plugins/_allfake.js`
  and `plugins/sockets-serbot.js` (the latter runs `exec` + `fetchLatestBaileysVersion`
  + `useMultiFileAuthState` at import time) are now loaded through
  `loadPlugin()` instead of a top-level `import`, so they can't stall boot.

- **No `sharp`, no `wa-sticker-formatter` — stickers are ffmpeg-only**: both
  packages were removed from `dependencies`/`optionalDependencies`. `sharp` ships
  no prebuilt binary for Termux/Android-arm and its source build needs libvips,
  so `npm install` failed there with
  `Cannot find module '../build/Release/sharp-linux-x64.node'`.
  `lib/sticker.js` now has a single conversion path (`sticker6` → ffmpeg +
  `node-webpmux`) and throws a clear Arabic message telling the user to install
  ffmpeg when `global.support.ffmpeg === false`. `plugins/ستيك.js` calls
  `sticker()` from that lib. `@whiskeysockets/baileys` still declares `sharp`
  but imports it lazily and falls back to `jimp`, which is a root dependency, so
  a missing sharp no longer breaks anything. Do not re-add either package.

- **Translation is applied on the send path, so it covers every plugin**:
  `lib/translate.js` exports `translateOutgoing()` / `localizeContent()`, and
  `lib/simple.js`'s `sendMessage` override calls `localizeContent(jid, content)`
  before anything else. The language comes from `chats[<jid>].lang` (groups, set
  by `plugins/menu.js`) or `users[<jid>].lang` (private chats). Arabic chats cost
  nothing (early return); other languages go dictionary → Google Translate with a
  3 s timeout and an in-memory cache, and fall back to the original text on any
  error, so a message is never lost. URLs and `@mentions` are masked before
  translation. `TRANSLATE_OFF=1` disables it. Tests: `tests/translate.test.js`.

- **Shared globals live in `lib/globals.js`** (`global.loading`, `global.config`,
  `global.conns`), imported by `index.js` before the plugin scan. They used to be
  defined inside `plugins/مان.js`, so `plugins/otp-sensor.js` threw
  `global.loading is not a function` whenever it happened to load first.
  For the same reason `filesInit()` loads `PRIORITY_PLUGINS` (`_content.js`,
  which defines `global.lenguajeGB` and the channel links) **sequentially and
  first**; everything else stays parallel. Never move a global definition into a
  plugin again.

- **`npm run smoke:commands`** calls every plugin command once with empty text in
  an isolated child process (DNS + `child_process` blocked, 4 s per command) and
  fails on load errors, real exceptions and timeouts. A plugin that throws a
  *string* (`throw '⚠️ أدخل النص'`) is treated as a normal user message, not a
  failure. Remaining failures are network-only (they need an external API). It
  removes the `temp/` backup dump some plugins create.

- **`global.dfail` has an `error` style**: a plugin that throws now replies
  `⚠️ تعذّر تنفيذ الأمر *<cmd>*` instead of sending `undefined` (the style map
  had no `error` key, so `styles[type]` was undefined).

- **Quiz data lives in `src/game/*.json`** as `[{ "question", "response" }]`:
  `تاريخ.json`, `عواصم.json`, `كت.json` were missing (the plugins crashed with
  `ENOENT`), and `plugins/اجابه 2.js` matches `m.text` against `response`
  exactly (case-insensitive) with `similarity` ≥ 0.72 as "close".

- **Plugin module bodies must not `throw` at import time for missing optional
  data**: `loadPlugin()` treats a top-level throw as a load failure and skips
  the whole file forever. Read optional JSON/media lazily inside the handler (or
  guard with `existsSync`) instead of `throw`ing in the module scope. Required
  data files (`zraf.json` is committed) are the exception.


- **Never force-exit or self-wipe**: `lib/API.js` (dead code today — nothing
  imports it) used to run `fs.rmSync(process.cwd(), { recursive: true })` then
  `process.exit(1)` from a panel-triggered "death" path, which would erase the
  source and every session with no way back. The death path now only notifies
  the owner and logs; no file deletion, no `process.exit`. `tests/no-exit.test.js`
  fails if `process.exit(` or `rmSync(process.cwd())` reappears in `lib/*.js`
  or the entry files.

- **`npm run audit:menu`** guards the menu buttons: it fills `global.plugins`
  exactly like `index.js` does, then calls the real `availableCategories()`
  from `plugins/menu.js` and fails if any *shown* section has no plugin
  registering `.قسم_<id>`. `availableCategories()` already hides sections with
  no command (currently `news`, `owner`, `quran`, `sticker`, `database` are
  defined but hidden), so a dead button only appears if a category id is added
  without a matching `.قسم_<id>` plugin — or if that plugin stops registering.

- **Protected core (`lib/core/`)**: `identity.js` + `persona.js` hold the
  KINISIYA persona (human voice, no numeric relationship scores). `hashes.json`
  pins their SHA-256. `index.js` calls `assertCoreIntegrity()` before opening a
  socket, so deleting or editing either file stops the bot with
  `KINISIYA CORE INTEGRITY FAILURE`. After an intentional change run
  `npm run core:hash`; `tests/core-integrity.test.js` covers pass/tamper/missing.

- **One button normalizer (`lib/buttons.js`)**: plugins should import
  `quickReply`, `ctaUrl`, `ctaCopy`, `sendButtons`. `normalizeLegacyButtons()`
  converts legacy `buttons` / `templateButtons` / `listMessage` / `sections`
  (including `rowId` → `id`) into nativeFlow `interactiveButtons` inside
  `deliverMessage`, so old plugins still render. Do not pass `buttons` or
  `listMessage` straight to Baileys. Tests: `tests/buttons-normalize.test.js`.

- **Session safety (`lib/session-guard.js`)**: `acquireSessionLock()` stops two
  processes from sharing one session folder (the 440/401 loop that can get a
  device removed). `disconnectPolicy()` treats 401/403/419 as terminal (no
  reconnect), 515/428 as immediate restart, 440 as a 5s backoff. Pairing goes
  through `requestPairingCodeSafe()`, which waits for `ws.open` before the
  registration IQ — official Baileys sends it too early and WhatsApp answers
  401/405. Tests: `tests/session-guard.test.js`.

- **Pairing / relinking**: `global.sessions` honours `SESSIONS` (e.g.
  `SESSIONS=session-primary node index.js code 212693863911`). Add `relink` to
  back up `creds.json` and request a fresh code even when the folder already
  has (possibly dead) credentials. An existing `creds.json` with
  `registered: false` also gets a code now.

- **The chat AI is local and offline — no API, no system prompt**:
  `lib/ai/local-engine.js` is a rule/persona engine (intent detection, Moroccan
  Arabic response banks, short-term memory, name/mood/topic, safe math,
  time/date). `system.js` (`processAiRequest`) wraps it, and
  `plugins/ai-global.js` uses that wrapper. There is no `GROQ_API_KEY`,
  `node-fetch`, `axios`, or `global.API_BASE` on this path; tests fail if one
  reappears. It is not a general LLM: unknown factual questions get an honest
  "وضح ليا أكثر" instead of a hallucinated answer. The optional `.gpt`-style
  commands in `plugins/AI.js` are separate tools and may still use external
  providers; the automatic chat AI does not.
  Enable/disable with `plugins/ai-toggle.js` (owner only):
  `.ai on|off` for the current chat, `.ai global on|off` for every chat
  (including private), `.ai status`. Per-chat `chat.miku === false` overrides
  the global flag. `settings.ai` is the global flag.

- **Command policy: groups yes, private developer-only**:
  `lib/command-policy.js` is applied in `handler.js` before a plugin command
  runs. Groups keep normal per-plugin permissions; private commands run only
  for `isOwner`/`isROwner`. A non-owner private command is not executed: if AI
  is enabled the AI replies to it as chat, otherwise the bot sends
  `privateCommandNotice()`. `ai-global.js` deliberately returns early for the
  developer's private commands so the developer can still run commands there
  (and for any command in a group).
  Tests: `tests/command-policy.test.js`, `tests/local-ai.test.js`,
  `tests/dispatch.test.js` (private non-owner blocked, group allowed).

- **زرّ معرّفه يحمل البادئة يُنفَّذ مرّتين إن أعاد `_templateResponse` إرساله**:
  `m.text` لردّ الزر يساوي معرّفه (`.اوامر`، `.answer_3`)، فالمسار العادي في
  `handler` ينفّذ الأمر أصلاً. إعادة الإرسال كانت تُنفّذه ثانيةً (قائمة مرّتين،
  أو «إجابة صحيحة» ثم «لا يوجد اختبار نشط»). القاعدة الآن: لا إعادة إرسال إذا
  كان `m.text` يبدأ ببادئة ويساوي `route.normalized`. المعرّفات بلا بادئة
  (`answer_3`, `rate_5`) تُعاد كما هي. الاختبار:
  `tests/button-no-double-dispatch.test.js`.

- **زرّ ميت يُردّ عليه**: `routeButtonReply` يعيد `{handled:false, id}` لمعرّف
  مقروء بلا بلوجن؛ لا تخرج من `all` قبل فحص `route.id` وإلا عاد الصمت.

- **ffmpeg مرفق مع المشروع**: `ffmpeg-static` و`ffprobe-static` في
  `optionalDependencies`، و`lib/ffmpeg.js` (`ensureFfmpegBinaries`) يضيف
  مجلديهما إلى `PATH` قبل `_quickTest()` في `index.js`. بدون ذلك لا ملصقات ولا
  صوت على استضافة بلا ffmpeg نظامي. `lib/sticker.js` ينشئ `tmp/` بنفسه
  (`mkdir recursive`) لأن التنصيب الجديد قد لا يحتويه. الاختبار:
  `tests/ffmpeg-bootstrap.test.js`.

- **منظّف `tmp/` يحذف القديم فقط**: الحذف الكامل كل 30 ثانية كان يمسح ملفات
  الملصقات/الصوت أثناء تحويلها (ENOENT → unhandled rejection → تنبيه
  التصحيح الذاتي). الآن يُحذف ما تجاوز عمره 10 دقائق، كل 60 ثانية.

- **Voice notes must be ogg/opus**: WhatsApp shows «حدث خطأ أثناء التشغيل» for a
  `ptt: true` message whose payload is mp3. `lib/audio.js` (`toVoiceNote`,
  `sendVoiceNote`) converts with ffmpeg (`-c:a libopus -b:a 32k -ar 48000 -ac 1`)
  and falls back to `ptt: false` when conversion fails. `tests/voice-note.test.js`
  fails if any plugin sends `audio/mpeg` together with `ptt: true`.

- **Auto-update**: `plugins/تحديث-تلقائي.js` polls `lib/auto-update.js`'s
  `latestCommit()` every 10 min (`UPDATE_CHECK_MS`), sends owners a two-button
  prompt (نعم/لا via `quickReply`), applies with `applyUpdate()`
  (`git fetch` + `reset --hard origin/main`, `npm install` only when
  `dependencies` changed) and records state in `session/autoupdate.json`
  (`applied` / `skipped`). "لا" pins that sha so it is not asked again.
  `UPDATE_RESTART=1` opts into `process.exit(0)` after a successful update
  (needs a supervisor to bring the bot back); otherwise the plugin watcher
  reloads changed plugins and lib changes need a manual restart.

- **بلوجنات بوتات أخرى (سونغ) ما كتتحملش من `plugins/`**: `lib/external-plugins.js`
  كيقرا أي مجلد (recursive) وكيدير import لكل `.js`، وكيدمجهم فـ `global.plugins`
  بـ prefix (`songs:ai/gpt.js`). كيتخطى الملفات اللي كترمي أو ما عندها handler
  (الملفات الفاضية = "no handler")، وكيرفض أي أمر مسجل من قبل (duplicates) باش ما
  يوقعش رد مزدوج. `plugins/_songs.js` هو اللي كيستدعيه 3 ثواني من بعد الإقلاع على
  `بلوجنات من بوتات تانية/بلوجنات من بوت سونغ` (أو `SONGS_DIR`/`EXTRA_PLUGIN_DIRS`).
  اللودر الأساسي بقا flat: `plugins/*.js` فقط. Tests: `tests/external-plugins.test.js`.

- **مجموعة سونغ فيها 145 بلوجن إنجليزي** فـ `بلوجنات من بوتات تانية/بلوجنات من بوت سونغ/`
  مقسّمين على `ai/ ai/aisex/ text/ dev/ math/ convert/ time/ health/ money/ fun/ games/ islamic/ util/`.
  كلهم كيشاركو `lib/kit.js` (store JSON فـ `session/songs/`, rand/int/shuffle, usage, table, askAI).
  ما كاين حتى واحد كيدير شبكة فـ import، و`askAI` كيرجع `NO_KEY` بلطف إلا ما كانش
  `AI_API_KEY`. `tests/songs-plugins.test.js` كيتحقق من: 145 بلوجن، أسماء أوامر فريدة،
  وتنفيذ حقيقي لـ 30 أمر (text/dev/math/convert/health/money/games/fun/islamic).
  إلا زدت بلوجن جديد، زيدو للعدّاد فـ هاد التست.

- **شخصيات aisex (mabel) كتخزن المحادثة وكتحمي البرومبت**: `songs/lib/chatlog.js`
  كيكتب كل رسالة فـ `session/songs/song-ai.json` تحت `mabel → p:<رقم>` (LID وPN
  كيتوحدو عبر `lib/identity.js`)، كيحدّد 80 رسالة مخزّنة و14 فـ السياق، وكيوفر
  `ensure/history/append/reset/sceneSent/stats`. `songs/lib/prompt-guard.js`
  كيرفض محاولات استخراج البرومبت (`isPromptAttack`) وكيحيد أي تسريب للشخصية ولا
  لمفتاح (`sk-or-v1-…`) عبر `safeReply`. `ai/aisex/mable.js` كيصيفط سيناريو
  الافتتاح مرة وحدة (صورة + زرين `Generate image with AI` / `Generate video with AI`)
  وكيستعمل `IMAGE_API_URL`/`VIDEO_API_URL` ولا `MABEL_IMAGE_URL` كـfallback.
  المفتاح كيجي من env فقط (`AI_API_KEY`)، ما كاين حتى مفتاح فـ الكود.
  Tests: `tests/songs-aisex.test.js`.

- **12 شخصية aisex بمحرك واحد**: `songs/lib/personas.js` فيه الشخصيات (persona + scenario)
  و`personas.local.json` (gitignored) كيغطي أي حقل بلا ما تبدل الكود.
  `songs/lib/character.js` كيبني الـhandler: نفس سلوك مابل (ذاكرة + سيناريو مرة + زرين
  image/video + reset). كل ملف فـ `ai/aisex/` هو غير `createCharacter({ key })`.
  الأقسام الجديدة: `download/` (dlmp3 dlmp4 dlfile dlinfo عبر `lib/media.js` + yt-dlp
  المرفق) و`search/` (wikisearch dictsearch imgsearch newsearch) و`menu.js` (`.songs`
  كيعرض الأقسام من `global.plugins`). العدد الإجمالي دابا 164 أمر.

- **مفتاح AI ديال aisex فـ بلاصة وحدة**: `songs/ai/aisex/config.js` فيه `AI_CONFIG`
  (key/base/model = OpenRouter + `gryphe/mythomax-l2-13b`)، والـenv كيغلبو
  (`AI_API_KEY`/`AI_API_BASE`/`AI_MODEL`). `lib/character.js` كيستعملو فـ `askAI`
  وفـ التوليد، وكيزيدو فـ `safeReply` كـsecret باش ما يتسربش. المفتاح راه علني
  (تفقنا عليه مع المالك) — إلا تبدل، بدلو غير فـ هاد الملف.
  `askAI` ولات كتقبل `{ base, key }` باش كل مجموعة تقدر تستعمل مزود مختلف.

- **الرسائل القديمة (backlog)**: `lib/freshness.js` (`isStale`) كيتستعمل فـ `handler.js`
  قبل أي حاجة. `index.js` كيسجل `global.__connectionOpenedAt` فـ `connection === 'open'`.
  أي رسالة أقدم من `IGNORE_OLD_MESSAGES_MS` (افتراضي دقيقتين) أو أقدم من 5 ثواني
  وحنا دخلنا دغيا = ما كتجاوبش. `IGNORE_OLD_MESSAGES_MS=0` كيطفي الفلتر.
- **"يكتب…" فـ واتساب**: `lib/presence.js` (`startPresence`) كيصيفط `composing` مرة
  وكيعاود كل 8 ثواني (حد 3 دقايق) وكيسالي بـ`paused`. كيتستعمل فـ `handler.js` قبل
  تشغيل البلوجن. الإرسال fire-and-forget: شبكة بطيئة ما كتبعطش الرد.
- **جروب خامل**: `lib/idle-watch.js` (`createIdleWatcher`) كيتشغل من `index.js` فـ
  `connection === 'open'`. الجروبات لي فـ `db.data.chats` و`@g.us`: إلا بقات خاملة
  `IDLE_GROUP_AFTER_MS` (افتراضي ساعة) كيصيفط تذكير، مع cooldown
  `IDLE_GROUP_COOLDOWN_MS` (6 سوايع). الصوت: `IDLE_VOICE_URL`/`IDLE_VOICE_PATH` →
  `audio` بـ`ptt: true`; إلا ماكانش، رسالة نصية (`IDLE_GROUP_TEXT`).
- **`songs/lib/memory.js`**: `loadMemory`/`saveMemory` (Map ↔ `system-memory.json`)،
  كانت ناقصة و`system.js` كان كيطيح عليها. تستات: `tests/songs-plugins.test.js`.
- **`plugins/ارسال.js`**: كان كيضرب API ديال OTP كل ثانية؛ ولا 60 ثانية وكيتخطى إلا
  ماكانش `OTP_API_KEY`.
- **التحميل فـ بوت سونغ**: `songs/lib/media.js` كيوحّد الأخطاء (`downloadFailure`):
  yt-dlp ناقص / 403 / HLS بلا ffmpeg. `YT_COOKIES_FILE` كيتزاد كـ`--cookies` (حل 403
  ديال YouTube على IP ديال السيرفر). dlmp3/dlmp4 بلا `--audio-format` وبلا merge
  (ffmpeg ماشي مضمون)، و`download/tiktok.js` كيبدا بـ tikwm (مجرب: كيرجع فيديو
  كامل) وكيطيح على yt-dlp إلا فشل. YouTube من هاد الساندبوكس: البحث/المعلومات
  كيخدمو (`yt-search`)، التحميل كيرجع 403/HLS → خاص ffmpeg + cookies فـ السيرفر.
- **ffmpeg كيجي مع المشروع**: `ffmpeg-static` + `ffprobe-static` فـ `dependencies`.
  `index.js` كينادي `ensureFfmpegBinaries()` (`lib/ffmpeg.js`) فـ البداية وكيزيد
  مجلداتهم لـ PATH، فـ `lib/audio.js` و`lib/converter.js` و`plugins/تيكتوب.js`
  وyt-dlp كيلقاو ffmpeg بلا تنصيب نظامي. `songs/lib/media.js` كيدير مجلد symlink
  وحّد (`/tmp/kinisiya-ffmpeg/<pid>/ffmpeg|ffprobe`) حيت yt-dlp كيقلب ffprobe
  حداه ffmpeg.
- **YouTube على IP ديال السيرفرات**: الكتشاف كيرجع HLS فقط، والتحميل 403. الحل
  المطبق: `.dlmp3` كيجرب YouTube → إلا ماكانش ملف كيدوز لـ SoundCloud
  (`scsearch5:`)، وإلا كان المدخل رابط يوتيوب كيجيب العنوان بـ`yt-search` وكيقلب
  عليه فـ SoundCloud. نفس الشي فـ `lib/youtube.js` (اللي كيخدم `.اغنيه`/`.فيديو`
  وأوامر `ytmp3-*`/`yt###`): fallback لـ`scsearch1:<title>` + تحويل بـffmpeg.
  `--js-runtimes node` ضروري (yt-dlp كيشارط deno افتراضياً).
- **حد واتساب**: أي صوت > 15MB كيتحول لـmp3 128k قبل الإرسال
  (`shrinkAudio` فـ songs، `shrink` فـ `lib/youtube.js`).

- **Admin detection must survive LID + stale cache**: `handler.js` used to read
  `this.chats[chat].metadata` first, which can be minutes old, so a member
  promoted after the bot cached the group was still "not admin". It now prefers
  a fresh `groupMetadata()` (cache is only a fallback) and matches the sender
  through *every* id shape (`sender`, `senderPn`, `senderLid`, `participant`,
  `participantPn`, `participantLid`) via `findParticipant()` in
  `lib/identity.js`. `plugin.admin` is bypassed for `isOwner` — the developer
  can always run `.ترقيه`/`.طرد`; `plugin.botAdmin` stays strict because
  WhatsApp rejects the call anyway.
- **Kick/promote targets must be participant ids**: a mention can arrive as a
  LID while `groupParticipantsUpdate()` expects the participant's `id`.
  `resolveTarget(participants, [mentioned, quoted])` maps it; `.طرد` and
  `.ترقيه` use it (and `sameIdentity` for the bot/developer guard).
  `.ترقيه` also accepts `ترقية`/`إعفاء`/`انزل` — but not `رفع`, which already
  belongs to `plugins/رفع.js` (the plugin audit catches that duplicate).
- **Download failures must say why**: `lib/youtube.js` tries four steps —
  YouTube→converted, SoundCloud→converted, YouTube→raw `bestaudio/b` (no
  ffmpeg needed), SoundCloud→raw — and then throws with `failureReason(error)`
  (last stderr lines). `plugins/yts-global.js` prints that reason, so a chat
  never shows the old empty `❌ خطأ أثناء التحميل:`.

- **Updates are a DM, not a git pull**: `plugins/تحديث-تلقائي.js` now compares
  `build.json` (`{tag, commit, built}`, written by the packaging step) with the
  latest GitHub **release**, and sends the developer a private card with a
  `cta_url` button to the `KinisiyaBot-beta-full.zip` asset. No `git rev-parse`
  runs on a ZIP install (that used to log `ليس مستودع git` every 10 min and
  feed self-heal); `applyUpdate()` is only offered when `.git` exists. Failures
  log via `console.warn`, never `console.error`.
- **Plugin load timeout is 60s** (`PLUGIN_LOAD_TIMEOUT_MS` overrides): 20s was
  cutting `ai-global.js` off on a slow VPS right after a reconnect, so the chat
  AI silently never loaded.

- **YouTube 403 from a hosted IP**: `web`/`tv`/`ios` clients need a PO token and
  answer `Sign in to confirm you're not a bot`, and `--get-url` can succeed
  while the CDN still returns 403 for the bytes. `downloadYoutube()` pins
  `extractorArgs: youtube:player_client=android_vr,mweb,web_embedded,tv`
  (`android_vr` works from datacenters when the web client does not). A
  residential IP or a cookies file is still required for the actual media;
  `session/youtube-cookies.txt` (`YOUTUBE_COOKIES`) or `YTDLP_PROXY` are the
  two supported ways, and every failed step is appended to
  `session/youtube-debug.log` so the real stderr can be read remotely.
- **440 `connection-replaced` = two processes on one session.** Tested with a
  real `session/` from the owner: our process connected, got `[🐍] … is
  Connected`, then WhatsApp replaced the connection every 5s because their
  server was already online with the same creds. Symptom on the chat side is
  exactly `interactive send failed … Connection Closed` and no command replies.
  `acquireSessionLock()` only guards one machine (`.kinisiya.lock` holds a pid),
  so stop the other copy — including an old `pm2`/`screen`/`nohup` instance —
  before starting a second one.
