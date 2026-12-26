# Võ Nhân — HTML duyệt chuyển động Trúc Lâm Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cho người chơi mở `vo-nhan-02.html` ngoại tuyến, thử các hình chuyển động được đề xuất ở cỡ chơi thật và phóng lớn trước khi quyết định thay hình game.

**Architecture:** Một công cụ duyệt riêng dùng Canvas 2D, không chạy Phaser hay đọc bản lưu. Các hàm thuần tính tư thế, lớp hình và sự kiện mẫu từ thời gian mô phỏng; hai khung xem dùng chung một kết quả. Vite đóng gói một tệp JavaScript dạng IIFE với ảnh nhúng; HTML và tệp này nằm cạnh nhau để mở bằng `file://`.

**Tech Stack:** Node.js >=22.14.0, TypeScript strict, Vite 8, Vitest 5, Canvas 2D, PNG/WebP cục bộ; dùng các gói đã có.

**Spec:** [Thiết kế đã duyệt](../specs/2026-12-25-vo-nhan-truc-lam-chan-thuc-design.md)

**Liên quan:** [Kế hoạch kỹ năng và trang bị](2026-12-25-vo-nhan-ky-nang-trang-bi.md) · [Lộ trình](../../lo-trinh-vo-nhan.md). Bản HTML chỉ minh họa các lựa chọn và hiệu ứng, không cài luật chiến đấu hay lưu tiến trình.

## Global Constraints

- Chỉ làm bản duyệt 02. Không sửa `src/`, `public/`, trang vào game, cấu hình gốc, luật chơi, README hay CREDITS. Tích hợp Phaser, kiểm thử game và đo hiệu năng trong game thuộc kế hoạch khác sau khi người dùng duyệt hình.
- Sân 960 × 540, camera 640 × 360; màn 1–4 và sân tập ban ngày, màn 5 mưa đêm. Mục tiêu tham khảo 60 khung/giây với 300 quái, không dùng tốc độ bản duyệt để kết luận tốc độ game.
- Trương Cổ: tám hướng cách nhau 45°, chân độc lập. Đứng/chạy/lướt/thi triển/vừa chạy vừa thi triển: 4/8/1/3/8 khung. Chỉ dùng khung thực dự kiến tích hợp, không xoay ảnh tĩnh.
- Mốc chiêu 1/4/7/10, ba buff, hai cường hóa, chín ô 22 px và bản lớn, 25 món, Hổ Phù. Giao diện tiếng Việt.
- Chỉ dùng hình tự tạo hoặc có quyền dùng. Không ghi hình hay lấy tài nguyên từ website/client khác. Không ảnh chụp kiểm thử. Mỗi tệp mã tối đa 500 dòng, không thêm chú thích.
- Giữ cảnh chân thực và Trương Cổ tám hướng. Riêng kỹ năng ưu tiên cảm giác Côn Lôn bản Võ Lâm 1 PC. Đọc bảng **Ký ức Côn Lôn** trong thiết kế. Bản 01 là mẫu so sánh, không phải chín biểu tượng cuối.
- Mọi đường dẫn dưới đây tính từ gốc repo. Mỗi bước commit chỉ thêm đường dẫn thuộc việc đó; thêm trailer `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`.

## Review Focus

1. Con trỏ đứng ở tâm hoặc rung quanh ranh 22,5° không làm nhân vật giật hướng (việc 1).
2. Đi chéo sát mép sân rồi bị chặn hẳn: chân theo phần di chuyển thật, không trượt tại chỗ (việc 1).
3. Giữa bước lùi đổi sang thi triển và đổi hướng ngắm: tay vẫn đánh tới, chân không về khung đầu (việc 2).
4. Đang mưa chuyển về sân tập hoặc tạm dừng: không còn mưa sai cảnh, không nhảy thời gian khi phát lại (việc 3).
5. Thiên Kiếp cấp 10 trong mưa, bật giảm tải và giảm chớp: còn đủ điểm trúng, tên địch và báo đòn (việc 4).

