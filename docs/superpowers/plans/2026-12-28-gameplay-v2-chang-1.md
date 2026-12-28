# Gameplay v2 trong Võ Nhân: lộ trình và chặng 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sau chặng 1, Võ Nhân chạy đủ 30 màn bằng luật v2 với Huyền Lôi, menu v2 và hình v1 sẵn có.

**Architecture:** Chép nguyên lõi, menu và âm thanh v2 vào cùng đường dẫn `src/…`. `GameShell` giữ nhịp chạy duy nhất và gọi một `BattleRenderer`; bản thật dùng Phaser ở `src/battle`, bản không hình dùng cho test. Hàm vẽ chỉ đọc snapshot và ghi ra một `Painter`, nên test được mà không cần Phaser.

**Tech Stack:** Node >=22.14.0, TypeScript 7.1.2 strict, Phaser 4.3.0, Preact 11, Vite 8.4.6, Vitest 5.1.2, tsx.

**Spec:** [Đưa gameplay v2 vào Võ Nhân](../specs/2026-12-28-dua-gameplay-v2-vao-v1-design.md)

## Lộ trình

Chặng 1 được viết chi tiết ở dưới. Khi một chặng xong, Opus viết kế hoạch chi tiết của chặng kế rồi làm tiếp, không dừng chờ. Chủ dự án duyệt hình một lần ở chặng 7.

| Chặng | Giao được gì | Việc chính |
|---|---|---|
| 1. Lõi và khung | 30 màn chơi được | Kế hoạch này |
| 2. Giao diện v1 | Menu và HUD trông như v1 | Màu, khung, phông, icon, tên game; tiếng và nhạc v1; **Giảm chớp sáng**; chép 4 tùy chọn từ `docBoGiangHo`; rung màn hình của v1 theo tùy chọn sẵn có |
| 3. Huyền Lôi | 12 chiêu, 18 hướng đánh nhìn khác nhau | 5 hiệu ứng mới, hiệu ứng theo hướng cấp 4, truyền thuyết và bộ, icon; số sát thương nổi của v1 **[Đề xuất, spec chưa nói]** |
| 4. Bốn vùng | Không còn cảnh, quái, trùm tạm | Nền lát và vật viền 4 vùng, bẫy, 9 quái, 2 trùm, dáng lấy đà, 8 dấu tinh anh, tải hình theo vùng |
| 5. Tô Yến | Phái Liệt Hỏa hoàn chỉnh | Thử một hướng chạy trước, rồi 8 hướng; 12 chiêu, icon, tải hình theo phái |
| 6. Bộ Sưu Tập, dọn dẹp | Bản đầy đủ, không hình tạm | Hai dấu bộ đồ, icon còn lại, trang xem hình mới, README, CREDITS, kiểm tra toàn bộ |
| 7. Duyệt | Gộp vào `main` | Chủ dự án chơi và duyệt hình, sửa theo góp ý |

Phân vai: Sonnet (`claude-sonnet-5.6`) viết code, Opus (`claude-opus-5.6`) lập kế hoạch và soát, Astra (`gpt-6.3-astra`) làm hình. Chặng 1 không tạo hình mới.

## Global Constraints

- **V2** là `/Users/phtran/orca/workspaces/vltk-survive-v2/skilltree-waves` ở commit `2141b00`. Chỉ đọc, không sửa.
- **V1** đọc từ tag `v1-20-man`, ví dụ `git show v1-20-man:src/view/clips.ts`. Không làm việc trên `main`.
- Không sửa luật hay số trong `contracts`, `data`, `rules`, `sim`, `view-models`, `save`. Ở chặng 1 sáu thư mục này giống v2 từng byte.
- Lõi không dùng Phaser, Preact hay DOM. `src/shell` không import `src/battle` hay Phaser. Bộ vẽ không ghi vào snapshot.
- Code chép từ v2 giữ cách viết v2. Code mới theo cách viết v1: nháy đơn, không chấm phẩy, tên rõ nghĩa.
- Không viết ghi chú trong code trừ ràng buộc mà code không nói được. Tối đa 500 dòng mỗi file.
- Không có Sân tập. Bảng gỡ lỗi chỉ có trong bản phát triển.
- Không đụng khóa lưu `docBoGiangHo`.
- Không dùng Three.js, hình của jxdocs, hay flipbook Eteru của v2.
- Không kiểm thử bằng chụp màn hình.
- Commit theo từng việc, kèm `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`.

## Review Focus

1. Chuyển tab rồi quay lại, hoặc cửa sổ mất rồi có lại tiêu điểm: game không được chạy nhanh gấp đôi vì Phaser tự chạy nhịp riêng (việc 5).
2. Tướng đứng sát góc sân, hoặc vừa đổi cỡ cửa sổ: chuột vẫn ngắm đúng chỗ đang chỉ (việc 3).
3. Nhiều hiệu ứng sáng nổ đúng lúc trùm lấy đà: vùng cảnh báo vẫn thấy rõ (việc 8).
4. Mạng chậm hoặc một file hình hỏng: menu vẫn mở, không văng lỗi, người chơi thấy câu báo thay vì màn hình đen (việc 5).
5. Máy tắt WebGL: hiện câu báo tiếng Việt thay vì trang trống (việc 5).

## Bản đồ file

| Đường dẫn | Nhiệm vụ |
|---|---|
| `src/{contracts,data,rules,sim,view-models,save}` | Lõi v2, chép nguyên |
| `src/{ui,audio}` | Menu, HUD, điều khiển, âm thanh v2 |
| `src/shell/` | `GameShell`, phiên chơi, đồng hồ, giao diện `BattleRenderer`, phép chiếu mặt đất |
| `src/debug/` | Bảng gỡ lỗi v2, bỏ lớp phủ Three.js |
| `src/art/` | Hình v1: sheet, khung tướng, quái, flipbook, danh sách hình |
| `src/battle/geometry/` | Camera, hình cảnh báo, thuần số học |
| `src/battle/draw/` | Hàm vẽ từng loại đối tượng, thuần |
| `src/battle/effects/` | Sự kiện → hiệu ứng, và phát hiệu ứng |
| `src/battle/phaser/` | Nơi duy nhất import Phaser |
| `tests/{unit,balance,perf}` | Test v2 |
| `tests/{battle,art}` | Test mới |
| `tools/check-browser/` | Mở Chrome kiểm tra game tải và chạy |

---

### Task 1: Lõi v2 chạy trong dự án, đúng số

