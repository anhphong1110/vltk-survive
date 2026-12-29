# Chặng 6: Bộ Sưu Tập, dọn dẹp, trang xem hình Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bản đầy đủ sẵn sàng để chủ dự án chơi thử và duyệt hình trên một trang.

**Architecture:** Hai dấu bộ đồ là một trường tùy chọn trong `CodexSave`, ghi ngay khi đạt. Trang xem hình là một trang Vite riêng dùng đúng code vẽ của game, nên hình trên trang giống hình trong trận.

**Tech Stack:** TypeScript 7.1.2 strict, Preact 11, Phaser 4.3.0, Vite 8.4.6, Vitest 5.1.2.

**Spec:** [Đưa gameplay v2 vào Võ Nhân](../specs/2026-12-28-dua-gameplay-v2-vao-v1-design.md), mục 5.3, 6.7, 8, 9.

## Global Constraints

- **V2** là `/Users/phtran/orca/workspaces/vltk-survive-v2/skilltree-waves` ở commit `2141b00`, chỉ đọc. **V1** đọc từ tag `v1-20-man`.
- Không sửa luật hay số. Việc 1 được thêm trường `sets?` vào `CodexSave`; lưu cũ không có trường này vẫn đọc được.
- Dấu bộ đồ chỉ để xem, không cấp sức mạnh.
- Lõi không dùng Phaser, Preact hay DOM. `src/shell` không import `src/battle` hay Phaser.
- Không ghi chú trong code trừ ràng buộc mà code không nói được. Tối đa 500 dòng mỗi file.
- Không đụng khóa lưu `docBoGiangHo`.
- Tài liệu viết bằng tiếng Việt, câu ngắn, cho người chơi không biết lập trình.
- Không dùng Three.js, hình jxdocs, hình tạm. Không kiểm thử bằng chụp màn hình.
- Commit theo từng việc, kèm `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`.

## Review Focus

1. Nhặt món cuối của bộ rồi bỏ lượt ngay: dấu "đã sưu tầm đủ" vẫn còn (việc 1).
2. Lưu Bộ Sưu Tập từ bản trước, không có trường mới: đọc được, không mất mục đã mở (việc 1).
3. Trình duyệt chặn lưu: vẫn chơi được, báo lỗi như các phần lưu khác (việc 1).
4. Mở trang xem hình trên mạng chậm: từng mục hiện khi tải xong, trang không trắng (việc 2).
5. Đánh hết màn 30 rồi chơi lượt mới ở màn 1: vùng đã bỏ khỏi bộ nhớ được tải lại, không vỡ hình, không lỗi (việc 4).

---

### Task 1: Bộ Sưu Tập

**Files:**
- Modify: `src/contracts/storage.ts`, `src/save/codecs.ts`, `src/view-models/app/{gameSaves,runRecord,appModel}.ts`, `src/view-models/codex/codexVm.ts`, `src/ui/screens/CodexScreen.tsx`, `src/ui/report/MenuLinks.tsx`, `src/ui/screens/TitleScreen.tsx`
- Test: `tests/unit/{setMarks,codexVm,save}.test.ts`

**Interfaces:**
- Produces:

```ts
export interface SetMarks {
  readonly foundPieces: readonly GearDefId[]
  readonly firstWornBy: Partial<Record<GearSetId, SectId>>
}
interface CodexSave { readonly sets?: SetMarks }
export function markSets(marks: SetMarks | undefined, run: Run): SetMarks
GameSaves.recordSets(run: Run): void
interface CodexSetVm { readonly id: GearSetId; readonly name: string; readonly gathered: string; readonly worn: string }
```

`AppModel.persist` gọi `recordSets`, vì mọi thay đổi túi đồ và trang bị đều đi qua đó; chỉ ghi khi dấu đổi. Ghi dấu thành công không được xóa lỗi lưu lượt chơi vừa báo. `mergeCodex` giữ nguyên `sets`.

Số món đã sưu tầm là hợp của `codex.gear` và `sets.foundPieces`: lưu cũ đã biết bốn món thì hiện đủ, món vừa nhặt hiện ngay dù lượt chưa xong. Dòng `Món:` của bộ dùng cùng hợp này. Các thẻ món đồ lẻ vẫn ghi theo cách v2. Chữ giống v1: `Đã sưu tầm đủ 4/4 món`, `Sưu tầm 2/4 món`, `Đã kích hoạt trọn bộ · đầu tiên: Trương Cổ`, `Chưa kích hoạt trọn bộ`. Tên màn và mọi nút "Bách khoa" đổi thành **Bộ Sưu Tập**. Mục đã mở hiện hình: quái và trùm bằng khung đứng, đồ, chiêu, biến cố bằng `ArtIcon`; mục chưa mở là bóng tối và `???`. Tám dấu tinh anh có icon. Hai bộ hiện hai dấu ở đầu thẻ Trang bị.

