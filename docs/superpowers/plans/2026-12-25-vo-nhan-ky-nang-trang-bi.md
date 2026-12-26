# Võ Nhân — Kỹ năng và trang bị theo ván Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hai ván cùng Trương Cổ, cùng nhánh võ công vẫn có cách đánh và cách ghép đồ khác nhau; bắt đầu lại không mang sức mạnh cũ.

**Architecture:** `Run` giữ lựa chọn của nhân vật trong ván. `loadoutOf` tính lại sức mạnh từ kỹ năng, bí kíp và đồ đang mặc; `World` giữ dấu, bộ đếm và hiệu ứng trong trận. `Progress` chỉ nhận sự kiện khám phá và không bao giờ cấp đồ cho `Run`.

**Tech Stack:** Node.js >=22.14.0, TypeScript strict, Phaser 4, Vite 8, Vitest 5, lưu cục bộ qua `Session` hiện có.

**Spec:** [Thiết kế đợt hai, mục 5.1, 7 và 11](../specs/2026-12-25-vo-nhan-dot-hai-design.md) · [Bản duyệt hình](2026-12-25-vo-nhan-truc-lam-html.md) · [Lộ trình](../../lo-trinh-vo-nhan.md)

## Global Constraints

- Đây là kế hoạch, chưa triển khai. Chỉ tích hợp sau khi người dùng duyệt hình và đồng ý làm game. Không thay kế hoạch HTML bằng công việc Phaser.
- Thử Trương Cổ, Chính Tông, ải 1–5 và sân tập trước. Không tự mở 20 ải hay làm bản đồ, kỳ ngộ, chính tà trong đợt này.
- Giữ cây hai lối, 9 ô, 4 đòn đánh, 3 buff, 2 cường hóa, mốc 1/4/7/10, 2 phím buff. Kinh nghiệm học võ, vàng mua đồ. Không đổi hướng ngắm hay cộng hưởng vì chọn biến thể.
- Năm vị trí, bốn món bày bán, đổi hàng và khóa món như hiện tại. Kiểm tra đồ đang mặc, không lấy lịch sử sưu tập để tính thưởng.
- Chỉ `src/scenes` và `src/view` xử lý giao diện trong kế hoạch này. Luật thuần TypeScript, số liệu trong `src/data`, không thêm gói. Tiếng Việt có dấu, không chú thích mã, tối đa 500 dòng/tệp, không kiểm thử bằng ảnh chụp.
- Mốc chọn cấp 4, lịch mời bí kíp, bộ mẫu, tỉ lệ và giá trị thưởng dưới đây là phương án thử, không phải số liệu đã duyệt. Chốt chúng khi duyệt mẫu, trước khi cân bằng. Sau mỗi việc, chỉ commit tệp liên quan khi kiểm thử đạt.

## Review Focus

1. Chơi lại từ kết quả sau khi nhặt bảo vật không được mang theo nó, dù lịch sử vẫn có (việc 1).
2. Hoàn cấp 4 rồi học lối khác không còn lựa chọn cũ hoặc hiệu ứng ẩn của nó (việc 2).
3. Đổi trang hoặc đổi hàng không làm mới bí kíp; không kích hoạt lặp vô hạn từ đòn phụ (việc 3).
4. Thay một món có thể mất cả mốc bộ và dòng ẩn ở vị trí tiếp theo, kể cả vòng trang sức → vũ khí (việc 4).
5. Sưu tầm 5/5 qua nhiều ván không tương đương từng mặc trọn bộ; bản lưu cũ và sân tập không tự trao thành tích (việc 5).

---

## Thứ tự và ranh giới

Việc 1 thiết lập luật ván mới. Việc 2–3 phụ trách võ học; việc 4 phụ trách trang bị; việc 5 ghi nhận lịch sử từ việc 1 và 4. Việc 6 kiểm tra kết hợp. Khi viết kiểm thử, dùng `test`, `expect` từ Vitest và `inShop`, `offer`, `clearedWorld` từ `tests/sim/runs.ts` khi cần trạng thái lượt chơi.

### Task 1: Không mang bảo vật qua ván mới

**Files:** Sửa `src/sim/{run,world,runEvents}.ts`, `src/data/relics.ts`, `src/scenes/{freshRun,Select,Result}.ts`, `src/view/{selectView,battleMessage}.ts`. Kiểm thử `tests/sim/{run,runEvents,allies}.test.ts`, `tests/view/{relicRetry,relicView,selectView}.test.ts`.

