# Chặng 5: Tô Yến và Liệt Hỏa Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chọn Liệt Hỏa thì chơi bằng Tô Yến tám hướng, 12 chiêu lửa có hình riêng và 18 hướng cấp 4 nhìn khác nhau.

**Architecture:** `HeroArt` tách phần "ghép ô nào, thứ tự nào" khỏi phần vẽ, để Trương Cổ và Tô Yến dùng chung `HeroAnimator`. Chiêu Liệt Hỏa đi cùng đường với Huyền Lôi của chặng 3. Hình của phái là một nhóm tải riêng.

**Tech Stack:** TypeScript 7.1.2 strict, Phaser 4.3.0, Vitest 5.1.2.

**Spec:** [Đưa gameplay v2 vào Võ Nhân](../specs/2026-12-28-dua-gameplay-v2-vao-v1-design.md), mục 6.2, 6.5, 6.7.

## Global Constraints

- **V2** là `/Users/phtran/orca/workspaces/vltk-survive-v2/skilltree-waves` ở commit `2141b00`, chỉ đọc. **V1** đọc từ tag `v1-20-man`.
- Không sửa `contracts`, `data`, `rules`, `sim`, `view-models`, `save` trong chặng này. Ngoại lệ duy nhất, ở việc 3: cờ hiển thị `ENTITY_FLAGS.sealed`, chỉ để vẽ, không luật nào đọc.
- Lõi không dùng Phaser, Preact hay DOM. `src/shell` không import `src/battle` hay Phaser. Bộ vẽ không ghi vào snapshot.
- Code mới theo v1: nháy đơn, không chấm phẩy. Không ghi chú trừ ràng buộc mà code không nói được. Tối đa 500 dòng mỗi file.
- Bán kính, góc, thời điểm và số lượng lấy từ sự kiện, snapshot hoặc `SKILL_CATALOG`.
- Mỗi hướng cấp 4 khác nhau qua hình dạng, số lượng hoặc nhịp, không chỉ đổi màu.
- Vùng cảnh báo của địch luôn thấy rõ. Tôn trọng giảm chuyển động, giảm chớp, mức đồ họa.
- Không lật gương Tô Yến: đủ tám hướng vẽ riêng.
- Không dùng hình jxdocs. Không kiểm thử bằng chụp màn hình.
- Commit theo từng việc, kèm `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`.

## Review Focus

1. Chơi Huyền Lôi rồi bắt đầu lượt Liệt Hỏa không tải lại trang: tướng, chiêu, icon đều đổi, không sót hình cũ (việc 2).
2. Vừa chạy lùi vừa bắn: thân trên ngắm, chân chạy đúng hướng, không gãy hông (việc 2).
3. Đao quay lại đúng lúc tướng lướt: đao theo tướng, không giật (việc 3).
4. Nhiều vùng lửa chồng nhau dưới chân trùm: vẫn thấy cảnh báo của trùm (việc 3).
5. Mạng chậm khi vừa chọn Liệt Hỏa: trận đợi với thông báo đang tải, không vẽ nhầm Trương Cổ, không văng lỗi (việc 2).

---

### Task 1: Dọn phần chung cho hai phái

Không đổi hình nào của Huyền Lôi: test hiện có giữ nguyên kỳ vọng, chỉ được đổi đường import.

**Files:**
- Create: `src/battle/effects/{skillClips,skillLooks,calm}.ts`, `src/battle/draw/enemySlots.ts`, `src/battle/effects/huyenLoi/entities.ts`
- Modify: `src/battle/effects/huyenLoi/{shared,index,strikes,fields,buffs}.ts`, `src/battle/effects/{combatEffects,skillEntities,gearEffects,skillMemory,skillVfxCatalog}.ts`, mọi chỗ tự dò `uid`
- Test: `tests/battle/{skillEntities,enemySlots,burnFlames}.test.ts`

**Interfaces:**
- Produces:

```ts
export type SkillClips = (skillId: SkillId, area: GroundArea, context: EffectContext) => Clip[]
export interface FieldLook { draw(layers: BattleLayers, frame: EntityFrame, sighting: FieldSighting): void; expired?(frame: EntityFrame, sighting: FieldSighting): void }
export interface BladeLook { draw(layers: BattleLayers, frame: EntityFrame, slots: readonly number[]): void; ended?(frame: EntityFrame, sightings: readonly BladeSighting[]): void }
export const FIELD_LOOKS: Partial<Record<SkillId, FieldLook>>
export const BLADE_LOOKS: Partial<Record<SkillId, BladeLook>>
export function isCalm(settings: { reducedMotion: boolean; graphicsQuality: GraphicsQuality }): boolean
export function slotOfEnemy(world: Readonly<WorldSnapshot>, uid: number): number
```

