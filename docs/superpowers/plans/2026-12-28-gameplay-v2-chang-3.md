# Chặng 3: Huyền Lôi hoàn chỉnh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 12 chiêu Huyền Lôi, 18 hướng cấp 4, 10 truyền thuyết và 2 bộ đồ đều có hình riêng; menu và HUD dùng icon vẽ; trận đánh có số sát thương nổi.

**Architecture:** Hình tờ mới (`thunder/*`, `fire/*`) đi vào cùng `EffectPlayer` của chặng 1 qua một loại `Clip` mới. Thứ đang tồn tại trong snapshot (vùng, lưỡi kiếm xoay) được vẽ theo snapshot; thứ xảy ra một lần (đòn trúng, truyền thuyết) được vẽ theo sự kiện. Icon là một component `ArtIcon` nhận nhóm và ID.

**Tech Stack:** TypeScript 7.1.2 strict, Phaser 4.3.0, Preact 11, Vitest 5.1.2.

**Spec:** [Đưa gameplay v2 vào Võ Nhân](../specs/2026-12-28-dua-gameplay-v2-vao-v1-design.md), mục 6.5, 6.6, 6.7.

## Global Constraints

- **V2** là `/Users/phtran/orca/workspaces/vltk-survive-v2/skilltree-waves` ở commit `2141b00`, chỉ đọc. **V1** đọc từ tag `v1-20-man`.
- Không sửa luật hay số trong `contracts`, `data`, `rules`, `sim`, `view-models`, `save`. Chặng này được **thêm** đúng hai thứ chỉ để hiển thị: sự kiện `setTriggered` (việc 3) và các trường ID cho icon trong view-model (việc 4).
- Lõi không dùng Phaser, Preact hay DOM. `src/shell` không import `src/battle` hay Phaser. Bộ vẽ không ghi vào snapshot.
- Code chép từ v2 giữ cách viết v2; code mới theo v1: nháy đơn, không chấm phẩy, tên rõ nghĩa.
- Không viết ghi chú trong code trừ ràng buộc mà code không nói được. Tối đa 500 dòng mỗi file.
- Bán kính, góc, thời điểm và số lượng lấy từ sự kiện, snapshot hoặc `SKILL_CATALOG`; không chép lại số luật vào phần hình.
- Mỗi hướng cấp 4 khác nhau qua hình dạng, số lượng hoặc nhịp, không chỉ đổi màu.
- Tôn trọng giảm chuyển động, giảm chớp và mức đồ họa như chặng 1: một lớp, tối đa 250 ms, không lớp cộng sáng.
- Vùng cảnh báo của địch luôn thấy rõ trên hiệu ứng của mình.
- Không dùng hình jxdocs hay flipbook Eteru. Không kiểm thử bằng chụp màn hình.
- Commit theo từng việc, kèm `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`.

## Review Focus

1. Đổi hướng cấp 4 giữa trận: lần đánh kế tiếp dùng hình mới, vùng cũ còn trên sân không nhảy hình vô lý (việc 2).
2. Quái chết ngay trong đòn nối hoặc đòn ba nhịp: tia vẫn tới chỗ nó vừa đứng, không văng lỗi (việc 2).
3. Đánh 80 quái cùng lúc: số sát thương không phủ kín màn hình và không mất số tướng bị đánh (việc 5).
4. Một icon tải hỏng: ô vẫn hiện chữ thay thế cũ, không có khung ảnh vỡ (việc 4).
5. Mang nhiều truyền thuyết kích hoạt liên tục: tổng hiệu ứng vẫn dưới 140 (việc 3).

## Bản đồ file

| Đường dẫn | Nhiệm vụ |
|---|---|
| `src/art/effects/sheets.json` | Kích thước, khung, tâm, bán kính của 29 tờ hình |
| `src/art/effects/vfxSheets.ts` | Kiểu, tra cứu, nhóm tải |
| `tools/vfx-art/recipes.json` | Công thức chiêu, truyền thuyết, bộ; chỉ cho người làm hình và soát |
| `src/battle/effects/sheetClips.ts` | Tạo `Clip` từ tờ hình |
| `src/battle/effects/huyenLoi/*.ts` | Mỗi nhóm chiêu một file |
| `src/battle/effects/gearEffects.ts` | Truyền thuyết và bộ |
| `src/battle/effects/skillEntities.ts` | Vùng và lưỡi xoay theo snapshot |
| `src/battle/geometry/groundTransform.ts` | Quay hình nằm trên mặt đất nghiêng |
| `src/battle/draw/damageNumbers.ts` | Số nổi |
| `src/ui/components/ArtIcon.tsx` | Icon vẽ có chữ thay thế |

