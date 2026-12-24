# Độc Bộ Giang Hồ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Game kiếm hiệp gốc, sinh tồn qua 20 màn trên trình duyệt, có 10 phái, 40 chiêu và 3 chế độ.

**Architecture:** Luật chơi (`src/rules`) và trận đấu (`src/sim`) là TypeScript thuần, chạy theo bước cố định 1/60 giây, không import Phaser. Phaser (`src/scenes`, `src/view`) đọc trạng thái trận đấu để vẽ và gửi lệnh điều khiển vào. Nội dung nằm trong `src/data`.

**Tech Stack:** Node 22.14, TypeScript 7.1.2, Phaser 4.3.0, Vite 8.4.6, Vitest 5.1.2 (môi trường `node`).

**Spec:** `docs/superpowers/specs/2026-12-24-doc-bo-giang-ho-design.md`

## Global Constraints

- Không viết chú thích trong code. Tối đa 500 dòng mỗi file. `src/` chia thư mục theo mảng.
- Tên, nhân vật, môn phái, chiêu, hình, bản đồ, giao diện và nhạc đều là bản gốc. Không dùng, trích xuất hay vẽ lại tài nguyên của Võ Lâm Truyền Kỳ hoặc từ jxdocs.
- Chỉ cây, đá, nhà, nền đất và tiếng động được lấy từ bộ có giấy phép, ưu tiên CC0, ghi trong `CREDITS.md`.
- `src/rules`, `src/sim`, `src/data`, `src/save` không import Phaser. Số ngẫu nhiên đi qua `Rng`, không gọi `Math.random`.
- Giao diện tiếng Việt. Chạy trên Chrome, Safari, Firefox, Edge bản mới.
- 60 khung hình/giây với 300 quái trên laptop phổ thông.
- Đòn nặng có vùng đỏ báo trước ít nhất 0,7 giây, vẽ trên hiệu ứng chiêu.
- Chỉ mở trình duyệt để kiểm tra game tải được và không báo lỗi. Không chụp màn hình.
- Mọi commit có dòng cuối `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`.

## Review Focus

1. Chuyển tab giữa màn: trận tự tạm dừng, quay lại không bị nhảy thời gian (Task 8).
2. Đủ 6 ô nhưng mua chiêu ghép được: cho mua và ghép ngay, không báo đầy (Task 4).
3. Trình duyệt chặn localStorage hoặc dữ liệu hỏng: vẫn chơi được, có thông báo (Task 5).
4. Nhân vật và boss cuối chết cùng một bước: tính là thắng (Task 12).
5. Mất focus khi đang giữ phím: nhân vật dừng, không chạy mãi (Task 8).

## Cấu trúc file

| Thư mục | Trách nhiệm |
|---|---|
| `src/data/` | `sects.ts`, `characters.ts`, `skills/<hành>.ts`, `enemies.ts`, `bosses.ts`, `waves.ts`, `items.ts`, `milestones.ts` |
| `src/rules/` | `elements.ts`, `build.ts`, `damage.ts`, `loadout.ts`, `shop.ts`, `milestones.ts`, `rng.ts` |
| `src/sim/` | `world.ts`, `hero.ts`, `enemies.ts`, `spawner.ts`, `pool.ts`, `behaviors/<kiểu>.ts`, `bosses/<boss>.ts`, `run.ts` |
| `src/save/` | `store.ts` |
| `src/art/` | `palette.ts`, `characters/`, `enemies/`, `effects/`, `bake.ts` |
| `src/view/` | Vẽ trạng thái trận đấu bằng Phaser |
| `src/scenes/` | `Boot`, `Menu`, `Select`, `Battle`, `Shop`, `Result`, `Milestones`, `Settings` |
| `src/audio/` | `music.ts`, `sfx.ts` |
| `tests/` | Cùng cấu trúc với `src/` |

---

### Task 1: Khung dự án và ngũ hành

