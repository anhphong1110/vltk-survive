# Võ Nhân đợt hai, chặng 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bản chơi thử với Trương Cổ, Chính Tông, màn 1-5 và sân tập, có ngắm chuột, buff hai nút chuột, cây kỹ năng, cửa hàng trang bị, bảo vật, hình mới và chữ nét.

**Architecture:** Giữ lõi mô phỏng bước cố định trong `src/sim`, thêm luật mới ở `src/rules` và số liệu ở `src/data`, không file nào trong đó import Phaser. Mô phỏng vẫn dùng toạ độ 640x360. Chỉ phần hiển thị đổi: canvas theo điểm ảnh thật của màn hình, camera phóng theo tỉ lệ, hình vẽ bằng nét vector rồi nướng thành ảnh. Cây chỉ có dữ liệu của phái Huyền Lôi, `src/data/stage.ts` giới hạn những gì được chơi.

**Tech Stack:** TypeScript 7.1.2, Phaser 4.3.0, Vite 8.4.6, Vitest 5.1.2, thêm `@fontsource/be-vietnam-pro` 5.3.1 (OFL-1.1).

**Spec:** `docs/superpowers/specs/2026-12-25-vo-nhan-dot-hai-design.md`

## Global Constraints

- Làm trên nhánh `dot-hai`. Không đụng `main`. Không push, không đăng game.
- AGENTS.md: không viết chú thích; tối đa 500 dòng mỗi file; `src/` chia thư mục theo mảng; không chụp màn hình game, chỉ mở trình duyệt xem có tải được.
- `src/sim`, `src/rules`, `src/data`, `src/save` không import Phaser và không đụng DOM (trừ `browserStorage` đang có).
- Không lấy, trích, giải mã, đồ lại tài nguyên từ `Vo-lam-chi-mong-Offline-main`, jxdocs hay game khác. Không dùng tên chiêu, phái, nhân vật của Võ Lâm Truyền Kỳ.
- Chữ trong game là tiếng Việt có dấu. Ở 1280x720, chữ nhỏ nhất 14 px, chữ nội dung từ 16 px, tương phản ít nhất 4,5:1.
- 60 khung hình/giây với 300 quái trên laptop phổ thông.
- Cuối mỗi task `npm test` và `npm run build` đều đạt, game mở được.
- Mỗi commit kết thúc bằng `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`, thêm file theo đường dẫn cụ thể.

## Review Focus

1. Đang bấm chuột liên tục để bật buff thì hết màn: không được nhảy trang ngay (Task 8).
2. Nâng chiêu lên cấp 10 rồi hoàn lại, hoặc nâng ở sân tập: không được mở A Linh (Task 5, 7).
3. Con trỏ nằm đúng trên nhân vật, hoặc rời khung game khi nhân vật đang chạy sát tường: hướng ngắm giữ nguyên, không có NaN (Task 2, 8).
4. Dữ liệu lưu của bản cũ, hoặc bộ sưu tập có mã bảo vật lạ: giữ được tiến trình (Task 6).
5. Kéo cửa sổ sang màn hình khác hoặc đổi cỡ giữa trận: chữ vẫn nét, ngắm vẫn đúng chỗ (Task 8).

## Quyết định của kế hoạch

- **Phái chưa làm:** 40 chiêu cũ đều có 10 cấp nhờ công thức chung. Chỉ các cách đánh Trương Cổ dùng (`chain`, `strike`, `nova`) đổi sang ngắm; `projectile`, `boomerang`, `zone`, `pull`, `summon` và bốn chiêu quạt để chặng 2. Nhân vật khác không chọn được.
- **Hình cũ:** xóa hình pixel của nhân vật, quái và cảnh ở task vẽ hình mới. `main` còn giữ. Danh mục hình mới là `Partial`, có kiểm thử rằng mọi thứ xuất hiện ở màn 1-5 đều có hình.
- **Hết màn 5:** ván kết thúc bằng pha `stageEnd`, không phát sự kiện `won`, nên không mở Sa Mạn và không ghi bảng thắng.
- **Bản chơi thử** chạy ở cổng 4181. Cổng 4180 vẫn là bản cũ. Hai cổng có kho lưu riêng nên bản thử không động tới tiến trình cũ.

### Giá và nhịp

Giá nâng một cấp, từ cấp hiện tại lên cấp kế: `round(base * growth^cấp / 5) * 5`.

| Loại ô | base | growth | Các mức giá |
|---|---|---|---|
| skill | 60 | 1.26 | 60 75 95 120 150 190 240 305 380 480 |
| buff | 100 | 1.5 | 100 150 225 340 505 |
| perk | 350 | 1.35 | 350 475 640 860 1165 |
| ultimate | 600 | 1.07 | 600 640 685 735 785 840 900 965 1030 1105 |

Chiêu gốc có sẵn cấp 1 nên bỏ mức 60. Cả cây tốn 25.450. Mô hình hạ 85% số quái cho 746 kinh nghiệm sau màn 4 (đủ buff chung và một chiêu nhánh cấp 4), khoảng 3.900 sau màn 10, khoảng 16.300 sau màn 19 (64%).

Kinh nghiệm: thổ phỉ 1, sói 1, cung thủ 2, hổ 4, kẻ ôm thuốc nổ 3, lính trống 3; boss 60 / 150 / 250 (mỗi người 125) / 0. Vàng giữ số `coins` cũ. Quái không trả vàng (sau 60 giây ở màn boss, quái do boss gọi) cũng không trả kinh nghiệm.

## Bản đồ file

| File | Việc |
|---|---|
| `src/data/{stage,buffs,perks,gear,relics}.ts`, `src/data/trees/{types,huyenLoi,index}.ts` | Số liệu mới |
| `src/rules/{form,tree,gear,buffs}.ts`, `src/rules/shop.ts` | Luật |
| `src/sim/{aim,buffs,echoes,allies,training}.ts` | Phần mô phỏng mới |
| `src/sim/run.ts`, `src/sim/arts.ts` | Luồng ván; thao tác học chiêu của ván |
| `src/save/{store,migrate}.ts` | Lưu phiên bản 2 |
| `src/view/{display,font,pointer}.ts` | Độ nét, phông, chuột |
| `src/art/pen.ts`, `src/art/figures/*`, `src/art/icons/*`, `src/art/scenery/trucLam.ts` | Hình mới |
| `src/view/hud/*`, `src/view/{artsView,shopView}.ts`, `src/scenes/{Arts,Shop}.ts` | Giao diện |
| Xóa: `src/data/items.ts`, `src/rules/loadout.ts`, `src/art/{pixels,characters/,enemies/}`, `src/art/scenery/{coTran*,tuyetSon*,raster,brush}` | Thay bằng bản mới |

---

### Task 1: Chiêu 10 cấp, tách hình dạng khỏi cấp, đổi tên quái