---

## Phân bố tệp

`review/truc-lam/` chứa `motion.ts` (hướng và nhịp), `hero.ts` (ghép thân/chân), `stage.ts` (nền, đồng hồ, đám đông), `effects.ts` (chiêu), `catalog.ts` (biểu tượng), `main.ts` (tương tác), `build.mjs` (đóng gói), `assets/` (hình), `static/` (HTML, CSS). Các bài kiểm tra tương ứng nằm ở `tests/review/`. Chạy từ gốc repo. Trong các ví dụ kiểm thử, nhập `it, expect` từ `vitest` và các tên từ mô-đun tương ứng; không cần DOM cho kiểm thử logic.

### Task 1: Hướng ngắm, bước chân và nhịp

**Files:** Create `review/truc-lam/motion.ts`. Test `tests/review/motion.test.ts`.

**Interfaces:** Consumes `Point`, `ARENA` từ `src/sim/arena.ts`, `Motion`, `MOTION_FRAMES` từ `src/art/figures/types.ts`. Produces `Dir = 0|1|2|3|4|5|6|7` (phải = 0, thuận chiều kim đồng hồ), `face(aim: Point, previous: Dir): Dir`, `advance(p: Point, delta: Point): Point`, `stride(before: Point, after: Point, aim: Dir): Dir | null`, `frame(motion: Motion, seconds: number): number`.

- [ ] **1. Viết kiểm thử trước.** `ray(degrees: number): Point` trong bài kiểm thử trả về cos và sin góc đổi sang radian.

```ts
it('giữ hướng trong vùng đệm nhưng quay được qua mốc 0', () => {
  expect(face({x:0,y:0}, 6)).toBe(6)
  expect([21,24,26,-26].map(a => face(ray(a),0))).toEqual([0,0,1,7])
})
it('chân chỉ theo dịch chuyển còn lại ở biên', () => {
  const p = {x:950,y:120}
  expect(stride(p,advance(p,{x:4,y:4}),0)).toBe(2)
  expect(stride(p,advance(p,{x:4,y:0}),0)).toBeNull()
  expect(stride(p,{x:940,y:120},0)).toBe(4)
})
it('giữ nhịp chạy, kẹp tư thế thi triển cuối', () => {
  expect([frame('run',.4),frame('runCast',.4),frame('cast',.4)]).toEqual([5,5,2])
})
```

- [ ] **2. Chạy đỏ:** `npm test -- tests/review/motion.test.ts` → thiếu `motion.ts`.
- [ ] **3. Cài các hàm trong `motion.ts`.** Vùng đệm 3° ngoài nửa cung, tính khoảng cách góc ngắn nhất; không áp vùng đệm cho chân. Giới hạn tâm cách biên 10 px. Bước tương đối = (hướng đi thực − hướng nhìn + 8) modulo 8. Đứng 5 fps, chạy và chạy đánh 14 fps, thi triển 15 fps không lặp, lướt một khung. Chỉ `cast` dùng thời gian từ khi bắt đầu đánh.
- [ ] **4. Chạy xanh:** cùng lệnh bước 2 → cả ba bài đạt.
- [ ] **5. Commit:** `git add -- review/truc-lam/motion.ts tests/review/motion.test.ts && git commit -m "feat(review): separate aim and actual travel" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"`.

### Task 2: Khung chuyển động thật của Trương Cổ

**Files:** Create `review/truc-lam/hero.ts`, `review/truc-lam/assets/hero/{upper,lower,staff}.png`, `review/truc-lam/assets/hero/frames.json`, `review/truc-lam/assets/sources.json`. Test `tests/review/hero.test.ts`.