**Interfaces:** `startRun(characterId:string, mode:ModeId, seed:number): Run`, `freshRun(characterId:string, mode:ModeId): Run`, `bossRelic(world:World): RelicDef | null`. `Run.relics` chỉ là vật đã nhận trong ván; `Progress.relics` chỉ là lịch sử.

- [ ] **1. Đổi kỳ vọng cũ về mang Hổ Phù vào trận.** Trong `relicRetry.test.ts` dùng mô phỏng bấm Chơi lại hiện có, kiểm tra tham số `freshRun` chỉ có nhân vật và chế độ. Bổ sung ca sau trong `run.test.ts`:

```ts
test('nhận ở ải 5 nhưng không mang theo khi chơi lại', () => {
  const run = {...startRun('truongCo','chinhTong',7), wave:5}
  const end = finishWave(run,clearedWorld(run,30))
  expect(end.relics).toEqual(['hoPhuHacLam'])
  expect(startRun('truongCo','chinhTong',8)).not.toHaveProperty('carriedRelic')
  expect(startRun('truongCo','chinhTong',8)).toMatchObject({wave:1,gold:0,exp:0,worn:{},learned:{},relics:[]})
})
```

- [ ] **2. Chạy** `npm test -- tests/sim/run.test.ts tests/sim/runEvents.test.ts tests/sim/allies.test.ts tests/view/relic` → đỏ vì `carriedRelic` và đường chơi lại cũ.
- [ ] **3. Loại bỏ** `carriedRelic`, `relicChoices`, nút mang đồ, nhánh `RELIC_GOLD` và thông báo đổi bảo vật thành vàng. Giữ `relicFound` khi hạ trùm kể cả ở cuối bản thử. Không đọc `Progress.relics` để quyết định phần thưởng chiến đấu.
- [ ] **4. Kiểm tra đồng minh** bằng cách đặt `relics:['hoPhuHacLam']` trên `Run` mô phỏng sau ải 5 thay vì truyền món vào `startRun`. Chạy lại bước 2 và `npm test -- tests/view/selectView.test.ts` → xanh; màn tiếp theo trong cùng ván vẫn dùng được Hổ Phù.
- [ ] **5. Commit** `fix: keep boss relic powers within their run`.

### Task 2: Tự chọn biến thể, giữ hai nhánh

**Files:** Tạo `src/data/variants.ts`, `src/sim/variants.ts`. Sửa `src/sim/{arts,run,loadout,casting,combat,echoes}.ts`, `src/sim/behaviors/{chain,strike,nova}.ts`, `src/rules/build.ts`, `src/scenes/Arts.ts`, `src/view/artsView.ts`. Kiểm thử `tests/sim/{arts,variants,perks}.test.ts`.

**Interfaces:** `VariantId` là hợp các ID trong bảng 5.1, `Variants = Partial<Record<SlotId,VariantId>>`. Thêm `variants` vào `Run` và `LearnSnapshot`, `variant?: VariantId` vào `OwnedSkill`. `learn(run:Run, slot:SlotId, variant?:VariantId): Run | null` lưu cấp và lựa chọn trong cùng một giao dịch.

- [ ] **1. Viết kiểm thử lựa chọn và hoàn lại.** Chỉnh các lần học qua mốc trong bộ kiểm thử và bộ cân bằng để luôn truyền một lựa chọn hợp lệ.

```ts
test('chọn một trong ba hướng và hoàn lại cả lựa chọn', () => {
  const before = inShop({learned:{root:3},exp:1000})
  expect(learn(before,'root','buaBay')).toBeNull()
  const after = learn(before,'root','loiAn')!
  expect(loadoutOf(after).skills[0]).toMatchObject({skillId:'lienLoi',level:4,variant:'loiAn'})
  expect(undoLearn(after)).toEqual(before)
  expect(learn(undoLearn(after)!,'root','hoiLoi')!.variants.root).toBe('hoiLoi')
})
```