**Files:**
- Create: `src/rules/form.ts`, `tests/rules/form.test.ts`
- Modify: `src/data/types.ts`, `src/data/skills/levels.ts`, `src/data/{enemies,bosses,waves}.ts`, `src/rules/{build,damage,loadout,shop}.ts`, `src/sim/{combat,blasts,world}.ts`, `src/sim/bosses/`, `src/sim/enemyBrains/`, `src/art/effects/*`, `src/view/{skills,effects,effectFrame,shake,shopInfoView}.ts`, `src/audio/*` nếu có dùng cấp
- Test: các test đang có trong `tests/`

**Interfaces:**
- Produces:
  - `type SkillRank = 1|2|3|4|5|6|7|8|9|10` và `MAX_SKILL_RANK = 10` trong `rules/form.ts`; `OwnedSkill.level: SkillRank`.
  - `type Form = 1|2|3|4`; `formOf(level: SkillRank): Form`.
  - `SkillLevels = readonly SkillLevel[]` luôn dài 10.
  - `EffectFrame.form: Form` thay `EffectFrame.level`; sự kiện mô phỏng vẫn mang `level` 1-10, `src/view` gọi `formOf`.
  - Mã quái: `chumTinh→thoPhi`, `roiGiay→soi`, `denLongMa→cungThu`, `chumTo→traiChu`; đổi cả tên file, hằng số `LANTERN→ARCHER`, `CHUM_TO→TRAI_CHU`. Các quái khác giữ mã, chỉ đổi `name` theo mục 8 của spec.

- [ ] **Step 1: Viết test**

```ts
test.each([[1,1],[3,1],[4,2],[6,2],[7,3],[9,3],[10,4]])('cấp %i có hình dạng %i', (level, form) =>
  expect(formOf(level as SkillRank)).toBe(form))
test('mọi chiêu có 10 cấp, sát thương tăng ở từng cấp', () => {
  for (const { levels } of SKILLS) {
    expect(levels).toHaveLength(10)
    for (let i = 1; i < 10; i++) expect(levels[i].damage).toBeGreaterThan(levels[i - 1].damage)
  }
})
test('Liên Lôi: mốc cấp 1, 4, 7, 10', () => {
  const { levels } = skillById('lienLoi')
  expect([0, 3, 6, 9].map((i) => levels[i].damage)).toEqual([14, 19.6, 28, 39.2])
  expect([0, 2, 3, 9].map((i) => levels[i].count)).toEqual([5, 5, 7, 7])
})
```

Sửa test cũ: cấp 1/2/3/4 thành 1/4/7/10 ở chỗ kiểm tra hiệu ứng cấp 3 và nổ cấp 4.

- [ ] **Step 2:** `npx vitest run tests/rules/form.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Viết `form.ts`. Trong `levels()`: mốc 1/4/7/10 dùng `DAMAGE_SCALE` và `COOLDOWN_SCALE` cũ, cấp ở giữa nội suy theo cấp số nhân, sát thương làm tròn 1 chữ số thập phân, hồi chiêu 2 chữ số; `level2Shape` áp dụng từ cấp 4. `hasEffect` cần hình dạng ≥ 3, `queueBurst` cần hình dạng 4. Trong lúc chờ Task 5, `loadout.ts` giữ mức ghép tối đa 4.
- [ ] **Step 4:** Đổi mã quái ở toàn bộ `src` và `tests`.
- [ ] **Step 5:** `npm test && npm run build`. Expected: đạt; `grep -rn "chumTinh\|roiGiay\|denLongMa\|chumTo" src tests` không ra gì.
- [ ] **Step 6:** Commit `feat: ten skill ranks with four forms`.

### Task 2: Ngắm trong mô phỏng

**Files:**
- Create: `src/sim/aim.ts`, `tests/sim/aim.test.ts`
- Modify: `src/sim/{world,hero,combat}.ts`, `src/sim/behaviors/{chain,strike,nova}.ts`, `src/view/{input,actors}.ts`, `src/scenes/Battle.ts`, `tests/sim/setup.ts`, `tests/view/input.test.ts`, `tests/balance/bot.ts`

**Interfaces:**
- Produces:
  - `Input.aim: Point | null` (toạ độ thế giới; `null` là giữ hướng cũ).
  - `Hero.aim: { dir: Point; target: Point }`; `dir` luôn dài 1, ban đầu `{x:0,y:1}`. `Hero.facing` đổi tên thành `Hero.heading` (hướng chạy, dùng cho lướt và đẩy lùi).
  - `sim/aim.ts`: `aimHero(hero: Hero, aim: Point | null): void`; `aimPoint(world: World, distance: number): Point` (con trỏ, kẹp trong `distance`); `inCone(world: World, distance: number): Enemy[]` (gần trước); `CONE_HALF_ANGLE = 20 * Math.PI / 180`.

- [ ] **Step 1: Viết test**

```ts
describe('hướng ngắm', () => {
  test('con trỏ trùng nhân vật thì giữ hướng cũ')          // dir không đổi, không NaN
  test('lướt theo hướng chạy, không theo con trỏ')         // chạy phải, ngắm trái, x tăng
})
describe('Liên Lôi', () => {
  test('không đánh quái sau lưng dù đứng gần hơn')          // ngắm phải; (-40,0) nguyên máu, (100,0) mất máu
  test('trúng quái lệch 15 độ, bỏ qua quái lệch 40 độ')
  test('nảy từ quái đầu sang quái ngoài nón')               // (80,0) rồi (80,90)
  test('không có quái vẫn ra chiêu và hồi như thường')       // 1 cast, points[0] nằm theo hướng ngắm, cách đúng tầm
})
describe('Trấn Phù', () => {
  test('rơi đúng con trỏ trong tầm')
  test('con trỏ quá xa thì rơi ở hết tầm, đúng hướng')       // khoảng cách = 220 * range / 100
  test('hai bùa: một ở con trỏ, một cách đúng bán kính')
})
test('Lôi Trống và Thiên Kiếp vẫn ra khi không có quái')
test('Nhiên Huyết không ra và không mất máu khi không có quái trong tầm')
```

- [ ] **Step 2:** `npx vitest run tests/sim/aim.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Viết `aim.ts`. `inCone` tính cả thân quái: trúng khi góc lệch ≤ 20° + asin(min(1, bán kính / khoảng cách)); quái chạm người nhân vật luôn tính là trong nón. `chain` chọn mục tiêu đầu bằng `inCone`, các lần nảy giữ `nearest`. `strike` thường gọi `spreadCentres([aimPoint(...)], count, radius)`. `screenPoints` không có quái thì rải ngẫu nhiên trong khung nhìn. `nova` chỉ trả `false` khi trống nếu là `nhienHuyet`.
- [ ] **Step 4:** `createInputState` nhận thêm `point(at: Point | null)`; tạm thời `Battle.ts` đưa vào `pointer.worldX/worldY` của Phaser. `heroFrame` dùng `hero.aim.dir`. Bot ngắm quái gần nhất, boss trước.
- [ ] **Step 5:** `npm test && npm run build`. Expected: đạt.
- [ ] **Step 6:** Commit `feat: skills follow the pointer`.