---

### Task 1: Kho hình hiệu ứng mới

**Files:**
- Merge: nhánh `art-vfx` (chỉ `public/assets/art/{fire,thunder}`, `tools/vfx-art`)
- Create: `src/art/effects/{sheets.json,vfxSheets.ts}`, `src/battle/effects/sheetClips.ts`, `src/battle/geometry/groundTransform.ts`, `tools/vfx-art/recipes.json`
- Delete: `public/assets/art/vfx.json` (tách thành hai file JSON trên)
- Modify: `src/art/{manifest,load}.ts`, `src/art/effects/painter.ts`, `src/battle/phaser/painter.ts`, `src/battle/effects/{clips,effectPlayer}.ts`, `tools/vfx-art/{studio,review}.py`, `tools/vfx-art/sources.json`
- Test: `tests/art/vfxSheets.test.ts`, `tests/battle/{groundTransform,sheetClips}.test.ts`

**Interfaces:**
- Consumes: `Clip`, `EffectPlayer`, `GroundArea`, `Painter` của chặng 1.
- Produces:

```ts
export type SheetName = keyof typeof sheets
export interface VfxSheet { width: number; height: number; columns: number; frames: number; footX: number; footY: number; loop: boolean; soft: boolean; rotate: boolean; fps: number; radius: number }
export const VFX_SHEETS: Readonly<Record<SheetName, VfxSheet>>
export const COMMON_SHEETS: readonly SheetName[]
export const FIRE_SKILL_SHEETS: readonly SheetName[]

export type GroundMatrix = { spin: number; scaleX: number; scaleY: number; tilt: number }
export function groundMatrix(facing: number, scaleAlong: number, scaleAcross: number): GroundMatrix

export interface SheetCue { sheet: SheetName; at: Point; radius: number; lifeMs?: number; delayMs?: number; alpha?: number; tint?: number; angle?: number; mirror?: boolean; ground?: boolean; matrix?: GroundMatrix; follow?: 'hero' | number; extra?: boolean }
export function sheetClip(cue: SheetCue): Clip
export function sheetFrame(sheet: SheetName, ageMs: number, lifeMs?: number): number
```

`groundMatrix` phân rã `P · R(facing) · S(along, across)` với `P = diag(1, 0.69)` thành `R(spin) · diag(scaleX, scaleY) · R(tilt)`, để `Painter.sprite` vẽ bằng một container lồng một ảnh. Thêm tùy chọn `originX?: number` và `matrix?: GroundMatrix` cho `sprite`; không truyền thì ảnh vẽ như cũ.

- [ ] **Step 1: Viết test tờ hình** `vfxSheets.test.ts`: 29 tờ; mỗi tờ có file `.webp` đúng cỡ `width·columns × height·ceil(frames/columns)`; `COMMON_SHEETS` gồm mọi `thunder/*` cùng `fire/bleed` và `fire/burning`; hai nhóm tải không trùng và gộp lại đủ 29.
- [ ] **Step 2: Viết test biến đổi** `groundTransform.test.ts`: với `facing` 0, 0,7, π/2, −2,1, áp lại ba bước lên `(1,0)` và `(0,1)` khớp `P·R·S` tới 6 chữ số; `facing` 0 cho hình không xoay.
- [ ] **Step 3: Viết test clip** `sheetClips.test.ts`:

```ts
test('a sheet covers the requested radius and keeps its foot in place', () => {
  const drawn = drawOnce(sheetClip({ sheet: 'thunder/nova', at: { x: 40, y: 20 }, radius: 220, ground: true }))
  expect(drawn).toMatchObject({ x: 40, y: 20, scale: 2, originX: 0.5, originY: 0.5 })
})
```

  Và: tờ không lặp chạy hết khung đúng một lần trong `lifeMs`; tờ lặp quay vòng theo `fps`, mờ dần trong `min(120, lifeMs/4)` ms cuối; `follow` là uid đã chết thì clip đứng yên ở chỗ cuối; `ground` vào lớp `groundEffects`, còn lại vào `air`; đang có cảnh báo chồng lên thì xuống `airUnderWarnings`; giảm chuyển động giữ khung giữa của tờ và kết thúc trong 250 ms.