**Files:**
- Create: `src/{contracts,data,rules,sim,view-models,save}/**`, `tests/unit/**` (nhóm lõi), `tests/balance/**`, `tests/perf/sim.perf.test.ts`, `tsconfig.core.json`
- Create: `src/shell/{fixedStep,resumeGrace,waveSession,perfMonitor}.ts` từ `V2/src/render/{loop,perf}`
- Modify: `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`
- Delete: `src/**`, `tests/**` của v1; `review/truc-lam/**` trừ `review/truc-lam/assets/**`
- Test: `tests/unit/coreBoundary.test.ts`

**Interfaces:**
- Produces: `class WaveSession` (`session.sim.snapshot`, `run`, `phase`, `step(input, visit)`), `class FixedStepClock`, `class ResumeGrace`, `class PerfMonitor` (`recordFrame(nowMs, drawCalls, triangles, activeInstances)`, `sample()`), mọi export của lõi v2.

- [ ] **Step 1: Đánh dấu và tách nhánh.** `git tag v1-20-man main`, rồi tạo worktree nhánh `gameplay-v2` bằng `superpowers:using-git-worktrees`, đặt cạnh worktree sẵn có trong `/Users/phtran/Desktop/VLTK-2D.worktrees/`. Bản v1 vẫn chơi được ở thư mục chính, nên trong nhánh xóa thẳng code cũ; `src/main.ts` chỉ có lại ở việc 5, trước đó dùng `npm run typecheck` thay cho `build`. Giữ `public/`, `tools/`, `docs/`, `CREDITS.md`, `README.md` và `review/truc-lam/assets` vì `public/assets/art` trỏ symlink vào đó.
- [ ] **Step 2: Viết test ranh giới** `tests/unit/coreBoundary.test.ts`: quét import của mọi file nguồn.

```ts
const FORBIDDEN: Record<string, RegExp> = {
  core: /^(phaser|preact)|\/(ui|audio|shell|battle|art|debug)\//,
  shell: /^(phaser|preact)|\/(ui|battle|art|debug)\//,
}
test.each(['contracts', 'data', 'rules', 'sim', 'view-models', 'save'])('%s stays free of presentation', (area) => {
  expect(importsIn(`src/${area}`).filter(({ from }) => FORBIDDEN.core.test(from))).toEqual([])
})
test('the shell does not know the Phaser renderer', () => {
  expect(importsIn('src/shell').filter(({ from }) => FORBIDDEN.shell.test(from))).toEqual([])
})
```

- [ ] **Step 3: Chạy** `npx vitest run tests/unit/coreBoundary.test.ts` → FAIL vì chưa có `src/contracts`.
- [ ] **Step 4: Cấu hình.**
  - Thêm `preact ^11.3.0`; dev `@preact/preset-vite ^2.10.6`, `tsx ^4.23.16`, `@types/node ^22.20.8`.
  - `tsconfig.json`: giữ các cờ v1, thêm `jsx: react-jsx`, `jsxImportSource: preact`, `types: ["vite/client","node"]`, `noUncheckedIndexedAccess`, `allowImportingTsExtensions`, lib `DOM.Iterable`. `tsconfig.core.json` chép nguyên từ v2.
  - `vite.config.ts`: giữ `base: './'` và `testTimeout: 60_000`, thêm plugin Preact, `include: ['tests/**/*.test.{ts,tsx}']`.
  - Script: `typecheck` = `tsc --noEmit && tsc --noEmit -p tsconfig.core.json`; `build` = `npm run typecheck && vite build`; `test` = `vitest run --exclude 'tests/perf/**'`; `test:perf` = `vitest run tests/perf`; `test:balance`, `test:audit`, `test:archetypes` như v2.
- [ ] **Step 5: Chép lõi và test.** Đổi đường dẫn `src/render/loop/*`, `src/render/perf/*` thành `src/shell/*`. Chưa chép test nào import `src/ui`, `src/audio`, `src/debug`, `src/render/{index,shell,camera,vfx}`, `qa.shell` hay `vfx.harness`; chúng thuộc việc 2 hoặc việc 8.
- [ ] **Step 6: Lõi giống hệt v2.** Chạy `for d in contracts data rules sim view-models save; do diff -r "$V2/src/$d" "src/$d"; done` → không in gì.
- [ ] **Step 7: Chạy** `npm run typecheck && npm test && npm run test:perf` → PASS.
- [ ] **Step 8: So cân bằng.** Chạy `test:balance`, `test:audit`, `test:archetypes` ở cả hai dự án, lưu đầu ra ngoài repo và `diff` sau khi bỏ dòng thời gian chạy → không khác. Mốc của v2: `AUDIT PASS`, `ARCHETYPE AUDIT PASS`, vàng dùng được p50 9605, chênh lệch phái 9,1%. Nếu khác, tìm nguyên nhân; không sửa số.
- [ ] **Step 9: Commit** `feat: bring over the v2 rules, simulation and balance checks`.

### Task 2: Menu, âm thanh và GameShell chạy không cần hình

**Files:**
- Create: `src/{ui,audio}/**` từ v2; `src/debug/{hotkey,mountDebugSandbox,sandboxController,sandboxRun,telemetry}.ts*`, `src/debug/ui/**`
- Create: `src/shell/{gameShell,battleRenderer,groundProjection}.ts`, `tests/unit/headlessRenderer.ts`
- Modify: `src/ui/screens/{credits.ts,TitleScreen.tsx}`, `CREDITS.md`
- Test: các test v2 còn lại trừ nhóm Three.js; `tests/battle/groundProjection.test.ts`

**Interfaces:**
- Consumes: `WaveSession`, `PerfMonitor` từ việc 1.
- Produces:

```ts
export type HeroBuild = Pick<HeroState, 'activeSkills'>
export type MotionSettings = Pick<SettingsSave, 'graphicsQuality' | 'reducedMotion'>
export interface BattleRenderer {
  readonly perf: PerfMonitor
  applyMotionSettings(settings: MotionSettings): void
  showEvent(event: SimEvent, world: Readonly<WorldSnapshot>, build: HeroBuild, nowMs: number, quality: SettingsSave['graphicsQuality']): void
  render(snapshot: RenderSnapshot, nowMs: number): void
  dispose(): void
}

export const DEPTH_SCALE = 0.69
export function screenAngleOfGround(groundAngleRadians: number): number
export function stageAngleOfGround(groundAngleRadians: number): number
export interface GroundPoint { x: number; z: number }
export function toStage(x: number, z: number): { x: number; y: number }

export interface HeadlessRenderer extends BattleRenderer { readonly events: SimEvent[]; frames: number }
export function createHeadlessRenderer(): HeadlessRenderer
```

