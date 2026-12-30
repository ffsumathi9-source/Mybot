<p align="center"><img src="https://files.catbox.moe/20uiui.png" width="200"></p>

<h1 align="center">𝑫𝑰𝑵𝑬𝑻𝑯_𝑴𝑫_𝑴𝒊𝒏𝒊_𝑩𝒐𝒕 · v9</h1>

A WhatsApp bot **host**: you run ONE server, your friends open the website, enter their number, type the pair code in
WhatsApp - and their own bot starts on their number. 142 commands, built to keep running.

```
friend -> website -> pair code -> links in WhatsApp -> bot is live (one bot per number, all inside this one process)
```

## What is new in v9
- **Why bots stop working**: WhatsApp changes its protocol often, so an old WhatsApp library (Baileys) suddenly cannot link or connect (logs show `405`, `428`, `Connection Failure`, or the pair code never works). If that happens: set the Railway variable **`BAILEYS_VERSION=latest`** and redeploy. v9 now prints this hint in the logs by itself when it sees those codes, and logs when the latest WhatsApp Web version could not be fetched.
- **YouTube downloads**: current yt-dlp needs a JavaScript runtime for YouTube. The Docker image now installs **deno**, so `.song`, `.ytmp4` work again where they failed with "sign in / not a bot" style or empty-format errors. (Datacenter IPs can still be blocked: add `YTDLP_COOKIES` if so.)
- **New commands (8)**: `.dl <link>` (one command for TikTok / Facebook / Instagram / X / YouTube), `.ytsearch <words>` (6 results with links), `.vision` (AI reads a picture: reply to an image), `.tomp3` (video -> MP3), `.toptt` (audio/video -> voice note), `.shorturl`, `.sysinfo` (memory, uptime, bots online), `.tagadmins`.
- Timeouts (code 408) reconnect after 5 s.
- **Not tested here**: this update was written and syntax-checked offline (no internet/WhatsApp in my environment). Deploy and watch the logs once.

## What was new in v8.1 (about "Waiting for this message" after `.vv` / `.send`)
Observation: after a `.vv` / `.send`, even the commands that normally work started showing "Waiting for this message" - and it hit **two different accounts at once**. Two accounts breaking together points at the **server process** (out of memory, killed, restarted) rather than at one account's chat. What changed:
- **`.statuses` + `.send <number>` and `.vv` + `.vv <number>`**: you can now run everything from your own chat. The bot lists the statuses / view-once messages it has seen; you pick a number. Nothing is typed in the other person's chat, **nothing is deleted there any more** (set `SAVE_CLEANUP=true` for the old behaviour), no "re-upload" request is sent to your phone, and replying to the status / view-once still works too.
- **Heavy-job limiter**: at most `HEAVY_CONCURRENCY` (default 2) downloads / conversions / uploads run at the same time across ALL users - a few big videos can no longer push a small server out of memory.
- **Crash detection**: the server writes a "clean exit" marker. If the previous run was killed (memory, crash), the next start logs it, counts it (host panel, `.debug`) and, as a precaution, **resets the encryption sessions with every owner's own phone** before connecting.
- **Clean shutdown waits (max 4 s) until all encryption-key files are written** before marking the exit clean.
- Messages sent with `relayMessage` (forwards) now get the same spacing and retry as normal messages.
- `.debug` also shows: last server start (clean / after a crash), crash count and heavy jobs; the host panel shows crashes and last start.
- **If it still happens**: look at the Railway **Metrics** tab (memory graph - a flat line at the limit or sudden drops mean out-of-memory kills) and the Deploy logs for `[run] the previous run did NOT end cleanly`. A bigger memory plan or a lower `MAX_BOTS` is the real fix for that. Also try `BAILEYS_VERSION=latest`.

## What was new in v8
- **Self-repair for "Waiting for this message"** (it comes and goes): (1) the bot now tracks delivery receipts of its replies to you - if replies stop being delivered although they were before, it **resets only the encryption sessions with your own phone** and reconnects (at most once per 6 hours, never when receipts never worked); (2) **`.repair`** does the same on demand (`.repair all` resets every saved chat session; you stay logged in); (3) the last 150 messages the bot sent are **kept on disk**, so WhatsApp's "please re-send" requests still work after a restart; (4) the memory watchdog no longer wipes that store. `.debug` shows delivered / waiting counts.
- **Songs come with a music card**: cover picture, title, artist, length, source, then the audio file (SoundCloud fallback keeps this too).
- **New menu**: picture + info, then a tidy numbered category list. `.menu 5`, `.menu games`, `.menu ghost` open one category; `.menu all` shows everything.
- **Privacy & "ghost" tricks**: `.privacy` (see/change last seen, online, profile photo, status, blue ticks, who can add you to groups / call / message you), `.ghost on|off` (hide last seen, online and blue ticks in one go, restores your old settings), `.disappear 24h|7d|90d|off` for the current chat, `.anticall`, `.alwaysonline`, `.autoread`.
- **Smart helpers**: `.schedule 00:00 Happy birthday!` (send a message later, from your account), `.autoreply add price | Rs. 500` (keyword answers in private chats), `.countdown add A/L Exam 2026-12-05`, `.ttp` (text → sticker, Sinhala works), `.fancy` (10 stylish fonts), `.quote`, `.fact`.
- Everything from v6 is still here (socket hand-over when linking, `BAILEYS_VERSION` switch, forward-based `.send`, Sri Lanka tools, games, group tools ...).
- Not included on purpose: adult-content downloads, fake-message / impersonation tricks and anything that secretly saves other people's private content automatically.