`slotOfEnemy` trả `-1` khi quái không còn. `skillEntities.ts` không còn nhắc tên chiêu nào: vùng và đao có hình khi chiêu có mặt trong `FIELD_LOOKS` hoặc `BLADE_LOOKS`. Phần dùng chung của hai phái rời khỏi thư mục `huyenLoi/`. Thời lượng hiệu ứng chỉ còn một nơi giữ, là `skillVfxCatalog.ts`.

Ngọn lửa trên quái đang cháy không nháy đồng loạt khi loạt chiêu lấp đầy 140 hiệu ứng: số lửa giảm ngay khi thiếu chỗ, nhưng chỉ tăng lại khi đã đủ chỗ liên tục 500 ms.

- [ ] **Step 1: Viết test** `slotOfEnemy` cho quái còn, đã chết và chỗ được dùng lại; lửa giảm ngay, không tăng lại trước 500 ms, tổng không quá 140; một chiêu giả thêm vào `FIELD_LOOKS` được vẽ mà không sửa `skillEntities.ts`.
- [ ] **Step 2: Chạy** `npx vitest run tests/battle` → FAIL.
- [ ] **Step 3: Viết code.**
- [ ] **Step 4: Chạy** `npm test && npm run test:perf && npm run build && npm run check:browser` → PASS.
- [ ] **Step 5: Commit** `refactor: share skill looks between sects`.

---

### Task 2: Tô Yến tám hướng

**Files:**
- Lấy từ nhánh `art-hero`: chỉ `public/assets/art/heroes`, `tools/hero-art`
- Create: `tools/hero-art/pack.py`, `public/assets/art/heroes/{toYen,truongCo}/portrait.webp`
- Create: `src/art/figures/{heroArt,truongCo,toYen}.ts`
- Modify: `src/art/figures/hero.ts`, `src/art/{artGroups,manifest,load}.ts`, `src/battle/draw/{heroAnimator,figures}.ts`, `src/battle/phaserBattleRenderer.ts`, `src/shell/{battleRenderer,gameShell}.ts`, `src/art/effects/painter.ts`, `src/battle/phaser/painter.ts`
- Test: `tests/battle/{heroAnimator,toYen}.test.ts`, `tests/art/artGroups.test.ts`

**Interfaces:**
- Produces:

```ts
export type ArtGroup = 'common' | `zone:${ZoneSceneId}` | `sect:${SectId}`
export interface HeroPart { key: string; sheet: string; originX: number; originY: number; scale: number }
export interface HeroArt { readonly sect: SectId; readonly strideSuPerCycle: number; readonly hipAboveFeet: number; parts(pose: Pose): readonly HeroPart[]; tip(pose: Pose, feet: Point): Point }
export function heroArt(sect: SectId): HeroArt
```

`prepareWave(wave, sect)` nhận thêm phái. Hình Trương Cổ chuyển từ `common` sang `sect:huyenLoi`; `artState` cần cả `common` và nhóm của phái đang chơi, nên trận đợi tới khi có hình tướng và không bao giờ vẽ nhầm nhân vật kia. Đổi phái giữa hai lượt thì `artState` quay về `loading` cho tới khi nhóm mới xong.

Thứ tự tải là `common`, phái, cảnh. Phái tải lỗi thì `artState` là `failed` với nút tải lại như `common`; `zoneArtFailed` chỉ nói về cảnh. Ở trang chính, tải phái và cảnh của lượt đã lưu; chưa có lượt thì tải `huyenLoi` và màn 1. Lượt lưu lúc nghỉ giữa màn thì tải cảnh của màn sắp đánh. Bấm vào thẻ phái là vào trận ngay, nên màn chọn phái tải trước, theo thứ tự: phái vừa chơi, cảnh màn 1, rồi phái còn lại nếu đã mở khóa. `prepareAhead` chỉ tải cảnh kế, vẫn chỉ gọi ngoài lúc đánh. Hình nhóm phái giữ trong bộ nhớ như nhóm cảnh.

Khóa ô Tô Yến: `{upper|weapon}/{aim}/{motion}/{i}`, `lower/{aim}/{motion|step}/{i}`; ô có `sheet,x,y,w,h,hip,order,tip?,plant?,steps?`. Vẽ theo `order` tăng dần, khớp ở hông; thân trên khi chạy lấy `steps[step]`. Đăng ký khung cho từng ô và từng bước với tên `{key}` và `{key}@{step}`. `plant` tính từ hông.