`GameShellOptions.engine` giữ tên, đổi kiểu thành `BattleRenderer`. `showCombatEffect(engine, …)` thành `engine.showEvent(…)`. `screenAngleOfGround` có chiều lên dương (cho mũi tên HUD); `stageAngleOfGround` có chiều xuống dương (cho Phaser).

- [ ] **Step 1: Viết test phép chiếu.**

```ts
test('squeezes depth and keeps the horizontal axis', () => {
  expect(toStage(100, 100)).toEqual({ x: 100, y: 69 })
})
test('turns ground bearings into on-screen bearings', () => {
  expect(screenAngleOfGround(0)).toBeCloseTo(0)
  expect(screenAngleOfGround(-Math.PI / 2)).toBeCloseTo(Math.PI / 2)
  expect(screenAngleOfGround(Math.PI / 4)).toBeCloseTo(-Math.atan(0.69))
  expect(stageAngleOfGround(Math.PI / 4)).toBeCloseTo(Math.atan(0.69))
})
```

- [ ] **Step 2: Chép và chỉnh test v2.**
  - Chỉ đổi đường dẫn: các file dùng `loop/`, `perf/`, `debug/sandboxRun`, `ui/`, `audio/`.
  - `shell.test`, `qa.shell.ts`, `swarm.perf.test`: dùng `createHeadlessRenderer()`. Bỏ `burstEveryEnemy` trong `swarm.perf`.
  - `hudVm.test`: kỳ vọng góc theo phép chiếu mới.
  - `pickups.test`: giữ 4 test `PickupBuffer.rarityIndex`, bỏ khối `PickupBatch`.
  - `debug.test`: bỏ khối `overlays`; giữ phím, telemetry, nhảy màn, bất tử, đổi phái, gắn và gỡ.
  - `audio/settings.test`: so `CREDIT_SECTIONS` với `CREDITS.md`; mỗi `title` và `source` phải có trong file.
  - Không chép `render*.test`, `render/`, `vfx*.test`, `vfx.harness`. Các luật cần giữ của nhóm này được viết lại ở việc 6–8. `treeSkillCatalog.test` chuyển ở việc 8.
- [ ] **Step 3: Chạy** `npm test` → FAIL vì thiếu `src/ui`, `src/shell/gameShell`.
- [ ] **Step 4: Chép `ui`, `audio`, `debug`, viết phần shell.** Trong `sandboxController.ts` bỏ `OverlayLayer`, hai nút bật khung va chạm và cảnh báo; nó chỉ cần `engine.perf`. `credits.ts` giữ mục âm thanh v2, bỏ Eteru và Sprite 2.5D, thêm một mục cho hình v1; bổ sung các mục đó vào `CREDITS.md`. Tên trên màn chính là **Võ Nhân**. Trong `theme.css` giữ nguyên màu v2; chặng 2 đổi.
- [ ] **Step 5: Chạy** `npm run typecheck && npm test && npm run test:perf` → PASS, gồm test "chains the thirty Huyen Loi stages to victory" và giới hạn 500 dòng.
- [ ] **Step 6: Commit** `feat: run the v2 menus and game shell against a renderer interface`.

### Task 3: Camera và ngắm

**Files:**
- Create: `src/battle/geometry/stageCamera.ts`
- Test: `tests/battle/stageCamera.test.ts`

**Interfaces:**
- Consumes: `DEPTH_SCALE`; `GroundProjector` từ `src/ui/input/controls.ts`; `ARENA_HALF_WIDTH_SU`, `ARENA_HALF_DEPTH_SU`.
- Produces:

```ts
export const ARENA_MARGIN_SU = 120
export const MIN_VISIBLE_DEPTH_SU = 1044
export const MIN_VISIBLE_WIDTH_SU = 500
export class StageCamera implements GroundProjector {
  readonly zoom: number
  readonly centerX: number
  readonly centerZ: number
  resize(cssWidth: number, cssHeight: number): void
  follow(heroX: number, heroZ: number): void
  screenToGround(ndcX: number, ndcY: number, out: GroundVector): GroundVector
  screenDirectionToGround(right: number, up: number, out: GroundVector): GroundVector
}
```

`zoom` là số điểm CSS cho mỗi su: `min(h / (1044 × 0,69), w / 500)`. Tâm bị kẹp để khung nhìn không vượt quá 120 su ngoài sân; trục nào khung nhìn rộng hơn sân cộng lề thì tâm trục đó là 0. NDC hướng lên là dương nên ứng với −z. Đổi hướng giữ nguyên độ dài của vectơ vào.

- [ ] **Step 1: Viết test.**

```ts
const at = (w: number, h: number, x = 0, z = 0) => { const c = new StageCamera(); c.resize(w, h); c.follow(x, z); return c }
const ground = (c: StageCamera, x: number, y: number) => c.screenToGround(x, y, { x: 0, z: 0 })

test('shows 1280 by 1044 su at 16:9', () => {
  const corner = ground(at(1280, 720), 1, 1)
  expect(corner.x).toBeCloseTo(640.3, 1)
  expect(corner.z).toBeCloseTo(-522, 1)
})
test.each([[1280, 720], [1920, 1080], [360, 800], [800, 360], [2560, 1080]])('never shows less than the minimum at %ix%i', (w, h) => {
  const corner = ground(at(w, h), 1, -1)
  expect(corner.x * 2).toBeGreaterThanOrEqual(499.9)
  expect(corner.z * 2).toBeGreaterThanOrEqual(1043.9)
})
test('stops 120 su past the arena and still aims where the pointer is', () => {
  const camera = at(1280, 720, 1200, 1200)
  const edge = ground(camera, 1, -1)
  expect(edge.x).toBeCloseTo(1320, 1)
  expect(edge.z).toBeCloseTo(1320, 1)
})
test('aims correctly right after the window changes size', () => {
  const camera = at(1280, 720, 1200, 0)
  camera.resize(1000, 1000)
  camera.follow(1200, 0)
  expect(ground(camera, 1, 0).x).toBeCloseTo(1320, 1)
})
test('moves along the on-screen diagonal at full speed', () => {
  const half = Math.SQRT1_2
  const move = at(1280, 720).screenDirectionToGround(half, half, { x: 0, z: 0 })
  expect(Math.hypot(move.x, move.z)).toBeCloseTo(1)
  expect(Math.atan2(-move.z * DEPTH_SCALE, move.x)).toBeCloseTo(Math.PI / 4)
})
test('keeps a gentle stick push gentle, and no push at zero', () => {
  const move = at(1280, 720).screenDirectionToGround(0, 0.5, { x: 0, z: 0 })
  expect(move.z).toBeCloseTo(-0.5)
  expect(at(1280, 720).screenDirectionToGround(0, 0, { x: 9, z: 9 })).toEqual({ x: 0, z: 0 })
})
```

