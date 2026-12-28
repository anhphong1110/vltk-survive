# Chặng 2: Giao diện và âm thanh v1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menu, HUD và âm thanh của game trông và nghe như v1, còn bố cục, luồng và chữ giữ của v2.

**Architecture:** Đổi vẻ ngoài bằng biến màu và lớp CSS chung, không sửa bố cục từng màn. Tiếng và nhạc v1 cắm vào `AudioPort` của v2; bộ điều phối v2 vẫn quyết định lúc nào phát. Tùy chọn mới thêm một trường tùy chọn vào bản lưu, không tăng số phiên bản.

**Tech Stack:** Preact 11, CSS, Web Audio, Phaser 4.3, Vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-28-dua-gameplay-v2-vao-v1-design.md`, mục 4 (bản lưu), 5.2, 7.

## Global Constraints

- **V2** là `/Users/phtran/orca/workspaces/vltk-survive-v2/skilltree-waves` ở commit `2141b00`. Chỉ đọc, không sửa.
- **V1** đọc từ tag `v1-20-man`, ví dụ `git show v1-20-man:src/audio/music.ts`. Không làm việc trên `main`.
- Không sửa luật hay số trong `contracts`, `data`, `rules`, `sim`, `view-models`, `save`. Chặng này chỉ được thêm trường `reduceFlash` vào `SettingsSave` cùng bộ kiểm và giá trị mặc định của nó.
- Lõi không dùng Phaser, Preact hay DOM. `src/shell` không import `src/battle` hay Phaser. Bộ vẽ không ghi vào snapshot.
- Code chép từ v2 giữ cách viết v2. Code mới theo cách viết v1: nháy đơn, không chấm phẩy, tên rõ nghĩa.
- Không viết ghi chú trong code trừ ràng buộc mà code không nói được. Tối đa 500 dòng mỗi file.
- Màu trong `src/ui` chỉ lấy từ biến trong `src/ui/styles/theme.css`. `#ff1f5a` chỉ dành cho đòn địch.
- Không đổi hay xóa khóa lưu `docBoGiangHo`; chỉ được đọc.
- Mọi màn bấm được ở khung rộng 360 px; nút tối thiểu 44 × 44 px.
- Không kiểm thử bằng chụp màn hình.
- Commit theo từng việc, kèm `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`.

## Review Focus

1. Bản lưu v1 hỏng, thiếu trường hoặc âm lượng ngoài 0–1: game mở bình thường với mặc định. (Việc 3)
2. Người chơi đã chỉnh tùy chọn ở bản mới rồi mở lại: không bị giá trị v1 ghi đè. (Việc 3)
3. File tiếng tải lỗi hoặc trình duyệt không giải mã được: vẫn có tiếng tổng hợp thay thế, không im lặng, không lỗi. (Việc 2)
4. Đổi vùng hoặc gặp trùm khi nhạc mới chưa dựng xong: nhạc cũ chạy tiếp, chỉ một bài vang lên khi xong. (Việc 2)
5. Màn hình đang rung mà người chơi ngắm bằng chuột: đòn vẫn tới đúng chỗ con trỏ. (Việc 4)

---

### Task 1: Menu và HUD mang vẻ ngoài v1

**Files:**
- Modify: `src/ui/styles/theme.css`, `src/ui/hud/{hud,waveHud}.css`, `src/ui/screens/{screens,skillTree}.css`, các file trong `src/ui/styles/` khi biến màu chưa đủ
- Create: `src/ui/styles/frames.css`
- Modify: `src/ui/screens/{TitleArt,TitleScreen}.tsx`, `src/main.ts` (nạp phông)
- Test: `tests/ui/theme.test.ts`

**Interfaces:**
- Produces: các biến `--night`, `--lacquer`, `--lacquer-lit`, `--gold-dim`; lớp `.framed` (viền vàng kép và bốn góc) cho bảng và hộp thoại.

Giá trị biến:

| Biến | Giá trị | Biến | Giá trị |
|---|---|---|---|
| `--night`, `--panel` | `#140f11` | `--kim` | `#f4e3a1` |
| `--card` | `#211719` | `--moc` | `#4fbf5a` |
| `--lacquer` | `#4a1714` | `--thuy` | `#3f9bff` |
| `--lacquer-lit` | `#7a281d` | `--hoa` | `#ff8a2a` |
| `--gold`, `--focus` | `#e6c065` | `--tho` | `#d99a2b` |
| `--gold-dim` | `#6f5a30` | `--text` | `#f3e6c4` |
| `--tab-selected` | `#4a1714` | `--text-2` | `#c2b4a0` |

`--line` là vàng mờ `#e6c06559`. Các biến nền mờ (`--panel-scrim`, `--panel-chip`, `--panel-overlay`, `--screen-backdrop`) đổi sang nền `#140f11` với độ mờ cũ. Độ hiếm: thường `#c2b4a0`, tốt `#73b9ff`, hiếm `#ffd05b`, truyền thuyết `#e0a0ff` nếu biến hiện có khác; giữ dấu hình đi kèm. `--danger` giữ `#ff1f5a`.

Nút thường: nền `--lacquer`, viền `--gold-dim`, chữ `--text`; rê chuột hoặc nhấn `--lacquer-lit`. Nút chính: nền `--lacquer-lit`, viền 2 px `--gold`, chữ `--text` đậm. Nút khóa: nền `--card`. Vòng chọn: `--gold` 2 px, vẫn thấy rõ trên cả hai nền. Phông: `Be Vietnam Pro` 500 và 700 cho mọi chữ, gồm `--title-font`; tiêu đề dùng 700. Trang chính: tranh `public/assets/art/stage` ban đêm phủ kín, tối dần về phía menu, thay hình SVG; tranh tải lỗi thì còn nền `--night`. HUD: thanh máu, khiên, kinh nghiệm có viền vàng mờ và nền tối; giữ vị trí và cỡ của v2.

- [ ] **Step 1: Viết test đọc `theme.css`:**

```ts
test('uses the v1 palette', () => {
  expect(token('--panel')).toBe('#140f11')
  expect(token('--card')).toBe('#211719')
  expect(token('--lacquer')).toBe('#4a1714')
  expect(token('--tho')).toBe('#d99a2b')
})
test.each(['--text', '--text-2', '--gold', '--kim', '--moc', '--thuy', '--hoa', '--tho', '--hp', '--xp'])('%s reads on every surface', (ink) => {
  for (const surface of ['--panel', '--card']) expect(contrast(token(ink), token(surface))).toBeGreaterThanOrEqual(4.5)
})
test.each(['--lacquer', '--lacquer-lit'])('button text reads on %s', (surface) => {
  expect(contrast(token('--text'), token(surface))).toBeGreaterThanOrEqual(4.5)
})
test('hostile red is not reused', () => {
  expect(tokensWithValue('#ff1f5a')).toEqual(['--danger'])
})
```

- [ ] **Step 2: Chạy** `npx vitest run tests/ui/theme.test.ts` → FAIL.
- [ ] **Step 3: Sửa biến, viết `frames.css`,** rồi rà từng file CSS tìm chỗ còn giả định nền xanh đen (bóng, vạch, chữ tối trên nền `--focus`).
- [ ] **Step 4: Trang chính và phông.** Phông lấy từ gói `@fontsource/be-vietnam-pro` đã có, đủ dấu tiếng Việt.
- [ ] **Step 5: `check:browser` thêm ca:** ở 360×800 và 1280×720, mở Cài đặt, Sổ tay, Lịch sử, chọn phái và cây kỹ năng; không phần tử nào tràn ngang (`scrollWidth <= innerWidth`), mọi nút hiện trên màn có cỡ ít nhất 44 × 44, `document.fonts.check('16px "Be Vietnam Pro"', 'Ộ')` là `true`.
- [ ] **Step 6: Chạy** `npm run build && npm test && npm run check:browser` → PASS.
- [ ] **Step 7: Commit** `feat: dress the menus and HUD in the v1 look`.

### Task 2: Tiếng và nhạc v1

**Files:**
- Create: `src/audio/v1/{score,render,samples,birthSound}.ts`
- Modify: `src/audio/{types,director,sfxSpecs,musicPlayer,audioGraph,engine,mixer}.ts`, `CREDITS.md`, `src/ui/screens/credits.ts`
- Test: `tests/audio/{v1Music,samples,director}.test.ts` và các test âm thanh sẵn có