### Task 3: Buff và cường hóa

**Files:**
- Create: `src/data/{buffs,perks}.ts`, `src/rules/buffs.ts`, `src/sim/{buffs,echoes}.ts`, `tests/sim/buffs.test.ts`, `tests/sim/perks.test.ts`
- Modify: `src/rules/{build,damage}.ts`, `src/sim/{world,combat}.ts`, `src/sim/behaviors/{shared,strike,nova}.ts`, `src/view/{effects,input}.ts`, `src/audio/sfx.ts`

**Interfaces:**
- Produces:
  - `type BuffId = 'tuLoi'|'trongTran'|'hoThanPhu'`; `BuffDef {id; name; description; stat: 'damage'|'attackSpeed'|'guard'; values: readonly number[]}`; `buffById(id)`; `BUFF_DURATION = 6`, `BUFF_COOLDOWN = 15`.
  - `type PerkId = 'duAm'|'danLoi'`; `PerkDef {id; name; description; values: readonly {scale: number; count: number}[]}`; `perkById(id)`.
  - `type Side = 0|1`; `Input.buffs: readonly [boolean, boolean]` (vừa bấm trong bước này).
  - `World.buffs: [BuffSlot|null, BuffSlot|null]`, `BuffSlot {id: BuffId; level: number; remaining: number; cooldown: number}`; `createWorld` nhận thêm `buffs?: readonly [{id; level}|null, {id; level}|null]`.
  - `stepBuffs(world, input)`, `buffBonus(world, stat): number` (0 khi không bật).
  - `Build.perks: Partial<Record<PerkId, number>>`; `computeBuild(character, mode, skills, itemIds, perks = {})`.
  - Sự kiện: `{type:'buff'; x; y; id: BuffId}`, `{type:'skyBolt'; x; y}`.

Trị số cấp 1-5:

| | Cấp 1-5 | Tác dụng |
|---|---|---|
| Tụ Lôi | 20 28 36 43 50 | cộng vào phần trăm sát thương |
| Trống Trận | 25 32 40 48 55 | cộng vào tốc độ ra chiêu |
| Hộ Thân Phù | 25 32 38 44 50 | giảm % sát thương nhận, tính sau giáp |
| Dư Âm | tỉ lệ 0.4 0.5 0.6 0.7 0.8, số lần 1 1 1 1 2 | Lôi Trống dội lại tại vị trí nhân vật lúc dội, lần đầu sau 0,35 giây, lần hai sau 0,7 giây |
| Dẫn Lôi | tỉ lệ 0.4 0.45 0.5 0.55 0.6, số tia 1 2 2 3 3 | mỗi bùa Trấn Phù nổ gọi sét vào quái gần nhất trong 120 quanh bùa |

- [ ] **Step 1: Viết test**

```ts
test('bật kéo dài 6 giây, bấm lại được sau 15 giây kể từ lúc bật')
test('bấm khi đang hồi thì không có gì xảy ra và không xếp hàng')
test('bấm nút chưa gắn buff không lỗi')
test('đầu màn cả hai buff sẵn sàng')
test('hai buff bật chồng nhau')
test('Tụ Lôi cấp 1: Liên Lôi 14 thành 16.8')           // crit 0, không khắc
test('Trống Trận cấp 1: hồi chiêu chia 1.25')
test('Hộ Thân Phù cấp 5: đòn 20, giáp 0, mất 10 máu')
test('Dư Âm cấp 1 đánh thêm 0.4 lần sau 0.35 giây; cấp 5 dội hai lần')
test('Dẫn Lôi cấp 2 đánh thêm hai quái, không gọi thêm Dẫn Lôi')
test('hết màn khi tiếng dội còn chờ thì không đánh tiếp')
```

- [ ] **Step 2:** `npx vitest run tests/sim/buffs.test.ts tests/sim/perks.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Cài đặt. `stepBuffs` chạy sau `stepHero`. Buff cộng lúc tính, không sửa `world.build.stats`. Tiếng dội dùng `strikeEnemy` với `scale` và `Cast` mới, và phát lại sự kiện `cast` của Lôi Trống để có hình và tiếng.
- [ ] **Step 4:** Chuột trái/phải và Q/E tạm nối trong `createInputState` bằng `cast(side: Side)`; `read()` trả rồi xóa. `Battle.ts` gọi khi có `KeyQ`/`KeyE`; chuột nối ở Task 8.
- [ ] **Step 5:** `npm test && npm run build`. Expected: đạt.
- [ ] **Step 6:** Commit `feat: active buffs and reinforcements`.

### Task 4: Dữ liệu và luật cây kỹ năng

**Files:**
- Create: `src/data/trees/{types,huyenLoi,index}.ts`, `src/rules/tree.ts`, `tests/rules/tree.test.ts`
- Modify: `src/rules/build.ts`, `tests/rules/build.test.ts`

**Interfaces:**
- Produces:
  - `type SlotId = 'root'|'sharedBuff'|'skillA'|'skillB'|'buffA'|'buffB'|'perkA'|'perkB'|'ultimate'`; `SLOT_IDS`; `SLOT_KIND: Record<SlotId, 'skill'|'buff'|'perk'|'ultimate'>`.
  - `TreeDef {sect: SectId; lanes: {a: string; b: string}; nodes: Record<SlotId, string>}`; `treeOf(sect: SectId): TreeDef` (ném lỗi nếu chưa có).
  - `type Learned = Record<string, number>` (mã ô → cấp).
  - `upgradeCost(slot: SlotId, level: number): number`, `treeCost(tree): number`.
  - `slotStatus(tree, slot, learned, exp): SlotStatus` với `SlotStatus {level; max; cost: number|null; missing: Requirement[]; canLearn: boolean}`, `Requirement {slots: SlotId[]; level: number}` (nhiều `slots` nghĩa là một trong số đó).
  - `learnSlot(tree, slot, learned, exp): {learned: Learned; exp: number} | null`.
  - `skillsOf(tree, learned): OwnedSkill[]` theo thứ tự root, skillA, skillB, ultimate; `perksOf(tree, learned)`; `buffsOf(tree, learned): {id; level}[]`.

Huyền Lôi: lối `Trống` / `Phù`; root `lienLoi`, sharedBuff `tuLoi`, skillA `loiTrong`, buffA `trongTran`, perkA `duAm`, skillB `tranPhu`, buffB `hoThanPhu`, perkB `danLoi`, ultimate `thienKiep`.

- [ ] **Step 1: Viết test**

```ts
test('bảng giá đúng kế hoạch')                    // 4 dãy số ở mục Giá và nhịp
test('cả cây tốn 25450')
test('ô khóa nêu đúng điều kiện còn thiếu')       // buffA lúc đầu: [{slots:['skillA'],level:4}]
test('mốc mở: buff chung ở gốc 2, chiêu nhánh ở gốc 4, buff ở chiêu 4, cường hóa ở buff 2')
test('tuyệt chiêu mở bằng một trong hai cường hóa cấp 2')
test('thiếu kinh nghiệm, đã tối đa hoặc còn khóa thì learnSlot trả null')
test('đủ kinh nghiệm thì học được trọn cây đúng 25450')
test('cộng hưởng theo tổng cấp chiêu 9/10/20/30: 0/0.1/0.25/0.5, buff và cường hóa không tính')
test('nhịp 20 màn: mở tuyệt chiêu ở màn 8 đến 12, sau màn 19 mua được 60 đến 70% cây')
```

Test nhịp dùng mô hình: mỗi màn hạ 85% của (`spawnRate` × thời lượng, màn boss 45 giây, cộng 8), kinh nghiệm trung bình theo `spawnMix` và `groupSize`. Mức nâng tối thiểu tốn 2.315 phải đạt ở màn 8, mức thường tốn 3.935 (gốc 7, chiêu nhánh 6, buff chung 3, buff nhánh 3, cường hóa 2, tuyệt chiêu 1) đạt ở màn 11. Thêm trường `exp` vào `EnemyDef` và `BossStats` ở task này.

- [ ] **Step 2:** `npx vitest run tests/rules/tree.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Viết luật thuần, không sửa đối tượng đầu vào. `RESONANCE_TIERS` đổi từ `count` 2/4/6 sang `ranks` 10/20/30.
- [ ] **Step 4:** `npm test && npm run build`. Expected: đạt.
- [ ] **Step 5:** Commit `feat: two lane skill tree rules`.