- [ ] **Step 2: Chạy** `npx vitest run tests/battle/stageCamera.test.ts` → FAIL, chưa có file.
- [ ] **Step 3: Viết `StageCamera`.**
- [ ] **Step 4: Chạy lại** → PASS.
- [ ] **Step 5: Commit** `feat: add the slanted battle camera with exact aiming`.

### Task 4: Hình v1 và danh sách hình

**Files:**
- Create: `src/art/**` từ `v1-20-man`: `sheets.ts`, `palette.ts`, `figures/{hero,foes,motion,types}.ts`, `effects/{painter,flipbook}.ts`, `effects/glyphs/**`, `scenery/stage.ts`, `load.ts`; bỏ phần còn lại
- Create: `src/art/manifest.ts`, `src/art/point.ts` (`Point`)
- Test: `tests/art/manifest.test.ts`

**Interfaces:**
- Consumes: `HostileKindId`, `SkillId`, `ElementId`, `ZoneId`, `zoneOfWave` từ `src/contracts`.
- Produces:

```ts
export interface FoeArt { readonly figure: FoeKey; readonly heightSu: number; readonly temporary: boolean }
export interface SkillArt { readonly books: readonly BookName[]; readonly temporary: boolean }
export type BookName = keyof typeof BOOKS
export type SceneKey = 'day' | 'night' | 'town' | 'snow'
export interface WaveScene { readonly key: SceneKey; readonly weather: 'rain' | 'snow' | null; readonly temporary: boolean }
export function foeArt(kind: HostileKindId, element: ElementId): FoeArt
export const SKILL_ART: Readonly<Record<SkillId, SkillArt>>
export function sceneOfWave(wave: number): WaveScene
export function artFiles(): readonly string[]
export function temporaryArt(): readonly string[]
```

`ELEMENT_COLORS` và `SCARF_COLORS` dùng khóa hành của v2. `paintFoe` nhận chiều cao theo su; cỡ ô suy từ `artHeight`. Kích thước trong `src/art` tính bằng su, nên `HERO_SCALE`, `HIP_ABOVE_CENTER`, `FEET_BELOW_CENTER` gấp đôi bản v1. Mọi vị trí vẽ người là điểm chân.

| ID v2 | Hình chặng 1 | Cao (su) | Tạm |
|---|---|---|---|
| `enemy:cuocPhi` | `thoPhi` | 95 | |
| `enemy:noTruc` | `cungThu` | 95 | |
| `enemy:tuyetLang` | `soi` | 52 | |
| `enemy:thietGiac` | `suTuDa` | 60 | có |
| `enemy:dangDong`, `enemy:hoaBinh` | `chuongNut` | 95 | có |
| `enemy:monVe` | `moGo` | 95 | có |
| `enemy:tanSu`, `enemy:hanVu`, `enemy:voNhan` | `cungThu` | 95, 85, 90 | có |
| `enemy:thuongBang` | `thoPhi` | 95 | có |
| `enemy:thachMon` | `traiChu` | 110 | có |
| `traiChuHacLam` | `traiChu` | 150 | |
| `hongDangNuongTu` | `hoaDangNuong` | 140 | |
| `songDaoHuynhDe` hành `kim` / `thuy` | `songSu0` / `songSu1` | 155 / 135 | |
| `hanBangTruongLao` | `voDienTongSu` | 160 | có |
| `huyetMaTuongQuan` | `traiChu` | 180 | có |
| `voDienTongSu` | `voDienTongSu` | 170 | |

Cảnh: màn 5 `night` có mưa; vùng 1 `day`, vùng 2 `town`, vùng 3 `snow` có tuyết, vùng 4 `night` không mưa (tạm). Chiêu tạm: `loiKiemTran`, `lietDiaChan`, `loiTruongTran`, `thienLoiVong`, `banThachLoiGiap` và cả 12 chiêu Liệt Hỏa. Tô Yến tạm dùng Trương Cổ.

- [ ] **Step 1: Viết test.**

```ts
test('every hostile has a figure', () => {
  for (const { id, element } of [...ALL_ENEMIES, ...ALL_BOSSES]) {
    expect(foeArt(id, element === 'shifting' ? 'kim' : element).heightSu, id).toBeGreaterThan(0)
  }
})
test('every skill is listed', () => {
  expect(Object.keys(SKILL_ART).sort()).toEqual(ALL_SKILL_SPECS.map(({ id }) => id).sort())
})
test('an unknown hostile falls back instead of crashing', () => {
  expect(foeArt('enemy:chuaCo', 'tho')).toMatchObject({ figure: 'thoPhi', temporary: true })
})
test('listed files exist', () => {
  expect(artFiles().filter((file) => !existsSync(`public/assets/art/${file}`))).toEqual([])
})
test('names the twins by element', () => {
  expect(foeArt('songDaoHuynhDe', 'kim').figure).toBe('songSu0')
  expect(foeArt('songDaoHuynhDe', 'thuy').figure).toBe('songSu1')
})
test('bosses stand 1.35 to 1.8 times a person', () => {
  for (const { id } of ALL_BOSSES) for (const element of ['kim', 'thuy'] as const) {
    expect(foeArt(id, element).heightSu).toBeGreaterThanOrEqual(135)
    expect(foeArt(id, element).heightSu).toBeLessThanOrEqual(180)
  }
})
```

- [ ] **Step 2: Chạy** `npx vitest run tests/art` → FAIL.
- [ ] **Step 3: Chép và viết `manifest.ts`.** Sửa kiểu cho `noUncheckedIndexedAccess`.
- [ ] **Step 4: Chạy** `npx vitest run tests/art && npm run typecheck` → PASS.
- [ ] **Step 5: Commit** `feat: map v2 content to the existing artwork`.

### Task 5: Game mở được trong trình duyệt

