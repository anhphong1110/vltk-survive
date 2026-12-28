# Credits

## Hình

Toàn bộ hình trong game là bản gốc của dự án, không dùng bộ hình nào của bên thứ ba.

- Hình minh họa do AI (Astra) vẽ riêng cho dự án, ở `public/assets/art`: Trương Cổ theo tám hướng, quái và trùm, cảnh ngày, đêm mưa, phố cổ, tuyết sơn, tia sét, hiệu ứng và biểu tượng chiêu, trang bị, bảo vật. Nếu không nạp được biểu tượng, game dùng hình vẽ bằng mã trong `src/art/icons`.
- Phần còn lại được tạo bằng mã ở `src/art`: giao diện, mưa và tuyết, sét nhỏ, sóng trống, bùa, vòng buff và các mảnh hiệu ứng điểm ảnh trong `src/art/effects/glyphs`.

Đã xem xét hai bộ cảnh CC0 nhưng không dùng vì không hợp góc nhìn và phong cách:

- [Bamboo Forest Basic Tiles](https://momongaa.itch.io/bamboo-forest-basic-tiles) của MOMONGA, CC0 1.0: hình nhìn ngang.
- [[LPC] bamboo, cave rocks, misc. objects](https://opengameart.org/content/lpc-bamboo-cave-rocks-misc-objects) của tapatilorenzo, CC0: chủ yếu là vật trong hang, tre quá ít.
- Hiệu ứng chiêu Huyền Lôi trong `public/assets/art/con-lon` vẽ lại bằng mã ở `tools/con-lon-art`, mô phỏng dáng chiêu phái Côn Lôn của Võ Lâm Truyền Kỳ. Game không kèm hình gốc nào. Chữ và nét bùa dùng phông Droid Sans Fallback (Apache 2.0).

## Nhạc

Nhạc nền là giai điệu mới, được soạn và tổng hợp bằng mã trong `src/audio`: màn hình chính, vùng 1–3 và trùm ở `src/audio/v1`, vùng 4 ở `src/audio/musicScores.ts`.

## Tiếng động

Các file trong `public/assets/sfx` lấy từ hai bộ CC0 dưới đây, đã đổi sang MP3 mono và chỉnh âm lượng.

- [80 CC0 RPG SFX](https://opengameart.org/content/80-cc0-rpg-sfx) của rubberduck, CC0: `hit` (wood_02), `crit` (blade_01), `death` (stones_04), `strike` (spell_02), `explosion` (spell_fire_07), `hero-hit` (creature_hurt_01), `shield` (metal_02), `block` (metal_01), `heal` (spell_01).
- [RPG Sound Pack](https://opengameart.org/content/rpg-sound-pack) của artisticdude, CC0: `coin` (coin3), `cast` (swing2), `attack` (swing3), `warning` (metal-ringing), `click` (interface1).

Các tiếng còn lại, và tiếng thay thế khi một file không nạp được, là bản gốc được tổng hợp bằng mã trong `src/audio/sfxSynth.ts`.

## Màn Ghi công trong game

Các mục dưới đây là những gì màn **Ghi công** liệt kê. Trừ hai bộ tiếng CC0 nói ở trên, tác giả là Dự án Võ Nhân, tự tạo và thuộc sở hữu dự án.

| Mục | Nguồn |
| --- | --- |
| Bộ hiệu ứng âm thanh | `src/audio/sfxSynth.ts` |
| 80 CC0 RPG SFX | https://opengameart.org/content/80-cc0-rpg-sfx |
| RPG Sound Pack | https://opengameart.org/content/rpg-sound-pack |
| Nhạc màn hình chính | `src/audio/v1/score.ts (menu)` |
| Nhạc vùng 1 | `src/audio/v1/score.ts (trucLam)` |
| Nhạc vùng 2 | `src/audio/v1/score.ts (coTran)` |
| Nhạc vùng 3 | `src/audio/v1/score.ts (tuyetSon)` |
| Nhạc vùng 4 | `src/audio/musicScores.ts (zone4)` |
| Nhạc trùm | `src/audio/v1/score.ts (boss)` |
| Tranh đêm màn hình chính | `public/assets/art/stage/night.webp` |
| Biểu tượng giao diện | `src/ui/components/icons.tsx, gearIcons.tsx, nodeIcons.tsx` |
| Hình minh họa trong trận | `public/assets/art/` |

## Phông chữ

- [Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro), Copyright 2021 The Be Vietnam Pro Project Authors (https://github.com/bettergui/BeVietnamPro), SIL Open Font License 1.1. Đóng gói kèm game qua `@fontsource/be-vietnam-pro`.

## Thư viện

- [Phaser](https://phaser.io), MIT.
