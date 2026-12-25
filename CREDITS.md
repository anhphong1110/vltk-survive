# Credits

## Hình

Toàn bộ hình trong game là bản gốc của dự án. Phần lớn được tạo bằng mã (chủ yếu ở `src/art`):

- Người và thú vẽ bằng nét vector: Trương Cổ, thổ phỉ, sói, cung thủ và Trại Chủ Hắc Lâm.
- Cảnh Trúc Lâm: nền đất, đường lát đá, bụi tre, lá rụng, cỏ, sỏi và bóng lá.
- Biểu tượng bảo vật và giao diện; kèm hình vẽ dự phòng cho biểu tượng chiêu và trang bị.
- Hiệu ứng chiêu: sét, sóng trống, bùa, vòng buff. Một số mảnh hiệu ứng nhỏ là hình điểm ảnh tự vẽ trong `src/art/effects/glyphs`.

Biểu tượng chiêu, buff, cường hóa trong cây Huyền Lôi và biểu tượng 25 trang bị lấy từ hai tấm minh họa gốc do AI (Astra) vẽ riêng cho dự án: `public/assets/icons/skills.png` và `public/assets/icons/gear.png`. Nếu một tấm không nạp được, game dùng lại hình vẽ bằng mã.

Dự án không dùng bộ hình nào của bên thứ ba.

Đã xem xét hai bộ cảnh CC0 nhưng không dùng vì không hợp góc nhìn và phong cách:

- [Bamboo Forest Basic Tiles](https://momongaa.itch.io/bamboo-forest-basic-tiles) của MOMONGA, CC0 1.0: hình nhìn ngang.
- [[LPC] bamboo, cave rocks, misc. objects](https://opengameart.org/content/lpc-bamboo-cave-rocks-misc-objects) của tapatilorenzo, CC0: chủ yếu là vật trong hang, tre quá ít.

## Nhạc

Nhạc nền là giai điệu mới, được soạn và tổng hợp bằng mã trong `src/audio`.

## Tiếng động

Các file trong `public/assets/sfx` lấy từ hai bộ CC0 dưới đây, đã đổi sang MP3 mono và chỉnh âm lượng.

- [80 CC0 RPG SFX](https://opengameart.org/content/80-cc0-rpg-sfx) của rubberduck, CC0: `hit` (wood_02), `crit` (blade_01), `death` (stones_04), `strike` (spell_02), `explosion` (spell_fire_07), `hero-hit` (creature_hurt_01), `shield` (metal_02), `block` (metal_01), `heal` (spell_01).
- [RPG Sound Pack](https://opengameart.org/content/rpg-sound-pack) của artisticdude, CC0: `coin` (coin3), `cast` (swing2), `attack` (swing3), `warning` (metal-ringing), `click` (interface1).

Riêng tiếng quái sinh con là bản gốc, được tổng hợp bằng mã trong `src/audio/birthSound.ts`.

## Phông chữ

- [Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro), Copyright 2021 The Be Vietnam Pro Project Authors (https://github.com/bettergui/BeVietnamPro), SIL Open Font License 1.1. Đóng gói kèm game qua `@fontsource/be-vietnam-pro`.

## Thư viện

- [Phaser](https://phaser.io), MIT.
