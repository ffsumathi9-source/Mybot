# 𝑫𝑰𝑵𝑬𝑻𝑯_𝑴𝑫_𝑴𝒊𝒏𝒊_𝑩𝒐𝒕 - ඔයාගේම බොට් එක ගන්න ගයිඩ් එක

ඔයාට කරන්න තියෙන්නේ pair code එකක් ගහන එක විතරයි. Deploy කරන්න, session ID ගන්න ඕන නැහැ.

1. යාලුවා දුන්න ලින්ක් එක open කරන්න.
2. ඔයාගේ WhatsApp අංකය රටේ කේතයත් එක්ක ගහන්න (උදා: `94771234567`, නැත්නම් `0771234567`).
3. පහළ තියෙන දැනුම් දීමේ කොටුව ටික් කරලා **Get pair code** එබුවම අකුරු 8ක code එකක් පෙන්නනවා.
4. ෆෝන් එකේ **WhatsApp → Settings → Linked devices → Link a device → “Link with phone number instead”** ගිහින් ඒ code එක ගහන්න.
5. ටිකකින් "Your bot is live 🎉" කියලා පෙන්නනවා. WhatsApp එකේ ඔයාටම message කරන chat එකට (**Message yourself**) ගිහින් `.menu` යවන්න.

## දැනගන්න ඕන දේවල්
- දැනට බොට් එක ඔයාට විතරයි වැඩ කරන්නේ (private). අනිත් අයටත් දෙන්න `.mode public` යවන්න.
- ඔයාගේ WhatsApp session එක මේ server එකේ save වෙනවා. හැමදාම හොඳින් දන්න කෙනෙක් host කරන server එකකට විතරක් link කරන්න.
- බොට් එක අයින් කරන්න: `.unlink confirm` යවන්න (ඔයාගේ දත්ත server එකෙන් මැකෙනවා). නැත්නම් WhatsApp → Linked devices එකෙන් device එක අයින් කරන්නත් පුළුවන්.
- Pair code එක කාටවත් දෙන්න එපා.
- බොට් පාවිච්චි කරන WhatsApp accounts සමහරවිට WhatsApp එකෙන් සීමා කරන්න පුළුවන්. ඒක ඔයාගේම වගකීම.

## ප්‍රධාන commands
`.menu` · `.alive` · `.song <නම>` · `.tiktok <link>` · `.sticker` (පින්තූරයකට reply) · `.ai <ප්‍රශ්නය>` · group එකේ: `.tagall` `.kick` `.antilink on` `.welcome on`

## Auto features (default: OFF - ඔයාටම on කරගන්න)
`.settings` යවලා හැම auto feature එකකම ON/OFF තත්ත්වය බලන්න.
- `.autoreact on` - එන මැසේජ් වලට random emoji react කරනවා
- `.faketyping on` / `.fakerecording on` - chat එකේ "typing…" / "recording…" පෙන්නනවා (එකවර එකක් විතරයි)
- `.autovoice on` - කවුරුහරි `hi`, `gm`, `gn`, `love` වගේ වචනයක් විතරක් එව්වම voice note එකකින් පිළිතුරු දෙනවා (`.voices` වලින් වචන ලැයිස්තුව)
- `.statusreact on` - යාලුවන්ගේ status වලට react කරනවා
- `.autostatus on` - status විතරක් seen කරනවා

`.settings` වලින් එක තැනකම මේවා ඔක්කොම බලන්න පුළුවන්.

## තව commands
- **`.send`** - කාගේ හරි status එකකට reply කරලා `.send` යවන්න → ඒ status එක ඔයාගේම chat එකට (Message yourself) එනවා. `.send` මැසේජ් එක එයාගේ chat එකෙන් ඉබේම මැකෙනවා.
- **`.vv`** - view-once පින්තූරයකට/වීඩියෝවකට/voice එකකට reply කරලා `.vv` යවන්න → සාමාන්‍ය copy එකක් ඔයාගේ chat එකට එනවා. (බොට් online ඉන්න වෙලාවේ ආපු ඒවා විතරයි.)
- **`.paper al physics 2023`** - විභාග පේපර්. කිහිපයක් ගැළපුණොත් ලැයිස්තුවක් පෙන්නලා `.paper 2` වගේ අංකයෙන් තෝරන්න පුළුවන්. (Host විසින් පේපර් එකතු කරලා තියෙන්න ඕන.)

## v3 අලුත් commands
- `.calc (5+3)*2` - ගණක යන්ත්‍රය · `.weather Colombo` - කාලගුණය · `.qr <text>` - QR code එකක් · `.tr sinhala good morning` - පරිවර්තනය
- `.remind 30m බෙහෙත් බොන්න` / `.remind 18:30 gym` - මතක් කිරීම (සේව් වෙනවා, restart වුණත් නැති වෙන්නේ නැහැ) · `.reminders` · `.delremind 1`
- `.note කිරි ගන්න` · `.notes` · `.delnote 1` - සටහන්
- `.afk නිදාගන්නවා` - ඔයා නැති වෙලාවේ ඔයාට මැසේජ් කරන අයට (හෝ @mention කරන අයට) එක පාරක් ස්වයංක්‍රීයව පිළිතුරු දෙනවා · `.afk off`
- `.dice` `.flip` `.choose තේ | කෝපි` `.8ball` - සෙල්ලම්
- Group (admin): `.warn @කෙනා` (3 වතාවක් වුණාම remove), `.warns`, `.resetwarn`, `.setrules`, `.rules`, `.setwelcome Hi {name}, {group} එකට සාදරයෙන් පිළිගන්නවා!`
- `.debug` - ඔයාගේ බොට්ගේ සෞඛ්‍ය වාර්තාව