- [ ] **2. Chạy** `npm test -- tests/sim/arts.test.ts tests/sim/variants.test.ts` → đỏ vì thiếu biến thể.
- [ ] **3. Thêm bảng và lựa chọn** cho bốn ô `root`, `skillA`, `skillB`, `ultimate` theo mục 5.1. Cấp 4 mở ba mô tả có lợi và đánh đổi. Hủy không trừ điểm, từ chối ID sai chiêu. Ở cấp khác không cho chọn lại. Giữ nguyên ID chiêu, mốc 7/10, nội công, buff và hai nhánh không loại trừ nhau.
- [ ] **4. Làm Liên Lôi trước.** Liên Hoàn không lặp; Hồi Lôi cho quay lại mục tiêu sống, giới hạn bằng số lượt đánh, không dùng kích thước `Set` để đếm. Lôi Ấn giữ dấu theo địch trong trận, Trấn Phù hoặc Lôi Trống tiêu dấu một lần. So sánh cùng đám quái và một trùm đơn ở sân tập.
- [ ] **5. Mở rộng ba chiêu còn lại** theo 9 ô trong bảng 5.1. Tách hành vi riêng của Huyền Lôi khỏi hành vi chung. Kiểm tra hướng hút không bị đẩy ngược ở cấp 7, bẫy hết hạn, sét truy đuổi khi mục tiêu chết và Dư Âm/Dẫn Lôi không nhân đôi kích nổ.
- [ ] **6. Chạy** `npm test -- tests/sim/arts.test.ts tests/sim/variants.test.ts tests/sim/perks.test.ts tests/sim/behaviors.test.ts` → xanh. Thử đủ 12 lựa chọn ở sân tập; `nextWave` giữ lựa chọn, `startRun` không giữ.
- [ ] **7. Commit** `feat: choose Huyen Loi variants for the current run`.

### Task 3: Bí kíp ngẫu nhiên, người chơi chọn một

**Files:** Tạo `src/data/manuals.ts`, `src/rules/manuals.ts`, `src/sim/manuals.ts`, `src/scenes/Manuals.ts`. Sửa `src/main.ts`, `src/sim/{run,loadout,world,casting,combat}.ts`, `src/rules/build.ts`, `src/scenes/{restFooter,ShopInfo}.ts`. Kiểm thử `tests/sim/manuals.test.ts`.

**Interfaces:** `ManualId` từ danh mục; `Run.manuals: ManualId[]`, `Run.manualOffer: ManualId[]`. `drawManuals(run:Run): ManualId[]`, `chooseManual(run:Run,id:ManualId): Run | null`. Chuyển tác dụng vào `Build`, không thêm một chiêu giả vào cây.

- [ ] **1. Viết kiểm thử** với `inShop` sau ải 2 và ít nhất ba bí kíp dùng được:

```ts
test('không quay lại lựa chọn bằng đổi hàng hoặc nhận hai lần', () => {
  const rest = inShop({wave:2,gold:1000})
  const ids = drawManuals(rest)
  expect(new Set(ids).size).toBe(3)
  const offered = {...rest,manualOffer:ids}
  expect(reroll(offered)!.manualOffer).toEqual(ids)
  const next = chooseManual(offered,ids[0])!
  expect(next.manuals).toEqual([ids[0]])
  expect(chooseManual(next,ids[1])).toBeNull()
})
```

- [ ] **2. Chạy** `npm test -- tests/sim/manuals.test.ts` → đỏ vì chưa có lượt mời.
- [ ] **3. Thử mời sau ải 2 và 4**, chỉ khi còn ải tiếp. Dùng nguồn ngẫu nhiên riêng từ `seed` và `wave`, không tiêu lượt ngẫu nhiên của tiệm hay chiến đấu. Lọc bí kíp đã nhận và không dùng được. Nếu còn dưới ba thì hiện số thực có, không còn thì bỏ qua. Lưu một lần khi kết thúc ải, không bốc lại khi quay về trang.
- [ ] **4. Cho chọn bằng phím hoặc chuột trước khi vào trận tiếp**, giải thích tác dụng và điều kiện, hiện lựa chọn đã nhận ở Thông tin. Thử nhóm gọi sét theo nhịp, phân tia chí mạng và điện khi lướt trước; chỉ mời truyền dấu, sóng ngược và phối hai chiêu khi có điều kiện. Đòn phụ không tự kích hoạt chuỗi bí kíp hoặc thưởng bộ; bộ đếm theo trận không ghi vào bản lưu.
- [ ] **5. Kiểm tra** `npm test -- tests/sim/manuals.test.ts tests/sim/run.test.ts tests/view/restLeave.test.ts` → xanh. Thêm ca chỉ còn một lựa chọn và ca đòn gọi thêm không tự gọi tiếp; kiểm tra không có trang mời khi thua, hết bản thử hay vào sân tập.
- [ ] **6. Commit** `feat: offer seeded martial manuals between waves`.