**Interfaces:** Consumes `Dir`, `frame` ở việc 1, `Motion` từ `src/art/figures/types.ts`, `Point` từ `src/sim/arena.ts`. Produces `Pose = {aim:Dir; step:Dir|null; motion:Motion; seconds:number; tier:0|1|2|3}`, `layers(p:Pose): string[]`, `drawHero(ctx:CanvasRenderingContext2D, images:Record<string,HTMLImageElement>, p:Pose, at:Point): Point` trả về điểm phát chiêu. `frames.json` ánh xạ khóa sang `{sheet:string,x:number,y:number,w:number,h:number,hip:Point,tip?:Point}` theo pixel nguồn. Khóa ảnh dùng chung giữa các việc là đường dẫn từ `assets/`, gồm đuôi tệp.

- [ ] **1. Viết kiểm thử.** Nhập `frames` từ JSON dạng `Record<string,unknown>`. Dùng danh sách `dirs: Dir[] = [0,1,2,3,4,5,6,7]`.

```ts
it('mọi hướng đều có khung và đổi thân không đặt lại chân', () => {
  for (const aim of dirs) for (const step of dirs) for (const tier of [0,1,2,3] as const) {
    for (let i=0;i<8;i++) {
      const p = {aim,step,tier,seconds:(i+.5)/14}
      const run = layers({...p,motion:'run'})
      const cast = layers({...p,motion:'runCast'})
      expect(run).toContain(`lower/${aim}/${step}/${i}`)
      expect(cast).toContain(`lower/${aim}/${step}/${i}`)
      expect(cast).toContain(`upper/${aim}/runCast/${i}`)
      expect([...run,...cast].every(key => Object.hasOwn(frames,key))).toBe(true)
    }
  }
})
it('đổi hướng giữa bước lùi vẫn giữ pha', () => {
  expect(layers({aim:2,step:2,tier:3,seconds:.4,motion:'runCast'})).toContain('lower/2/2/5')
})
```

- [ ] **2. Chạy đỏ:** `npm test -- tests/review/hero.test.ts` → thiếu bảng khung.
- [ ] **3. Dựng hình gốc và ghi nguồn.** Đối chiếu `truc-lam.png` bản 01. Tạo các góc nhìn đồng nhất áo ngà, búi tóc, đai đất son; tách nền, khớp hông và điểm tay. Làm thử đi lùi ngắm phải trước khi nhân rộng. Xuất thân trên theo hướng/động tác/khung, chân theo hướng/bước tương đối/khung, trượng theo hướng/pha tay/phẩm chất. Dựng bước chéo bằng nội suy tư thế khớp trước khi xuất khung, không trộn hai bóng chân. Nếu không tạo được bộ khung nhất quán, báo thiếu ở bước này, không thay bằng hình đứng trượt trên nền.
- [ ] **4. Ghép trong `hero.ts`.** Khi không chạy dùng `lower/{aim}/{motion}/{i}`, khi chạy dùng khóa trong bài kiểm thử. Ghép trượng theo `staff/{aim}/{motion}/{i}/{tier}` đúng tay theo thứ tự khuất trước/sau. Đặt chân tại tâm + 9 px, chiều cao đứng 48 px; điểm phát lấy từ `tip`. Bổ sung bài `it('đủ tư thế tĩnh', ...)` duyệt 8 hướng × 4 phẩm chất × `idle,cast,dash` với 4/3/1 khung và `step:null`, dùng `expect(keys.every(k=>Object.hasOwn(frames,k))).toBe(true)`.
- [ ] **5. Chạy xanh:** cùng lệnh bước 2 → đủ khóa cho mọi tổ hợp, không có tư thế tạm.
- [ ] **6. Commit:** `git add -- review/truc-lam/hero.ts review/truc-lam/assets/hero review/truc-lam/assets/sources.json tests/review/hero.test.ts && git commit -m "feat(review): compose eight-way Truong Co frames" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"`.

### Task 3: Trúc Lâm và đám đông