### Task 5: Trang bị, cửa hàng, kinh nghiệm và luồng ván mới

**Files:**
- Create: `src/data/gear.ts`, `src/rules/gear.ts`, `src/sim/arts.ts`, `src/view/artsView.ts`, `src/scenes/Arts.ts`, `src/data/stage.ts`, `tests/rules/gear.test.ts`, `tests/sim/arts.test.ts`, `tests/view/artsView.test.ts`
- Modify: `src/rules/{shop,build,milestones}.ts`, `src/data/{types,milestones}.ts`, `src/sim/{run,runEvents,world,combat,spawner,births,enemies}.ts`, `src/view/{shopView,shopInfoView,hud,statText}.ts`, `src/scenes/{Shop,ShopInfo,Battle,Result}.ts`, `src/main.ts` và test tương ứng
- Delete: `src/data/items.ts`, `src/rules/loadout.ts`, `tests/rules/loadout.test.ts`, `tests/view/shopButtons.test.ts` (viết lại phần còn đúng vào `shopView.test.ts`)

**Interfaces:**
- Produces:
  - `type GearSlot = 'weapon'|'robe'|'hat'|'boots'|'charm'`; `GEAR_SLOTS`; `type Rarity = 'thuong'|'quy'|'hiem'`; `GearDef {id; name; slot; rarity; modifiers: Partial<Stats>}`; `gearById(id)`; `gearPrice(rarity)` = 60 / 180 / 500.
  - `rules/gear.ts`: `type Worn = Partial<Record<GearSlot, string>>`; `compareGear(next: GearDef, worn: GearDef|null): {stat: keyof Stats; from: number; to: number}[]`.
  - `Offer {gearId; price; locked; sold}`; `openShop(prev, {wave, luck, worn}, rng)`; `rerollPrice(wave, rerolls) = 10 + 3 * wave + 10 * rerolls`; `rarityChances(wave, luck)`.
  - `Run {mode; characterId; seed; wave; gold; exp; learned: Learned; bindings: [BuffId|null, BuffId|null]; worn: Worn; relics: RelicId[]; shop; phase: 'battle'|'rest'|'won'|'lost'|'stageEnd'; undo: LearnSnapshot[]; training: boolean}`. `RelicId` khai ở `data/types.ts`: `'hoPhuHacLam'|'denHongCham'|'songDaoKhuyet'|'matNaVoDien'`.
  - `sim/run.ts`: `startRun(characterId, mode, seed, relic: RelicId|null = null)`, `createBattle`, `finishWave`, `buy`, `toggleLock`, `reroll`, `nextWave`.
  - `sim/arts.ts`: `learn(run, slot): Run|null`, `undoLearn(run): Run|null`, `bindBuff(run, side: Side, id: BuffId): Run|null`.
  - `runEvents.ts`: `restEvents(run): RunEvent[]`, gọi khi rời lần nghỉ; `RunEvent` `merged` đổi thành `{type:'ranked'; level: number}`.
  - `World.expGained: number`; `Enemy.exp: number`.
  - `data/stage.ts`: `STAGE = {characters: ['truongCo'], modes: ['chinhTong'], lastWave: 5}`. `FINAL_WAVE` vẫn 20.

25 trang bị:

| Chỗ | Thường | Thường | Quý | Quý | Hiếm |
|---|---|---|---|---|---|
| Vũ khí | Cán Gỗ Táo: damage 8 | Dây Quấn Tay: attackSpeed 8 | Cán Sắt Nguội: damage 18 | Chuông Gió Đồng: attackSpeed 14, range 8 | Cán Long Văn: damage 26, crit 0.06 |
| Áo | Áo Vải Thô: armor 2 | Áo Bông Dày: hp 20 | Giáp Da Trâu: armor 5 | Áo Lót Nhân Sâm: hp 45 | Giáp Vảy Đồng: armor 7, hp 35 |
| Mũ | Nón Lá Rộng: range 8 | Khăn Vấn: crit 0.04 | Nón Ngắm Xa: range 18 | Khăn Mắt Mèo: crit 0.09 | Mũ Lông Hạc: crit 0.1, range 14 |
| Giày | Giày Cỏ: speed 10 | Xà Cạp Vải: dashCooldown -0.3 | Giày Da Dê: speed 22 | Lông Hạc Buộc Gối: dashCooldown -0.8 | Ủng Cưỡi Gió: speed 24, dashCooldown -0.7 |
| Trang sức | Răng Sói: leech 0.005 | Đồng Xu Chỉ Đỏ: luck 10 | Ngọc Huyết Dụ: leech 0.009, hp 15 | Túi Thơm Cầu May: luck 18, damage 6 | Ngọc Bội Song Ngư: leech 0.012, damage 12 |

Bậc hàng: hiếm `min(0.25, 0.02*(wave-1) + 0.003*luck)`, quý `min(0.5, 0.1 + 0.06*(wave-1) + 0.005*luck)`, còn lại thường. Một lượt bày không trùng nhau, không bày món đang mặc.

- [ ] **Step 1: Viết test luật**

