# Chặng 4: Bốn vùng Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 30 màn chạy trên năm cảnh riêng, mọi quái và trùm có hình và dáng lấy đà của mình, hình chỉ tải khi sắp cần.

**Architecture:** Danh sách hình chia thành nhóm `common` và nhóm theo cảnh. Bộ vẽ được báo màn đang chơi, tải nhóm hiện tại rồi nhóm kế, và luôn có cách vẽ thay thế khi nhóm chưa tới. Sàn là nền lát, vật cảnh đứng ngoài mép sân.

**Tech Stack:** TypeScript 7.1.2 strict, Phaser 4.3.0, Vitest 5.1.2.

**Spec:** [Đưa gameplay v2 vào Võ Nhân](../specs/2026-12-28-dua-gameplay-v2-vao-v1-design.md), mục 6.3, 6.4, 6.7.

## Global Constraints

- **V2** là `/Users/phtran/orca/workspaces/vltk-survive-v2/skilltree-waves` ở commit `2141b00`, chỉ đọc. **V1** đọc từ tag `v1-20-man`.
- Không sửa `contracts`, `data`, `rules`, `sim`, `view-models`, `save` trong chặng này.
- Lõi không dùng Phaser, Preact hay DOM. `src/shell` không import `src/battle` hay Phaser. Bộ vẽ không ghi vào snapshot.
- Code mới theo v1: nháy đơn, không chấm phẩy, tên rõ nghĩa. Không ghi chú trừ ràng buộc mà code không nói được. Tối đa 500 dòng mỗi file.
- Sàn chơi không có vết sáng, đường đỏ hay đốm tròn dễ nhầm với đòn địch. Không vật cảnh nào nằm trong sân 2400 × 2400 su.
- Chân nhân vật nằm đúng `toStage(x, z)`; đổi hình không đổi vùng trúng đòn.
- Trúc Lâm màn 1–7, màn 5 mưa đêm; Cổ Trấn 8–15; Tuyết Sơn 16–23 có tuyết rơi; Ma Điện 24–30.
- Không dùng hình jxdocs. Không kiểm thử bằng chụp màn hình.
- Commit theo từng việc, kèm `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`.

## Review Focus

1. Mạng chậm, qua vùng mới khi hình chưa tới: trận vẫn chạy, có nền màu và quái thay thế, hình đúng hiện ra khi tải xong (việc 1).
2. Tiếp tục lượt đã lưu ở màn 24: tải thẳng Ma Điện, không tải Trúc Lâm (việc 1).
3. Tướng đứng sát mép trên: cổng và cây không che tướng hay cảnh báo (việc 2).
4. Song Đao Huynh Đệ và Vô Diện Tông Sư đổi hành giữa trận: khăn đổi màu, hình không nháy (việc 3).
5. Quái lấy đà rồi bị choáng: bỏ dáng lấy đà ngay (việc 3).

## Bản đồ file

| Đường dẫn | Nhiệm vụ |
|---|---|
| `src/art/artGroups.ts` | Nhóm nào gồm file nào; màn nào cần nhóm nào |
| `src/battle/phaser/artLoader.ts` | Tải nhóm sau khi vào game |
| `src/art/scenery/zones.ts` | Số đo nền và vật cảnh, đọc `zones.json` lúc dựng |
| `src/battle/geometry/zoneLayout.ts` | Chỗ đặt vật cảnh, thuần số học |
| `src/battle/draw/ground.ts` | Vẽ nền, mép, vật cảnh, thời tiết |
| `src/art/figures/newFoes.ts` | Số đo quái, trùm và dáng lấy đà mới |

---

### Task 1: Tải hình theo nhóm

**Files:**
- Merge: nhánh `art-zones`, `art-foes` (chỉ `public/assets/art/{zones,foes}`, `tools/{zone-art,figure-art}`)
- Create: `src/art/artGroups.ts`, `src/battle/phaser/artLoader.ts`
- Modify: `src/art/{manifest,load}.ts`, `src/battle/phaser/{host,battleScene}.ts`, `src/battle/phaserBattleRenderer.ts`, `src/shell/{battleRenderer,gameShell}.ts`, `tools/check-browser/index.mjs`
- Test: `tests/art/artGroups.test.ts`, `tests/battle/artLoader.test.ts`, `tests/unit/shell.test.ts`

**Interfaces:**
- Produces:

```ts
export type ZoneSceneId = 'trucLam' | 'trucLamDem' | 'coTran' | 'tuyetSon' | 'maDien'
export type ArtGroup = 'common' | `zone:${ZoneSceneId}`
export function filesOf(group: ArtGroup): readonly string[]
export function groupsForWave(wave: number): { readonly now: readonly ArtGroup[]; readonly next: readonly ArtGroup[] }
export interface ArtLoader { want(groups: readonly ArtGroup[]): void; has(group: ArtGroup): boolean }
```