### Task 4: Bộ đồ, ngũ hành và xem trước các hiệu ứng đổi theo

**Files:** Tạo `src/data/gearSets.ts`, `src/rules/gearSets.ts`, `src/sim/gearEffects.ts`. Sửa `src/data/{types,gear}.ts`, `src/rules/{gear,build,shop}.ts`, `src/sim/{loadout,world,combat}.ts`, `src/view/{shopView,shopInfoView}.ts`, `src/scenes/{Shop,ShopInfo}.ts`. Kiểm thử `tests/rules/gearSets.test.ts`, `tests/view/shopView.test.ts`, `tests/sim/gearEffects.test.ts`.

**Interfaces:** `GearDef` thêm `setId?:string`, `element?:Element`, `hidden?:Partial<Stats>` từ bảng mẫu; giữ `Worn` là vị trí → ID ở lần thử đầu. `GearSet = { id:string; pieceIds:string[] }` có đúng một món mỗi vị trí. `activeLinks(elements:Partial<Record<GearSlot,Element>>): GearSlot[]` trả về vị trí nhận. `evaluateGear(worn:Worn): GearBonuses` trả `{counts:Record<string,number>; links:GearSlot[]; stats:Partial<Stats>; effects:string[]}` chỉ tính phần thưởng thêm, dùng chung cho xem trước và chiến đấu.

- [ ] **1. Kiểm thử vòng khép kín và thay món.**

```ts
test('đổi trang sức ảnh hưởng cả liên kết sang vũ khí', () => {
  const loop = {weapon:'kim',robe:'thuy',hat:'moc',boots:'hoa',charm:'tho'} as const
  expect(new Set(activeLinks(loop))).toEqual(new Set(GEAR_SLOTS))
  expect(new Set(activeLinks({...loop,charm:'hoa'}))).toEqual(new Set(['robe','hat','boots']))
  expect(activeLinks({weapon:'kim',hat:'thuy'})).toEqual([])
})
```

- [ ] **2. Chạy** `npm test -- tests/rules/gearSets.test.ts` → đỏ vì thiếu luật liên kết.
- [ ] **3. Lập hai bộ mẫu đủ năm vị trí** trong 25 món hiện có để thử cả 5/5 và 3+2. Đề xuất Thiên Lôi và Huyền Vũ. Không suy bộ từ phẩm chất hay thứ tự bán. Dùng `generates` và `overcomes` trong `src/rules/elements.ts` trên đúng năm cạnh có hướng, không đếm mọi cặp. Món bị khắc vẫn giữ chỉ số gốc và đóng góp vào bộ.
- [ ] **4. Tính lại toàn bộ sau mỗi lần đổi.** Cộng thưởng các mốc đã đạt đúng một lần, tách chỉ số khỏi khả năng phát sinh trong trận. Gỡ mốc khi mất món. So sánh trước/sau bằng đúng `evaluateGear` dùng trong `loadoutOf`, không cộng lại chỉ số cơ bản. Cho xem +/− mốc, dòng ẩn và lý do khóa trước khi trả vàng.
- [ ] **5. Kiểm tra** `npm test -- tests/rules/gearSets.test.ts tests/rules/build.test.ts tests/view/shopView.test.ts tests/sim/gearEffects.test.ts` → xanh. Bổ sung ca 5/5 → 3+2, đổi lại, mất hiệu ứng khi tháo, mua thất bại không đổi gì; so kết quả xem trước với trận tiếp theo. Đo số ván thật sự ghép được 2/3/5 món trước khi mở rộng kho đồ, phẩm chất hoặc dòng ngẫu nhiên.
- [ ] **6. Commit** `feat: evaluate worn sets and directed elemental bonuses`.

### Task 5: Bộ sưu tập chỉ ghi nhận, không cấp sức mạnh

**Files:** Tạo `src/view/collectionView.ts`, `src/scenes/Collection.ts`. Sửa `src/main.ts`, `src/scenes/{Menu,Shop,Milestones}.ts`, `src/rules/milestones.ts`, `src/save/{migrate,store}.ts`, `src/sim/runEvents.ts`. Kiểm thử `tests/view/collectionView.test.ts`, `tests/save/{migrate,store,session}.test.ts`, `tests/sim/runEvents.test.ts`.