**Files:**
- Create: `src/battle/phaser/{host,battleScene,painter,shapes}.ts`, `src/battle/{layers,phaserBattleRenderer}.ts`, `src/battle/draw/ground.ts`
- Create: `src/main.ts`, `src/debug/devHandle.ts`, `src/ui/bootError.ts`, `tools/check-browser/{index,chrome}.mjs`
- Modify: `index.html`, `package.json`
- Test: `tests/battle/ground.test.ts`, `tests/battle/recorder.ts`, `npm run check:browser`

**Interfaces:**
- Consumes: `BattleRenderer`, `GameShell`, `StageCamera`, `artFiles`, `sceneOfWave`.
- Produces:

```ts
export const LAYER_ORDER = ['backdrop', 'playerFields', 'groundEffects', 'groundGlow', 'airUnderWarnings', 'airGlowUnderWarnings',
  'hostileFields', 'telegraphs', 'pickups', 'shadows', 'figures', 'projectiles', 'air', 'airGlow', 'weather', 'status'] as const
export type LayerName = (typeof LAYER_ORDER)[number]
export interface Painter extends EffectPainter {
  polygon(points: readonly Point[], color: number, alpha: number): void
  outline(points: readonly Point[], width: number, color: number, alpha: number): void
}
export type BattleLayers = Readonly<Record<LayerName, Painter>>

export interface PhaserHost {
  readonly layers: BattleLayers | null
  readonly loopRunning: boolean
  step(nowMs: number, camera: StageCamera): void
  dispose(): void
}
export function createPhaserHost(canvas: HTMLCanvasElement, camera: StageCamera, onArtError: () => void): PhaserHost
export function createPhaserBattleRenderer(canvas: HTMLCanvasElement, onArtError: () => void): BattleRenderer & { readonly camera: StageCamera; readonly host: PhaserHost }
export function drawGround(layers: BattleLayers, world: Readonly<WorldSnapshot>, seconds: number, lean: boolean): void
export function recordLayers(): { layers: BattleLayers; drawn: (layer: LayerName) => Drawn[] }
```

Điều cần biết về Phaser 4.3:
- Truyền canvas có sẵn thì `type` phải là `WEBGL`, không phải `AUTO`. Tắt mọi đầu vào của Phaser, `autoFocus: false`, `audio: { noAudio: true }`, `scale: { mode: Scale.NONE }`, `render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' }`.
- `postBoot` chạy **trước** `loop.start()`, nên dừng vòng lặp ở đó không có tác dụng. Mỗi lần `host.step` thấy `game.loop.running` thì gọi `game.loop.stop()`, rồi gọi `game.step(nowMs, delta)`.
- `scale.resize(w × dpr, h × dpr)` ghi đè cỡ CSS của canvas; đặt lại `style.width/height` theo điểm CSS ngay sau đó. Theo dõi bằng `ResizeObserver` và `matchMedia` độ phân giải như `v1-20-man:src/view/display.ts`. Giới hạn dpr 2 trên máy tính, 1,5 trên cảm ứng.
- Phaser không đếm lệnh vẽ. Ghi `perf.recordFrame(nowMs, 0, 0, số ảnh đang hiện)`.

`layers` là `null` tới khi hình tải xong; mọi hàm của renderer trước lúc đó không làm gì ngoài ghi `perf`. Tranh nền tạm được phóng phủ kín sân cộng lề 120 su, giữ tỉ lệ. Mưa và tuyết lấy từ `scenery` v1, tính theo khung nhìn.

- [ ] **Step 1: Viết `recorder.ts` và test nền:** `drawGround` ở màn 1, 5, 8, 16, 24 dùng đúng ảnh của `sceneOfWave`; ảnh phủ ít nhất x từ −1320 đến 1320 và y từ −910,8 đến 910,8; màn 5 có mưa, màn 16 có tuyết, màn 24 không có mưa; `lean` vẽ ít hạt hơn. Thêm test thứ tự lớp: `playerFields`, `groundEffects`, `groundGlow`, `airUnderWarnings`, `airGlowUnderWarnings`, `hostileFields` đứng trước `telegraphs`, và `telegraphs` trước `figures`.
- [ ] **Step 2: Chạy** `npx vitest run tests/battle` → FAIL.
- [ ] **Step 3: Viết host, scene, painter, nền.** `painter.ts` và `shapes.ts` chuyển từ v1; `polygon`/`outline` dùng một `Graphics` mỗi lớp, xóa đầu khung.
- [ ] **Step 4: Viết `main.ts`** theo `V2/src/main.ts`, thay engine bằng `createPhaserBattleRenderer` và `projector: renderer.camera`. `index.html` dùng `#app`, `viewport-fit=cover`, tên **Võ Nhân**. Bảng gỡ lỗi và `devHandle` nạp bằng `import()` trong nhánh `import.meta.env.DEV`; `devHandle` đặt `globalThis.__voNhan = { shell, renderer, sandbox }`.
- [ ] **Step 5: Câu báo lỗi.** `showBootError(root, message)`:
  - Không tạo được WebGL: "Trình duyệt này không bật WebGL nên game không vẽ được trận đánh. Hãy bật tăng tốc phần cứng hoặc dùng trình duyệt khác."
  - Tải hình lỗi: "Không tải được hình của game. Hãy kiểm tra mạng rồi tải lại trang."
- [ ] **Step 6: Viết `check:browser`.** Chạy Chrome bằng CDP qua `WebSocket` có sẵn của Node, không thêm gói. Mặc định không cửa sổ với `--use-angle=swiftshader`. Tự mở và tắt server, thoát mã 1 khi có `console.error`, ngoại lệ hoặc điều kiện sai, và in lý do. Các ca:
  1. Bản đóng gói ở 1280×720 và 360×800: bấm qua menu bằng nút thật tới khi HUD trận đánh hiện, chơi 3 giây.
  2. Đặt sẵn `docBoGiangHo` trước khi mở; giá trị không đổi sau ca 1.
  3. Bản phát triển: ẩn rồi hiện tab (`Emulation.setFocusEmulationEnabled` và sự kiện `visibilitychange`, `blur`, `focus`); `renderer.host.loopRunning` là `false` và `world.tick` tăng không quá 66 trong 1 giây.
  4. Chặn `*.png`: menu vẫn bấm được, có câu báo tải hình.
  5. `--disable-gpu --disable-software-rasterizer` hoặc ghi đè `getContext` trả `null`: có câu báo WebGL.
  6. `dist/` không chứa `debug-root` hay `__voNhan`.