`BattleRenderer` thêm `prepareWave(wave: number): void`; shell gọi khi vào lượt, khi tiếp tục lượt lưu và khi bắt đầu mỗi màn. `now` gồm `common` và cảnh của màn; `next` là cảnh khác `now` xuất hiện trong hai màn tới. Quái thuộc nhóm của cảnh đầu tiên cần nó, suy từ dữ liệu màn của lõi; quái có mặt ở nhiều hơn một vùng vào `common`. Nhóm `next` chỉ bắt đầu tải sau khi `now` xong. Hình đã tải thì giữ.

Chặng 1 đã có `BattleRenderer.artState`: `loading` giữ đồng hồ trận và hiện "Đang tải hình…", `failed` chặn trận và hiện nút `Tải lại trang`. Từ chặng này `artState` chỉ phụ thuộc nhóm `common`. Nhóm cảnh chưa tới hoặc hỏng không giữ trận: vẽ nền màu và quái thay thế, và chỉ hiện câu báo khi file đã thử lại mà vẫn hỏng.

- [ ] **Step 1: Viết test nhóm**: mỗi quái xuất hiện ở màn N có mặt trong `groupsForWave(N).now`, kiểm tra cả 30 màn từ dữ liệu lõi; màn 1 không cần file của `coTran`, `tuyetSon`, `maDien`; màn 7 có `next` chứa `zone:coTran`; màn 4 có `next` chứa `zone:trucLamDem`; mọi file của mọi nhóm tồn tại; không file nào ở hai nhóm.
- [ ] **Step 2: Viết test tải** với một bộ tải giả: gọi `want` hai lần không tải lại; một file hỏng thì thử lại đúng một lần, nhóm vẫn `has` bằng `false`, trận không dừng, `onArtError` gọi một lần.
- [ ] **Step 3: Viết test shell**: tiếp tục lượt lưu ở màn 24 gọi `prepareWave(24)` trước khung vẽ đầu tiên.
- [ ] **Step 4: Chạy** các test trên → FAIL.
- [ ] **Step 5: Viết code.** Phaser do shell bước nhịp, nên phải chắc bộ tải vẫn chạy khi đang ở menu giữa màn. Thêm trường hợp vào `check:browser`: vào màn 24 bằng bảng gỡ lỗi, chờ `zone:maDien` xong, không có lỗi trong console.
- [ ] **Step 6: Chạy** `npm test && npm run build && npm run check:browser` → PASS.
- [ ] **Step 7: Commit** `feat: load battle art by zone`.

---

### Task 2: Năm cảnh

**Files:**
- Create: `src/art/scenery/zones.ts`, `src/battle/geometry/zoneLayout.ts`
- Modify: `src/art/manifest.ts`, `src/art/scenery/stage.ts`, `src/battle/draw/ground.ts`, `src/battle/layers.ts`, `src/battle/phaser/painter.ts`
- Delete: ảnh `public/assets/art/stage/*` không còn ai dùng; giữ ảnh đêm nếu màn tiêu đề đang dùng
- Test: `tests/battle/{zoneLayout,ground}.test.ts`

**Interfaces:**
- Consumes: `ArtLoader.has`, `StageCamera.stageView`.
- Produces:

```ts
export interface PlacedProp { file: string; at: Point; width: number; height: number; mirror: boolean; side: 'far' | 'near' | 'left' | 'right' }
export function zoneProps(zone: ZoneSceneId): readonly PlacedProp[]
export function visibleTiles(view: StageView): readonly Point[]
```

Nền lát 1600 × 1104 px phủ đúng 800 × 552 trên sân khấu, lặp theo gốc sân, vẽ chỉ các ô trong khung nhìn. Ngoài mép sân: dải `border.webp` 1600 × 400 chạy dọc bốn cạnh, rồi vật `border` nối nhau dọc mép, vật `filler` xen phía sau, một `landmark` giữa cạnh xa. Cỡ theo `displayLongEdge`. Chỗ đặt sinh cố định từ `createRng` với hạt bằng tên cảnh, cách nhau ít nhất nửa bề rộng. Vật cao hơn 320 su chỉ đứng ở cạnh xa và hai bên. Mọi vật đứng ngoài mép ít nhất 30 su; phần hình tràn vào sân khấu của sân không quá 40 su, nên vật ở cạnh gần đứng lùi ra theo chiều cao của nó, không thu nhỏ hình. Camera giữ nguyên mức lấn tối đa 120 su ngoài mép theo spec mục 5.1; vật cao bị cắt ở mép màn hình là đúng ý. Khi nhóm chưa tải xong: tô `baseColor` của cảnh cộng lưới mờ 100 su để còn thấy mình di chuyển. Lớp mới `props` nằm ngay sau `backdrop`.