Hình trên nhánh `art-hero` có lề trong suốt rất rộng, tốn 357 MB bộ nhớ khi giải nén. `pack.py` cắt sát từng ô, gộp ô trùng nhau, xếp lại vào tờ tối đa 4096 px và lưu WebP không mất chất lượng; tổng sau giải nén không quá 90 MB. Mọi ô ghép lại phải giống bản gốc từng điểm ảnh. Sau khi cắt, mỗi bước trong `steps` có `x,y,w,h,hip` riêng, và `hip` có thể nằm ngoài ô. Chỉ commit bản đã xếp, không commit bản gốc.

Tô Yến vẽ ở tỉ lệ 0,5 su mỗi px, `hipAboveFeet` 55,5. Trương Cổ giữ tỉ lệ 1 và 48.

Nhịp chân: pha chạy tăng theo quãng đường tướng thật sự đi trên mặt đất, giới hạn 0,6–1,6 lần 14 khung/giây; đứng yên thì về khung đứng. `strideSuPerCycle` là một số cho mọi hướng: Tô Yến 211 su, bằng 8 khung × 52,9 px mà bàn chân trụ dịch khi chạy ngang × 0,5; Trương Cổ 137 su, giữ nhịp 14 khung/giây hiện có ở tốc độ gốc 240 su/giây.

- [ ] **Step 1: Viết test ghép** `toYen.test.ts` đọc `frames.json` thật: cả 8 hướng ngắm × 8 hướng bước × 8 khung chạy đều có đủ ba phần; ba phần cùng hông tới 0,5 px; thứ tự tăng theo `order`; mũi vũ khí nằm phía đang ngắm cho 8 hướng; không ô nào lật; tổng kích thước các tờ sau giải nén không quá 90 MB.
- [ ] **Step 2: Viết test nhịp** trong `heroAnimator.test.ts`: tốc độ gấp đôi cho pha tăng gấp đôi trong giới hạn; đi một `strideSuPerCycle` ở tốc độ thường về lại đúng khung đầu; bị chặn ở mép sân thì chân đứng.
- [ ] **Step 3: Viết test nhóm và shell**: lượt Huyền Lôi không cần file `heroes/toYen`; lượt Liệt Hỏa không cần `hero/`; bắt đầu lượt mới với phái khác gọi `prepareWave(1, 'lietHoa')` và khung kế dùng hình mới.
- [ ] **Step 4: Chạy** `npx vitest run tests/battle tests/art tests/unit/shell.test.ts` → FAIL.
- [ ] **Step 5: Viết code.** Màn chọn phái hiện hình đứng của từng tướng từ `portrait.webp`, ghép từ ô đứng hướng 2 của chính bộ hình đó. `check:browser` thêm một lượt Liệt Hỏa.
- [ ] **Step 6: Chạy** `npm test && npm run build && npm run check:browser` → PASS.
- [ ] **Step 7: Commit** `feat: play Liet Hoa as To Yen`.

---

### Task 3: 12 chiêu Liệt Hỏa và 18 hướng cấp 4

**Files:**
- Create: `src/battle/effects/lietHoa/{shots,strikes,fields,buffs,index}.ts`
- Modify: `src/contracts/snapshot.ts`, `src/sim/systems/enemySystem.ts` (chỉ cờ `sealed`), `src/battle/effects/{skillLooks,heroAuras}.ts`, `src/art/{artGroups,manifest}.ts`
- Test: `tests/battle/lietHoaVariants.test.ts`, mở rộng `tests/battle/skillEntities.test.ts`

**Interfaces:**
- Consumes: `sheetClip`, `groundMatrix`, `drawSkillEntities`, `variantOf`, `FIRE_SKILL_SHEETS` của chặng 3.
- Produces: `lietHoaClips: SkillClips`, và mục của các chiêu lửa trong `FIELD_LOOKS`, `BLADE_LOOKS` của việc 1.

Phần dùng chung của việc 1 còn ba chỗ chỉ biết Huyền Lôi, việc này sửa luôn trong `src/battle/effects/{skillLooks,skillClips,skillEntities}.ts`: lóe tay lúc vận chiêu lấy theo từng hình (`fire/cast` R36 cho Liệt Hỏa), không cố định là hình sét; `burstHit`, `novaRing`, `pillar` nhận hình làm tham số; đạn không bị động (`hoaTienLienChau`, tia của `cuuDuongLienHoa`) cũng đăng ký được hình riêng. `loiKiemTran` xóa `memory.orbitHits` mỗi khung, nên đao lửa giữ danh sách trúng đòn riêng.