- [ ] **Step 4: Chạy** `npx vitest run tests/art tests/battle` → FAIL.
- [ ] **Step 5: Viết code.** Tải `COMMON_SHEETS` lúc đầu; chưa tải `FIRE_SKILL_SHEETS` (chặng 5). Sửa đường dẫn trong `tools/vfx-art`, chạy lại `review.py` để chắc công cụ còn đọc được, không commit file ảnh sinh lại nếu giống cũ.
- [ ] **Step 6: Chạy lại, rồi** `npm run build && npm run check:browser` → PASS.
- [ ] **Step 7: Commit** `feat: load and draw the new effect sheets`.

---

### Task 2: 12 chiêu Huyền Lôi và 18 hướng cấp 4

**Files:**
- Create: `src/battle/effects/huyenLoi/{strikes,fields,buffs,index}.ts`, `src/battle/effects/skillEntities.ts`
- Delete: `src/battle/effects/huyenLoiEffects.ts` (chuyển vào thư mục trên)
- Modify: `src/battle/effects/{combatEffects,heroAuras}.ts`, `src/battle/phaserBattleRenderer.ts`, `src/art/manifest.ts`, phần vẽ đạn và vùng của chặng 1
- Test: `tests/battle/{huyenLoiVariants,skillEntities}.test.ts`

**Interfaces:**
- Consumes: `sheetClip`, `groundMatrix`, `effectsOf`, `EffectContext`, `WorldSnapshot.{fields,projectiles,effectKinds}`.
- Produces: `huyenLoiClips(skillId, area, context): Clip[]` giữ nguyên chữ ký; `drawSkillEntities(layers, frame): ReadonlySet<number>` trả về uid đã vẽ để phần vẽ chung bỏ qua; `variantOf(build, skillId): SkillVariantId | null`.

Công thức nhìn đầy đủ ở `tools/vfx-art/recipes.json` khóa `skills.{id}.{motion,base,a,b}` và `wiring`; kích thước hiển thị trong đó là bắt buộc. Khi số ở đó khác sự kiện hay snapshot, theo sự kiện và snapshot. Bảng dưới chốt chỗ người làm phải chọn:

| Chiêu | Gốc | Hướng a | Hướng b | Nguồn vị trí |
|---|---|---|---|---|
| `lienLoi` | tia và nổ từng nấc | nhiều nấc hơn, tự theo sự kiện | thêm `slant` rộng 52, 180 ms khi quay lại mục tiêu đã trúng trong cùng `tick` | `enemyDamaged` |
| `loiTrong` | một `nova` | ba `nova` lớn dần, theo từng đòn thật | một `nova` cộng `clap` rộng 142, 320 ms | `skillStrikeLanded`, thiếu thì `skillPhaseStarted` |
| `tranPhu` | trận bùa và một lá bùa đứng | thêm gió hút ngược mỗi nhịp | nổ một lần khi vùng hết giờ | `fields` |
| `thienTeTanLoi` | cột sét | ba cột ở ba chỗ | cột cộng hai `slant` đối xứng khi đòn kết liễu | `skillStrikeLanded`, `enemyKilled` |
| `nguLoiOanhDinh` | `slant` đổi chiều từng đòn | bảy đòn, `nova` rộng hơn | cột rộng 92 tại một mục tiêu | `skillStrikeLanded` |
| `loiKiemTran` | ba kiếm | năm kiếm | kiếm lao vào mục tiêu gần nhất, một vụ nổ khi hết giờ | `projectiles` bị động |
| `lietDiaChan` | ba khe | năm khe, quạt rộng | một khe dài, ba nhịp | `skillPhaseStarted` lấy góc và tầm; nhịp theo `skillStrikeLanded` |
| `loiTruongTran` | một trượng | ba trượng nhanh, mỗi cái 160 ms | trượng cộng `nova` | `skillStrikeLanded` |
| `thienLoiVong` | lưới | lưới lớn, gió hút | lưới nhỏ, tia nổ trên tinh anh và trùm mỗi nhịp | `fields` |
| `hoTheLoiCuong` | khiên trước sau, `nova` mỗi nhịp | – | – | `buffStarted`/`buffEnded` |
| `danLoiQuyNguyen` | hai cầu sét nhấp nhô | – | – | như trên |
| `banThachLoiGiap` | giáp đá theo tướng, `nova` khi phản đòn | – | – | như trên; phản đòn khi `heroDamaged` lúc buff còn |