**Interfaces:**
- Produces: `MusicTrackId` thêm `'menu'`; `SfxId` thêm `'heroHit' | 'cast' | 'strike' | 'blast' | 'heal' | 'click'`.

Nhạc: `menu` → bài `menu` v1; vùng 1 → `trucLam`; vùng 2 → `coTran`; vùng 3 → `tuyetSon`; vùng 4 → `zone4` v2; trùm → `boss` v1, lớp cao trào là phần đệm của chính bài đó lên một quãng tám cộng trống dày gấp đôi. Bài v1 dựng bằng `OfflineAudioContext` thành đoạn lặp; đuôi nốt vượt quá cuối đoạn cộng vào đầu đoạn để lặp không hở. Tổng hợp nốt theo `v1-20-man:src/audio/synth.ts`. Mức nhạc v1 là 0,6; chỉnh để v1 và v2 to ngang nhau. Bản dựng chưa xong hoặc lỗi: giữ bài đang phát, không chồng bài.

Tiếng (mức lấy từ `SOUNDS` của v1; tệp ở `public/assets/sfx/`):

| Cue | Tiếng v1 | Khi nào |
|---|---|---|
| `hit`, `crit`, `kill` | `hit`, `crit`, `death` | như v2 |
| `gold`, `shopBuy` | `coin` | như v2 |
| `shieldBreak` | `shield` | như v2 |
| `telegraph` | `warning` | như v2 |
| `uiTest`, `click` | `click` | thử tiếng; mọi lần bấm nút trong menu |
| `heroHit` | `hero-hit` | `heroDamaged` với `amount > 0`; bậc 1, nghỉ 100 ms |
| `cast` | `cast` | `skillPhaseStarted` pha `active`; nghỉ 80 ms |
| `strike` | `strike` | `skillStrikeLanded` của chiêu hành Thổ; nghỉ 80 ms |
| `blast` | `explosion` | `skillStrikeLanded` của chiêu hành Hỏa; nghỉ 80 ms |
| `heal` | `heal` | `buffStarted`, và `heroHealed` từ 5% máu trở lên; nghỉ 250 ms |

Các cue còn lại (`bossPhase`, `lowHp`, `heroDied`, `levelUp`, ba mức rơi đồ, `forgeEnhance`, `gemSocket`, `waveStart`) dùng tiếng tổng hợp v2. Cue có tiếng v1 vẫn dùng tiếng tổng hợp khi tệp chưa tải xong hoặc lỗi; cue mới không có tiếng v2 thì tổng hợp bằng khung `sfxSynth` gần nhất.

- [ ] **Step 1: Viết test:** mỗi bài v1 chỉ dùng nốt trong thang của nó và lặp đúng 8 nhịp; đuôi nốt được gập về đầu; `menu` phát ở trang chính và không phát trong trận; trùm chuyển `boss`; bản dựng về muộn sau khi đã đổi bài thì bị bỏ; tệp lỗi rơi về tiếng tổng hợp; bảng trên từng dòng; hồi máu dưới 5% không kêu; mọi `SfxId` có giới hạn tiếng.
- [ ] **Step 2: Chạy** `npx vitest run tests/audio` → FAIL.
- [ ] **Step 3: Chép và nối.** Bỏ các bài v2 không còn dùng (`zone1`–`zone3`, `boss`) cùng test của chúng.
- [ ] **Step 4: Sửa phần âm thanh trong `CREDITS.md` và `credits.ts`** cho khớp nguồn thật: tiếng v1 theo ghi chép v1, nhạc và tiếng tổng hợp do dự án làm.
- [ ] **Step 5: Chạy** `npm run build && npm test && npm run check:browser` → PASS.
- [ ] **Step 6: Commit** `feat: play the v1 sounds and music through the v2 director`.

### Task 3: Giảm chớp sáng và tùy chọn cũ

**Files:**
- Modify: `src/contracts/storage.ts`, `src/save/codecs.ts`, `src/ui/screens/SettingsScreen.tsx`, `src/shell/battleRenderer.ts` (`MotionSettings`), nơi vẽ clip trong `src/battle`
- Create: `src/shell/v1Settings.ts`
- Modify: `src/main.ts`
- Test: `tests/shell/v1Settings.test.ts`, test tùy chọn và clip sẵn có