**Files:** Create `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `src/data/types.ts`, `src/rules/elements.ts`, `src/rules/rng.ts`; Test `tests/rules/elements.test.ts`

**Interfaces — Produces:**
```ts
type Element = 'kim' | 'moc' | 'thuy' | 'hoa' | 'tho'
type ModeId = 'chinhTong' | 'dungHop' | 'loanVo'
type Tag = 'nay' | 'doc' | 'chay' | 'cham' | 'trieuHoi' | 'hutMau' | 'tamXa' | 'canChien' | 'vung'
interface Rng { next(): number; int(max: number): number; pick<T>(items: readonly T[]): T }
createRng(seed: number): Rng
generates(a: Element, b: Element): boolean
overcomes(a: Element, b: Element): boolean
```

- [ ] **Step 1:** Tạo khung với phiên bản ghim ở Tech Stack. Script: `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`). Vite `base: './'` để đăng được ở thư mục con. Tiêu đề trang "Độc Bộ Giang Hồ".
- [ ] **Step 2: Viết test**
```ts
test.each([['kim','thuy'],['thuy','moc'],['moc','hoa'],['hoa','tho'],['tho','kim']])('%s sinh %s', (a, b) => {
  expect(generates(a, b)).toBe(true); expect(generates(b, a)).toBe(false)
})
test.each([['kim','moc'],['moc','tho'],['tho','thuy'],['thuy','hoa'],['hoa','kim']])('%s khắc %s', (a, b) => {
  expect(overcomes(a, b)).toBe(true); expect(overcomes(b, a)).toBe(false)
})
test('cùng seed cho cùng chuỗi', () => {
  const a = createRng(7), b = createRng(7)
  expect([a.next(), a.next()]).toEqual([b.next(), b.next()])
})
```
- [ ] **Step 3:** `npm test` phải FAIL. Viết hai module (Rng dùng mulberry32). `npm test` PASS, `npm run build` thoát mã 0.
- [ ] **Step 4:** Commit `feat: scaffold project with five-element rules`

### Task 2: Dữ liệu phái, nhân vật, chiêu

**Files:** Create `src/data/sects.ts`, `src/data/characters.ts`, `src/data/skills/{kim,moc,thuy,hoa,tho,index}.ts`; Test `tests/data/content.test.ts`

**Interfaces — Produces:**
```ts
type Behavior = 'nova' | 'projectile' | 'boomerang' | 'chain' | 'zone' | 'strike' | 'orbit' | 'summon' | 'guard' | 'pull'
interface SkillLevel { damage: number; cooldown: number; radius: number; count: number; duration: number }
interface SkillDef { id: string; name: string; sect: SectId; behavior: Behavior; tags: Tag[]; price: number; levels: [SkillLevel, SkillLevel, SkillLevel, SkillLevel]; level3Effect: 'burn' | 'poison' | 'slow' | 'knockback' | 'leech' | 'pierce' }
interface CharacterDef { id: string; name: string; sect: SectId; starter: string; base: BaseStats; neigong: NeigongId }
interface BaseStats { hp: number; armor: number; speed: number; range: number; attackSpeed: number }
SECTS, CHARACTERS, SKILLS: readonly arrays; skillById(id: string): SkillDef
```

Tên và mô tả lấy nguyên từ mục 6 của spec. `id` là tên bỏ dấu dạng camelCase. Kiểu chiêu và nhãn:

| Phái | Chiêu: kiểu [nhãn] |
|---|---|
| thietSon | chanChungKich: nova [canChien]; thietBich: guard [canChien]; lacChuy: strike [vung]; vanDinh: projectile [tamXa] |
| phiVan | hoiYenDao: boomerang [tamXa]; xuyenVan: projectile [tamXa]; manThienVu: strike [tamXa, vung]; anhDao: orbit [canChien] |
| thanhDang | docVu: zone [doc, vung]; trienCan: zone [cham, vung]; baoNang: strike [doc, vung]; phiDiep: projectile [doc, tamXa] |
| bachLinh | goiBao, goiUng, ongDan: summon [trieuHoi]; linhMoc: summon [trieuHoi, hutMau] |
| hanNguyet | nguyetNha: projectile [cham, tamXa]; suongVuc: zone [cham, vung]; bangTru: strike [cham, vung]; kiemVu: nova [tamXa] |
| trieuAm | noTrieu: nova [hutMau]; oaLuu: pull [hutMau, vung]; thuyTien: nova [hutMau, canChien]; vuDan: chain [nay, hutMau] |
| xichDiem | phaoLoi: strike [chay, vung]; hoaLo: zone [chay, vung]; hoaXa: projectile [chay, tamXa]; thienHoa: strike [chay, vung] |
| phanTam | lietQuyen: nova [canChien]; hoaCuoc: orbit [canChien, chay]; nhienHuyet: nova [canChien, chay]; tamDiem: zone [chay, canChien] |
| huyenLoi | lienLoi: chain [nay]; tranPhu: strike [vung]; loiTrong: nova [vung]; thienKiep: strike [vung] |
| hoangSa | luuSa: pull [vung]; saBao: orbit [vung]; thachTran: strike [vung]; saNhan: boomerang [tamXa] |

Chỉ số gốc (máu / giáp / tốc chạy / tầm % / tốc đánh %): lucTranNhac 130/4/150/90/90; toYen 80/0/185/130/105; macThanhDang 95/1/165/105/95; aLinh 90/0/170/110/100; bachSuong 90/1/175/110/105; haiTrieu 110/2/160/100/95; hongLac 85/0/170/115/95; doanLiet 105/1/190/80/120; truongCo 95/1/165/110/100; saMan 115/3/155/100/90.

- [ ] **Step 1: Viết test**
```ts
test('đủ nội dung', () => {
  expect(SECTS).toHaveLength(10); expect(CHARACTERS).toHaveLength(10); expect(SKILLS).toHaveLength(40)
})
test('mỗi hành hai phái, mỗi phái bốn chiêu', () => {
  for (const e of ELEMENTS) expect(SECTS.filter(s => s.element === e)).toHaveLength(2)
  for (const s of SECTS) expect(SKILLS.filter(k => k.sect === s.id)).toHaveLength(4)
})
test('chiêu khởi đầu thuộc phái mình', () => {
  for (const c of CHARACTERS) expect(skillById(c.starter).sect).toBe(c.sect)
})
test('cấp sau mạnh hơn cấp trước', () => {
  for (const k of SKILLS) for (let i = 1; i < 4; i++)
    expect(k.levels[i].damage / k.levels[i].cooldown).toBeGreaterThan(k.levels[i - 1].damage / k.levels[i - 1].cooldown)
})
test('id không trùng', () => expect(new Set(SKILLS.map(k => k.id)).size).toBe(40))
```
- [ ] **Step 2:** Chạy thấy FAIL, nhập dữ liệu, chạy PASS. Cấp 2 tăng `radius` hoặc `count`. Giá cấp 1 từ 15 đến 30 bạc.
- [ ] **Step 3:** Commit `feat: add original sects, characters and skills`

### Task 3: Chỉ số build và sát thương

**Files:** Create `src/rules/build.ts`, `src/rules/damage.ts`, `src/data/items.ts`; Test `tests/rules/build.test.ts`, `tests/rules/damage.test.ts`

**Interfaces — Produces:**
```ts
interface OwnedSkill { skillId: string; level: 1 | 2 | 3 | 4 }
interface Stats extends BaseStats { damage: number; crit: number; leech: number; dashCooldown: number; luck: number }
interface Build { stats: Stats; resonance: Partial<Record<SectId, number>>; generation: number; neigong: NeigongId | null }
computeBuild(character: CharacterDef, mode: ModeId, skills: OwnedSkill[], itemIds: string[]): Build
interface HitContext { hpRatio: number; distance: number; targetElement: Element; targetSlowed: boolean }
hitDamage(skill: OwnedSkill, build: Build, ctx: HitContext, rng: Rng): { amount: number; crit: boolean }
damageTaken(raw: number, armor: number): number
```
`resonance` và `generation` là phần cộng thêm, ví dụ 0.25. Các phần cộng gộp với nhau, riêng tương khắc nhân sau cùng. `damageTaken = max(1, raw * 20 / (20 + armor))`. Chí mạng gốc 5%, nhân đôi sát thương. `ITEMS` có 20 món, mỗi món đổi 1-2 chỉ số của `Stats`.

- [ ] **Step 1: Viết test**, helper `own(...ids)` tạo chiêu cấp 1:
  - `cộng hưởng Dung Hợp`: 2, 4, 6 chiêu huyenLoi (kể cả trùng) cho `0.10`, `0.25`, `0.50`; 1 chiêu không có.
  - `Loạn Võ`: `resonance` là `{}`, `neigong` là `null`, `generation` vẫn tính.
  - `Chính Tông`: `generation` là `0`.
  - `tương sinh`: kim + thuỷ cho `0.08`; kim + mộc cho `0`; đủ 5 hành cho `0.40`.
  - `tương khắc`: cùng đầu vào không chí mạng, mục tiêu bị khắc nhận đúng `1.25` lần.
  - `damageTaken(10, 0)` là `10`; `damageTaken(10, 20)` là `5`; `damageTaken(0.5, 50)` là `1`.
- [ ] **Step 2:** Chạy FAIL, viết module, chạy PASS.
- [ ] **Step 3:** Commit `feat: add build and damage rules`

### Task 4: Mang chiêu, ghép chiêu, tiệm

**Files:** Create `src/rules/loadout.ts`, `src/rules/shop.ts`; Test `tests/rules/loadout.test.ts`, `tests/rules/shop.test.ts`

**Interfaces — Produces:**
```ts
addSkill(owned: OwnedSkill[], incoming: OwnedSkill): OwnedSkill[] | null
mergeAt(owned: OwnedSkill[], a: number, b: number): OwnedSkill[] | null
interface Offer { kind: 'skill' | 'item'; id: string; level: 1 | 2 | 3 | 4; price: number; locked: boolean; sold: boolean }
interface ShopState { offers: Offer[]; rerolls: number }
openShop(prev: ShopState | null, ctx: ShopContext, rng: Rng): ShopState
interface ShopContext { mode: ModeId; sect: SectId; wave: number; luck: number }
rerollPrice(wave: number, rerolls: number): number
sellPrice(skill: OwnedSkill): number
```
`addSkill` thêm vào ô trống; đủ 6 ô thì ghép với chiêu cùng loại cùng cấp nếu có, không thì trả `null`. `rerollPrice = 2 + floor(wave / 2) + rerolls * 2`. Giá bán bằng nửa giá mua, giá mỗi cấp gấp đôi cấp trước. Tỉ lệ 60% chiêu, 40% trang bị.

- [ ] **Step 1: Viết test**
```ts
test('đủ ô nhưng ghép được thì vẫn mua được', () => {
  const owned = own('lienLoi','tranPhu','loiTrong','thienKiep','luuSa','saBao')
  expect(addSkill(owned, { skillId: 'lienLoi', level: 1 })).toContainEqual({ skillId: 'lienLoi', level: 2 })
  expect(addSkill(owned, { skillId: 'vuDan', level: 1 })).toBeNull()
})
test('không ghép quá cấp 4', () => {
  const pair: OwnedSkill[] = [{ skillId: 'lienLoi', level: 4 }, { skillId: 'lienLoi', level: 4 }]
  expect(mergeAt(pair, 0, 1)).toBeNull()
})
```
  Thêm: `mergeAt` từ chối cùng một ô, khác chiêu, khác cấp. Chính Tông qua 500 lượt chỉ bán chiêu phái mình. Dung Hợp qua 2.000 chiêu có tỉ lệ phái mình trong khoảng 0,45-0,55. Loạn Võ bán đủ 40 chiêu. Món khóa còn nguyên ở lượt sau. Luôn có 4 món.
- [ ] **Step 2:** Chạy FAIL, viết module, chạy PASS.
- [ ] **Step 3:** Commit `feat: add loadout, merging and shop rules`

### Task 5: Cột mốc và lưu trữ

**Files:** Create `src/data/milestones.ts`, `src/rules/milestones.ts`, `src/save/store.ts`; Test `tests/rules/milestones.test.ts`, `tests/save/store.test.ts`

**Interfaces — Produces:**
```ts
interface Progress { version: 1; kills: number; bestWave: Record<ModeId, number>; wins: Record<string, ModeId[]>; unlocked: string[]; settings: Settings }
interface Settings { reduceFlash: boolean; screenShake: boolean; music: number; sfx: number }
type RunEvent = { type: 'kills'; count: number } | { type: 'waveCleared'; wave: number; mode: ModeId } | { type: 'merged'; level: number } | { type: 'bossKilled'; hpRatio: number } | { type: 'won'; characterId: string; mode: ModeId }
applyEvent(progress: Progress, event: RunEvent): { progress: Progress; newlyUnlocked: string[] }
createStore(storage: Pick<Storage, 'getItem' | 'setItem'> | null): { load(): { progress: Progress; warning: 'corrupt' | 'unavailable' | null }; save(p: Progress): boolean }
```
Khóa lưu `docBoGiangHo`. Ban đầu mở `truongCo`, `bachSuong`, `lucTranNhac`.

- [ ] **Step 1: Viết test**, mỗi điều kiện ở mục 9 của spec một test, kèm giá trị sát ngưỡng: 999 quái chưa mở `hongLac`, 1.000 thì mở; `hpRatio` 0.3 chưa mở `doanLiet`, 0.29 thì mở; ghép cấp 2 chưa mở `aLinh`, cấp 3 thì mở. Mở rồi không báo lại.
- [ ] **Step 2: Viết test lưu trữ:** lưu rồi tải cho dữ liệu bằng nhau; `'{hỏng'` và sai `version` cho tiến trình mới kèm `'corrupt'`; storage `null` hoặc ném lỗi cho `'unavailable'`, `save` trả `false` mà không ném lỗi.
- [ ] **Step 3:** Chạy FAIL, viết module, chạy PASS. Commit `feat: add milestones and save store`

### Task 6: Lõi trận đấu

**Files:** Create `src/sim/{world,hero,enemies,spawner,pool}.ts`, `src/data/{enemies,waves}.ts`; Test `tests/sim/world.test.ts`

**Interfaces — Produces:**
```ts
const STEP = 1 / 60, VIEW = { w: 640, h: 360 }, ARENA = { w: 960, h: 540 }
interface Input { x: -1 | 0 | 1; y: -1 | 0 | 1; dash: boolean }
interface World { time: number; wave: number; hero: Hero; enemies: Enemy[]; shots: Shot[]; areas: Area[]; telegraphs: Telegraph[]; coins: Coin[]; events: SimEvent[]; status: 'fighting' | 'cleared' | 'dead' }
createWorld(setup: { character: CharacterDef; build: Build; skills: OwnedSkill[]; wave: number; seed: number }): World
stepWorld(world: World, input: Input): void
waveDef(wave: number): { duration: number | null; boss: BossId | null; scene: 'trucLam' | 'coTran' | 'tuyetSon'; spawnRate: number; hpScale: number }
```
Thời lượng màn 1-6: 30, 35, 40, 45, `null`, 55; từ màn 7 là 60; màn boss là `null`. Va chạm dùng lưới ô 48 px. Tối đa 300 quái. Task này có `chumTinh` và `roiGiay`. `SimEvent` mô tả trúng đòn, chết, nhặt bạc để phần hình và tiếng dùng.

- [ ] **Step 1: Viết test:**
  - Đi chéo cùng tốc độ với đi thẳng; nhân vật không ra khỏi `ARENA`.
  - Lướt kéo dài 0,2 giây, không nhận sát thương, bấm lại trước 3 giây không có tác dụng.
  - Quái sinh ra cách nhân vật ít nhất 140 px qua 60 giây mô phỏng.
  - Hết giờ thì `cleared`, bạc trên sân được cộng đủ; máu về 0 thì `dead`.
  - Cùng seed và cùng chuỗi lệnh cho cùng kết quả sau 1.800 bước.
  - Không vượt quá 300 quái.
- [ ] **Step 2:** Chạy FAIL, viết module, chạy PASS. Commit `feat: add deterministic battle simulation`

### Task 7: Mười kiểu chiêu

**Files:** Create `src/sim/behaviors/{nova,projectile,boomerang,chain,zone,strike,orbit,summon,guard,pull,index}.ts`, `src/sim/statuses.ts`, `src/sim/neigong.ts`; Test `tests/sim/behaviors.test.ts`, `tests/sim/neigong.test.ts`

**Interfaces — Produces:**
```ts
type CastFn = (world: World, owned: OwnedSkill, def: SkillDef, level: SkillLevel) => void
BEHAVIORS: Record<Behavior, CastFn>
applyStatus(enemy: Enemy, status: 'burn' | 'poison' | 'slow', power: number): void
NEIGONG: Record<NeigongId, NeigongHooks>
```
Độc cộng dồn tối đa 5 lớp, nội công của Mạc Thanh Đằng bỏ giới hạn. Cháy 3 giây, chậm 40% trong 2 giây. Cấp 3 dùng `level3Effect`. Cấp 4 thêm nổ bán kính 48 px, gây 50% sát thương, khi chiêu trúng hoặc kết thúc.

- [ ] **Step 1: Viết test:** `test.each(SKILLS)` ở cả 4 cấp với 30 quái quanh nhân vật: chạy 10 giây, chiêu tấn công gây sát thương lớn hơn 0; `thietBich` chặn đòn; `linhMoc` hồi máu.
- [ ] **Step 2: Viết test nội công**, mỗi nội công một test so với khi không có. Bắt buộc có: `lienLoi` và `vuDan` đều trúng thêm đúng 3 mục tiêu với Trương Cổ; độc vượt 5 lớp với Mạc Thanh Đằng; quái đang cháy chết thì nổ với Hồng Lạc.
- [ ] **Step 3:** Chạy FAIL, viết module, chạy PASS. Commit `feat: add all skill behaviors and neigong`

### Task 8: Bản chơi được đầu tiên

**Files:** Create `src/scenes/{Boot,Battle}.ts`, `src/view/{battleView,input,loop}.ts`; Test `tests/view/loop.test.ts`, `tests/view/input.test.ts`

**Interfaces — Produces:**
```ts
createLoop(step: () => void): { advance(deltaMs: number): void; pause(): void; resume(): void; paused: boolean }
createInputState(): { press(code: string): void; release(code: string): void; clear(): void; read(): Input }
```

- [ ] **Step 1: Viết test:** `advance(5000)` chạy tối đa 5 bước; khi tạm dừng chạy 0 bước; `resume` không chạy bù. Giữ `KeyD` rồi `clear()` thì `read().x` là `0`; mũi tên và WASD cho cùng kết quả; `dash` chỉ đúng một lần mỗi lần bấm.
- [ ] **Step 2:** Chạy FAIL, viết hai module, chạy PASS.
- [ ] **Step 3:** Dựng cảnh trận đấu bằng khối màu: `VIEW` phóng theo cửa sổ, camera theo nhân vật, thanh máu, giờ, bạc, hồi khinh công. `blur` và `visibilitychange` gọi `pause()` và `clear()`. Chặn trang cuộn khi bấm Space và mũi tên. Esc tạm dừng.
- [ ] **Step 4:** Mở `npm run dev` bằng trình duyệt: có canvas, console không lỗi. Commit `feat: add first playable battle`

### Task 9: Hình mẫu, **DỪNG CHỜ CHỦ DỰ ÁN DUYỆT**

**Files:** Create `src/art/{palette,bake}.ts`, `src/art/characters/truongCo.ts`, `src/art/enemies/chumTinh.ts`, `src/art/effects/lightning.ts`, `src/view/scenery.ts`, `public/assets/scenery/trucLam/`, `CREDITS.md`; Test `tests/art/sprites.test.ts`

**Interfaces — Produces:**
```ts
interface PixelSprite { width: number; height: number; palette: Record<string, string>; frames: Record<AnimKey, string[][]> }
type AnimKey = `${'idle' | 'run' | 'dash'}-${'down' | 'up' | 'left' | 'right'}`
bakeSprite(scene: Phaser.Scene, key: string, sprite: PixelSprite): void
```
Nhân vật 32x40 px; đứng 2 khung, chạy 4, lướt 1. Trương Cổ: áo đất nung, khăn chàm, trống đồng sau lưng. Màu hành theo mục 8 của spec.

- [ ] **Step 1: Viết test:** đủ 12 `AnimKey`; mọi hàng đúng `width`, mọi khung đúng `height`; mọi ký tự có trong `palette`.
- [ ] **Step 2:** Vẽ Trương Cổ, chum tinh, sét, cảnh Trúc Lâm. Kiểm tra giấy phép tại trang gốc của từng bộ cảnh trước khi tải, ghi tên, tác giả, link, giấy phép vào `CREDITS.md`.
- [ ] **Step 3:** Vùng đỏ vẽ trên lớp chiêu. `reduceFlash` giảm độ sáng chớp còn 35%.
- [ ] **Step 4:** Test PASS, commit `feat: add art sample`. Mời chủ dự án chơi thử và duyệt. Sửa đến khi đạt mới sang Task 14; Task 10-13 không phụ thuộc bước duyệt.

### Task 10: Vòng chơi 20 màn và tiệm

**Files:** Create `src/sim/run.ts`, `src/scenes/{Menu,Select,Shop,Result}.ts`; Test `tests/sim/run.test.ts`

**Interfaces — Produces:**
```ts
interface Run { mode: ModeId; characterId: string; wave: number; coins: number; skills: OwnedSkill[]; items: string[]; shop: ShopState | null; phase: 'battle' | 'shop' | 'won' | 'lost' }
startRun(characterId: string, mode: ModeId, seed: number): Run
finishWave(run: Run, world: World): Run
buy(run: Run, offerIndex: number): Run | null
sell(run: Run, slot: number): Run | null
reroll(run: Run): Run | null
nextWave(run: Run): Run
```

- [ ] **Step 1: Viết test:** ván mới có chiêu khởi đầu và 0 bạc; thiếu bạc thì `buy` và `reroll` trả `null`; mua rồi không mua lại được; không bán được chiêu cuối cùng; xong màn 20 là `won`; `dead` là `lost`; màn mới bắt đầu đầy máu.
- [ ] **Step 2:** Chạy FAIL, viết `run.ts`, chạy PASS.
- [ ] **Step 3:** Dựng bốn cảnh. Chọn nhân vật hiện nội công, chỉ số và điều kiện mở. Tiệm hiện 4 món, 6 ô chiêu, mốc cộng hưởng, tương sinh; có nút mua, khóa, ghép, bán, đổi hàng, vào màn. Dùng được bằng chuột và bàn phím.
- [ ] **Step 4:** Trình duyệt tải không lỗi. Commit `feat: add full run loop and shop`

### Task 11: Bốn loại quái còn lại

**Files:** Create `src/sim/enemyBrains/{denLongMa,suTuDa,chuongNut,moGo}.ts`; Modify `src/data/{enemies,waves}.ts`; Test `tests/sim/enemyBrains.test.ts`

**Interfaces — Produces:** `type Brain = (world: World, enemy: Enemy) => void`; `Telegraph { shape: 'circle' | 'line'; x: number; y: number; size: number; angle: number; remaining: number; total: number }`

- [ ] **Step 1: Viết test:** đèn lồng giữ khoảng cách và bắn; sư tử chỉ húc sau khi báo ít nhất 0,7 giây và húc theo hướng đã báo; chuông chết thì báo rồi nổ; mõ tăng tốc quái trong 90 px, chết thì hết tác dụng. Mọi `Telegraph` có `total >= 0.7`.
- [ ] **Step 2:** Chạy FAIL, viết module, chạy PASS. Xuất hiện từ: đèn lồng màn 3, sư tử màn 6, chuông màn 8, mõ màn 11. Commit `feat: add remaining enemies`

### Task 12: Bốn boss

**Files:** Create `src/data/bosses.ts`, `src/sim/bosses/{chumTo,hoaDangNuong,songSu,voDienTongSu}.ts`; Test `tests/sim/bosses.test.ts`

**Interfaces — Consumes:** `Brain`, `Telegraph`. **Produces:** `BOSSES: Record<BossId, { name: string; hp: number; brain: Brain }>`

- [ ] **Step 1: Viết test:** Chum Tổ đẻ chum con, dừng ở 20 con; vòng đạn của Hoa Đăng Nương luôn có khe hở rộng ít nhất 40 px ở khoảng cách 120 px; Song Sư chỉ `cleared` khi cả hai chết; Vô Diện Tông Sư dùng đủ 5 hành trong 60 giây; boss và nhân vật chết cùng bước ở màn 20 cho `cleared`.
- [ ] **Step 2:** Chạy FAIL, viết module, chạy PASS. Thêm thanh máu boss và mũi tên chỉ hướng khi boss ngoài màn hình. Commit `feat: add bosses`

### Task 13: Cột mốc và tùy chọn

**Files:** Create `src/scenes/{Milestones,Settings}.ts`, `src/save/session.ts`; Modify `src/scenes/{Menu,Select,Result}.ts`; Test `tests/save/session.test.ts`

**Interfaces — Produces:** `createSession(store): { progress: Progress; record(event: RunEvent): string[]; updateSettings(s: Settings): void }`

- [ ] **Step 1: Viết test:** `record` lưu ngay, nên thoát giữa ván vẫn giữ số quái đã hạ của các màn đã xong; kho lưu bị chặn thì tiến trình vẫn dùng được đến khi đóng trang.
- [ ] **Step 2:** Chạy FAIL, viết `session.ts`, chạy PASS. Dựng trang cột mốc (điều kiện, tiến độ, bảng 10 nhân vật x 3 chế độ) và tùy chọn. Hiện thông báo khi mở nhân vật và khi dữ liệu hỏng hoặc không lưu được. Commit `feat: add milestones and settings screens`

### Task 14: Toàn bộ hình

**Files:** Create các file còn lại trong `src/art/characters/`, `src/art/enemies/`, `src/art/effects/<kiểu>.ts`, `public/assets/scenery/{coTran,tuyetSon}/`; Modify `src/view/battleView.ts`, `CREDITS.md`, `tests/art/sprites.test.ts`

**Điều kiện:** Task 9 đã được duyệt.

- [ ] **Step 1:** Mở rộng test hình sang cả 10 nhân vật. Thêm: mỗi loại quái và boss có hình; mỗi `Behavior` có hiệu ứng; hai nhân vật bất kỳ không dùng chung bảng màu.
- [ ] **Step 2:** Chạy FAIL. Vẽ nhân vật theo nghề ở mục 6 của spec, mỗi người một dáng và đạo cụ riêng. Hiệu ứng nhận màu hành và cấp chiêu, đổi hình ở cấp 2, 3, 4. Mắt quái theo màu hành. Chạy PASS.
- [ ] **Step 3:** Commit theo nhóm: nhân vật, quái và boss, hiệu ứng, cảnh.

### Task 15: Âm thanh

**Files:** Create `src/audio/{music,sfx}.ts`, `public/assets/sfx/`; Modify `CREDITS.md`; Test `tests/audio/music.test.ts`

**Interfaces — Produces:** `composeTrack(scene: 'menu' | 'trucLam' | 'coTran' | 'tuyetSon' | 'boss', rng: Rng): Note[]`; `Note { time: number; duration: number; midi: number; voice: 'pluck' | 'flute' | 'drum' }`

- [ ] **Step 1: Viết test:** mọi nốt không phải trống thuộc âm giai ngũ cung của bài; bài lặp khớp ở cuối ô nhịp; năm bài khác nhau.
- [ ] **Step 2:** Chạy FAIL, sinh giai điệu mới theo luật và phát bằng Web Audio, chạy PASS. Âm thanh bắt đầu sau lần bấm đầu tiên. Tối đa 12 tiếng động cùng lúc. Bộ tiếng động kiểm tra giấy phép như Task 9. Commit `feat: add original music and licensed sound effects`

### Task 16: Cân bằng, hiệu năng, bản phát hành

**Files:** Create `tests/balance/bot.ts`, `tests/balance/runs.test.ts`, `tests/sim/performance.test.ts`, `README.md`; Modify `src/data/**` khi chỉnh số

- [ ] **Step 1:** Viết bot chơi trọn ván: chạy tránh quái gần nhất và vùng đỏ, mua món đắt nhất mua được, ghép khi có thể.
- [ ] **Step 2: Viết test**, mỗi nhân vật x mỗi chế độ 10 seed:
  - Mọi ván kết thúc ở `won` hoặc `lost`, không màn nào quá 180 giây.
  - Mọi nhân vật qua được màn 1 trong ít nhất 9/10 seed.
  - Ở Dung Hợp, màn trung bình đạt được của nhân vật mạnh nhất không quá 1,6 lần nhân vật yếu nhất.
- [ ] **Step 3:** Test hiệu năng: 300 quái và 6 chiêu cấp 4, trung bình mỗi `stepWorld` dưới 4 ms trong 600 bước.
- [ ] **Step 4:** Chỉnh số trong `src/data` đến khi PASS. Phần hiển thị giảm hạt trang trí khi khung hình trung bình vượt 18 ms trong 1 giây.
- [ ] **Step 5:** `npm test` và `npm run build` đạt. Mở bản `dist` bằng `npx vite preview`: tải được, console không lỗi. Kiểm tra không file nào trong `src/` quá 500 dòng. `README.md` có cách chạy, điều khiển và cách đăng `dist`.
- [ ] **Step 6:** Commit `feat: balance game and prepare release`. Mời chủ dự án chơi thử một ván ở mỗi chế độ.