- [ ] **Step 1: Viết test**: đủ bốn món Thiên Lôi qua hai lượt khác nhau thì dấu đủ, `firstWornBy` vẫn trống; mặc bốn món bằng Tô Yến rồi bằng Trương Cổ thì giữ Tô Yến; bán món đi không mất dấu; bỏ lượt ngay sau khi nhặt vẫn giữ; đọc lưu cũ không có `sets` ra đúng dữ liệu cũ; lưu có `sets` hỏng thì báo hỏng theo đúng cách các trường khác; hai lần gọi liền chỉ ghi một lần; mục chưa mở không để lộ tên trong nhãn đọc màn hình.
- [ ] **Step 2: Chạy** `npx vitest run tests/unit` → FAIL.
- [ ] **Step 3: Viết code.**
- [ ] **Step 4: Chạy** `npm test && npm run build && npm run check:browser` → PASS.
- [ ] **Step 5: Commit** `feat: turn the codex into the collection with set marks`.

---

### Task 2: Trang xem hình

**Files:**
- Create: `review/index.html`, `review/src/{main,heroes,foes,effects,icons,zones}.ts`, `review/src/review.css`, `review/vite.config.ts`
- Modify: `package.json` (`"review": "vite --config review/vite.config.ts"`, `"build:review"`), `tsconfig.json`, `tools/check-browser/index.mjs`
- Test: `tests/art/review.test.ts`

**Interfaces:**
- Consumes: `heroArt`, `foeArt`, `foeFrame`, `effectsOf`, `createEffectPlayer`, `zoneProps`, bảng icon, `drawGround`.
- Produces: `reviewItems(): readonly { section: 'heroes' | 'foes' | 'effects' | 'icons' | 'zones'; id: string; name: string }[]`.

Một trang cuộn, năm mục, tên tiếng Việt lấy từ dữ liệu lõi. Nhân vật: hai tướng, tám hướng, năm động tác, có nút chọn hướng. Quái và trùm: chạy, lấy đà A và B, chọn hành. Hiệu ứng: 24 chiêu với ba nút Gốc, A, B; 10 truyền thuyết; 2 bộ; phát lặp, dùng chính lõi trận với một bầy quái đứng yên để phạm vi là thật. Cảnh: năm cảnh, kéo để xem. Icon: đủ các nhóm ở cỡ trong game và cỡ lớn. Mỗi mục có ô "Cần sửa" kèm ghi chú, lưu trong trình duyệt bằng khóa riêng `voNhanReview`, và nút **Chép góp ý** để dán vào chat. Bản dựng của game không chứa trang này.

- [ ] **Step 1: Viết test**: `reviewItems` có đủ 2 tướng, mọi `HostileKindId`, 24 chiêu cùng 36 hướng, 10 truyền thuyết, 2 bộ, 5 cảnh, mọi icon; ID không trùng; chữ chép ra gồm tên và ghi chú của mục đã đánh dấu.
- [ ] **Step 2: Chạy** → FAIL.
- [ ] **Step 3: Viết code.** `check:browser` mở trang, chờ cả năm mục báo xong, không có lỗi console.
- [ ] **Step 4: Chạy** `npm run build && npm run build:review && npm run check:browser` → PASS; `dist/` không có file của trang xem.
- [ ] **Step 5: Commit** `feat: add a page to review all the art`.

---

### Task 3: Dọn hình và code thừa

**Files:**
- Modify: `src/art/manifest.ts`, `src/art/effects/flipbook.ts`, `src/battle/effects/lietHoa/fields.ts`, `src/battle/draw/windupPose.ts`, công cụ hình có đọc `review/truc-lam`, các test liên quan
- Rename: `src/art/figures/newFoes.ts` → `src/art/figures/sheetFrames.ts`
- Move: file thật trong `review/truc-lam/assets` mà game còn dùng → `public/assets/art`, thay cho liên kết tượng trưng
- Delete: `review/truc-lam`, hình, công cụ và code không còn ai dùng
- Test: `tests/art/unusedArt.test.ts`

- [ ] **Step 1: Viết test**: mọi file trong `public/assets` được một nhóm hình, icon, âm thanh, phông hay trang tiêu đề dùng tới; không còn chuỗi `temporary` trong `src/art`; `package.json` không có `three`; không file nào trong `src` quá 500 dòng; trong `public/assets` không có liên kết tượng trưng.
- [ ] **Step 2: Chạy** → FAIL.
- [ ] **Step 3: Xóa và gọn lại:**
  - Hình thừa: `effects.png`, `icons.png`, ảnh nền cũ, bốn cuốn hiệu ứng `scorch`, `arrayJade`, `judgement`, `vortex` cùng nhánh dựng chúng trong `tools/con-lon-art`, các hàng quái cũ không dùng trong `foes.png`, `more.png` và mặt nạ của chúng. Hàng còn lại phải giống từng điểm ảnh.
  - Khái niệm `temporary` trong danh sách hình và `temporaryArt()`. Test "no skill borrows art" thay bằng: mỗi chiêu có ít nhất một cuốn hoặc một tấm.
  - `heldPoses` và `isBoss` trong `windupPose.ts` đổi thành tên nói đúng việc; `shapeBounds` bỏ nếu chỉ test dùng.
  - Vùng lửa của Cửu Dương Liên Hoa nằm gần trùng nhau (cách dưới 1 su) tính là một chỗ, chỉ một vòng vẽ.
  - Test so hiệu ứng hai bộ đồ kiểm cả thứ tự sự kiện.