**Interfaces:**
- Produces:

```ts
export function importV1Settings(storage: StorageAdapter, saves: SaveStore): void
// SettingsSave
readonly reduceFlash?: boolean
```

`importV1Settings` chạy một lần khi khởi động, trước khi tạo model. Chỉ làm khi khe `settings` ở trạng thái `empty` và `docBoGiangHo` đọc được: `music → musicVolume`, `sfx → sfxVolume`, `reduceFlash → reduceFlash`, `screenShake → screenShake`. Từng trường sai kiểu hoặc ngoài khoảng thì bỏ riêng trường đó. Không đọc phần tiến trình khác. Không bao giờ ném lỗi.

`Giảm chớp sáng` đứng ngay dưới `Giảm chuyển động`. Bật thì clip theo luật giảm chớp của v1 (`v1-20-man:src/view/clips.ts`) và quầng sáng toàn màn không vẽ. `Giảm chuyển động` giữ phần số lớp, thời gian, độ trễ như chặng 1 và không còn tự bật giảm chớp.

- [ ] **Step 1: Viết test:** chép đủ bốn giá trị; JSON hỏng, `null`, thiếu `settings`, `music: 7`, `sfx: '1'` cho giá trị mặc định của đúng trường đó; khe `settings` đã có thì không đổi; `getItem` ném lỗi thì không ném tiếp; chuỗi ở `docBoGiangHo` không đổi; bản lưu v2 không có `reduceFlash` vẫn đọc được; bật từng tùy chọn chỉ có tác dụng của riêng nó.
- [ ] **Step 2: Chạy** `npx vitest run tests/shell tests/battle` → FAIL.
- [ ] **Step 3: Viết code.**
- [ ] **Step 4: Chạy** `npm run build && npm test && npm run check:browser` → PASS; thêm ca `check:browser`: đặt `docBoGiangHo` với nhạc 0,2, mở game, vào Cài đặt thấy 20%.
- [ ] **Step 5: Commit** `feat: add reduce flashing and carry over the v1 options`.

### Task 4: Rung màn hình

**Files:**
- Create: `src/battle/geometry/shake.ts`
- Modify: `src/battle/phaserBattleRenderer.ts`, `src/battle/phaser/host.ts`, `src/shell/battleRenderer.ts` (`MotionSettings` thêm `screenShake`)
- Test: `tests/battle/shake.test.ts`

**Interfaces:**
- Produces:

```ts
export interface ShakeOffset { x: number; y: number }
export function createShake(): {
  add(event: SimEvent, nowMs: number): void
  offset(nowMs: number, out: ShakeOffset): ShakeOffset
}
```

Độ lệch tính theo su màn hình, chỉ cộng vào lúc vẽ, không đổi `StageCamera`, nên ngắm không lệch. Lớp `weather` và `status` không rung. Bị đánh (`heroDamaged`, `amount > 0`): 140 ms, 9 su. Đòn chạm đất của chiêu nặng (`skillStrikeLanded` của `thienTeTanLoi`, `nguLoiOanhDinh`, `lietDiaChan`, `loiTruongTran`, `phuongHoangNietBan`, `viemBocTram`): 110 ms, 3 su. Trùm đổi pha: 260 ms, 8 su. Rung giảm dần về 0; rung mạnh hơn thay rung yếu hơn, không cộng dồn. Tắt khi `screenShake` là `false` hoặc `reducedMotion` là `true`. Dùng `createRng` riêng, không đụng luồng ngẫu nhiên của luật.

- [ ] **Step 1: Viết test:** độ lệch bằng 0 trước và sau khi hết giờ; không vượt biên độ; mười đòn cùng lúc không rung quá 9 su; rung yếu không cắt rung mạnh; tắt bằng từng tùy chọn; `screenToGround` cho cùng kết quả khi đang rung.
- [ ] **Step 2: Chạy** `npx vitest run tests/battle/shake.test.ts` → FAIL.
- [ ] **Step 3: Viết code.**
- [ ] **Step 4: Chạy** `npm run build && npm test && npm run check:browser` → PASS.
- [ ] **Step 5: Commit** `feat: shake the battle view on heavy blows`.