```ts
test('25 món, mỗi chỗ 2 thường 2 quý 1 hiếm, mỗi chỗ ít nhất hai hướng chỉ số')
test('mua món mới thay món cũ và nhận nửa giá món cũ')   // thường 60 -> +30
test('đủ tiền nhờ tiền bán món cũ thì vẫn mua được')     // vàng 150, quý 180, đang mặc thường
test('so sánh nêu cả chỉ số mất đi')                      // Dây Quấn Tay so với Cán Gỗ Táo: damage 8->0, attackSpeed 0->8
test('hàng khóa còn nguyên ở lần nghỉ sau')
```

- [ ] **Step 2: Viết test ván**

```ts
test('ván mới có Liên Lôi cấp 1, 0 kinh nghiệm, 0 vàng')
test('quái chết cộng kinh nghiệm ngay, vàng phải nhặt')
test('quái không trả vàng thì không trả kinh nghiệm')
test('kinh nghiệm dư còn nguyên sau nextWave')
test('hoàn lại từng lần nâng, trả đủ kinh nghiệm và ô gắn buff; sang màn mới thì hết hoàn')
test('buff đầu tiên vào nút trái, buff thứ hai vào nút phải, buff thứ ba không tự vào')
test('gắn buff đang ở nút kia thì hai nút đổi chỗ')
test('không gắn được buff chưa học')
test('nâng lên cấp 10 rồi hoàn lại thì restEvents không có ranked 10')
test('qua màn 5 thì phase là stageEnd và không có sự kiện won')
```

- [ ] **Step 3:** `npx vitest run tests/rules/gear.test.ts tests/sim`. Expected: FAIL.
- [ ] **Step 4:** Cài luật và luồng ván. A Linh: điều kiện `{type:'rank', level: 10}`, mô tả "Luyện một chiêu lên cấp 10". Từ "bạc" trong giao diện đổi thành "vàng".
- [ ] **Step 5:** `artsView(run)` trả 9 ô, mỗi ô: tên, loại, `cấp/tối đa`, tác dụng hiện tại, tác dụng cấp sau, giá, câu điều kiện thiếu (ví dụ "Cần Liên Lôi cấp 4", "Cần Dư Âm hoặc Dẫn Lôi cấp 2"), nút trái/phải đang gắn. `shopView(run)` trả 4 món với dòng so sánh ("Sát thương 8 → 18"), 5 chỗ mặc, giá đổi hàng. Test: câu điều kiện của `ultimate`, và dòng so sánh ở trên.
- [ ] **Step 6:** Dựng `Arts` và `Shop` bằng `createMenu`, đủ chức năng, chưa cần đẹp: qua lại hai trang giữ nguyên `run`, nút "Vào màn N", "Hoàn lại", gắn trái/phải, `Esc` mở menu tạm dừng. Hết màn vào `Arts`. `ShopInfo` chỉ còn chỉ số, bảo vật, cộng hưởng, tương khắc. Kết quả có tiêu đề "Hết bản chơi thử" cho `stageEnd`.
- [ ] **Step 7:** `npm test && npm run build`. Expected: đạt; `grep -rn "itemById\|mergeAt" src` không ra gì. `tests/balance` tạm bỏ những file gọi `merge`; Task 7 viết lại.
- [ ] **Step 8:** Commit `feat: experience, gear shop and martial arts page`.

### Task 6: Bảo vật và lưu phiên bản 2

**Files:**
- Create: `src/data/relics.ts`, `src/sim/allies.ts`, `src/save/migrate.ts`, `tests/sim/allies.test.ts`, `tests/save/migrate.test.ts`
- Modify: `src/rules/milestones.ts`, `src/save/store.ts`, `src/sim/{world,run,runEvents}.ts`, `src/view/{milestonesView,actors}.ts`, `src/scenes/{Milestones,Select,Result,Battle}.ts`, `tests/save/store.test.ts`

**Interfaces:**
- Consumes: `Run.relics`, `RelicId`.
- Produces:
  - `RelicDef {id; name; description; boss: BossId}` cho cả bốn bảo vật; `relicById`, `relicOf(boss)`; `RELIC_GOLD = 100`. Chặng này chỉ Hổ Phù có tác dụng.
  - `Progress.version: 2`, `Progress.relics: RelicId[]`; `RunEvent {type:'relicFound'; relicId}`.
  - `migrate(value: unknown): unknown` trong `save/migrate.ts`.
  - `Ally {x; y; radius; remaining; attackIn}`; `World.allies`, `World.relics`; `HO_PHU = {period: 12, first: 1, count: 2, duration: 10, speed: 150, damage: 12, interval: 0.6, reach: 24}`.

- [ ] **Step 1: Viết test**

```ts
test('dữ liệu v1 thật giữ nguyên kills, bestWave, wins, unlocked, settings và có relics rỗng')
test('nạp v1 rồi lưu lại thành v2, nạp lần nữa không cảnh báo')
test('mã bảo vật lạ bị bỏ qua, phần còn lại giữ nguyên, không báo hỏng')
test('version 3 hoặc JSON hỏng thì báo corrupt như cũ')
test('Hổ Phù gọi hai lâu la ở giây 1 và giây 13, mỗi đợt ở lại 10 giây')
test('lâu la đánh quái gần con trỏ nhất, sát thương 12 nhân phần trăm sát thương')
test('không có bảo vật thì không có lâu la')
test('hạ Trại Chủ lần đầu: nhận Hổ Phù và sự kiện relicFound')
test('đã mang Hổ Phù: nhận 100 vàng, không nhận trùng')
```