Tông tối ở mép: giữ như v1, không phủ lên giữa sân.

- [ ] **Step 1: Viết test đặt cảnh** `zoneLayout.test.ts` cho cả năm cảnh: chân vật ngoài sân; không vật nào phủ vào sân quá 40 su, kể cả cạnh gần; vật cạnh gần cao không quá 320 su; đúng một `landmark` và nó ở cạnh xa; hai lần gọi cho cùng kết quả; `visibleTiles` phủ kín khung nhìn ở bốn góc sân và không quá 16 ô với khung 1920 × 1080.
- [ ] **Step 2: Viết test nền** `ground.test.ts`: màn 5 vẽ cảnh đêm và mưa, màn 6 trở lại ngày; màn 16 có tuyết; màn 24 vẽ `maDien`; nhóm chưa có thì tô màu, không gọi `sprite` với file thiếu; hai ô nền kề nhau chồng nhau đúng 1 px để không hở đường.
- [ ] **Step 3: Chạy** → FAIL.
- [ ] **Step 4: Viết code**, bỏ `SceneKey` và ảnh nền phóng to của chặng 1; `temporaryArt()` không còn `zone:`.
- [ ] **Step 5: Chạy** `npm test && npm run build && npm run check:browser` → PASS.
- [ ] **Step 6: Commit** `feat: paint the four zones and the rainy night`.

---

### Task 3: Quái, trùm, dáng lấy đà, dấu tinh anh

**Files:**
- Create: `src/art/figures/newFoes.ts`
- Modify: `src/art/{manifest,load}.ts`, `src/art/figures/foes.ts`, `src/battle/draw/{figures,foes,statusMarks}.ts`
- Test: `tests/battle/{figures,foeSheets,statusMarks}.test.ts`

**Interfaces:**
- Consumes: `public/assets/art/foes/{id}.webp`, `{id}-mask.webp`, `{key}-windup.webp`, `foes/frames.json`; icon `icons/affix/*.webp` từ chặng 3.
- Produces: `foeArt(kind, element)` không còn `temporary`; `foeFrame(kind, motion, strideIndex, windup): { sheet: string; mask: string; frame: number }`; `windupPose(world, enemyIndex): 'a' | 'b'`.

Ô 0–5 là chạy, 6–7 là lấy đà. Trùm: 6–7 lấy đà A, 8–9 lấy đà B. Tám hình cũ giữ khung chạy của v1 và chỉ lấy khung lấy đà từ tờ `-windup`, ô 0–1 là A, 2–3 là B. Cỡ vẽ bằng `heightSu / standingHeight`; chiều cao trong bảng `FOES` không đổi. Hai khung lấy đà chia theo nửa đầu và nửa sau của `telegraphs.progress`; không có cảnh báo thì giữ khung sau. Trùm dùng A khi cảnh báo là hình quạt hoặc hình tròn có tâm trong bán kính thân trùm cộng 20 su, còn lại dùng B. Nhấc cung hay ngả người tạm ở chặng 1 bị bỏ khi đã có khung thật. `hit` vẫn ngả 14°.

Tám dấu tinh anh dùng icon `affix`, vẽ 26 su trên đầu quái, tối đa hai dấu, giữ thứ tự ưu tiên của chặng 1; trạng thái như choáng và cháy vẫn là nét vẽ.

- [ ] **Step 1: Viết test**: mọi `HostileKindId` có tờ riêng và mặt nạ cùng cỡ; số ô của từng file khớp `frames.json`; chân quái ở `toStage(x, z)` với cả ô 256 và 384; `windup` cộng `stunned` ra khung đứng; tiến độ 0,2 và 0,8 ra hai khung lấy đà khác nhau; `traiChuHacLam` với cảnh báo quạt ra A, cảnh báo dài ra B; `voDienTongSu` đổi `elementIndex` thì chỉ màu khăn đổi; quái chưa tải hình thì vẽ hình `thoPhi`; `temporaryArt()` chỉ còn phần Liệt Hỏa.
- [ ] **Step 2: Chạy** → FAIL.
- [ ] **Step 3: Viết code.**
- [ ] **Step 4: Chạy** `npm test && npm run build && npm run check:browser` → PASS.
- [ ] **Step 5: Commit** `feat: give every foe its own figure and windup`.