Nếu lõi không phát `skillStrikeLanded` cho một chiêu nhiều nhịp thì dùng `enemyDamaged` gộp theo `tick`, và ghi lại trong báo cáo; không tự đặt đồng hồ đoán nhịp luật. Trạng thái "kết liễu" suy từ `enemyKilled` cùng `tick`, cùng chỗ.

- [ ] **Step 1: Viết test hướng** `huyenLoiVariants.test.ts`, chạy lõi thật qua `createGearArena` với từng chiêu ở gốc, a, b, quái máu dày:

```ts
test.each(SKILLS_WITH_VARIANTS)('%s looks different on each level four path', (skillId) => {
  const looks = [null, 'a', 'b'].map((path) => silhouette(castInArena(skillId, path)))
  expect(new Set(looks).size).toBe(3)
})
```

  `silhouette` ghi tờ hình, số lượng, bán kính làm tròn và thời điểm, **không ghi màu và độ mờ**. Và: 18 hướng đều có mặt; `lietDiaChan-a` có 5 khe phủ kín góc quạt, bán kính bằng `range` của sự kiện; `loiTrong-a` ba vòng lớn dần; `loiKiemTran` vẽ đúng số lưỡi trong snapshot, tại đúng vị trí nội suy nhấc 28 su; bán kính của `thienLoiVong`, `tranPhu` bằng `fields.radius`.
- [ ] **Step 2: Viết test sống sót** `skillEntities.test.ts`: đổi hướng cấp 4 khi vùng còn trên sân thì vùng đó giữ hình lúc sinh ra; mục tiêu bị xóa giữa chuỗi vẫn có tia tới chỗ cuối; hết vùng thì hình biến mất ngay khung sau; vùng và đạn đã có hình riêng không bị vẽ chung lần nữa; giảm chuyển động vẫn thấy ranh vùng.
- [ ] **Step 3: Chạy** `npx vitest run tests/battle` → FAIL.
- [ ] **Step 4: Viết code**, xóa năm chiêu tạm khỏi `SKILL_ART` (`temporary: false`), bỏ clip tạm.
- [ ] **Step 5: Chạy lại, rồi** `npm run build && npm run check:browser` → PASS; `temporaryArt()` không còn chiêu Huyền Lôi.
- [ ] **Step 6: Commit** `feat: give every Huyen Loi skill and path its own look`.

---

### Task 3: Truyền thuyết và bộ đồ

**Files:**
- Create: `src/battle/effects/gearEffects.ts`
- Modify: `src/contracts/simEvents.ts`, `src/sim/pools/eventQueue.ts`, `src/sim/legendary/gearTriggers.ts`, `src/battle/effects/{combatEffects,heroAuras}.ts`
- Test: `tests/battle/gearEffects.test.ts`, `tests/unit/setTriggered.test.ts`

**Interfaces:**
- Consumes: `sheetClip`, sự kiện `legendaryTriggered`, `HeroBuild`, trang bị đang mặc trong `EffectContext`.
- Produces: sự kiện mới, chỉ để hiển thị:

```ts
{ readonly type: 'setTriggered'; readonly setId: GearSetId; readonly trigger: 'hit' | 'buffCast' | 'shieldBreak'; readonly x: number; readonly z: number }
export function gearClips(event: Extract<SimEvent, { type: 'legendaryTriggered' | 'setTriggered' }>, context: EffectContext): Clip[]
```

`GearSetId` có sẵn trong `src/contracts/gear.ts`. Phát tại chỗ `GearTriggers` vừa đặt lại hồi chiêu, chỉ cho hiệu ứng thuộc bộ, không cho bảo vật. Không gọi RNG, không đổi thứ tự hành động.