## වැදගත් (v3)
- ඔයාගේ බොට් එක link කරලා **"Message yourself" එකේ `.ping` එක පාරක් යවන්න**. බොට් එක ඒ chat එකේ ලිපිනය ඉගෙනගන්නවා.
- මිනිත්තු 5කට වඩා පරණ මැසේජ් බොට් එක නොසලකා හරිනවා (නැවත පටන් ගත්තාම පරණ commands ධාවනය වෙන්නේ නැහැ).
- එක කෙනෙකුට විනාඩියකට commands 15ක සීමාවක් තියෙනවා (ඔයාට සීමාවක් නැහැ).

## v6 අලුත් දේවල්
- **ලංකාවට විශේෂ:** `.poya` (ඊළඟ පෝය දින), `.rate 100 usd` (රුපියල් වලින්), `.time dubai`, `.sos` (හදිසි අංක), `.news`, `.quiz` (ලංකාව ගැන ප්‍රශ්නාවලිය), `.convert 20 perch m2` (පර්චස්/රූඩ්/අක්කර), `.wiki si ශ්‍රී ලංකාව`
- **ක්‍රීඩා:** `.daily` (නොමිලේ කොයින්), `.balance`, `.top`, `.slots 50`, `.bet 20 heads`, `.rps rock`, `.give @කෙනා 50` (කොයින් සෙල්ලමට විතරයි, වටිනාකමක් නැහැ)
- **තවත් tools:** `.poll`, `.todo`, `.age 2005-03-14`, `.bmi`, `.password`, `.summary` (දිග මැසේජ් එකකට reply), `.take` (sticker නම මාරු), `.getpp`, `.menu group` (එක category එකක් විතරක්)
- **Group:** `.antispam on`, `.badword add <වචනය>` + `.badword on`, `.admins`, `.setname`, `.add`, `.revoke`, `.lock`
- **ඔයාගේ බොට්:** `.botname`, `.menuimage <link>`, `.setpp`, `.anticall on`, `.alwaysonline on`, `.autoread on`
- **status එකක් save කරන්න:** status එකට reply කරලා `.send` (දැන් වීඩියෝ වලටත් වඩා හොඳයි)
- ටයිප් කරද්දි keyboard එක තිතට පස්සේ space එකක් දැම්මත් (`. menu`) වැඩ කරනවා.

## "Waiting for this message" ආවොත්
1. "Message yourself" එකේ `.ping` එක පාරක් යවන්න.
2. WhatsApp → Linked devices එකෙන් බොට් device එක අයින් කරලා, website එකෙන් ආයෙ link කරන්න.
3. ඒත් නොවැඩ නම් host (යාලුවා) ට කියන්න `.debug` එකේ screenshot එකයි, Railway variable එකක් `BAILEYS_VERSION=latest` දාලා redeploy කරන්නත්.

## v8 අලුත් දේවල්
- **සින්දු:** `.song <නම>` දැන් cover පින්තූරය, නම, ගායකයා, කාලය එක්ක "music card" එකක් එවලා, ඊට පස්සේ සින්දුව එවනවා.
- **ලස්සන menu:** `.menu` → පින්තූරය + අංක සහිත category ලැයිස්තුවක්. `.menu 5` හෝ `.menu games` → ඒ category එක විතරක්. `.menu all` → ඔක්කොම.
- **"Waiting for this message" හදන්න:** `.repair` යවන්න (ඔයා logout වෙන්නේ නැහැ, chat encryption විතරක් නැවත හැදෙනවා). පස්සේ `.ping`.
- **Privacy (රහසිගත tricks):** `.ghost on` (last seen, online, blue ticks හංගනවා) / `.ghost off`; `.privacy` (හැම privacy setting එකක්ම බලන්න/මාරු කරන්න); `.disappear 24h` (මේ chat එකේ මැසේජ් ඉබේ මැකෙනවා).
- **උදව්කරුවන්:** `.schedule 00:00 උපන්දින සුභ පැතුම්!` (පස්සේ යවන්න), `.autoreply add price | රු. 500` + `.autoreply on` (වචනයකට ඉබේ පිළිතුරු), `.countdown add A/L Exam 2026-12-05` (දවස් ගණන), `.ttp ආයුබෝවන්` (අකුරු sticker), `.fancy Dineth` (ලස්සන අකුරු), `.quote`, `.fact`.

## v8.1 - status / view-once save කරන අලුත් ක්‍රමය
- දැන් වෙන කෙනෙකුගේ chat එකේ `.send` / `.vv` ටයිප් කරන්න ඕන නැහැ (ඒකෙන් බොට් එක කැඩෙන්න ඉඩ තිබුණා).
- ඔයාගේම "Message yourself" එකේ **`.statuses`** යවන්න → බොට් දැකපු status ලැයිස්තුව එනවා. ඊට පස්සේ **`.send 2`** (අංකය) යවන්න.
- view-once එකකට: **`.vv`** → ලැයිස්තුව, **`.vv 1`** → save වෙනවා.
- (කලින් වගේ status එකකට reply කරලා `.send` කරන්නත් පුළුවන්, ඒත් එතකොට ඒ chat එකේ මැසේජ් එක මැකෙන්නේ නැහැ.)
- බොට් online ඉන්න වෙලාවේ ආපු ඒවා විතරයි ලැයිස්තුවේ පේන්නේ.