- [ ] **Step 7: Chạy** `npm run build && npm test && npm run check:browser` → PASS.
- [ ] **Step 8: Commit** `feat: open the game in the browser with Phaser driven by the shell`.

### Task 6: Tướng, quái, đạn, vật rơi, dấu trạng thái

**Files:**
- Create: `src/battle/draw/{heroAnimator,figures,foes,projectiles,pickups,statusMarks,interpolate}.ts`, `src/battle/draw/lienKetPairs.ts` (từ v2)
- Modify: `src/battle/phaserBattleRenderer.ts`
- Test: `tests/battle/{heroAnimator,figures,projectiles,pickups,statusMarks}.test.ts`, `tests/unit/render.fixtures.ts`

**Interfaces:**
- Consumes: `BattleLayers`, `foeArt`, `paintFoe`, `paintHero`, `face`, `stride`, `toStage`, `ENTITY_FLAGS`.
- Produces:

```ts
export type FoeMotion = 'idle' | 'windup' | 'hit' | 'run'
export function foeMotion(flags: number, movedSu: number): FoeMotion
export interface HeroAnimator { update(hero: Readonly<HeroSnapshot>, nowMs: number): Pose }
export function createHeroAnimator(): HeroAnimator
export function drawFigures(layers: BattleLayers, world: Readonly<WorldSnapshot>, heroPose: Pose, alpha: number, nowMs: number): void
export function drawProjectiles(layers: BattleLayers, world: Readonly<WorldSnapshot>, alpha: number, nowMs: number): void
export function drawPickups(layers: BattleLayers, pickups: Readonly<PickupBuffer>, nowMs: number): void
export function drawStatusMarks(layers: BattleLayers, world: Readonly<WorldSnapshot>, alpha: number): void
export type StatusMark = 'stunned' | 'shielded' | 'tanKhi' | 'armored' | 'lienKet' | 'phanChan' | 'hoaHoan' | 'hanSuong' | 'phanTach' | 'tocHanh' | 'burning' | 'bleeding' | 'slowed'
export function statusMarks(flags: number, affixMask: number): readonly StatusMark[]
```

Tướng và quái vẽ chung một lớp `figures`, xếp theo z tăng dần, nên tướng được vẽ bên trong `drawFigures`. Quái lật khi quay trái, nghĩa là `cos(facing) < 0`. Sheet chỉ có 6 khung chạy, nên ở chặng 1: `idle` là khung 0; `windup` là khung 0 ngả ra sau 8°; `hit` là khung 0 ngả ra sau 14°. Nhịp chạy lệch theo `uid`. Quái con do phân tách, có bán kính dưới 0,9 bán kính gốc, vẽ cỡ 0,75. Khăn của `voDienTongSu` theo hành hiện tại. Vật rơi phân biệt kinh nghiệm, vàng, và 4 độ hiếm bằng hình dạng khác nhau. `songDaoHuynhDe` chọn hình bằng `elementIndex`.

- [ ] **Step 1: Viết test.** Các kỳ vọng:

```ts
test.each([
  [ENTITY_FLAGS.stunned | ENTITY_FLAGS.windup, 5, 'idle'],
  [ENTITY_FLAGS.windup | ENTITY_FLAGS.recentlyHit, 5, 'windup'],
  [ENTITY_FLAGS.recentlyHit, 5, 'hit'],
  [0, 5, 'run'],
  [0, 0.005, 'idle'],
] as const)('flags %i moving %f su → %s', (flags, moved, motion) => expect(foeMotion(flags, moved)).toBe(motion))

test('shows at most two marks, most urgent first', () => {
  const flags = ENTITY_FLAGS.burning | ENTITY_FLAGS.stunned | ENTITY_FLAGS.slowed
  expect(statusMarks(flags, affixBit('tanKhi'))).toEqual(['stunned', 'tanKhi'])
  expect(statusMarks(ENTITY_FLAGS.shielded, affixBit('hoGiap'))).toEqual(['shielded'])
  expect(statusMarks(0, affixBit('hoGiap'))).toEqual(['armored'])
})
```

  Thêm các test: người ở z lớn hơn được vẽ sau; vị trí ở `alpha` 0,5 nằm giữa vị trí trước và hiện tại; chân quái nằm đúng `toStage(x, z)`; đạn có `passive` và `radius` 0 không vẽ; đạn địch có bóng đất và màu khác đạn ta; 6 kiểu vật rơi có 6 cách vẽ khác nhau; dây Liên Kết chỉ nối cặp trong 260 su. Với `HeroAnimator`: hồi chiêu tăng → `cast`, vừa đi vừa ra chiêu → `runCast`, `dashing` → `dash`, đứng yên giữ hướng cũ, đổi hướng đúng trong 8 hướng sau khi nén z.
- [ ] **Step 2: Chạy** `npx vitest run tests/battle` → FAIL.
- [ ] **Step 3: Viết các hàm vẽ** và nối vào renderer. Bộ test không import Phaser.
- [ ] **Step 4: Chạy lại, rồi** `npm run build && npm run check:browser` → PASS.
- [ ] **Step 5: Commit** `feat: draw the hero, foes, projectiles and pickups`.

### Task 7: Vùng cảnh báo và vùng hiệu ứng đúng phạm vi

**Files:**
- Create: `src/battle/geometry/telegraphShape.ts`, `src/battle/draw/{telegraphs,fields}.ts`
- Modify: `src/battle/phaserBattleRenderer.ts`
- Test: `tests/battle/{telegraphs,fields}.test.ts`

**Interfaces:**
- Consumes: `BattleLayers`, `toStage`, `TELEGRAPH_KINDS`.
- Produces:

```ts
export interface GroundShape { kind: TelegraphKind; x: number; z: number; facing: number; extentA: number; extentB: number }
export function shapeAt(telegraphs: Readonly<TelegraphBuffer>, index: number): GroundShape
export function shapePatches(shape: GroundShape, progress?: number): GroundPoint[][]
export function shapeEdges(shape: GroundShape): GroundPoint[][]
export interface Bounds { left: number; right: number; top: number; bottom: number }
export function shapeBounds(shape: GroundShape): Bounds
export function drawTelegraphs(layers: BattleLayers, telegraphs: Readonly<TelegraphBuffer>): readonly Bounds[]
export function drawFields(layers: BattleLayers, world: Readonly<WorldSnapshot>, nowMs: number): void
```