Hình theo `recipes.json` khóa `legendaries` và `sets`. Chỗ lõi không cho đủ dữ liệu thì làm đơn giản như sau: `canLongVan` hai vết cắt ±35° tại chỗ sự kiện, trễ 0 và 60 ms; `huyetTamY` vỏ khiên màu `#ff803b` theo tướng khi còn khiên, tối đa 6 giây sau lần kích hoạt cuối; `muLongHac` lông vũ bên tướng 600 ms khi kích hoạt; `hanBangLy` vệt băng dưới chân theo `fields` nếu lõi đặt vùng, nếu không thì mỗi 22 su tướng đi khi đang mặc món này, tối đa 64, và một vụ nổ băng R60 khi có sự kiện; `doanHonDao` vết máu tại chỗ sự kiện 200 ms; `amDuongBoi` cặp cá cộng nhánh theo hành vũ khí. Mốc 2 món của bộ không có hình vì chỉ cộng chỉ số.

- [ ] **Step 1: Viết test lõi** `setTriggered.test.ts`: mặc đủ 4 món Thiên Lôi, đòn `chain` phát đúng một `setTriggered` mỗi 1,5 giây; Huyền Vũ phát `buffCast` và `shieldBreak`; mặc 2 món thì không phát; cùng hạt ngẫu nhiên, 10 giây trận cho máu quái và máu tướng bằng nhau khi bỏ qua sự kiện mới và bằng kết quả tại commit gốc (ghi số cố định lấy từ commit gốc).
- [ ] **Step 2: Viết test hình** `gearEffects.test.ts`: cả 10 truyền thuyết và 3 lần kích của bộ cho ít nhất một clip ở đúng chỗ; không hai món nào có cùng `silhouette`; kích hoạt 200 lần trong một giây thì `EffectPlayer.size` ≤ 140; đồ họa thấp vẫn thấy ít nhất một lớp.
- [ ] **Step 3: Chạy** `npx vitest run tests/battle tests/unit/setTriggered.test.ts` → FAIL.
- [ ] **Step 4: Viết code.** `src/audio/director.ts` bỏ qua sự kiện mới.
- [ ] **Step 5: Chạy** `npm test` → PASS.
- [ ] **Step 6: Commit** `feat: show legendary and set effects`.

---

### Task 4: Icon vẽ trong menu và HUD

**Files:**
- Merge: nhánh `art-icons` (chỉ `public/assets/art/icons`, `tools/icon-art`)
- Create: `src/ui/components/ArtIcon.tsx`, `src/ui/styles/artIcon.css`, `src/art/iconIndex.ts` (bảng ID từ `icons/index.json`)
- Modify: `src/view-models/{inventory/itemVm,shop/shelfVm,forge/socketVm,journey/eventVm,journey/levelUpVm,report/resultVm,codex/codexVm}.ts` (thêm trường ID); `src/ui/{components/{GearTile,LegendaryBlock,EventModal},hud/{ActionBar,GearShortcut},shop/{PillShelf,ShelfCards,GearShelf},forge/GemTab,inventory/BagSection,skillTree/{SkillGrid,SkillDetail,SlotBar},report/ResultBuild,screens/{SectSelectScreen,CodexScreen}}.tsx`; vẽ vật rơi của chặng 1 dùng `icons/pickup/*`
- Test: `tests/art/icons.test.ts`, `tests/unit/artIcon.test.ts`

**Interfaces:**
- Produces:

```ts
export type IconGroup = 'skills' | 'gear' | 'legendary' | 'manual' | 'potion' | 'relic' | 'event' | 'gem' | 'pickup' | 'affix'
export interface IconRef { readonly group: IconGroup; readonly id: string }
export function iconUrl(icon: IconRef): string
export function ArtIcon(props: { icon: IconRef; fallback: ComponentChildren; mark?: 'a' | 'b' | null }): JSX.Element
```

View-model chỉ thêm trường ID mà dữ liệu nguồn đã có: `ItemTileVm.templateId` và `legendaryId: LegendaryEffectId | null`, `ShopGemCardVm.gemId`, `SocketVm.gem.gemId`, `EventOfferVm.eventId`, `LevelUpCardVm.icon`, ID bí kíp và bảo vật trong báo cáo kết quả và Bộ Sưu Tập. Tên hiển thị không đổi. Đồ truyền thuyết dùng icon `legendary`, món khác dùng `gear`.

