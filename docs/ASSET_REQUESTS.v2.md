# ASSET_REQUESTS v2 — SPRITES

Дата: 08.12.2026. Заменяет прежний пакет запросов P0 для пяти Base. P1 (Runners и PWA) сохраняется без изменений.

## Правила импорта

Найти существующие оригиналы по точному названию карточки в [Fortnite.GG](https://fortnite.gg/sprites). Не генерировать и не перерисовывать духов. Прозрачный PNG в нативном размере; если каталог предоставляет WebP, сохранить исходник как доказательство происхождения и декодировать в PNG без апскейла. Проверить полный силуэт, alpha, читаемость 64 px; записать URL карточки и изображения, исходный формат, размеры, хеш и статус разрешения. При отсутствии оригинала или подтверждения прав — оставить соответствующий статус, не считать ассет принятым. Runtime WebP локальный.

## English reusable import task

Locate the existing original Fortnite Sprite using the exact catalog label and season in the table below. Preserve original pose, proportions, palette, facial features, and lighting. Do not generate, redraw, upscale, or include background/UI. Deliver native-resolution true-alpha PNG at the master path, with original source URL, original filename, format and permission status. If unavailable, report missing. Do not claim permission based on catalog availability.

## Приоритеты

P0a: вся ветка Water (7), затем Fire, Earth, Air, Zero Point (27 дополнительных форм суммарно), затем Burnt Peanut (1). P0b: остальные категории Runners. P2: остальные сезоны по мере реализации режимов. Seed — только тестовый токен, не часть каталога.

## Полный перечень карточек и путей
### c7s3 — 25 категорий, 117 форм
| Карточка | Master PNG (runtime: тот же путь .webp) |
|---|---|
| Water | `public/assets/spirits/c7s3/water/base.png` |
| Gold Water | `public/assets/spirits/c7s3/water/gold.png` |
| Quack Water | `public/assets/spirits/c7s3/water/quack.png` |
| Gummy Water | `public/assets/spirits/c7s3/water/gummy.png` |
| Galaxy Water | `public/assets/spirits/c7s3/water/galaxy.png` |
| Gem Water | `public/assets/spirits/c7s3/water/gem.png` |
| Holofoil Water | `public/assets/spirits/c7s3/water/holofoil.png` |
| Earth | `public/assets/spirits/c7s3/earth/base.png` |
| Gold Earth | `public/assets/spirits/c7s3/earth/gold.png` |
| Quack Earth | `public/assets/spirits/c7s3/earth/quack.png` |
| Gummy Earth | `public/assets/spirits/c7s3/earth/gummy.png` |
| Galaxy Earth | `public/assets/spirits/c7s3/earth/galaxy.png` |
| Cube Earth | `public/assets/spirits/c7s3/earth/cube.png` |
| Gem Earth | `public/assets/spirits/c7s3/earth/gem.png` |
| Fire | `public/assets/spirits/c7s3/fire/base.png` |
| Gold Fire | `public/assets/spirits/c7s3/fire/gold.png` |
| Quack Fire | `public/assets/spirits/c7s3/fire/quack.png` |
| Gummy Fire | `public/assets/spirits/c7s3/fire/gummy.png` |
| Galaxy Fire | `public/assets/spirits/c7s3/fire/galaxy.png` |
| Cube Fire | `public/assets/spirits/c7s3/fire/cube.png` |
| Holofoil Fire | `public/assets/spirits/c7s3/fire/holofoil.png` |
| Duck | `public/assets/spirits/c7s3/duck/base.png` |
| Gold Duck | `public/assets/spirits/c7s3/duck/gold.png` |
| Gummy Duck | `public/assets/spirits/c7s3/duck/gummy.png` |
| Galaxy Duck | `public/assets/spirits/c7s3/duck/galaxy.png` |
| Gem Duck | `public/assets/spirits/c7s3/duck/gem.png` |
| Demon | `public/assets/spirits/c7s3/demon/base.png` |
| Gold Demon | `public/assets/spirits/c7s3/demon/gold.png` |
| Gummy Demon | `public/assets/spirits/c7s3/demon/gummy.png` |
| Galaxy Demon | `public/assets/spirits/c7s3/demon/galaxy.png` |
| Gem Demon | `public/assets/spirits/c7s3/demon/gem.png` |
| Aura | `public/assets/spirits/c7s3/aura/base.png` |
| Gold Aura | `public/assets/spirits/c7s3/aura/gold.png` |
| Gummy Aura | `public/assets/spirits/c7s3/aura/gummy.png` |
| Galaxy Aura | `public/assets/spirits/c7s3/aura/galaxy.png` |
| Gem Aura | `public/assets/spirits/c7s3/aura/gem.png` |
| Lootin' Llama | `public/assets/spirits/c7s3/lootin-llama/base.png` |
| Gold Lootin' Llama | `public/assets/spirits/c7s3/lootin-llama/gold.png` |
| Gummy Lootin' Llama | `public/assets/spirits/c7s3/lootin-llama/gummy.png` |
| Galaxy Lootin' Llama | `public/assets/spirits/c7s3/lootin-llama/galaxy.png` |
| Gem Lootin' Llama | `public/assets/spirits/c7s3/lootin-llama/gem.png` |
| Ghost | `public/assets/spirits/c7s3/ghost/base.png` |
| Gold Ghost | `public/assets/spirits/c7s3/ghost/gold.png` |
| Gummy Ghost | `public/assets/spirits/c7s3/ghost/gummy.png` |
| Galaxy Ghost | `public/assets/spirits/c7s3/ghost/galaxy.png` |
| Holofoil Ghost | `public/assets/spirits/c7s3/ghost/holofoil.png` |
| King | `public/assets/spirits/c7s3/king/base.png` |
| Gold King | `public/assets/spirits/c7s3/king/gold.png` |
| Gummy King | `public/assets/spirits/c7s3/king/gummy.png` |
| Galaxy King | `public/assets/spirits/c7s3/king/galaxy.png` |
| Holofoil King | `public/assets/spirits/c7s3/king/holofoil.png` |
| Striker | `public/assets/spirits/c7s3/striker/base.png` |
| Gold Striker | `public/assets/spirits/c7s3/striker/gold.png` |
| Gummy Striker | `public/assets/spirits/c7s3/striker/gummy.png` |
| Galaxy Striker | `public/assets/spirits/c7s3/striker/galaxy.png` |
| Holofoil Striker | `public/assets/spirits/c7s3/striker/holofoil.png` |
| Air | `public/assets/spirits/c7s3/air/base.png` |
| Gold Air | `public/assets/spirits/c7s3/air/gold.png` |
| Gummy Air | `public/assets/spirits/c7s3/air/gummy.png` |
| Galaxy Air | `public/assets/spirits/c7s3/air/galaxy.png` |
| Holofoil Air | `public/assets/spirits/c7s3/air/holofoil.png` |
| Seven | `public/assets/spirits/c7s3/seven/base.png` |
| Gold Seven | `public/assets/spirits/c7s3/seven/gold.png` |
| Gummy Seven | `public/assets/spirits/c7s3/seven/gummy.png` |
| Galaxy Seven | `public/assets/spirits/c7s3/seven/galaxy.png` |
| Holofoil Seven | `public/assets/spirits/c7s3/seven/holofoil.png` |
| Peeky Peely | `public/assets/spirits/c7s3/peeky-peely/base.png` |
| Gold Peeky Peely | `public/assets/spirits/c7s3/peeky-peely/gold.png` |
| Gummy Peeky Peely | `public/assets/spirits/c7s3/peeky-peely/gummy.png` |
| Galaxy Peeky Peely | `public/assets/spirits/c7s3/peeky-peely/galaxy.png` |
| Holofoil Peeky Peely | `public/assets/spirits/c7s3/peeky-peely/holofoil.png` |
| Dream | `public/assets/spirits/c7s3/dream/base.png` |
| Gold Dream | `public/assets/spirits/c7s3/dream/gold.png` |
| Gummy Dream | `public/assets/spirits/c7s3/dream/gummy.png` |
| Galaxy Dream | `public/assets/spirits/c7s3/dream/galaxy.png` |
| Cube Dream | `public/assets/spirits/c7s3/dream/cube.png` |
| Punk | `public/assets/spirits/c7s3/punk/base.png` |
| Gold Punk | `public/assets/spirits/c7s3/punk/gold.png` |
| Gummy Punk | `public/assets/spirits/c7s3/punk/gummy.png` |
| Galaxy Punk | `public/assets/spirits/c7s3/punk/galaxy.png` |
| Cube Punk | `public/assets/spirits/c7s3/punk/cube.png` |
| Fishy | `public/assets/spirits/c7s3/fishy/base.png` |
| Gold Fishy | `public/assets/spirits/c7s3/fishy/gold.png` |
| Gummy Fishy | `public/assets/spirits/c7s3/fishy/gummy.png` |
| Galaxy Fishy | `public/assets/spirits/c7s3/fishy/galaxy.png` |
| Cube Fishy | `public/assets/spirits/c7s3/fishy/cube.png` |
| Boss | `public/assets/spirits/c7s3/boss/base.png` |
| Gold Boss | `public/assets/spirits/c7s3/boss/gold.png` |
| Gummy Boss | `public/assets/spirits/c7s3/boss/gummy.png` |
| Galaxy Boss | `public/assets/spirits/c7s3/boss/galaxy.png` |
| Cube Boss | `public/assets/spirits/c7s3/boss/cube.png` |
| Zero Point | `public/assets/spirits/c7s3/zero-point/base.png` |
| Gold Zero Point | `public/assets/spirits/c7s3/zero-point/gold.png` |
| Quack Zero Point | `public/assets/spirits/c7s3/zero-point/quack.png` |
| Gummy Zero Point | `public/assets/spirits/c7s3/zero-point/gummy.png` |
| Galaxy Zero Point | `public/assets/spirits/c7s3/zero-point/galaxy.png` |
| Cube Zero Point | `public/assets/spirits/c7s3/zero-point/cube.png` |
| Gem Zero Point | `public/assets/spirits/c7s3/zero-point/gem.png` |
| Holofoil Zero Point | `public/assets/spirits/c7s3/zero-point/holofoil.png` |
| Grim | `public/assets/spirits/c7s3/grim/base.png` |
| Gold Grim | `public/assets/spirits/c7s3/grim/gold.png` |
| Gummy Grim | `public/assets/spirits/c7s3/grim/gummy.png` |
| Galaxy Grim | `public/assets/spirits/c7s3/grim/galaxy.png` |
| Cube Grim | `public/assets/spirits/c7s3/grim/cube.png` |
| Gem Grim | `public/assets/spirits/c7s3/grim/gem.png` |
| Holofoil Grim | `public/assets/spirits/c7s3/grim/holofoil.png` |
| Batman | `public/assets/spirits/c7s3/batman/base.png` |
| Gold Batman | `public/assets/spirits/c7s3/batman/gold.png` |
| Gummy Batman | `public/assets/spirits/c7s3/batman/gummy.png` |
| Galaxy Batman | `public/assets/spirits/c7s3/batman/galaxy.png` |
| Cube Batman | `public/assets/spirits/c7s3/batman/cube.png` |
| Holofoil Batman | `public/assets/spirits/c7s3/batman/holofoil.png` |
| Burnt Peanut | `public/assets/spirits/c7s3/burnt-peanut/base.png` |
| Pollo | `public/assets/spirits/c7s3/pollo/base.png` |
| Vini Jr. | `public/assets/spirits/c7s3/vini-jr/base.png` |
| Ironmouse | `public/assets/spirits/c7s3/ironmouse/base.png` |
| John Wick | `public/assets/spirits/c7s3/john-wick/base.png` |

### c7s4 — 27 категорий, 162 форм
| Карточка | Master PNG (runtime: тот же путь .webp) |
|---|---|
| Sonic | `public/assets/spirits/c7s4/sonic/base.png` |
| Gold Sonic | `public/assets/spirits/c7s4/sonic/gold.png` |
| Cheat Master Sonic | `public/assets/spirits/c7s4/sonic/cheat-master.png` |
| Loot Hacker Sonic | `public/assets/spirits/c7s4/sonic/loot-hacker.png` |
| Bounty Hunter Sonic | `public/assets/spirits/c7s4/sonic/bounty-hunter.png` |
| Trick or Treat Sonic | `public/assets/spirits/c7s4/sonic/trick-or-treat.png` |
| Tails | `public/assets/spirits/c7s4/tails/base.png` |
| Gold Tails | `public/assets/spirits/c7s4/tails/gold.png` |
| Cheat Master Tails | `public/assets/spirits/c7s4/tails/cheat-master.png` |
| Loot Hacker Tails | `public/assets/spirits/c7s4/tails/loot-hacker.png` |
| Bounty Hunter Tails | `public/assets/spirits/c7s4/tails/bounty-hunter.png` |
| Trick or Treat Tails | `public/assets/spirits/c7s4/tails/trick-or-treat.png` |
| Shadow | `public/assets/spirits/c7s4/shadow/base.png` |
| Gold Shadow | `public/assets/spirits/c7s4/shadow/gold.png` |
| Cheat Master Shadow | `public/assets/spirits/c7s4/shadow/cheat-master.png` |
| Loot Hacker Shadow | `public/assets/spirits/c7s4/shadow/loot-hacker.png` |
| Bounty Hunter Shadow | `public/assets/spirits/c7s4/shadow/bounty-hunter.png` |
| Trick or Treat Shadow | `public/assets/spirits/c7s4/shadow/trick-or-treat.png` |
| 8-Bit | `public/assets/spirits/c7s4/8-bit/base.png` |
| Gold 8-Bit | `public/assets/spirits/c7s4/8-bit/gold.png` |
| Cheat Master 8-Bit | `public/assets/spirits/c7s4/8-bit/cheat-master.png` |
| Loot Hacker 8-Bit | `public/assets/spirits/c7s4/8-bit/loot-hacker.png` |
| Bounty Hunter 8-Bit | `public/assets/spirits/c7s4/8-bit/bounty-hunter.png` |
| Trick or Treat 8-Bit | `public/assets/spirits/c7s4/8-bit/trick-or-treat.png` |
| Jackrabbit | `public/assets/spirits/c7s4/jackrabbit/base.png` |
| Gold Jackrabbit | `public/assets/spirits/c7s4/jackrabbit/gold.png` |
| Cheat Master Jackrabbit | `public/assets/spirits/c7s4/jackrabbit/cheat-master.png` |
| Loot Hacker Jackrabbit | `public/assets/spirits/c7s4/jackrabbit/loot-hacker.png` |
| Bounty Hunter Jackrabbit | `public/assets/spirits/c7s4/jackrabbit/bounty-hunter.png` |
| Trick or Treat Jackrabbit | `public/assets/spirits/c7s4/jackrabbit/trick-or-treat.png` |
| Crown | `public/assets/spirits/c7s4/crown/base.png` |
| Gold Crown | `public/assets/spirits/c7s4/crown/gold.png` |
| Cheat Master Crown | `public/assets/spirits/c7s4/crown/cheat-master.png` |
| Loot Hacker Crown | `public/assets/spirits/c7s4/crown/loot-hacker.png` |
| Bounty Hunter Crown | `public/assets/spirits/c7s4/crown/bounty-hunter.png` |
| Trick or Treat Crown | `public/assets/spirits/c7s4/crown/trick-or-treat.png` |
| Killswitch | `public/assets/spirits/c7s4/killswitch/base.png` |
| Gold Killswitch | `public/assets/spirits/c7s4/killswitch/gold.png` |
| Cheat Master Killswitch | `public/assets/spirits/c7s4/killswitch/cheat-master.png` |
| Loot Hacker Killswitch | `public/assets/spirits/c7s4/killswitch/loot-hacker.png` |
| Bounty Hunter Killswitch | `public/assets/spirits/c7s4/killswitch/bounty-hunter.png` |
| Trick or Treat Killswitch | `public/assets/spirits/c7s4/killswitch/trick-or-treat.png` |
| Storm Scout | `public/assets/spirits/c7s4/storm-scout/base.png` |
| Gold Storm Scout | `public/assets/spirits/c7s4/storm-scout/gold.png` |
| Cheat Master Storm Scout | `public/assets/spirits/c7s4/storm-scout/cheat-master.png` |
| Loot Hacker Storm Scout | `public/assets/spirits/c7s4/storm-scout/loot-hacker.png` |
| Bounty Hunter Storm Scout | `public/assets/spirits/c7s4/storm-scout/bounty-hunter.png` |
| Trick or Treat Storm Scout | `public/assets/spirits/c7s4/storm-scout/trick-or-treat.png` |
| Overshield | `public/assets/spirits/c7s4/overshield/base.png` |
| Gold Overshield | `public/assets/spirits/c7s4/overshield/gold.png` |
| Cheat Master Overshield | `public/assets/spirits/c7s4/overshield/cheat-master.png` |
| Loot Hacker Overshield | `public/assets/spirits/c7s4/overshield/loot-hacker.png` |
| Bounty Hunter Overshield | `public/assets/spirits/c7s4/overshield/bounty-hunter.png` |
| Trick or Treat Overshield | `public/assets/spirits/c7s4/overshield/trick-or-treat.png` |
| X-Ray | `public/assets/spirits/c7s4/x-ray/base.png` |
| Gold X-Ray | `public/assets/spirits/c7s4/x-ray/gold.png` |
| Cheatmaster X-Ray | `public/assets/spirits/c7s4/x-ray/cheat-master.png` |
| Loot Hacker X-Ray | `public/assets/spirits/c7s4/x-ray/loot-hacker.png` |
| Bounty Hunter X-Ray | `public/assets/spirits/c7s4/x-ray/bounty-hunter.png` |
| Trick or Treat X-Ray | `public/assets/spirits/c7s4/x-ray/trick-or-treat.png` |
| Onigiri | `public/assets/spirits/c7s4/onigiri/base.png` |
| Gold Onigiri | `public/assets/spirits/c7s4/onigiri/gold.png` |
| Cheatmaster Onigiri | `public/assets/spirits/c7s4/onigiri/cheat-master.png` |
| Loot Hacker Onigiri | `public/assets/spirits/c7s4/onigiri/loot-hacker.png` |
| Bounty Hunter Onigiri | `public/assets/spirits/c7s4/onigiri/bounty-hunter.png` |
| Trick or Treat Onigiri | `public/assets/spirits/c7s4/onigiri/trick-or-treat.png` |
| Blinky | `public/assets/spirits/c7s4/blinky/base.png` |
| Gold Blinky | `public/assets/spirits/c7s4/blinky/gold.png` |
| Cheat Master Blinky | `public/assets/spirits/c7s4/blinky/cheat-master.png` |
| Loot Hacker Blinky | `public/assets/spirits/c7s4/blinky/loot-hacker.png` |
| Bounty Hunter Blinky | `public/assets/spirits/c7s4/blinky/bounty-hunter.png` |
| Trick or Treat Blinky | `public/assets/spirits/c7s4/blinky/trick-or-treat.png` |
| Birthday | `public/assets/spirits/c7s4/birthday/base.png` |
| Gold Birthday | `public/assets/spirits/c7s4/birthday/gold.png` |
| Cheat Master Birthday | `public/assets/spirits/c7s4/birthday/cheat-master.png` |
| Loot Hacker Birthday | `public/assets/spirits/c7s4/birthday/loot-hacker.png` |
| Bounty Hunter Birthday | `public/assets/spirits/c7s4/birthday/bounty-hunter.png` |
| Trick or Treat Birthday | `public/assets/spirits/c7s4/birthday/trick-or-treat.png` |
| Morgana | `public/assets/spirits/c7s4/morgana/base.png` |
| Gold Morgana | `public/assets/spirits/c7s4/morgana/gold.png` |
| Cheat Master Morgana | `public/assets/spirits/c7s4/morgana/cheat-master.png` |
| Loot Hacker Morgana | `public/assets/spirits/c7s4/morgana/loot-hacker.png` |
| Bounty Hunter Morgana | `public/assets/spirits/c7s4/morgana/bounty-hunter.png` |
| Trick or Treat Morgana | `public/assets/spirits/c7s4/morgana/trick-or-treat.png` |
| Crash Bandicoot | `public/assets/spirits/c7s4/crash-bandicoot/base.png` |
| Gold Crash Bandicoot | `public/assets/spirits/c7s4/crash-bandicoot/gold.png` |
| Cheat Master Crash Bandicoot | `public/assets/spirits/c7s4/crash-bandicoot/cheat-master.png` |
| Loot Hacker Crash Bandicoot | `public/assets/spirits/c7s4/crash-bandicoot/loot-hacker.png` |
| Bounty Hunter Crash Bandicoot | `public/assets/spirits/c7s4/crash-bandicoot/bounty-hunter.png` |
| Trick or Treat Crash Bandicoot | `public/assets/spirits/c7s4/crash-bandicoot/trick-or-treat.png` |
| Pond | `public/assets/spirits/c7s4/pond/base.png` |
| Gold Pond | `public/assets/spirits/c7s4/pond/gold.png` |
| Cheat Master Pond | `public/assets/spirits/c7s4/pond/cheat-master.png` |
| Loot Hacker Pond | `public/assets/spirits/c7s4/pond/loot-hacker.png` |
| Bounty Hunter Pond | `public/assets/spirits/c7s4/pond/bounty-hunter.png` |
| Trick or Treat Pond | `public/assets/spirits/c7s4/pond/trick-or-treat.png` |
| Dumpster Dive | `public/assets/spirits/c7s4/dumpster-dive/base.png` |
| Gold Dumpster Dive | `public/assets/spirits/c7s4/dumpster-dive/gold.png` |
| Cheat Master Dumpster Dive | `public/assets/spirits/c7s4/dumpster-dive/cheat-master.png` |
| Loot Hacker Dumpster Dive | `public/assets/spirits/c7s4/dumpster-dive/loot-hacker.png` |
| Bounty Hunter Dumpster Dive | `public/assets/spirits/c7s4/dumpster-dive/bounty-hunter.png` |
| Trick or Treat Dumpster Dive | `public/assets/spirits/c7s4/dumpster-dive/trick-or-treat.png` |
| The Deer | `public/assets/spirits/c7s4/the-deer/base.png` |
| Gold The Deer | `public/assets/spirits/c7s4/the-deer/gold.png` |
| Cheatmaster The Deer | `public/assets/spirits/c7s4/the-deer/cheat-master.png` |
| Loot Hacker The Deer | `public/assets/spirits/c7s4/the-deer/loot-hacker.png` |
| Bounty Hunter The Deer | `public/assets/spirits/c7s4/the-deer/bounty-hunter.png` |
| Trick or Treat The Deer | `public/assets/spirits/c7s4/the-deer/trick-or-treat.png` |
| Vampire | `public/assets/spirits/c7s4/vampire/base.png` |
| Gold Vampire | `public/assets/spirits/c7s4/vampire/gold.png` |
| Cheatmaster Vampire | `public/assets/spirits/c7s4/vampire/cheat-master.png` |
| Loot Hacker Vampire | `public/assets/spirits/c7s4/vampire/loot-hacker.png` |
| Bounty Hunter Vampire | `public/assets/spirits/c7s4/vampire/bounty-hunter.png` |
| Trick or Treat Vampire | `public/assets/spirits/c7s4/vampire/trick-or-treat.png` |
| Honey | `public/assets/spirits/c7s4/honey/base.png` |
| Gold Honey | `public/assets/spirits/c7s4/honey/gold.png` |
| Cheatmaster Honey | `public/assets/spirits/c7s4/honey/cheat-master.png` |
| Loot Hacker Honey | `public/assets/spirits/c7s4/honey/loot-hacker.png` |
| Bounty Hunter Honey | `public/assets/spirits/c7s4/honey/bounty-hunter.png` |
| Trick or Treat Honey | `public/assets/spirits/c7s4/honey/trick-or-treat.png` |
| One Wish Willow | `public/assets/spirits/c7s4/one-wish-willow/base.png` |
| Gold One Wish Willow | `public/assets/spirits/c7s4/one-wish-willow/gold.png` |
| Cheatmaster One Wish Willow | `public/assets/spirits/c7s4/one-wish-willow/cheat-master.png` |
| Loot Hacker One Wish Willow | `public/assets/spirits/c7s4/one-wish-willow/loot-hacker.png` |
| Bounty Hunter One Wish Willow | `public/assets/spirits/c7s4/one-wish-willow/bounty-hunter.png` |
| Trick or Treat One Wish Willow | `public/assets/spirits/c7s4/one-wish-willow/trick-or-treat.png` |
| Klombo | `public/assets/spirits/c7s4/klombo/base.png` |
| Gold Klombo | `public/assets/spirits/c7s4/klombo/gold.png` |
| Cheat Master Klombo | `public/assets/spirits/c7s4/klombo/cheat-master.png` |
| Quack Klombo | `public/assets/spirits/c7s4/klombo/quack.png` |
| Loot Hacker Klombo | `public/assets/spirits/c7s4/klombo/loot-hacker.png` |
| Bounty Hunter Klombo | `public/assets/spirits/c7s4/klombo/bounty-hunter.png` |
| Trick or Treat Klombo | `public/assets/spirits/c7s4/klombo/trick-or-treat.png` |
| Jonesy | `public/assets/spirits/c7s4/jonesy/base.png` |
| Gold Jonesy | `public/assets/spirits/c7s4/jonesy/gold.png` |
| Cheat Master Jonesy | `public/assets/spirits/c7s4/jonesy/cheat-master.png` |
| Quack Jonesy | `public/assets/spirits/c7s4/jonesy/quack.png` |
| Loot Hacker Jonesy | `public/assets/spirits/c7s4/jonesy/loot-hacker.png` |
| Bounty Hunter Jonesy | `public/assets/spirits/c7s4/jonesy/bounty-hunter.png` |
| Trick or Treat Jonesy | `public/assets/spirits/c7s4/jonesy/trick-or-treat.png` |
| Adventure | `public/assets/spirits/c7s4/adventure/base.png` |
| Gold Adventure | `public/assets/spirits/c7s4/adventure/gold.png` |
| Cheat Master Adventure | `public/assets/spirits/c7s4/adventure/cheat-master.png` |
| Quack Adventure | `public/assets/spirits/c7s4/adventure/quack.png` |
| Loot Hacker Adventure | `public/assets/spirits/c7s4/adventure/loot-hacker.png` |
| Bounty Hunter Adventure | `public/assets/spirits/c7s4/adventure/bounty-hunter.png` |
| Trick or Treat Adventure | `public/assets/spirits/c7s4/adventure/trick-or-treat.png` |
| Bush | `public/assets/spirits/c7s4/bush/base.png` |
| Gold Bush | `public/assets/spirits/c7s4/bush/gold.png` |
| Cheat Master Bush | `public/assets/spirits/c7s4/bush/cheat-master.png` |
| Quack Bush | `public/assets/spirits/c7s4/bush/quack.png` |
| Loot Hacker Bush | `public/assets/spirits/c7s4/bush/loot-hacker.png` |
| Bounty Hunter Bush | `public/assets/spirits/c7s4/bush/bounty-hunter.png` |
| Trick or Treat Bush | `public/assets/spirits/c7s4/bush/trick-or-treat.png` |
| Spooky Dash | `public/assets/spirits/c7s4/spooky-dash/base.png` |
| Gold Spooky Dash | `public/assets/spirits/c7s4/spooky-dash/gold.png` |
| Cheat Master Spooky Dash | `public/assets/spirits/c7s4/spooky-dash/cheat-master.png` |
| Quack Spooky Dash | `public/assets/spirits/c7s4/spooky-dash/quack.png` |
| Loot Hacker Spooky Dash | `public/assets/spirits/c7s4/spooky-dash/loot-hacker.png` |
| Bounty Hunter Spooky Dash | `public/assets/spirits/c7s4/spooky-dash/bounty-hunter.png` |
| Trick or Treat Spooky Dash | `public/assets/spirits/c7s4/spooky-dash/trick-or-treat.png` |
| Mega Man | `public/assets/spirits/c7s4/mega-man/base.png` |

### c7ms — 17 категорий, 59 форм
| Карточка | Master PNG (runtime: тот же путь .webp) |
|---|---|
| Halfpeel'd | `public/assets/spirits/c7ms/halfpeeld/base.png` |
| Gold Halfpeel'd | `public/assets/spirits/c7ms/halfpeeld/gold.png` |
| Fortune Halfpeel'd | `public/assets/spirits/c7ms/halfpeeld/fortune.png` |
| Cursed Halfpeel'd | `public/assets/spirits/c7ms/halfpeeld/cursed.png` |
| Re-Pete | `public/assets/spirits/c7ms/re-pete/base.png` |
| Gold Re-Pete | `public/assets/spirits/c7ms/re-pete/gold.png` |
| Fortune Re-Pete | `public/assets/spirits/c7ms/re-pete/fortune.png` |
| Cursed Re-Pete | `public/assets/spirits/c7ms/re-pete/cursed.png` |
| Barry O'Fish | `public/assets/spirits/c7ms/barry-ofish/base.png` |
| Gold Barry O'Fish | `public/assets/spirits/c7ms/barry-ofish/gold.png` |
| Fortune Barry O'Fish | `public/assets/spirits/c7ms/barry-ofish/fortune.png` |
| Cursed Barry O'Fish | `public/assets/spirits/c7ms/barry-ofish/cursed.png` |
| Wayfinder | `public/assets/spirits/c7ms/wayfinder/base.png` |
| Gold Wayfinder | `public/assets/spirits/c7ms/wayfinder/gold.png` |
| Fortune Wayfinder | `public/assets/spirits/c7ms/wayfinder/fortune.png` |
| Cursed Wayfinder | `public/assets/spirits/c7ms/wayfinder/cursed.png` |
| Chester | `public/assets/spirits/c7ms/chester/base.png` |
| Gold Chester | `public/assets/spirits/c7ms/chester/gold.png` |
| Fortune Chester | `public/assets/spirits/c7ms/chester/fortune.png` |
| Cursed Chester | `public/assets/spirits/c7ms/chester/cursed.png` |
| Kelper | `public/assets/spirits/c7ms/kelper/base.png` |
| Gold Kelper | `public/assets/spirits/c7ms/kelper/gold.png` |
| Fortune Kelper | `public/assets/spirits/c7ms/kelper/fortune.png` |
| Cursed Kelper | `public/assets/spirits/c7ms/kelper/cursed.png` |
| Exmarks | `public/assets/spirits/c7ms/exmarks/base.png` |
| Gold Exmarks | `public/assets/spirits/c7ms/exmarks/gold.png` |
| Fortune Exmarks | `public/assets/spirits/c7ms/exmarks/fortune.png` |
| Cursed Exmarks | `public/assets/spirits/c7ms/exmarks/cursed.png` |
| Lil' Squibbly | `public/assets/spirits/c7ms/lil-squibbly/base.png` |
| Gold Lil' Squibbly | `public/assets/spirits/c7ms/lil-squibbly/gold.png` |
| Fortune Lil' Squibbly | `public/assets/spirits/c7ms/lil-squibbly/fortune.png` |
| Cursed Lil' Squibbly | `public/assets/spirits/c7ms/lil-squibbly/cursed.png` |
| Lil' Flacko | `public/assets/spirits/c7ms/lil-flacko/base.png` |
| Gold Lil' Flacko | `public/assets/spirits/c7ms/lil-flacko/gold.png` |
| Fortune Lil' Flacko | `public/assets/spirits/c7ms/lil-flacko/fortune.png` |
| Cursed Lil' Flacko | `public/assets/spirits/c7ms/lil-flacko/cursed.png` |
| Lil' Uzi Vert Jr. | `public/assets/spirits/c7ms/lil-uzi-vert-jr/base.png` |
| Gold Lil' Uzi Vert Jr. | `public/assets/spirits/c7ms/lil-uzi-vert-jr/gold.png` |
| Fortune Lil' Uzi Vert Jr. | `public/assets/spirits/c7ms/lil-uzi-vert-jr/fortune.png` |
| Cursed Lil' Uzi Vert Jr. | `public/assets/spirits/c7ms/lil-uzi-vert-jr/cursed.png` |
| Plundarrgh | `public/assets/spirits/c7ms/plundarrgh/base.png` |
| Gold Plundarrgh | `public/assets/spirits/c7ms/plundarrgh/gold.png` |
| Fortune Plundarrgh | `public/assets/spirits/c7ms/plundarrgh/fortune.png` |
| Cursed Plundarrgh | `public/assets/spirits/c7ms/plundarrgh/cursed.png` |
| Squiplash | `public/assets/spirits/c7ms/squiplash/base.png` |
| Gold Squiplash | `public/assets/spirits/c7ms/squiplash/gold.png` |
| Fortune Squiplash | `public/assets/spirits/c7ms/squiplash/fortune.png` |
| Cursed Squiplash | `public/assets/spirits/c7ms/squiplash/cursed.png` |
| Sir Oscar the Second | `public/assets/spirits/c7ms/sir-oscar-the-second/base.png` |
| Gold Sir Oscar the Second | `public/assets/spirits/c7ms/sir-oscar-the-second/gold.png` |
| Fortune Sir Oscar the Second | `public/assets/spirits/c7ms/sir-oscar-the-second/fortune.png` |
| Cursed Sir Oscar the Second | `public/assets/spirits/c7ms/sir-oscar-the-second/cursed.png` |
| Mini Miku | `public/assets/spirits/c7ms/mini-miku/base.png` |
| Gold Mini Miku | `public/assets/spirits/c7ms/mini-miku/gold.png` |
| Fortune Mini Miku | `public/assets/spirits/c7ms/mini-miku/fortune.png` |
| Cursed Mini Miku | `public/assets/spirits/c7ms/mini-miku/cursed.png` |
| Transponder Snail | `public/assets/spirits/c7ms/transponder-snail/base.png` |
| Sweet Dreams | `public/assets/spirits/c7ms/sweet-dreams/base.png` |
| Zee | `public/assets/spirits/c7ms/zee/base.png` |

### c8s1 — 10 категорий, 21 форм
| Карточка | Master PNG (runtime: тот же путь .webp) |
|---|---|
| Nox | `public/assets/spirits/c8s1/nox/base.png` |
| Nox (Out of Time) | `public/assets/spirits/c8s1/nox/out-of-time.png` |
| Infinite Nox | `public/assets/spirits/c8s1/nox/infinite.png` |
| Specks | `public/assets/spirits/c8s1/specks/base.png` |
| Infinite Specks | `public/assets/spirits/c8s1/specks/infinite.png` |
| Stitchup | `public/assets/spirits/c8s1/stitchup/base.png` |
| Infinite Stitchup | `public/assets/spirits/c8s1/stitchup/infinite.png` |
| Fixem | `public/assets/spirits/c8s1/fixem/base.png` |
| Infinite Fixem | `public/assets/spirits/c8s1/fixem/infinite.png` |
| Burdie | `public/assets/spirits/c8s1/burdie/base.png` |
| Infinite Burdee | `public/assets/spirits/c8s1/burdie/infinite.png` |
| Maddival | `public/assets/spirits/c8s1/maddival/base.png` |
| Infinite Maddival | `public/assets/spirits/c8s1/maddival/infinite.png` |
| Durrry | `public/assets/spirits/c8s1/durrry/base.png` |
| Infinite Durrry | `public/assets/spirits/c8s1/durrry/infinite.png` |
| Cammo | `public/assets/spirits/c8s1/cammo/base.png` |
| Infinite Cammo | `public/assets/spirits/c8s1/cammo/infinite.png` |
| Dirk | `public/assets/spirits/c8s1/dirk/base.png` |
| Infinite Dirk | `public/assets/spirits/c8s1/dirk/infinite.png` |
| Fin | `public/assets/spirits/c8s1/fin/base.png` |
| Infinite Fin | `public/assets/spirits/c8s1/fin/infinite.png` |

## P1 — ранее подготовленные ассеты
Сохранить `public/assets/backgrounds/runners.png` (1080×1920, opaque) и `runners.webp`; `public/icons/sprites-master.png` (1024), `sprites-192.png`, `sprites-512.png`, `sprites-maskable-512.png`, `apple-touch-icon.png` (180). Не перегенерировать.
## Эффекты
Water — брызги; Fire — искры; Earth — листья; Air — вихрь; Zero Point — кольцо; Burnt Peanut — вспышка, круг взрыва, затухание. Первую версию рисовать кодом, не запрашивать дополнительные спрайт-листы до теста.