- [ ] **Step 2:** `npx vitest run tests/save tests/sim/allies.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Cài đặt. Khóa lưu vẫn là `docBoGiangHo`. `relicFound` phát ngay khi hạ boss, cùng lúc với `bossKilled`, để tải lại trang vẫn còn. Lâu la không cản đường và không bị quái đánh.
- [ ] **Step 4:** Thông báo hạ boss ghi "Nhận được Hổ Phù Hắc Lâm". Trang Cột Mốc có bốn ô bảo vật, món chưa có ghi "Trại Chủ Hắc Lâm giữ món này". Trang chọn nhân vật có hàng chọn bảo vật: "Không mang" và các món đang có.
- [ ] **Step 5:** `npm test && npm run build`. Expected: đạt.
- [ ] **Step 6:** Commit `feat: boss relics and save version two`.

### Task 7: Sân tập, bot mới và nhịp màn 1-5

**Files:**
- Create: `src/sim/training.ts`, `tests/sim/training.test.ts`, `tests/balance/stage.test.ts`
- Modify: `src/sim/{world,run,runEvents}.ts`, `src/scenes/{Menu,Battle,Arts,RunMenu}.ts`, `src/view/{runMenuView,battleKeys}.ts`, `tests/balance/{bot,play,runs.test}.ts`
- Delete: `tests/balance/{matrix,chinhTong.test,loanVo.test}.ts` (chặng 2 viết lại cho đủ phái)

**Interfaces:**
- Consumes: `learn`, `bindBuff`, `buy`, `treeCost`.
- Produces:
  - `startTraining(characterId: string, seed: number): Run` (`training: true`, `exp = treeCost(tree)`).
  - `createWorld({..., training?: boolean})`; `stepTraining(world)`; `syncLoadout(world: World, run: Run): void` cập nhật chiêu, cường hóa, buff giữa trận, giữ hồi chiêu đang chạy.
  - Bot: `steer(world): Input`, `rest(run, lane: 'a'|'b'): Run`; `playRun(characterId, mode, seed, lane)`.

- [ ] **Step 1: Viết test sân tập**

```ts
test('học được trọn cây')
test('luôn có 5 quái đứng yên và 5 quái chạy; con bị hạ trở lại sau 1.5 giây')
test('không sinh quái thường, không hết giờ, nhân vật về đầy máu khi hết máu')
test('stepBattle không phát sự kiện nào, kể cả khi có chiêu cấp 10')
test('syncLoadout giữa trận: chiêu mới ra được, hồi chiêu cũ giữ nguyên, thú và vòng xoay lên cấp theo')
```

- [ ] **Step 2:** `npx vitest run tests/sim/training.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Cài đặt. Quái tập là thổ phỉ 200 máu, không vàng, không kinh nghiệm; con đứng yên có tốc độ và sát thương 0, xếp hàng cách nhân vật 120; con chạy đuổi như thường, sát thương 4. Phím `K` hoặc nút "Võ Công" trong menu tạm dừng mở `Arts` dạng phủ, đóng lại thì `syncLoadout`. Menu chính có nút "Sân tập".
- [ ] **Step 4:** Viết lại bot: ngắm boss hoặc quái gần nhất, bật buff khi có quái trong 150, nâng theo lối (gốc 4 → buff chung 1 → chiêu lối 4 → buff lối 2 → cường hóa 2 → tuyệt chiêu → phần còn lại rẻ trước), mua món đắt nhất mua được và có bậc cao hơn món đang mặc.
- [ ] **Step 5: Viết test nhịp** cho Trương Cổ, 2 lối, hạt giống 1-8:

```ts
test('mỗi lối qua màn 5 ít nhất 4 trên 8 ván, không mang bảo vật')
test('mọi ván qua được màn 1')
test('sau màn 1 nâng được ít nhất một cấp')
test('trước boss đã có Tụ Lôi và chiêu nhánh trong ít nhất nửa số ván tới được màn 5')
test('trận boss kéo dài 30 đến 120 giây ở các ván thắng')
```

- [ ] **Step 6:** `npm run test:balance`. Nếu lệch, chỉ chỉnh số liệu trong `src/data` (sát thương gốc của bốn chiêu Huyền Lôi, `hp` của boss, `exp`), giữ bảng giá, chạy lại tới khi đạt. Ghi số đã chỉnh vào nội dung commit.
- [ ] **Step 7:** `npm test && npm run build`. Expected: đạt.
- [ ] **Step 8:** Commit `feat: training yard and stage pacing`.

### Task 8: Canvas nét, phông chữ và chuột

**Files:**
- Create: `src/view/{display,font,pointer}.ts`, `tests/view/{display,pointer,text}.test.ts`
- Modify: `package.json`, `src/main.ts`, `index.html`, `src/scenes/{Boot,Battle,RunMenu}.ts`, `src/view/{theme,hud,damageNumbers,menu,painter,battleView,battleKeys,input}.ts`, mọi scene có cỡ chữ, `CREDITS.md`

**Interfaces:**
- Produces:
  - `display.ts`: `displayScale(width: number, height: number, dpr: number): number` = `clamp(min(width/640, height/360) * dpr, 1, 4)`; `fitDisplay(game: Game): void` (đặt cỡ canvas `640*s x 360*s`, cỡ CSS theo cửa sổ, nghe `resize` và đổi `devicePixelRatio`); `applyDisplay(scene: Scene)` (camera gốc 0,0, zoom `s`).
  - `font.ts`: `FONT_FAMILY = 'Be Vietnam Pro'`; `loadFont(): Promise<void>` (cân 500 và 700, quá 3 giây thì tiếp tục với `sans-serif`).
  - `pointer.ts`: `createPointer()` với `move(clientX, clientY, rect: Rect)`, `leave()`, `aimFrom(hero: Point): Point | null`; `buffSide(event: {button: number; ctrlKey: boolean}): Side | null`.
  - `theme.ts`: `TEXT = {small: 8, body: 9, heading: 14, title: 20}` (toạ độ logic, ×2 ở 1280x720); `write` dùng `TEXT.body` mặc định và `resolution` bằng tỉ lệ hiện tại.
  - `battleClick(state: BattleState & {sinceOver: number})`: chỉ trả `continue` khi `sinceOver ≥ 0.6`.

- [ ] **Step 1: Viết test**

```ts
test.each([[1280,720,1,2],[1280,720,2,4],[2560,1440,2,4],[500,300,1,1],[1600,720,1,2]])('tỉ lệ', ...)
test('con trỏ giữa khung ngắm đúng toạ độ thế giới, kể cả khi canvas có viền đen')
test('rời khung thì giữ nguyên hướng dù nhân vật chạy và camera dừng ở mép sân')
test('đổi cỡ khung giữa trận: cùng một điểm trên hình cho cùng toạ độ thế giới')
test('nút trái là 0, nút phải là 1, ctrl kèm nút trái là 1, nút giữa là null')
test('bấm chuột trong 0.6 giây sau khi hết màn thì chưa đi tiếp; sau đó thì đi')
test('bấm chuột lúc tạm dừng không bật buff')
test('mọi màu chữ trên nền panel, night, lacquer, disabled tương phản ít nhất 4.5')
test('không cỡ chữ nào dưới 7 đơn vị logic')     // quét TEXT và mọi size: trong src/scenes, src/view
```

- [ ] **Step 2:** `npx vitest run tests/view`. Expected: FAIL.
- [ ] **Step 3:** `npm install --save-exact @fontsource/be-vietnam-pro@5.3.1`. `Boot` chờ `loadFont()` rồi mới sang `Menu`. Thêm mục "Phông chữ" vào `CREDITS.md`: Be Vietnam Pro, tác giả ghi theo file LICENSE trong gói, SIL OFL 1.1.
- [ ] **Step 4:** Đổi `main.ts` sang `Scale.NONE`, bỏ `pixelArt`, bật khử răng cưa. Mọi scene gọi `applyDisplay`. Khi tỉ lệ đổi, mọi `Text` đang hiện được `setResolution` lại. `RunMenu` đổi toạ độ con trỏ về toạ độ logic. `painter.sprite` bỏ làm tròn.
- [ ] **Step 5:** `Battle` nối chuột: `pointermove`, `pointerleave`, `pointerdown` qua `buffSide`; chặn `contextmenu` trên trang. Con trỏ trong trận là tâm ngắm SVG trắng viền tối qua `setDefaultCursor`, ngoài trận là con trỏ thường.
- [ ] **Step 6:** `npm test && npm run build`, rồi `npx vite preview` và mở trang: không lỗi console, phông tải từ chính máy chủ. Expected: đạt.
- [ ] **Step 7:** Commit `feat: crisp display, vietnamese font and mouse aiming`.