`ArtIcon`: `<img alt="" loading="lazy" decoding="async">` trong khung vuông; trước khi tải xong hoặc khi lỗi thì hiện `fallback` là chữ hoặc SVG hiện nay. Tên đọc màn hình vẫn ở nút cha. `mark` là dấu góc "A" hoặc "B" cho hướng cấp 4. Dấu hành, trạng thái, loại đường và ô đồ trống giữ SVG.

- [ ] **Step 1: Viết test đủ ID** `icons.test.ts`: mọi chiêu, mẫu đồ, truyền thuyết, bí kíp, đan dược, bảo vật, biến cố, ngọc và 8 dấu tinh anh lấy từ dữ liệu lõi đều có trong bảng và có file; bảng không có ID thừa.
- [ ] **Step 2: Viết test component** `artIcon.test.ts`: có `src` đúng; sự kiện `error` hiện lại `fallback` và gỡ ảnh; nhãn nút của `ActionBar`, `SlotBar`, `SkillNode` không đổi; ô chiêu hướng b hiện dấu "B"; ô trống vẫn là "—".
- [ ] **Step 3: Chạy** `npx vitest run tests/art tests/unit/artIcon.test.ts` → FAIL.
- [ ] **Step 4: Viết code**, giữ kích thước ô hiện nay để không đổi bố cục ở khung 360 px.
- [ ] **Step 5: Chạy** `npm test && npm run build && npm run check:browser` → PASS.
- [ ] **Step 6: Commit** `feat: use painted icons across menus and HUD`.

---

### Task 5: Số sát thương nổi

**Files:**
- Create: `src/battle/draw/damageNumbers.ts`, `src/battle/phaser/numberLabels.ts`
- Modify: `src/battle/phaserBattleRenderer.ts`, `src/battle/layers.ts` nếu cần lớp chữ
- Test: `tests/battle/damageNumbers.test.ts`

**Interfaces:**
- Produces:

```ts
export interface FloatingNumber { text: string; color: string; x: number; y: number; alpha: number; scale: number }
export interface DamageNumbers { add(event: SimEvent, world: Readonly<WorldSnapshot>, nowMs: number): void; at(nowMs: number): readonly FloatingNumber[]; clear(): void }
export function createDamageNumbers(): DamageNumbers
```

Theo `git show v1-20-man:src/view/damageNumbers.ts`, đổi độ dài v1 sang su (gấp đôi): sống 0,5 giây, bay lên 60 su, cách đầu 14 su; quái bị đánh màu trắng, chí mạng `#ffe14d` to hơn; tướng mất máu `-N` `#ff5a50`; hồi máu `+N` `#7dff8a`; đòn bị khiên đỡ hết hiện "Đỡ". Tối đa 40 số; số của tướng và chí mạng đẩy số thường cũ nhất ra. Sát thương lên cùng một quái trong cùng `tick` gộp thành một số; làm tròn, dưới 0,5 thì bỏ. Hồi máu dưới 1 cộng dồn tới 1 mới hiện. Số nằm trên cảnh báo, dưới HUD. Giảm chuyển động: đứng yên rồi mờ. Đồ họa thấp: chỉ hiện chí mạng và số của tướng. Đổi màn hoặc bắt đầu lượt mới thì xóa hết.

- [ ] **Step 1: Viết test**, gồm:

```ts
test('the hero wound still shows when the floor is full of numbers', () => {
  const numbers = createDamageNumbers()
  for (let uid = 1; uid <= 80; uid++) numbers.add(hit(uid, 10), world, 0)
  numbers.add(heroDamaged(25, 0), world, 0)
  const shown = numbers.at(1)
  expect(shown).toHaveLength(40)
  expect(shown.map(({ text }) => text)).toContain('-25')
})
```

  Và từng quy tắc của đoạn trên: màu, gộp `tick`, "Đỡ", dồn hồi máu, hết 0,5 giây thì mất, giảm chuyển động, đồ họa thấp, `clear`.
- [ ] **Step 2: Chạy** `npx vitest run tests/battle/damageNumbers.test.ts` → FAIL.
- [ ] **Step 3: Viết code.** Phaser dùng 40 nhãn chữ tạo sẵn, phông thân chữ của v1, viền tối; chỉ đặt lại chữ khi nội dung đổi.
- [ ] **Step 4: Chạy** `npm test && npm run build && npm run check:browser` → PASS.
- [ ] **Step 5: Commit** `feat: show floating damage numbers`.