`circle`: A là bán kính. `ring`: A trong, B ngoài. `cone`: A bán kính, B nửa góc. `line`: A dài, B nửa rộng, bắt đầu tại (x, z) theo hướng nhìn. Dựng điểm trên mặt đất rồi mới chiếu; `Bounds` theo tọa độ sân khấu. `patches` là các đa giác lồi hoặc hình quạt, vòng khuyên ghép từ tứ giác. Phần đầy theo `progress`: bán kính lớn dần từ tâm, vòng khuyên từ mép trong ra, đường từ gốc tới ngọn. Vẽ `progress` cao trước.

- [ ] **Step 1: Viết test đối chiếu với luật.** Với 400 điểm lấy bằng `createRng(7)` quanh mỗi hình, ở hướng 0, 2,1 và −2,8 radian: điểm nằm trong một `shapePatches(shape)` khi và chỉ khi luật nói trúng, bỏ qua các điểm cách mép dưới 1 su. Luật dùng `isInsideCone`, `isInsideLine` của `src/sim/combat/shapes.ts` và khoảng cách cho tròn, vòng. Thêm:

```ts
test('a line starts at its origin and runs along its facing', () => {
  const [patch] = shapePatches({ kind: 'line', x: 10, z: 20, facing: Math.PI, extentA: 200, extentB: 15 })
  const xs = patch!.map(({ x }) => x)
  expect(Math.max(...xs)).toBeCloseTo(10)
  expect(Math.min(...xs)).toBeCloseTo(-190)
})
test('squeezes a circle into a 0.69 ellipse', () => {
  const { left, right, top, bottom } = shapeBounds({ kind: 'circle', x: 0, z: 0, facing: 0, extentA: 100, extentB: 0 })
  expect(right - left).toBeCloseTo(200, 0)
  expect(bottom - top).toBeCloseTo(138, 0)
})
```

  Và: viền luôn hiện đủ hình kể cả khi `progress` 0; cảnh báo `strikes` 0 mờ hơn `strikes` 1; `progress` cao vẽ trước; vùng địch vào lớp `hostileFields`, vùng ta vào `playerFields`; mỗi loại bẫy `hazard:stake|fire|ice` có màu riêng; bán kính vẽ bằng `fields.radius`.
- [ ] **Step 2: Chạy** `npx vitest run tests/battle` → FAIL.
- [ ] **Step 3: Viết hình và hai hàm vẽ.** `tranPhu` dùng `array`, `thienLoiVong` dùng `arrayJade` cho vùng của ta; vùng khác là elip màu hành.
- [ ] **Step 4: Chạy lại, rồi** `npm run build && npm run check:browser` → PASS.
- [ ] **Step 5: Commit** `feat: draw warnings and ground fields at their true reach`.

### Task 8: Hiệu ứng Huyền Lôi và hiệu ứng chung

**Files:**
- Create: `src/battle/effects/{clips,effectTypes,combatEffects,huyenLoiEffects,effectPlayer,heroAuras}.ts`; `src/battle/effects/{skillVfxCatalog,vfxTypes}.ts` (từ v2); `src/battle/frameBudget.ts` (từ v1)
- Modify: `src/battle/phaserBattleRenderer.ts`
- Test: `tests/battle/{combatEffects,skillArea,effectPlayer}.test.ts`, `tests/unit/skills/treeSkillCatalog.test.ts`

**Interfaces:**
- Consumes: `Bounds[]` do `drawTelegraphs` trả về, `BOOKS`, `ELEMENT_COLORS`, `skillRadiusSu`, `skillNovaRadiusSu`, `SKILL_VFX_SPECS`.
- Produces:

```ts
export interface GroundArea { x: number; z: number; radius: number; facing?: number; halfAngle?: number }
export type CueLook = 'hit' | 'crit' | 'kill' | 'heroHit' | 'dash' | 'shatter' | 'pulse' | 'swap' | 'area'
export type BattleEffect =
  | { kind: 'cue'; look: CueLook; area: GroundArea; element: ElementId; lifeMs: number; followUid?: number }
  | { kind: 'clip'; clip: Clip }
export interface ChainTrail { tick: number; x: number; z: number }
export interface EffectContext { world: Readonly<WorldSnapshot>; build: HeroBuild; quality: SettingsSave['graphicsQuality']; reducedMotion: boolean; chain: ChainTrail }
export function effectsOf(event: SimEvent, context: EffectContext): BattleEffect[]
export function huyenLoiClips(skillId: SkillId, area: GroundArea, context: EffectContext): Clip[]
export function groundClip(book: BookName, area: GroundArea): Pick<Clip, 'book' | 'width' | 'height' | 'at'>

export interface EffectPlayer {
  readonly size: number
  add(effects: readonly BattleEffect[], nowMs: number): void
  draw(layers: BattleLayers, frame: { nowMs: number; world: Readonly<WorldSnapshot>; warnings: readonly Bounds[]; lean: boolean; reducedMotion: boolean }): void
}
export function createEffectPlayer(): EffectPlayer
```

`Clip` giữ trường và thời gian của v1; vị trí và cỡ tính bằng tọa độ sân khấu, cỡ trang trí gấp đôi v1. Tối đa 140 hiệu ứng, bỏ `extra` trước như v1.

Mọi lần chiêu có phạm vi đều phát một cue `area` đúng tâm, bán kính và góc của luật; clip là lớp đẹp chồng lên. Nhờ vậy chiêu chưa có hình riêng, gồm cả Liệt Hỏa, vẫn thấy được. Tâm: `anchor === 'target'` hoặc `kind === 'ground'` dùng `targetX/Z`, còn lại dùng `x/z`; nón dùng `facingRadians`, `range`, `coneHalfAngleRadians`. Chỉ phát ở `phase === 'active'`.

| Chiêu | Clip chặng 1 |
|---|---|
| `lienLoi` | `bolt` + `burst` cho mỗi `enemyDamaged` hệ Thổ; cùng `tick` thì nối từ mục tiêu trước, tick mới nối từ tướng |
| `loiTrong` | `gust` + `vortex` |
| `tranPhu` | `array` + `judgement` |
| `thienTeTanLoi` | `pillar` + `clap` + `scorch`, trễ 70 ms thêm `slant` |
| `nguLoiOanhDinh` | `judgement` + `pillar` |
| `hoTheLoiCuong` | `cast`; `guardBack`/`guardFront` quanh tướng khi buff còn |
| `danLoiQuyNguyen` | `orb` + `cast` |
| Tạm: `loiKiemTran`, `lietDiaChan`, `loiTruongTran`, `thienLoiVong`, `banThachLoiGiap` | `orb`; `clap`; `pillar`; `arrayJade`; `ward` |