### Task 9: Khung vẽ người và Trương Cổ

Chuẩn hình: thẻ `C-dang-cao` trong `.superpowers/brainstorm/45870-1798163151/content/art-style.html`. Tỉ lệ khung xương: `head 0.86, leg 1.12, wide 1.05, line 1.6`.

**Files:**
- Create: `src/art/pen.ts`, `src/art/figures/{types,pose,humanoid,index}.ts`, `src/art/figures/heroes/truongCo.ts`, `src/art/figures/bake.ts`, `tests/art/{penRecorder.ts,figures.test.ts}`
- Modify: `src/view/{sprites,actors}.ts`, `src/scenes/Select.ts`
- Delete: `src/art/characters/`, phần nhân vật trong `tests/art/sprites.test.ts`

**Interfaces:**
- Produces:
  - `Pen`: `Pick<CanvasRenderingContext2D, ...>` chỉ gồm hàm vẽ được dùng, để test ghi lại được trong Node.
  - `type Motion = 'idle'|'run'|'dash'|'cast'`; `MOTION_FRAMES = {idle: 4, run: 8, dash: 1, cast: 3}`; `type Facing = 'front'|'back'`; `FrameKey = \`${Motion}-${Facing}/${number}\``.
  - `Pose` (góc từng khớp), `poseOf(motion, index): Pose`; `drawHumanoid(pen, pose, facing, outfit: Outfit)`; `Outfit` gồm màu áo, đai, tóc, da, viền, dải buộc và hai hàm vẽ đồ nghề trước/sau lưng.
  - `Figure {width; height; originY; facings: Facing[]; motions: Motion[]; paint(pen, frame: FrameKey, look: Look)}`; `Look {accent: string; tier: 0|1|2|3}`.
  - `HERO_FIGURES: Partial<Record<CharacterId, Figure>>`; `bakeFigure(scene, key, figure, look)`; `BAKE_SCALE = 3`.
  - `heroFrame(aim: Point, motion: Motion, time: number): {frame: FrameKey; flip: boolean}`.

Trương Cổ: áo `#b8452c`/`#7c2619`/`#e2734a`, đai `#3450ad`, tóc `#241b2a`, da `#f2c79f`, viền `#f0d79a`, dải buộc `#f0cf78`, trống đồng sau lưng, dùi trống. Khung hình 56x64, người cao khoảng 48.

- [ ] **Step 1: Viết test**

```ts
test('mọi khung hình của Trương Cổ có nét vẽ, không NaN, nằm trong khung 56x64')
test('người cao từ 5.5 đến 6.5 lần đầu')
test('chạy: khung 0 và 4 đối chân, khung cuối nối được khung đầu')
test('hướng: ngắm lên là back, còn lại front; ngắm trái thì lật')
test('đang chạy mà vừa ra chiêu trong 0.2 giây thì dùng khung cast')
test('bậc vũ khí 0-3 cho bốn màu cán khác nhau, hình khối giữ nguyên')
```

- [ ] **Step 2:** `npx vitest run tests/art/figures.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Cài đặt. Thân có mảng sáng và tối, viền mảnh cùng tông. Bậc: 0 gỗ, 1 `#c9ced6`, 2 `#5fa8ff`, 3 `#ffc24a`, bậc 2-3 có quầng sáng nhẹ ở đầu dùi. Vòng sáng mờ dưới chân nhân vật.
- [ ] **Step 4:** `Select` hiện chân dung mới, chỉ liệt kê `STAGE.characters`.
- [ ] **Step 5:** `npm test && npm run build`, mở trang xem tải được. Expected: đạt.
- [ ] **Step 6:** Commit `feat: drawn hero with tall proportions`.

### Task 10: Thổ phỉ, sói, cung thủ, Trại Chủ và rừng Trúc Lâm

**Files:**
- Create: `src/art/figures/foes/{thoPhi,soi,cungThu,traiChu}.ts`, `src/art/figures/wolfBody.ts`, `tests/art/foes.test.ts`
- Modify: `src/art/scenery/{trucLam,bamboo,index,types}.ts`, `src/art/palette.ts`, `src/view/{sprites,actors,scenery,effects,births}.ts`, `src/art/effects/shatter.ts`
- Delete: `src/art/enemies/`, `src/art/pixels.ts`, `src/art/scenery/{coTran,coTranStreet,tuyetSon,tuyetSonPeaks,raster,brush}.ts`, `tests/art/sprites.test.ts`

**Interfaces:**
- Consumes: `Figure`, `drawHumanoid`, `bakeFigure`.
- Produces: `FOE_FIGURES: Partial<Record<ActorKind, Figure>>`; `SCARF_COLORS: Record<Element, string>`; `SCENES: Partial<Record<SceneId, {paint(pen: Pen, width: number, height: number): void}>>`.

- [ ] **Step 1: Viết test**

```ts
test('mọi quái, quái do boss gọi và boss ở màn 1-5 đều có hình')     // từ spawnMix, waveDef
test('mọi cảnh ở màn 1-5 đều có hình')
test('mọi khung hình quái có nét vẽ, không NaN, nằm trong khung')
test('năm hành cho năm màu khăn, khác nhau ít nhất 60 khoảng cách RGB')
test('thân quái rộng ít nhất bằng 1.4 lần bán kính va chạm')
```

- [ ] **Step 2:** `npx vitest run tests/art/foes.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Vẽ. Thổ phỉ áo `#46543f`, khăn che mặt, đao; cung thủ mảnh hơn, nón và cung; sói thân dài, vòng cổ vải; Trại Chủ to gấp đôi, áo lông hổ, đại đao. Quái một hướng, lật trái phải, 6 khung chạy. Khăn, dây buộc hoặc vòng cổ mang màu hành.
- [ ] **Step 4:** Bộ glyph hiệu ứng của các phái khác còn dùng `CLEAR` và `paintPixels`: chuyển hai thứ đó vào `src/art/effects/glyphs/` trước khi xóa `pixels.ts`. Chết: hình ngã nghiêng và mờ trong 0,4 giây, thay mảnh vỡ. Lâu la của Hổ Phù dùng hình thổ phỉ, khăn vàng `#f0cf78` và vòng sáng dưới chân để không lẫn với quái.
- [ ] **Step 5:** Trúc Lâm vẽ 960x540 ở tỉ lệ nướng 2: nền tối `#41362f` nhìn nghiêng, lối đá, bụi tre ở rìa, bóng lá. Nền tối hơn mọi quái.
- [ ] **Step 6:** `npm test && npm run build`, mở trang xem tải được. Expected: đạt; `grep -rn "PixelSprite" src` không ra gì.
- [ ] **Step 7:** Commit `feat: drawn foes and bamboo forest`.