## What was new in v6
- **Linking fix (suspected cause of "Waiting for this message")**: the pairing website no longer opens a *second* connection after linking. It hands the very same, already open connection to the bot (`adoptBot`). Also the first messages are sent to the right "Message yourself" address (hidden `@lid` id when WhatsApp provides one).
- **Library switch**: `lib/baileys.js` loads the WhatsApp library whether it is the classic 6.x or the newer 7.x build. If "Waiting for this message" keeps happening for new links, set the Railway variable **`BAILEYS_VERSION=latest`** (or an exact version) and redeploy - the Dockerfile installs it. `.debug` shows the version in use. I could not test the newest versions offline, so if the bot does not start after switching, set the variable back / remove it.
- **`.send` for statuses** now re-sends WhatsApp's own copy (like *Forward*), with no download/upload step - works for big videos too (falls back to download+upload if needed). The reaction to statuses is no longer addressed to your own account.
- **Sending is smoother and safer**: messages are spaced out a little (`SEND_GAP_MS`), a dropped connection is retried, user data files are written atomically with a backup.
- **Sri Lanka specials**: `.poya` (next full-moon days, calculated), `.rate` (LKR exchange rates), `.time` (Sri Lanka + Dubai/Doha/London/Rome/Tokyo...), `.sos` (emergency numbers), `.news`, Sinhala greeting in the menu, Sri Lanka `.quiz`, land units perch/rood/acre in `.convert`, `.wiki si` (Sinhala Wikipedia).
- **Games & coins**: `.quiz`, `.daily`, `.balance`, `.top`, `.give`, `.slots`, `.bet`, `.rps` (virtual coins, no real value).
- **More tools**: `.poll`, `.password`, `.b64`, `.todo`, `.age`, `.bmi`, `.convert`, `.wiki`, `.define`, `.summary`, `.take` (re-pack a sticker), `.getpp`.
- **More group power**: `.admins`, `.setname`, `.setdesc`, `.gpp`, `.add`, `.revoke`, `.lock`/`.unlock`, **anti-spam**, **bad-word filter**.
- **More owner/auto**: `.botname`, `.menuimage`, `.setpp`, `.setbio`, `.block`/`.unblock`, `.join`/`.leave`, **anti-call**, **always-online**, **auto-read**, `.hostbroadcast` (host announcement to every user).
- `.menu group` / `.menu lk` / `.menu games` shows one category only.
- Commands also work when your phone's keyboard adds a space after the dot (`. menu`).
- Not included on purpose: adult-content downloads. The downloader accepts only YouTube, TikTok, Facebook, Instagram and X links.

## Built so it does not break (from v3)
Atomic session files + backup, clean shutdown on redeploy, one-copy lock, memory watchdog, smart reconnects (backoff, 440 wait, corrupt-session stop), per-command timeout, per-user rate limit, concurrency cap, duplicate-message filter, late-backlog filter, streamed downloads, host panel `/admin.html`.

## Deploy on Railway (host = you)
1. Upload these files to a GitHub repo.
2. railway.com → **New Project → Deploy from GitHub repo** (`Dockerfile` + `railway.json` are used).
3. **Add a Volume** mounted at `/app/data` and set `DATA_DIR=/app/data` (without it every redeploy deletes all sessions).
4. **Variables**: `HOST_NUMBER`, `ADMIN_KEY`, `MAX_BOTS`, optionally `ANTHROPIC_API_KEY`, `BAILEYS_VERSION` - see `.env.example`.
5. **Settings → Networking → Generate Domain**; share the link with friends.
6. Do **not** enable a Railway health check / overlapping deployments: two copies at once is what corrupts sessions.

## What your friends do
Open the link → number → tick the notice → **Get pair code** → WhatsApp → Linked devices → Link a device → *Link with phone number instead* → type the code. Then in "Message yourself" send **`.ping` once**, then `.menu`. Sinhala guide: `FRIENDS_GUIDE_සිංහල.md`.

## Host panel
Set `ADMIN_KEY`, open `https://your-domain/admin.html`, enter the key: every bot's status, reconnects, last message, counts, server memory; **Restart** / **Remove** a bot.