**Interfaces:** `Progress` phiên bản 3 thêm `foundGear:string[]`, `firstFullSet:Partial<Record<string,CharacterId>>`; giữ `relics` cũ. `gearEvents(before:Run,after:Run|null): RunEvent[]` chỉ phát `gearFound` và `setCompleted` cho giao dịch thật. `collectionRows(progress:Progress): CollectionRow[]` trả `{id:string; name:string; found:string[]; missing:string[]; count:number; firstCharacter?:CharacterId}` cho từng bộ.

- [ ] **1. Viết kiểm thử phân biệt lịch sử và trang bị.** Dùng `set` là một bộ thử với `id` và `pieceIds` gồm 5 ID khác nhau.

```ts
test('sưu tầm đủ không tự cấp thành tích mặc đủ', () => {
  const progress = {...createProgress(),foundGear:[...set.pieceIds]}
  const row = collectionRows(progress).find(r=>r.id===set.id)!
  expect(row.count).toBe(5)
  expect(row.firstCharacter).toBeUndefined()
  expect(startRun('truongCo','chinhTong',1).worn).toEqual({})
})
```

- [ ] **2. Chạy** `npm test -- tests/view/collectionView.test.ts tests/save` → đỏ vì thiếu hàng sưu tập.
- [ ] **3. Ghi ngay sau khi mua thành công** qua `sessionOf(this).record`, không đợi vào trận sau. Không phát sự kiện khi chỉ xem, khóa, đổi hàng, mua lỗi hoặc tập. Chống trùng theo ID món, không ghi đè nhân vật đầu tiên. Xác định mặc đủ từ `after.worn`, không suy từ `foundGear`.
- [ ] **4. Chuyển lưu v1 → v2 → v3** ở khóa `docBoGiangHo`, giữ toàn bộ tiến trình cũ hợp lệ, lọc ID không còn tồn tại và trùng; khởi tạo hai trường mới rỗng. Trang Bộ sưu tập có hai thẻ Bộ trang bị và Bảo vật, dùng lại `relicSlots` từ `src/view/milestonesView.ts`. Phím và chuột đều dùng được; không có nút trang bị.
- [ ] **5. Kiểm tra** `npm test -- tests/view/collectionView.test.ts tests/save tests/sim/runEvents.test.ts tests/rules/milestones.test.ts` → xanh. Bao gồm bán lại rồi thua, bỏ cuộc ngay sau khi mua, trùng món, mặc đủ hai lần bằng hai nhân vật, tải lại bản cũ có Hổ Phù nhưng vào ải 1 tay trắng.
- [ ] **6. Commit** `feat: record outfit discoveries separately from full-set feats`.

### Task 6: Thử hai ván đối chứng và bàn giao

**Files:** Sửa `tests/sim/run.test.ts`, `README.md` khi đã triển khai. Dùng lại bộ cân bằng trong `tests/balance/`.

**Interfaces:** Dùng `startRun`, `finishWave`, `nextWave`, `loadoutOf` và `createProgress` ở các việc trên. Không truyền lịch sử vào `startRun`.

- [ ] **1. Kiểm tra chéo trong `run.test.ts`:** `expect(startRun('truongCo','chinhTong',9)).toMatchObject({variants:{},manuals:[],manualOffer:[],relics:[],worn:{},learned:{},gold:0,exp:0})`. Đối chiếu với `nextWave` phải giữ đồ, bí kíp, biến thể và bảo vật đang có.
- [ ] **2. Chạy** `npm test && npm run build && npm run test:balance`. Yêu cầu kiểm thử và build đạt; so sánh cả hai nhánh, không để bot bỏ qua lựa chọn mới. Ghi lại số liệu, không điều chỉnh ngưỡng kiểm thử chỉ để đạt.
- [ ] **3. Đưa hai lối cho người chơi thử:** Liên Hoàn + gom đàn và Lôi Ấn + áp sát kích dấu, cùng nhánh Trống. Kiểm tra có lựa chọn thực sự trước ải 5; dùng sân tập cho chiêu chưa đủ kinh nghiệm. Nếu không thể hoàn thành bộ trong bản ngắn, ghi rõ thay vì mang đồ sang ván sau.
- [ ] **4. Cập nhật hướng dẫn** luật mới, giới hạn bản thử và lịch sử sưu tập. Commit `docs: explain run-only progression and collection milestones`. Dừng trước khi nhân rộng 10 phái hoặc triển khai bản 3.