### Task 11: Hiệu ứng chiêu phát sáng

**Files:**
- Create: `src/art/effects/{drumWave,talisman,buffAura}.ts`, `src/art/effects/density.ts`, `tests/art/density.test.ts`
- Modify: `src/art/effects/{lightning,chain,strike,nova,index}.ts`, `src/view/{effects,battleView,shapes,shake}.ts`, `tests/art/{effects,flash}.test.ts`

**Interfaces:**
- Consumes: `EffectFrame.form`, sự kiện `buff`, `skyBolt`, `World.buffs`.
- Produces: `densityOf(enemyCount: number, slow: boolean): {alpha: number; particles: number}`: dưới 60 quái là `{1, 1}`, từ 150 quái hoặc `slow` là `{0.6, 0.5}`, ở giữa nội suy.

- [ ] **Step 1: Viết test**

```ts
test('mật độ: 59, 105, 150 quái cho alpha 1, 0.8, 0.6')
test('bốn hình dạng của mỗi chiêu Huyền Lôi khác nhau và hình sau nhiều nét hơn')
test('hiệu ứng nằm trong tầm đánh thật của chiêu')
test('đánh vào khoảng không: tia sét đi đúng hướng ngắm')
test('giảm chớp làm yếu mọi mảng sáng lớn')
test('vùng báo đòn và đạn địch có độ sâu cao hơn chiêu người chơi')
```

- [ ] **Step 2:** `npx vitest run tests/art`. Expected: FAIL.
- [ ] **Step 3:** Cài đặt. Sét 3 lớp `#ffb02e` / `#ffd76a` / `#fffbe6`, lớp ngoài mờ. Lôi Trống là vòng sóng nén, Trấn Phù là lá bùa rơi rồi nổ, Dẫn Lôi là tia trời nhỏ. Buff đang bật có vòng sáng quanh người: Tụ Lôi vàng, Trống Trận đỏ cam, Hộ Thân Phù xanh.
- [ ] **Step 4:** `npm test && npm run build`. Expected: đạt, gồm `tests/sim/performance.test.ts` với 300 quái.
- [ ] **Step 5:** Commit `feat: glowing thunder effects`.

### Task 12: Biểu tượng, màn hình trận, trang Võ Công và Cửa Hàng

Bố cục cây: `tree-b` trong `.superpowers/brainstorm/45870-1798163151/content/skill-tree.html`.

**Files:**
- Create: `src/art/icons/{skills,gear,relics,index}.ts`, `src/view/hud/{vitals,buffSlots,skillRow}.ts`, `src/view/treeLayout.ts`, `tests/art/icons.test.ts`, `tests/view/{treeLayout,hud}.test.ts`
- Modify: `src/view/{hud,menu}.ts`, `src/scenes/{Arts,Shop,ShopInfo,Milestones,Select,Menu}.ts`

**Interfaces:**
- Consumes: `artsView`, `shopView`, `Pen`, `TEXT`.
- Produces: `ICONS: Record<string, (pen: Pen) => void>` khóa theo mã chiêu, buff, cường hóa, trang bị, bảo vật (khung 24x24); `bakeIcons(scene)`; `iconKey(id)`; `treeLayout(): Record<SlotId, Box>`; `buffSlotView(slot: BuffSlot|null): {state: 'empty'|'ready'|'active'|'cooling'; ratio: number; seconds: number}`.

- [ ] **Step 1: Viết test**

```ts
test('mỗi ô cây, 25 trang bị và 4 bảo vật có biểu tượng riêng, nét vẽ khác nhau')
test('chín ô cây không chồng nhau, nằm trong 640x360, hai lối đối xứng')
test('ô buff: trống, sẵn sàng, đang bật đếm từ 6, đang hồi đếm đến khi bấm được')
test('phím mũi tên đi được từ ô gốc tới mọi ô và tới nút Vào màn kế')
test('trang Võ Công và Cửa Hàng: không chữ nào tràn khung với tên dài nhất')   // ước lượng 0.58 x cỡ chữ mỗi ký tự
```

- [ ] **Step 2:** `npx vitest run tests/art/icons.test.ts tests/view`. Expected: FAIL.
- [ ] **Step 3:** Trong trận: góc trái máu và lướt; giữa trên màn và thời gian; góc phải vàng và kinh nghiệm; giữa dưới các chiêu kèm cấp và lớp phủ hồi chiêu, hai bên là hai ô buff có hình chuột sáng đúng nút và chữ `Q` / `E`.
- [ ] **Step 4:** Trang Võ Công: cây bên trái, chi tiết ô đang chọn bên phải (tác dụng hiện tại, cấp sau, giá, điều kiện thiếu), nút nâng, hoàn lại, gắn trái/phải. Ô khóa mờ nhưng đọc được. Nối giữa các ô sáng khi đã mở. Trang Cửa Hàng: 4 món có biểu tượng, màu bậc và dòng so sánh; 5 chỗ mặc bên dưới. Hai trang có thẻ chuyển ở cùng một chỗ.
- [ ] **Step 5:** Menu chính: Chính Tông, Sân tập, Cột Mốc, Tùy chọn; hai chế độ kia hiện mờ "Có ở chặng sau".
- [ ] **Step 6:** `npm test && npm run build`, mở trang, đi từ menu vào trận bằng bàn phím: không lỗi console. Expected: đạt.
- [ ] **Step 7:** Commit `feat: icons, battle hud and rest pages`.

### Task 13: Tài liệu, rà cuối và bản chơi thử

**Files:**
- Modify: `README.md`, `CREDITS.md`
- Test: toàn bộ

- [ ] **Step 1:** `README.md`: điều khiển mới (chuột ngắm, trái/phải và Q/E bật buff, `K` ở sân tập), cây, cửa hàng, bảo vật, phạm vi bản chơi thử. `CREDITS.md`: phần "Hình" theo hình mới.
- [ ] **Step 2:** Rà: `find src tests -name '*.ts' | xargs wc -l | awk '$1 > 500 && $2 != "total"'` không ra gì; `grep -rnE "^\s*(//|/\*)" src` không ra gì; `git grep -n "bạc" src` chỉ còn chỗ không nói về tiền.
- [ ] **Step 3:** `npm test && npm run test:balance && npm run build`. Expected: đạt cả ba.
- [ ] **Step 4:** `npx vite build --outDir .superpowers/play-2 --emptyOutDir`, phục vụ ở cổng 4181 dạng tách rời, `curl -sI localhost:4181` trả 200. Mở trang: vào được sân tập và màn 1, console sạch. Cổng 4180 vẫn là bản cũ.
- [ ] **Step 5:** Commit `docs: describe the stage one trial`, rồi đưa địa chỉ cho chủ dự án chơi. Chặng 2 chỉ lên kế hoạch sau khi chủ dự án đồng ý.