**Files:** Create `review/truc-lam/stage.ts`, `review/truc-lam/assets/stage/{day,night}.webp`, `review/truc-lam/assets/stage/{foes,accents}.png`. Modify `review/truc-lam/assets/sources.json`. Test `tests/review/stage.test.ts`.

**Interfaces:** Consumes `Point` từ `src/sim/arena.ts`, `SCARF_COLORS` từ `src/art/palette.ts`. Produces `Stage = 1|2|3|4|5|'practice'`, `weather(stage:Stage): 'day'|'rain'`, `tick(seconds:number,delta:number,paused:boolean):number`, `crowd(count:number): Point[]`, `drawStage(ctx:CanvasRenderingContext2D,images:Record<string,HTMLImageElement>,stage:Stage,time:number,targets:Point[],lean:boolean):void` trong tọa độ sân.

- [ ] **1. Viết kiểm thử.**

```ts
it('không giữ mưa hoặc tích lũy thời gian khi dừng', () => {
  expect(([4,5,'practice',5,1] as const).map(weather)).toEqual(['day','rain','day','rain','day'])
  expect(tick(tick(2,90,true),.02,false)).toBeCloseTo(2.02)
})
it('không sinh quái ra ngoài sân', () => {
  const points = crowd(300)
  expect(points).toHaveLength(300)
  expect(points.every(p=>p.x>=0 && p.x<960 && p.y>=0 && p.y<540)).toBe(true)
})
```

- [ ] **2. Chạy đỏ:** `npm test -- tests/review/stage.test.ts` → thiếu `stage.ts`.
- [ ] **3. Tạo hai nền trống cùng địa hình 1920 × 1080, bảng quái trong suốt và mặt nạ màu.** Bốn hàng thổ phỉ, sói, cung thủ, trùm; sáu khung chạy mỗi hàng, 10 fps. Tái dùng thổ phỉ thu 80% cho đồng minh, khăn vàng nhạt và vòng xanh. Ghi nguồn và phần thay đổi so với mẫu 01.
- [ ] **4. Cài `stage.ts`.** Tạo vị trí lặp lại được trong vùng nhìn ban đầu, sắp theo chân, tô sẵn năm màu ngũ hành chỉ trên mặt nạ. Vẽ nền, mưa theo thời gian, bóng, quái và hai đồng minh. Mưa chỉ ở màn 5, thưa khi giảm tải. `tick` không cộng dồn thời gian ẩn tab, giới hạn mỗi bước 0,05 giây.
- [ ] **5. Chạy xanh:** cùng lệnh bước 2 → hai bài đạt.
- [ ] **6. Commit:** `git add -- review/truc-lam/stage.ts review/truc-lam/assets/stage review/truc-lam/assets/sources.json tests/review/stage.test.ts && git commit -m "feat(review): stage daylight and rainy crowd scenes" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"`.

### Task 4A: Duyệt chất Võ Lâm 1 trước khi nhân rộng

**Files:** Create `review/truc-lam/pilot.html`, `review/truc-lam/assets/pilot/{baseline,nostalgia,casts}.png`. Modify `review/truc-lam/assets/sources.json`. Test trực tiếp bằng bản HTML độc lập, không cần máy chủ.

**Interfaces:** Consumes hai nền ở việc 3, mẫu `vo-cong.png` và `chieu-thuc.png` ở bản 01. Produces hai biểu tượng mới theo thứ tự `lienLoi`, `thienKiep`, hai hàng chuyển động nguyên gốc trên nền trong suốt và quyết định duyệt của người chơi. Mẫu minh họa dùng điểm đích cố định; bản 02 phải nối theo từng mục tiêu.