- [ ] **Step 4: Chạy** `npm test && npm run build && npm run check:browser` → PASS.
- [ ] **Step 5: Commit** `chore: remove unused art and dead code`.

---

### Task 4: Cảnh, bộ nhớ hình và bài kiểm tra trình duyệt

**Files:**
- Modify: `src/battle/geometry/zoneLayout.ts`, `src/battle/phaser/{artLoader,battleScene,drawCalls}.ts`, `src/art/load.ts`, `src/battle/phaserBattleRenderer.ts`, `tools/check-browser/{artFailures,fps}.mjs`
- Test: `tests/battle/{zoneLayout,artLoader}.test.ts`

**Interfaces:**
- Consumes: `groupsForWave(wave, sect)`, `filesOf(group)`.
- Produces: `ArtLoader.want(groups, keep?)`: `keep` là các nhóm được giữ thêm; vùng đã tải mà không nằm trong `groups` hay `keep` thì bỏ khỏi bộ nhớ và `has` trả `false`. `common` và `sect:*` không bao giờ bị bỏ.

`prepareWave` giữ vùng của màn này và hai màn tới. Không bỏ hình đang được vẽ trong khung hiện tại. Vật trang trí không được đặt ở chỗ camera không bao giờ nhìn tới; hình chỉ có ở mép gần thì đặt sang mép nhìn thấy được. Kiểm tra khe hở giữa các bờ tính trong dải camera nhìn thấy.

- [ ] **Step 1: Viết test**: sang vùng mới thì vùng cũ bị bỏ, vùng của hai màn tới được giữ; màn 4 → 5 → 6 không tải lại `trucLam`; xong màn 30 rồi về màn 1 thì `trucLam` được tải lại; vùng về muộn sau khi hết cần thì không chiếm bộ nhớ; `common` và phái không bị bỏ; mọi vật trang trí nằm trong tầm nhìn ở ít nhất một vị trí camera; mỗi hình trong `ZONE_SCENERY` được đặt ít nhất một lần.
- [ ] **Step 2: Chạy** → FAIL.
- [ ] **Step 3: Viết code.** `check:browser` mục 4a chờ theo trạng thái thay vì theo giờ máy; mục 4e không phụ thuộc yêu cầu của menu xong trước hay sau; `drawCalls` đếm đúng sau khi WebGL khôi phục.
- [ ] **Step 4: Đo** một lần trên bản dựng: khung dài nhất ở giờ nghỉ khi đổi vùng, và tổng bộ nhớ hình lúc cao nhất khi chạy hết 30 màn, trước và sau. Ghi vào báo cáo.
- [ ] **Step 5: Chạy** `npm test && npm run test:perf && npm run build && npm run check:browser && npm run check:waves && npm run check:fps` → PASS.
- [ ] **Step 6: Commit** `feat: release zone art no longer needed`.

---

### Task 5: Tài liệu

**Files:**
- Modify: `README.md`, `CREDITS.md`, `src/ui/screens/credits.ts`, `tests/audio/settings.test.ts`
- Create: `tools/con-lon-art/sources.json`
- Test: `tests/art/unusedArt.test.ts`

- [ ] **Step 1: Viết test**: mọi thư mục công cụ hình có `sources.json` và được nhắc trong `CREDITS.md`; test ghi công so cả dòng bảng, không chỉ tên.
- [ ] **Step 2: Chạy** → FAIL.
- [ ] **Step 3: Viết lại README**: 30 màn, 4 vùng, 6 trùm, hai phái và cách mở Tô Yến, 12 chiêu mỗi phái, cây chiêu, ngũ hành và vòng trang bị, truyền thuyết, tiệm, lò rèn, biến cố, Bộ Sưu Tập, điều khiển bàn phím, tay cầm, cảm ứng, cách chạy, cách mở trang xem hình, cách chạy kiểm tra, điều đã biết là lệch (`test:balance` báo hai phái lệch 11,8% như ở v2). Lấy số từ dữ liệu lõi.
- [ ] **Step 4: Viết lại CREDITS**: từng nhóm hình, công cụ, nơi có prompt; âm thanh thật sự dùng.
- [ ] **Step 5: Chạy** `npm test && npm run build && npm run check:browser; npm run test:balance` → mọi thứ đạt, riêng `test:balance` thoát 1 với đúng số của v2.
- [ ] **Step 6: Commit** `docs: describe the thirty wave game`.