Dấu chân trong ô, để hình nền khớp bán kính: `gust` 352×256, `array`/`arrayJade` 360×258. `groundClip` co giãn riêng hai chiều sao cho dấu chân vẽ ra đúng 2r × 2r·0,69.

Cỡ và thời gian cue (su, ms): hit 26/180, crit ×1,6/260, kill 44, heroHit 40, dash 32, shatter 56/360, pulse 110/380, swap 3 lần bán kính trùm/1600 và bám theo trùm. Đồ họa cao: cỡ ×1,25, thời gian ×1,4, không quá 380 ms cho cue hạ quái. Đồ họa thấp chỉ giữ crit trong nhóm hit, crit, kill. Giảm chuyển động hoặc đồ họa thấp: một lớp, tối đa 250 ms, không lớp cộng sáng, không đợt trễ. Ở chặng 1 giảm chuyển động cũng bật giảm chớp của `paintClip`.

- [ ] **Step 1: Viết test phạm vi** `skillArea.test.ts` bằng `createGearArena` như `V2/tests/unit/vfxParity.test.ts`: với các chiêu đánh điểm của file đó, `radiusPct` 0 và 0,35, cue `area` có tâm và bán kính lệch dưới 5% so với `noteImpact`; ba điểm nổ của `thienTeTanLoi-a` ra ba cue; `lietDiaChan` có `facing`, `halfAngle`, `radius` bằng sự kiện. Thêm:

```ts
test('ground art covers exactly the ruled circle', () => {
  const { book, width, height } = groundClip('gust', { x: 0, z: 0, radius: 110 })
  expect((width * 352) / book.width).toBeCloseTo(220)
  expect((height * 256) / book.height).toBeCloseTo(220 * 0.69)
})
```

- [ ] **Step 2: Viết test sự kiện** `combatEffects.test.ts`: cả 24 chiêu khi `active` cho ít nhất một hiệu ứng, trừ chiêu có `skillRadiusSu` là `undefined`; `windup` không cho gì; crit lớn hơn hit; đồ họa thấp bỏ hit và kill nhưng giữ crit và heroHit; chuỗi `lienLoi` ba mục tiêu cùng tick nối liền nhau, tick sau bắt đầu lại từ tướng; `bossPhaseChanged` của `voDienTongSu` cho `swap` 1600 ms, trùm khác thì không; khiên vỡ cho `shatter` và `pulse` 110 su.
- [ ] **Step 3: Viết test phát** `effectPlayer.test.ts`:

```ts
test('bright air effects slide under an active warning', () => {
  const { layers, drawn } = recordLayers()
  const player = createEffectPlayer()
  player.add([{ kind: 'clip', clip: pillarAt({ x: 0, y: 0 }, 1, 0) }], 0)
  player.draw(layers, frame({ nowMs: 50, warnings: [{ left: -50, right: 50, top: -30, bottom: 30 }] }))
  expect(drawn('airUnderWarnings')).not.toEqual([])
  expect([...drawn('air'), ...drawn('airGlow')]).toEqual([])
  player.draw(layers, frame({ nowMs: 60, warnings: [] }))
  expect(drawn('air')).not.toEqual([])
})
```

  `frame(overrides)` là hàm phụ trong file test, điền thế giới rỗng và `lean`, `reducedMotion` bằng `false`; `pillarAt` chuyển từ `conLonSpells.ts` của v1. Và: hết `life` thì `size` về 0; thêm 200 hiệu ứng thì `size` tối đa 140; giảm chuyển động kết thúc trong 250 ms, không vẽ lớp `*Glow`; cue `followUid` chạy theo trùm; `lean` bỏ clip `extra`.
- [ ] **Step 4: Chạy** `npx vitest run tests/battle tests/unit/skills` → FAIL.
- [ ] **Step 5: Viết phần hiệu ứng** và nối `showEvent`. `ChainTrail` do renderer giữ và `effectsOf` cập nhật.
- [ ] **Step 6: Chạy lại, rồi** `npm run build && npm run check:browser` → PASS.
- [ ] **Step 7: Commit** `feat: show Huyen Loi skills and combat cues with the existing effects`.

### Task 9: Đủ 30 màn và đủ mượt

**Files:**
- Create: `tests/perf/battleDraw.perf.test.ts`
- Modify: `tools/check-browser/index.mjs`, `package.json`
- Test: như trên

**Interfaces:**
- Consumes: `globalThis.__voNhan`, `createWorstCaseWorld()`, `recordLayers()`, mọi hàm vẽ.
- Produces: lệnh `npm run check:waves`, `npm run check:fps`.

- [ ] **Step 1: Viết test chi phí vẽ:** `createWorstCaseWorld()` cùng 140 hiệu ứng, painter rỗng, 600 khung sau 120 khung làm nóng → p95 phần tính toán dưới 4 ms mỗi khung, và số lệnh vẽ không tăng giữa khung 121 và 720.
- [ ] **Step 2: Chạy** `npm run test:perf`. Nếu FAIL, tối ưu hàm chậm nhất rồi chạy lại → PASS.
- [ ] **Step 3: `check:waves`:** bản phát triển, bất tử, nhảy lần lượt màn 1–30 với `huyenLoi`, rồi màn 5, 15, 30 với `lietHoa`, mỗi màn 3 giây → không lỗi, không ngoại lệ, `tick` tăng ở mọi màn, `perf.sample().sampledFrames` > 0.
- [ ] **Step 4: `check:fps`:** mở Chrome có cửa sổ 1920×1080, màn 22 và 29, bất tử, đợi quái đông rồi đo 20 giây → FPS trung bình ≥ 58. In thêm p95 và số quái cao nhất. Nếu không đạt, dùng hồ sơ hiệu năng của Chrome để tìm chỗ nghẽn trước khi sửa.
- [ ] **Step 5: Kiểm tra cuối chặng.** `npm run build && npm test && npm run test:perf && npm run check:browser && npm run check:waves`; chạy lại `diff -r` lõi của việc 1 → không khác; `grep -rn "three" package.json src` → không có.
- [ ] **Step 6: Commit** `test: cover all thirty waves and battle frame cost`.
- [ ] **Step 7: Opus soát toàn chặng,** sửa lỗi tìm được, rồi viết kế hoạch chặng 2.