## Good to know
- **Trust**: the server stores every friend's WhatsApp session (full account access). Only host people you trust.
- **Default is private mode** (a bot answers only its owner). `.mode public` changes it.
- **Capacity**: ~60-100 MB RAM per bot. Start at `MAX_BOTS=20`.
- **Costs**: `.ai`, `.tr`, `.summary` use YOUR API key, limited per bot per day (`AI_DAILY_LIMIT`).
- **Virtual coins** are only a game. **WhatsApp rules**: accounts using unofficial bots can be restricted or banned.
- Many friends may be young: keep the bot's public mode and groups suitable for them.

## Commands (135)
| Category | Commands |
|---|---|
| main | `.alive` `.debug` `.menu` `.owner` `.ping` |
| download | `.ytmp3` `.ytmp4` `.tiktok` `.facebook` `.instagram` `.twitter` |
| study | `.paper` |
| lk | `.poya` `.rate` `.time` `.sos` `.news` `.fact` |
| utility | `.afk` `.wiki` `.define` `.note` `.notes` `.delnote` `.remind` `.reminders` `.delremind` `.schedule` `.scheduled` `.unschedule` `.countdown` `.poll` `.password` `.b64` `.todo` `.age` `.bmi` `.convert` `.calc` `.weather` `.qr` `.tr` |
| games | `.quiz` `.ans` `.daily` `.balance` `.top` `.give` `.slots` `.bet` `.rps` |
| fun | `.dice` `.flip` `.choose` `.8ball` `.fancy` `.quote` `.reverse` |
| tools | `.getpp` `.send` `.statuses` `.vv` `.sticker` `.toimg` `.take` `.ttp` |
| ai | `.ai` `.summary` |
| auto | `.alwaysonline` `.autoreply` `.autoreact` `.faketyping` `.fakerecording` `.autovoice` `.autostatus` `.statusreact` `.antidelete` `.anticall` `.autoread` `.settings` `.voices` |
| privacy | `.privacy` `.ghost` `.disappear` |
| group | `.tagall` `.hidetag` `.kick` `.promote` `.demote` `.mute` `.unmute` `.link` `.ginfo` `.antilink` `.welcome` `.admins` `.setname` `.setdesc` `.gpp` `.add` `.revoke` `.lock` `.unlock` `.antispam` `.badword` `.warn` `.warns` `.resetwarn` `.setrules` `.rules` `.setwelcome` |
| owner | `.ban` `.unban` `.banlist` `.broadcast` `.restart` `.unlink` `.repair` `.mode` `.prefix` `.botname` `.menuimage` `.setpp` `.setbio` `.block` `.unblock` `.join` `.leave` |
| host | `.hostinfo` `.removebot` `.hostbroadcast` `.addpaper` `.delpaper` `.paperlist` |

Reminders: `.remind 10m ...`, `1h30m`, `2d`, `18:30`, `6:30pm`, `7am` (uses `TIMEZONE`). Past papers: the host fills the library (`.addpaper al | physics | 2023 | sinhala | https://...pdf`, one per line). `.song` needs `yt-dlp` + `ffmpeg` (in the Docker image); text stickers need the Noto fonts (also in the image). Auto voice triggers are the file names in `assets/voices/`. `.send`/`.vv` only work for things that arrived while the bot was connected (the last ~200 are kept in memory). `.poya` is calculated from the moon - the official calendar decides the exact day.

## Troubleshooting
- **`.debug`** = health report (connection, reconnects, errors, last `.send`/`.vv` result, library version, server uptime/memory).
- **"Waiting for this message"** (the bot answers but the phone cannot read it): (0) send **`.repair`**; (1) send `.ping` once in "Message yourself"; (2) keep the Volume attached and only ONE copy running; (3) remove the bot's linked device in WhatsApp and link again from the website; (4) set `BAILEYS_VERSION=latest` and redeploy. `DEBUG_LOG=1` logs every incoming message type.
- **Songs "Sign in to confirm you're not a bot"**: YouTube blocks cloud servers; `.song <name>` falls back to SoundCloud. TikTok/Facebook/Instagram work.
- `ℹ️ N Signal decrypt notices` lines are the Signal library's noise collapsed to one line per minute.

## Add a command
`commands/hello.js` (a file may export one command or an array):
```js
module.exports = { name: "hello", category: "fun", desc: "Say hi", timeoutSec: 30,
  run: async ({ reply, cfg, bot }) => reply("Hi from " + bot.number) };
```
`run` gets: `bot, cfg, store, sock, msg, from, sender, text, args, isOwner, isGroup, reply, mentioned, quoted, targets, groupInfo, commands`. Keep per-bot data in `cfg` / `store` - never in global variables.

## Local run
`npm install && npm start` (Node 18+, git; install `yt-dlp` and `ffmpeg` for downloads) → http://localhost:3000