`FIRE_SKILL_SHEETS` vào nhóm `sect:lietHoa`. Công thức nhìn đầy đủ ở `tools/vfx-art/recipes.json`; kích thước hiển thị trong đó là bắt buộc, số luật theo sự kiện và snapshot. Bảng dưới chốt chỗ phải chọn:

| Chiêu | Gốc | Hướng a | Hướng b | Nguồn vị trí |
|---|---|---|---|---|
| `hoaTienLienChau` | ba tên | tên to, xòe rộng | năm tên khít, dồn nhanh | `projectiles` |
| `phiDaoHoiToan` | một đao đi rồi về | ba đao xòe | một đao lớn, dừng xoay ở cuối tầm | `projectiles` |
| `viemBocTram` | hai vết chém | vết rộng, nổ khi hạ quái | hai vết chéo chữ thập, hẹp lại khi kết liễu | `skillStrikeLanded` |
| `hoaVuManThien` | mưa thiên thạch trong vòng | vòng rộng, để lại nền cháy | vòng nhỏ, thiên thạch dồn một chỗ | `fields` |
| `xichViemXung` | bóng lửa lướt một lượt | lướt rộng, để lại vệt lửa | lướt hai lượt | `skillPhaseStarted`, `fields` |
| `phuongHoangNietBan` | phượng bay lên | phượng lớn, nổ và nền cháy | phượng gọn, bùng khi mục tiêu dưới 30% máu | `skillStrikeLanded` |
| `hoaLienTram` | một nhát quét | nửa vòng tròn, hai nhát ngược chiều | quạt hẹp, dài, tóe khi trúng giáp | `skillPhaseStarted` lấy góc, tầm |
| `chuTuocAn` | ấn nổ | ấn lan sang hai mục tiêu | ấn quay nhanh, nổ sớm | quái có cờ `sealed`; nổ theo `enemyDamaged` |
| `cuuDuongLienHoa` | bốn hoa sen | sáu hoa nhỏ sát người, bắn tia khi hết giờ | ba hoa sát người theo dữ liệu chiêu | `projectiles` bị động, `fields` |
| `duongViemHoTam` | tim lửa có cánh, nổ khi dưới 40% máu | – | – | `buffStarted`/`buffEnded` |
| `phanThanQuyet` | vòng lửa và ba đốm chạy quanh | – | – | như trên |
| `nhienHuyetCong` | lửa máu | – | – | như trên |

Cờ `sealed` là `1 << 9`, bật khi `sealSeconds > 0`, ở chỗ đang đặt cờ `burning`. Quái có cờ `burning` hiện ngọn lửa nhỏ khi người chơi có `hoaLienTram`, dùng chung `burnClips` và cùng giới hạn 140 hiệu ứng.

Nền cháy vẽ theo `fields`, nên không chồng thêm lớp trang trí nào đánh đồng với vùng gây hại. Khi hơn 12 vùng lửa cùng lúc thì độ mờ mỗi vùng nhân 0,6.

- [ ] **Step 1: Viết test hướng** `lietHoaVariants.test.ts` theo đúng cách `huyenLoiVariants.test.ts`: mọi chiêu và hướng có hình; ba dáng của mỗi chiêu khác `silhouette` nhau; số tên và đao vẽ ra bằng số đạn trong snapshot; vòng lửa có bán kính bằng `fields.radius`; `hoaLienTram` phủ đúng góc và tầm của sự kiện.
- [ ] **Step 2: Mở rộng test sống sót**: đao quay lại bám vị trí snapshot khi tướng lướt; cờ `sealed` bật khi ấn được đặt hoặc lan sang và tắt sau khi nổ; quái mang ấn chết thì ấn biến mất và nổ đúng một lần; 32 vùng lửa cộng một cảnh báo trùm thì mọi vùng nằm dưới lớp `telegraphs`; giảm chuyển động vẫn thấy ranh vùng lửa.
- [ ] **Step 3: Chạy** `npx vitest run tests/battle` → FAIL.
- [ ] **Step 4: Viết code.** `temporaryArt()` trả về mảng rỗng; test danh sách hình đổi thành đòi hỏi mảng rỗng.
- [ ] **Step 5: Chạy** `npm test && npm run test:perf && npm run build && npm run check:browser && npm run check:waves && npm run check:fps` → PASS.
- [ ] **Step 6: Commit** `feat: give every Liet Hoa skill and path its own look`.