- [ ] **1. Đối chiếu tham khảo.** Mở [JXDocs](https://admin.jxdocs.com/resource-monitor/vltk), chọn Võ Lâm 1 VNG → Côn Lôn, xem 172, 182, 375 trên cọc gỗ. Ghi nhận cảm giác về hướng ra đòn, độ gọn và khoảng tách giữa các lần trúng. Không trích hình, đếm để sao lại khung hay dùng phiên bản mobile. Nếu trang không phát được, ghi rõ chưa đối chiếu chuyển động.
- [ ] **2. Làm hai cặp hình tự vẽ.** Một hàng Liên Lôi đánh nối ngang, một hàng Thiên Kiếp đánh dọc. Đặt ô chi tiết bản 01 và ô hoài niệm cạnh nhau ở 22 và 88 px. Bảng `casts.png` gồm ba phần rời cho mỗi chiêu: phát tại trượng, đường điện, dấu trúng. Dùng nét gãy xanh trắng, ít quầng sáng, khoảng tối rõ; không dùng ảnh nền chứa sẵn hiệu ứng. Ghi xuất xứ của từng bảng.
- [ ] **3. Làm `pilot.html` và mở bằng `open review/truc-lam/pilot.html`.** Dùng ảnh tương đối, không phụ thuộc mạng. Cho phát lại, tạm dừng, đổi nền và ẩn tên. Khi tắt tên và xem ở 640 × 360 phải phân biệt được chiêu nảy với chiêu giáng; trên cả hai nền vẫn thấy mục tiêu sau khi tia tắt.
- [ ] **4. Dừng xin duyệt.** Đưa đường dẫn và hỏi riêng xem biểu tượng, nhịp ra đòn nào gợi ký ức Côn Lôn, phần nào còn lạ. Ghi lựa chọn cho từng chiêu trong `sources.json`. Không triển khai bảy ô còn lại trước khi có phản hồi.
- [ ] **5. Commit mẫu đã chọn:** `git add -- review/truc-lam/pilot.html review/truc-lam/assets/pilot review/truc-lam/assets/sources.json && git commit -m "feat(review): compare original lightning motifs at HUD scale" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"`.

### Task 4B: Chuyển động chiêu và tín hiệu né

**Files:** Create `review/truc-lam/effects.ts`, `review/truc-lam/assets/effects.png`. Modify `review/truc-lam/assets/sources.json`. Test `tests/review/effects.test.ts`.

**Interfaces:** Consumes `Point`, `THO_SKILLS` từ `src/data/skills/tho.ts`, `HUYEN_LOI_TREE.nodes` từ `src/data/trees/huyenLoi.ts`. Produces `Cue = {id:string;rank:1|4|7|10;targets:Point[];lean:boolean;reduceFlash:boolean}`, `sequence(c:Cue):string[]`, `drawEffects(ctx:CanvasRenderingContext2D,images:Record<string,HTMLImageElement>,c:Cue,time:number,feet:Point,tip:Point):void`.

- [ ] **1. Viết kiểm thử.**

```ts
it('giảm tải không xóa điểm trúng hay cảnh báo', () => {
  const targets = Array.from({length:9},(_,i)=>({x:i*30,y:120}))
  const keys = sequence({id:'thienKiep',rank:10,targets,lean:true,reduceFlash:true})
  expect(keys.filter(k=>k==='hit')).toHaveLength(9)
  expect(keys.slice(-2)).toEqual(['arrow','warning'])
  expect(keys).not.toContain('flash')
})
it('sóng đổi tầm ở cấp 4 và thêm lớp ở 7, nổ ở 10', () => {
  const keys = ([1,4,7,10] as const).map(rank=>sequence({id:'loiTrong',rank,targets:[],lean:false,reduceFlash:false}))
  expect(keys.map(k=>k.find(s=>s.startsWith('ring/')))).toEqual(['ring/130','ring/165','ring/165','ring/165'])
  expect(keys.map(k=>k.includes('trait'))).toEqual([false,false,true,true])
  expect(keys.map(k=>k.includes('burst'))).toEqual([false,false,false,true])
})
```

- [ ] **2. Chạy đỏ:** `npm test -- tests/review/effects.test.ts` → thiếu `effects.ts`.
- [ ] **3. Tạo bảng trong suốt gồm phù, trống, lá, bụi đá, mảnh sáng; ghi nguồn.** Dùng nét và nhịp đã chọn ở 4A, tham khảo nhóm phù 171/181 và lôi mặt đất 179 theo thiết kế. Tách ba pha khởi chiêu → đường chiêu → dấu trúng, không thêm thời gian chờ vào lúc gây sát thương. Vẽ tia và sóng động bằng đường nối, không dán cả cảnh từ `chieu-thuc.png`.
- [ ] **4. Cài `effects.ts`.** Dùng mốc `levels[rank-1]` cho phạm vi/số điểm mẫu. Từ đầu trượng nối từng điểm Liên Lôi, giáng Trấn Phù vào điểm chọn, Lôi Trống từ chân, Thiên Kiếp từng điểm. Thêm ba buff và hai cường hóa theo mô tả thiết kế, phát Dư Âm kèm Lôi Trống, Dẫn Lôi kèm Trấn Phù. Vẽ theo thứ tự `sequence`, giảm hạt trước, luôn kết thúc bằng tên bay và vùng báo đòn. Không rung camera, không chớp toàn màn hình.
- [ ] **5. Chạy xanh:** cùng lệnh bước 2 → hai bài đạt.
- [ ] **6. Commit:** `git add -- review/truc-lam/effects.ts review/truc-lam/assets/effects.png review/truc-lam/assets/sources.json tests/review/effects.test.ts && git commit -m "feat(review): animate Huyen Loi effects and warnings" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"`.

### Task 5: Bàn duyệt ngoại tuyến và bàn giao

**Files:** Create `review/truc-lam/{catalog.ts,main.ts,build.mjs}`, `review/truc-lam/static/{vo-nhan-02.html,review.css}`, `review/truc-lam/assets/icons.png`. Modify `review/truc-lam/assets/sources.json`. Test `tests/review/catalog.test.ts`.

**Interfaces:** Consumes việc 1–4, `GEAR`, `HUYEN_LOI_TREE.nodes`, `relicById('hoPhuHacLam')`. Produces `iconCell(id:string):number` trong `catalog.ts`, `mount(root:HTMLElement):Promise<void>` trong `main.ts`, thư mục phát hành `.superpowers/truc-lam-02/` gồm HTML, CSS và `review.js`.

- [ ] **1. Viết kiểm thử.**

```ts
it('ghép đúng ô kể cả khi cửa hàng đảo thứ tự', () => {
  expect(['ngocBoiSongNgu','canGoTao','hoPhuHacLam'].map(iconCell)).toEqual([33,9,34])
  const ids = [...Object.values(HUYEN_LOI_TREE.nodes),...GEAR.map(g=>g.id),'hoPhuHacLam']
  expect(ids.map(iconCell).sort((a,b)=>a-b)).toEqual(Array.from({length:35},(_,i)=>i))
  expect(()=>iconCell('missing')).toThrow()
})
```

- [ ] **2. Chạy đỏ:** `npm test -- tests/review/catalog.test.ts` → thiếu `catalog.ts`.
- [ ] **3. Làm bảng 7 × 5 ô 256 px.** Dùng hai ô đã duyệt ở 4A và vẽ mới bảy ô cùng phong cách theo thứ tự trong thiết kế, giữ chính xác vị trí Liên Lôi số 0 và Thiên Kiếp số 2. Tách 25 món và Hổ Phù từ bản 01 theo ranh giới thực, bỏ viền lân cận. Ghi nguồn và thay đổi trong `sources.json`. Nếu thiếu ảnh gốc, xin duyệt mẫu thay thế trước khi dùng.
- [ ] **4. Cài `iconCell` và mẫu giao diện trong `static/`.** Thanh chiến đấu, menu, cây, cửa hàng dùng chữ ngà trên nền xanh đen viền đồng. Xem ô 22 px và phóng lớn, giá và trạng thái chỉ là minh họa. Hiển thị nguồn, thay đổi, khung còn thiếu; không nút áp dụng vào game.
- [ ] **4a. Duyệt lựa chọn võ học.** Minh họa Liên Lôi cấp 4 tự chọn Liên Hoàn / Hồi Lôi / Lôi Ấn, sau đó là một lần chọn 1 trong 3 bí kíp được mời. Dùng chung ô gốc, thêm dấu biến thể. Cho xem cùng một nhóm địch với đường nảy khác nhau và dấu bị kích nổ. Phân biệt hình gốc cấp 1/4/7/10 với lựa chọn biến thể, không coi 12 biến thể là 12 ô mới trên cây.
- [ ] **4b. Duyệt đồ mặc và lịch sử.** Dùng mẫu phối 3+2 và 5/5. Khi xem món thay thế, hiện cả mốc bộ và dòng ngũ hành của món kế bên được mở hoặc mất. Thêm hai thẻ Bộ trang bị/Bảo vật theo mẫu cục bộ `bo-suu-tap.html` cạnh bản 01. Thử trạng thái đã tìm đủ nhưng chưa mặc đủ, từng mặc đủ, còn thiếu món. Mô phỏng chơi lại: bỏ hết sức mạnh, kể cả Hổ Phù, giữ lịch sử minh họa. Không đọc bản lưu thật.
- [ ] **5. Cài `mount` và gọi khi trang sẵn sàng.** Nạp ảnh bằng `import.meta.glob` với `eager:true,query:'?inline',import:'default'`, chờ giải mã và báo tên ảnh lỗi. Một `requestAnimationFrame` điều khiển phát/dừng, từng khung theo fps động tác, đặt lại, tám hướng ngắm và tám hướng đi độc lập, năm động tác, bốn bậc trượng, màn/sân tập, cảnh thưa/300 quái, chọn chiêu/cấp, giảm tải, giảm chớp. Khi dừng vẫn cho đổi tư thế. Dùng `viewRect` và dịch camera đúng một lần, thêm vệt lướt theo đường đi. Khung 640 × 360 và cửa sổ phóng to quanh Trương Cổ cùng thời điểm. Hiển thị fps quan sát được theo cảnh, không ghi bản lưu.
- [ ] **6. Đóng gói bằng `node review/truc-lam/build.mjs`.** Dùng `build` của Vite với `configFile:false`, `root` là `review/truc-lam`, `publicDir:'static'`, `build.lib` vào `main.ts`, tên `TrucLamReview`, `formats:['iife']`, `fileName:()=> 'review.js'`. Chỉ ghi vào `.superpowers/truc-lam-02/` bằng đường dẫn tuyệt đối, `emptyOutDir:false`. HTML nạp script thường `defer` và CSS tương đối. Chạy từ gốc repo → đủ ba tệp, không đụng `dist/`.
- [ ] **7. Kiểm tra:** `npm test -- tests/review && ./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/tsc --ignoreConfig --noEmit --strict --target es2023 --module esnext --moduleResolution bundler --resolveJsonModule --types vite/client review/truc-lam/main.ts && node review/truc-lam/build.mjs` → tất cả đạt. `open .superpowers/truc-lam-02/vo-nhan-02.html` khi ngoại tuyến → trang có đủ hình, thử phát/dừng/bước, ngắm phải đi trái, đổi sang đi ngang, lướt, 4 → 5 → sân tập và Thiên Kiếp cấp 10 lúc đông. Ghi cấu hình và fps quan sát riêng hai nền khi bàn giao. Không tự kết luận người dùng đã duyệt.
- [ ] **8. Commit:** `git add -- review/truc-lam tests/review/catalog.test.ts && git commit -m "feat(review): package offline motion and equipment gallery" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"`. Gửi đường dẫn HTML, nêu rõ mọi phần còn tạm, dừng chờ duyệt trước khi đề xuất tích hợp.
