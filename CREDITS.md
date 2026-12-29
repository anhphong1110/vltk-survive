# Ghi công

Trang này ghi hình, nhạc, tiếng động, phông chữ và thư viện của Võ Nhân đến từ đâu.

## Hình

Toàn bộ hình trong game là bản gốc của dự án, không dùng bộ hình nào của bên thứ ba. Võ Lâm Truyền Kỳ và trang jxdocs chỉ được xem để lấy cảm giác. Game không chép và không kèm hình nào của họ.

Mỗi nhóm hình vẽ có thư mục công cụ trong `tools`. File `sources.json` trong thư mục đó ghi nguồn gốc. Với hình do công cụ tạo ảnh AI vẽ, câu lệnh vẽ (prompt) cũng ghi ở đó, trừ những hình ghi trong `tools/con-lon-art`.

- **Nhân vật.** Tô Yến và hình đứng của hai tướng: `tools/hero-art`. Tô Yến vẽ bằng công cụ tạo ảnh của Copilot, câu lệnh ở `tools/hero-art/sources.json`. Thân và trượng Trương Cổ (`public/assets/art/hero`) vẽ bằng công cụ tạo ảnh rồi xử lý tại máy, ghi trong `tools/con-lon-art/sources.json`.
- **Quái và trùm.** `tools/figure-art`, vẽ bằng công cụ tạo ảnh của Copilot, câu lệnh ở `tools/figure-art/sources.json`. Riêng dáng chạy của thổ phỉ, sói, cung thủ, Trại Chủ Hắc Lâm, Hồng Đăng Nương Tử, Song Đao Huynh Đệ và Vô Diện Tông Sư nằm ở `public/assets/art/stage`, ghi trong `tools/con-lon-art/sources.json`.
- **Cảnh bốn vùng.** `tools/zone-art`, vẽ bằng công cụ tạo ảnh của Copilot. Tranh gốc ở `tools/zone-art/originals`, câu lệnh ở `tools/zone-art/sources.json`.
- **Tranh đêm màn hình chính** (`public/assets/art/stage/night.webp`). Vẽ bằng công cụ tạo ảnh, ghi trong `tools/con-lon-art/sources.json`.
- **Hiệu ứng chiêu và trang bị.**
  - `tools/con-lon-art`: các tấm sét, bùa và gió trong `public/assets/art/con-lon`. Chúng được vẽ bằng mã, mô phỏng dáng chiêu phái Côn Lôn của Võ Lâm Truyền Kỳ.
  - `tools/vfx-art`: các tấm trong `public/assets/art/fire` và `public/assets/art/thunder`, vẽ bằng mã. Riêng chim phượng và đôi cá lấy từ một bức tranh do công cụ tạo ảnh vẽ, câu lệnh ở `tools/vfx-art/sources.json`.
- **Biểu tượng chiêu, trang bị và vật phẩm.** `tools/icon-art`, vẽ bằng công cụ tạo ảnh của Copilot theo một tấm mẫu của dự án (`tools/icon-art/reference.png`). Câu lệnh ở `tools/icon-art/sources.json`. Dấu của các hiệu ứng quái Tinh anh vẽ bằng mã.
- **Biểu tượng giao diện.** Hình SVG viết thẳng trong mã ở `src/ui/components`.
- **Dấu trạng thái và nét vẽ trong trận.** Dấu điểm ảnh ở `src/art/effects/glyphs`. Mưa, tuyết, vùng báo đòn và các nét phụ vẽ bằng mã ở `src/art` và `src/battle`.

## Nhạc

Nhạc nền là giai điệu mới, soạn và tổng hợp bằng mã trong `src/audio`. Màn hình chính, vùng 1 đến 3 và nhạc trùm ở `src/audio/v1`. Vùng 4 ở `src/audio/musicScores.ts`. Không dùng Suno hay ElevenLabs.

## Tiếng động

Các file trong `public/assets/sfx` lấy từ hai bộ CC0 (miễn phí bản quyền) dưới đây, đã đổi sang MP3 mono và chỉnh âm lượng.

- [80 CC0 RPG SFX](https://opengameart.org/content/80-cc0-rpg-sfx) của rubberduck, CC0 1.0: `hit` (wood_02), `crit` (blade_01), `death` (stones_04), `strike` (spell_02), `explosion` (spell_fire_07), `hero-hit` (creature_hurt_01), `shield` (metal_02), `heal` (spell_01).
- [RPG Sound Pack](https://opengameart.org/content/rpg-sound-pack) của artisticdude, CC0 1.0: `coin` (coin3), `cast` (swing2), `warning` (metal-ringing), `click` (interface1).

Các tiếng còn lại, và tiếng thay thế khi một file không nạp được, được tổng hợp bằng mã trong `src/audio/sfxSynth.ts`.

## Bảng ghi công

Màn **Ghi công** trong game liệt kê đúng các dòng sau.

| Mục | Tác giả | Giấy phép | Nguồn |
| --- | --- | --- | --- |
| Bộ hiệu ứng âm thanh | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | src/audio/sfxSynth.ts |
| 80 CC0 RPG SFX | rubberduck | CC0 1.0 | https://opengameart.org/content/80-cc0-rpg-sfx |
| RPG Sound Pack | artisticdude | CC0 1.0 | https://opengameart.org/content/rpg-sound-pack |
| Nhạc màn hình chính | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | src/audio/v1/score.ts (menu) |
| Nhạc vùng 1 | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | src/audio/v1/score.ts (trucLam) |
| Nhạc vùng 2 | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | src/audio/v1/score.ts (coTran) |
| Nhạc vùng 3 | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | src/audio/v1/score.ts (tuyetSon) |
| Nhạc vùng 4 | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | src/audio/musicScores.ts (zone4) |
| Nhạc trùm | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | src/audio/v1/score.ts (boss) |
| Nhân vật | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | tools/hero-art, tools/con-lon-art |
| Quái và trùm | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | tools/figure-art, tools/con-lon-art |
| Cảnh bốn vùng | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | tools/zone-art |
| Tranh đêm màn hình chính | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | tools/con-lon-art |
| Hiệu ứng chiêu và trang bị | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | tools/con-lon-art, tools/vfx-art |
| Biểu tượng chiêu, trang bị và vật phẩm | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | tools/icon-art |
| Biểu tượng giao diện | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | src/ui/components/icons.tsx, gearIcons.tsx, nodeIcons.tsx |
| Dấu trạng thái và nét vẽ trong trận | Dự án Võ Nhân | Tự tạo, thuộc sở hữu dự án | src/art/effects/glyphs, src/battle |

## Phông chữ

- [Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro), Copyright 2021 The Be Vietnam Pro Project Authors (https://github.com/bettergui/BeVietnamPro), SIL Open Font License 1.1. Đóng gói kèm game qua `@fontsource/be-vietnam-pro`.

## Thư viện

- [Phaser](https://phaser.io), MIT.
- [Preact](https://preactjs.com), MIT.
