# Đưa gameplay v2 vào Võ Nhân: bản thiết kế

Trạng thái: chờ duyệt.

Ký hiệu: **[Bạn chọn]** là điều chủ dự án đã quyết. **[Đề xuất]** là quyết định của người viết, chủ dự án có thể đổi.

- **v1** là dự án này (`VLTK-2D`, Phaser 2D).
- **v2** là `vltk-survive-v2`, nhánh `test/skilltree-waves`, commit `2141b00`. Trên máy này nó nằm ở `/Users/phtran/orca/workspaces/vltk-survive-v2/skilltree-waves`.
- `su` là đơn vị khoảng cách trong luật chơi v2.

Bản này thay phần luật chơi, tiến trình, trang bị và kỹ năng của `2026-12-25-vo-nhan-dot-hai-design.md` và `2026-12-25-huyen-loi-20-ai-design.md`. Quy định về nguồn hình ở mục 6.1 kế thừa quy định cũ.

## 1. Mục đích

v2 có gameplay sâu hơn: 30 màn, 4 vùng, 24 chiêu, cây kỹ năng, rèn, ngọc, đường rẽ, biến cố. v1 có hình minh họa đẹp và phong cách kiếm hiệp chủ dự án đã duyệt. Chủ dự án muốn một game có cả hai: **chơi như v2, nhìn như v1.**

## 2. Phạm vi

**Mục tiêu**
- Mọi hệ thống gameplay của v2 chạy trong v1 với đúng luật và đúng số.
- Mọi nhân vật, quái, trùm, cảnh, chiêu và vật phẩm có hình theo phong cách v1.
- Giữ Sân tập và Bộ Sưu Tập, chuyển sang nội dung v2. **[Bạn chọn, cùng phương án A]**

**Không làm**
- Đồ họa 3D, Three.js, mô hình Tripo.
- Chỉnh lại cân bằng v2, thêm chiêu, phái hay màn mới.
- Mang tiến trình 20 màn cũ sang. Hai bản khác luật nên kỷ lục không so được.
- Tám nhân vật dự kiến còn lại của v1. Dữ liệu của họ vẫn còn trong bản đánh dấu ở mục 4.4.
- Đăng game lên mạng.
- Cam kết độ mượt trên điện thoại. Máy tính là chính; cảm ứng và màn hình nhỏ vẫn dùng được. **[Bạn chọn]**

**Điều phải tránh**
- Luật chơi lệch v2 vì viết lại thay vì mang sang.
- Hiệu ứng che mất quái hoặc vùng cảnh báo.
- Hai kiểu hình lẫn nhau trên cùng màn hình.
- Hình lấy, cắt, đồ lại hay chép từ game khác.

## 3. Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| **1. Bê nguyên lõi v2, dùng lại menu v2 khoác áo v1, Phaser vẽ trận đánh [Bạn chọn]** | Giống v2 nhất; có sẵn test và điều khiển phím, tay cầm, cảm ứng | Thêm thư viện Preact; bố cục menu theo v2 |
| 2. Bê nguyên lõi v2, vẽ lại mọi menu bằng Phaser | Cả game một kiểu màn hình v1 | Làm lại khoảng 7.600 dòng giao diện mà luật chơi không hay hơn |
| 3. Chép từng tính năng vào lõi v1 | Đổi dần từng phần | Viết lại gần hết luật, dễ lệch số, bỏ phần lớn test v2 |

Với hệ thống cả hai bản đều có, **v2 thay v1**. Không trộn, không làm hai chế độ. **[Bạn chọn, phương án A]**

## 4. Cấu trúc

### 4.1 Các phần

| Phần | Nguồn | Việc |
|---|---|---|
| Lõi: `contracts`, `data`, `rules`, `sim`, `view-models`, `save` | v2, chép nguyên | Không sửa luật hay số |
| Vòng chạy game: `GameShell`, `WaveSession`, đồng hồ bước cố định, đếm ngược khi tiếp tục | v2, tách khỏi thư mục `render` | Nhận bộ vẽ qua một giao diện thay cho lớp Three.js cụ thể |
| Menu, HUD, điều khiển (`ui`) | v2 | Đổi màu, khung, phông, icon theo v1 |
| Bộ vẽ trận đánh | Viết mới bằng Phaser | Dùng lại `src/art` và phần còn phù hợp của `src/view` |
| Âm thanh | Bộ điều phối v2 với tiếng và nhạc v1 | Mục 7 |

Quy tắc phụ thuộc: lõi không được dùng Phaser, Preact hay DOM. Kiểm tra bằng một cấu hình TypeScript riêng như `tsconfig.core.json` của v2. Bộ vẽ chỉ **đọc** `RenderSnapshot` và nhận sự kiện từ lõi, không đổi trạng thái trận đấu.

`GameShell` giữ nhịp chạy duy nhất. Phaser không chạy nhịp mô phỏng riêng, và Phaser chỉ còn phục vụ trận đánh. Menu là lớp HTML đặt trên khung Phaser.

Code chép từ v2 giữ nguyên cách viết của v2 để dễ so với bản gốc. Code mới theo cách viết v1. Mọi file theo `AGENTS.md`: tối đa 500 dòng, không ghi chú thừa, chia thư mục theo khu vực.

### 4.2 Nội dung mang sang

- 30 màn, 60–180 giây mỗi màn; đợt quái nhỏ theo loại màn: đông 5, thường 4, tinh anh 3, trùm 1.
- 4 vùng: màn 1–7, 8–15, 16–23, 24–30. Trùm ở màn 5, 10, 15, 20, 25, 30.
- 2 phái, mỗi phái 12 chiêu (9 đánh, 3 buff), 36 hướng ở cấp 4, chiêu tối đa cấp 6. Mang tối đa 4 chiêu đánh và 2 buff.
- Cây 3 nhánh × 4 bậc, mở bậc ở 3, 6, 10 điểm. Chỉ cộng điểm giữa hai màn, không hoàn lại.
- Độ hiếm đồ, 2 bộ, 10 truyền thuyết, cường hóa +8, ngọc, lò rèn, đan dược, bảo vật khởi đầu, bí kíp sau trùm.
- 6 lần rẽ đường, 9 biến cố, 8 loại tinh anh, bẫy theo vùng.
- Sổ tay, lịch sử, lưu lượt đang chơi.
- Tô Yến mở khi hạ trùm màn 5.
- Tên gọi theo v2. Chiêu nảy của v1 đang hiện là "Thiên Tế Tấn Lôi" trở lại là "Liên Lôi"; "Thiên Tế Tấn Lôi" là chiêu sét đánh một mục tiêu như v2.

Khi tài liệu và code v2 khác nhau, **code và dữ liệu ở commit đã ghim là chuẩn**.

### 4.3 Lưu game **[Đề xuất]**

- Dùng khóa và cấu trúc lưu của v2.
- Bản lưu có thêm một tùy chọn riêng **Giảm chớp sáng** của v1, đứng cạnh **Giảm chuyển động** của v2 vì hai tùy chọn có tác dụng khác nhau.
- Lần chạy đầu lấy từ v1 bốn tùy chọn: âm lượng nhạc, âm lượng tiếng động, giảm chớp, rung màn hình.
- Không xóa hay sửa bản lưu cũ `docBoGiangHo`.

### 4.4 Giữ bản cũ **[Đề xuất]**

- Đánh dấu git `v1-20-man` tại `main` trước khi thay đổi.
- Làm trên nhánh riêng. Chỉ gộp vào `main` khi chủ dự án chơi và đồng ý.
- Xóa code và test v1 đã bị thay khi phần thay thế chạy được. Không để hai lõi cùng tồn tại ở bản cuối.

## 5. Màn hình và điều khiển

### 5.1 Khung nhìn trong trận **[Đề xuất]**

- Sân giữ nguyên 2.400 × 2.400 su. Camera chạy theo tướng và được lấn ra ngoài mép sân tối đa 120 su để thấy vật trang trí viền.
- Trục x của luật là chiều ngang màn hình. Trục z là chiều dọc, **nén còn khoảng 0,69** để có góc nhìn chếch từ trên. Vòng tròn trong luật thành hình bầu dục trên màn hình. Cách này khớp hiệu ứng Côn Lôn và cho thấy nhiều sân hơn theo chiều dọc.
- Ở tỉ lệ 16:9, khung nhìn rộng 1.280 su và sâu khoảng 1.044 su mặt đất. Mọi khung hình phải thấy ít nhất 1.044 su theo chiều sâu và 500 su theo chiều ngang. Đây là mức tối thiểu của v2: 800 su đo vuông góc với hướng nhìn, camera chếch 50°, tức khoảng 1.044 su trên mặt đất.
- Người cao khoảng 100 su, nên cỡ trên màn hình gần bằng v1 hiện tại. Trùm cao 1,35–1,8 lần người, theo từng phiếu ở mục 5 trong `docs/asset-prompts.md` của v2.
- Vùng cảnh báo, vùng cháy, độc, băng và tầm chiêu vẽ đúng phạm vi thật sau khi nén.
- Ngắm chuột, cần ảo và mũi tên chỉ hướng quái phải đổi ngược cùng phép nén, để đánh đúng chỗ người chơi chỉ.
- Cảnh báo luôn nằm trên nền và hiệu ứng mặt đất, dưới người. Hiệu ứng sáng không được che cảnh báo.

### 5.2 Menu

- Bố cục, luồng và chữ theo v2: chọn phái, bản đồ, cây kỹ năng, cửa hàng, lò rèn, túi đồ, biến cố, nghỉ, tạm dừng, kết quả, sổ tay, lịch sử, tùy chọn.
- Vẻ ngoài theo v1: nền đen nâu `#140f11`, bảng `#211719`, sơn mài đỏ `#4a1714`, viền vàng `#e6c065`, chữ giấy `#f3e6c4`, phông Be Vietnam Pro. Tranh cảnh v1 làm nền trang chính.
- Màu năm hành theo `src/art/palette.ts` của v1. Thổ là vàng nâu, không dùng tím của v2. Luôn kèm dấu hành để không phân biệt chỉ bằng màu.
- Tên game vẫn là Võ Nhân.
- Điều khiển theo v2: bàn phím và chuột, tay cầm, cảm ứng.

### 5.3 Sân tập **[Đề xuất]**

Giữ cách dùng của v1 với nội dung v2:
- Vào từ menu chính, chọn một trong hai phái, kể cả khi chưa mở Tô Yến.
- Học, hoàn lại và đổi hướng mọi chiêu tự do, lên tới cấp 6. Việc hoàn lại chỉ có ở đây.
- Chọn chiêu và buff mang theo; mặc thử trọn từng bộ, phối món, đồ truyền thuyết hoặc tháo hết.
- 5 hình nộm đứng yên và 5 hình nộm đuổi theo. Bị hạ thì mọc lại. Tướng hết máu thì đầy lại.
- `K` mở Võ Công, `B` mở Trang Bị.
- Không tính kỷ lục, lịch sử, sổ tay, mở khóa hay Bộ Sưu Tập, và không ghi đè lượt đang chơi dở.

### 5.4 Bộ Sưu Tập **[Đề xuất]**

Sổ tay v2 (Quái, Trang bị, Kỹ năng, Biến cố) mang tên **Bộ Sưu Tập** và dùng hình v1. Phần trang bị thêm hai dấu của v1 cho mỗi bộ: đã sưu tầm đủ, và đã mặc trọn bộ lần đầu bằng nhân vật nào. Hai dấu này ghi ngay khi đạt được, kể cả khi sau đó bỏ lượt chơi, như v1. Phần còn lại của sổ tay ghi theo cách của v2. Chỉ để xem, không cấp sức mạnh. Bốn bảo vật trùm của v1 không còn vì v2 dùng bí kíp thay thế.

## 6. Hình ảnh

### 6.1 Nguyên tắc

- **Vẽ gốc cho mọi hình còn thiếu, theo cách bộ Côn Lôn đã làm. [Bạn chọn]**
- jxdocs chỉ để **xem**: loại chuyển động, nhịp, tông màu, cảm giác của chiêu. Không tải hình vào dự án, không đồ viền, không dùng làm ảnh đầu vào cho công cụ tạo hình, không nhắm mức giống phần trăm.
- Ảnh tham chiếu cho Astra chỉ lấy từ hình sẵn có của dự án.
- Lấy **mô tả chủ thể** trong `docs/asset-prompts.md` của v2, gồm dáng, đồ mặc, vũ khí và thế ra đòn. Thay phần "3D low-poly, cắt giấy thủy mặc, A-pose" và mã màu tím bằng phong cách v1: minh họa kiếm hiệp chân thực, vải và da có chất liệu, sáng ấm từ trên trái, viền rõ trên nền tối.
- Mỗi hình mới ghi nguồn vào `sources.json` và `CREDITS.md`: công cụ, prompt cuối, ảnh tham chiếu, bước xử lý.
- Prompt đã chỉnh cho v1 lưu trong dự án để có thể tạo lại.

### 6.2 Nhân vật

| Nhân vật | Hình |
|---|---|
| Trương Cổ | Dùng nguyên bộ tám hướng đã duyệt, vẫn cầm trượng. Bỏ mô tả cầm kiếm của v2 |
| Tô Yến | Vẽ mới theo phiếu H2: áo đỏ gạch, tóc đuôi ngựa cao, giáp vai phải, đoản đao cánh én |

Tô Yến cần tám hướng, đủ đứng, chạy, ra chiêu, vừa chạy vừa ra chiêu và lướt, mượt ngang Trương Cổ. Dự án không còn công cụ đã dựng khung hình Trương Cổ, nên phải làm lại quy trình này. Có thể dựng dáng bằng Blender rồi vẽ đè. Đây là phần hình rủi ro nhất, nên thử một hướng chạy và để Opus soát trước khi làm đủ tám hướng.

### 6.3 Quái và trùm

Hình mới theo khuôn v1: nhìn nghiêng bên phải, lật khi quay trái, 6 khung chạy, ô 160 px, kèm mặt nạ khăn để nhuộm màu hành. Trùm có thể dùng ô lớn hơn. Quái có đòn lấy đà thêm ít nhất một dáng lấy đà.

| v2 | Hình |
|---|---|
| Cước Phỉ | Dùng thổ phỉ v1 |
| Nỏ Trúc | Dùng cung thủ v1 |
| Tuyết Lang | Dùng sói v1 |
| Thiết Giác, Đăng Đồng, Tán Sư, Môn Vệ, Thương Băng, Hàn Vu, Hỏa Bình, Vô Nhãn, Thạch Môn | Vẽ mới theo phiếu E02, E04–E06, E08–E12 |
| Trại Chủ Hắc Lâm, Hồng Đăng Nương Tử, Song Đao Huynh Đệ, Vô Diện Tông Sư | Dùng hình v1, thêm dáng lấy đà |
| Hàn Băng Trưởng Lão, Huyết Ma Tướng Quân | Vẽ mới theo phiếu M20, M25 |
| 8 dấu tinh anh | Vẽ mới, đọc được ở 16 px |

Hổ, kẻ ôm thuốc nổ, lính trống và lâu la nón lá của v1 không còn được dùng trong trận. **[Đề xuất]**

### 6.4 Cảnh

Tranh nền v1 vẽ cho sân 960 × 540 nên không phủ hết sân v2. Mỗi vùng gồm nền lát liền mạch, vật trang trí ngoài mép, và bẫy của vùng, vẽ theo mô tả `TILE` và `OBJ` của v2 với tranh v1 làm chuẩn màu và ánh sáng.

| Vùng | Chuẩn |
|---|---|
| Trúc Lâm, màn 1–7 | Tranh ngày; màn 5 mưa đêm như v1 |
| Cổ Trấn, màn 8–15 | Tranh phố cổ |
| Tuyết Sơn, màn 16–23 | Tranh tuyết, có tuyết rơi |
| Ma Điện, màn 24–30 | Vẽ mới: đá bazan tối, khe đỏ đồng chỉ ở ngoài mép |

Sàn chơi không có vết sáng, đường đỏ hay đốm tròn dễ nhầm với đòn địch.

### 6.5 Hiệu ứng chiêu

| Chiêu Huyền Lôi | Hiệu ứng |
|---|---|
| Liên Lôi | Tia nảy và nổ điện sẵn có |
| Lôi Trống | Vòng gió, chớp đất và lốc sẵn có |
| Trấn Phù | Trận bùa sẵn có |
| Thiên Tế Tấn Lôi | Cột sét và sét xiên sẵn có |
| Ngũ Lôi Oanh Đỉnh | Thiên lôi phán quyết và cột sét sẵn có |
| Hộ Thể Lôi Cương | Khiên khí sẵn có |
| Dẫn Lôi Quy Nguyên | Cầu sét và quầng thi triển sẵn có |
| Lôi Kiếm Trận, Liệt Địa Chấn, Lôi Trượng Trấn, Thiên Lôi Võng, Bàn Thạch Lôi Giáp | Vẽ mới |

Cả 12 chiêu Liệt Hỏa đều vẽ mới, tông đỏ cam và lõi vàng.

- Mỗi hướng cấp 4 phải nhìn khác nhau qua hình dạng, số lượng hoặc nhịp, không chỉ đổi màu.
- Thời điểm và phạm vi theo luật v2; `docs/vfx-spec.md` của v2 là hướng dẫn nhịp và lớp.
- Hiệu ứng truyền thuyết và bộ đồ dùng mảnh hiệu ứng chung.
- Chọn công cụ theo từng chiêu: vẽ bằng mã như `tools/con-lon-art`, Astra, hoặc Blender cho khói, lửa, hạt. File nguồn và cách dựng lại nằm trong dự án.
- Tôn trọng tùy chọn giảm chớp và mức đồ họa.

### 6.6 Icon

- Dùng lại icon v1 khi cùng chiêu hoặc cùng món. Đồ trùng loại nhưng khác tên chỉ dùng lại khi hình hợp tên.
- Còn lại vẽ theo mục 7 của phiếu v2 với chất liệu icon v1, gồm chiêu, đồ, truyền thuyết, ngọc, bí kíp, đan dược, bảo vật và biến cố.
- Phiếu v2 thiếu 8 chiêu thêm sau: Lôi Trượng Trấn, Thiên Lôi Võng, Ngũ Lôi Oanh Đỉnh, Bàn Thạch Lôi Giáp, Hỏa Liêm Trảm, Chu Tước Ấn, Cửu Dương Liên Hoa, Dương Viêm Hộ Tâm. Phải viết prompt mới theo cách chiêu đánh.
- Dấu nhỏ một màu như hành, trạng thái, ô đồ và loại đường giữ nét vector của v2.

### 6.7 Khi thiếu hình

Trong lúc làm, thiếu hình thì dùng hình gần nhất để game luôn chơi được. Bản cuối không còn hình tạm. Một danh sách trong dự án nối từng ID của v2 với hình của nó; test báo lỗi khi có ID chưa có hình hoặc hình trỏ tới file không tồn tại.

Tải hình theo vùng và phái đang chơi, không tải hết từ đầu.

## 7. Âm thanh **[Đề xuất]**

Bộ điều phối âm thanh v2 quyết định lúc nào phát tiếng. Tiếng động v1 dùng cho sự kiện tương ứng; sự kiện v1 chưa có thì dùng tiếng tổng hợp của v2. Nhạc v1 dùng cho menu và nơi hợp vùng; Ma Điện và chỗ còn thiếu dùng nhạc v2. Không lấy âm thanh từ jxdocs.

## 8. Thứ tự làm

Mỗi chặng kết thúc bằng một bản chơi được.

**Duyệt hình một lần, trước khi gộp vào `main`. [Bạn chọn]** Các chặng không dừng chờ duyệt hình. Để giảm nguy cơ vẽ lại, Opus soát mẫu đầu của mỗi nhóm so với hình v1 rồi mới vẽ cả nhóm **[Đề xuất]**. Chủ dự án duyệt hình trong game, cộng một trang xem riêng gom mọi nhân vật, quái, hiệu ứng và icon mới để khỏi phải chơi hết 30 màn mới thấy đủ **[Đề xuất]**.

1. **Lõi và khung:** đánh dấu bản cũ, chép lõi và test, chạy đủ 30 màn với Huyền Lôi bằng menu v2 và hình v1 sẵn có, hình tạm cho phần thiếu.
2. **Giao diện v1:** đổi vẻ ngoài menu và HUD, âm thanh, lưu game.
3. **Huyền Lôi hoàn chỉnh:** 5 hiệu ứng mới, hiệu ứng theo hướng cấp 4, icon.
4. **Bốn vùng:** cảnh, 9 quái, 2 trùm, dáng lấy đà, dấu tinh anh.
5. **Tô Yến và Liệt Hỏa:** nhân vật, 12 chiêu, icon.
6. **Sân tập, Bộ Sưu Tập, dọn dẹp:** icon còn lại, xóa code cũ, viết lại README và CREDITS, kiểm tra toàn bộ, dựng trang xem hình.
7. **Chủ dự án chơi và duyệt hình,** sửa theo góp ý, rồi mới gộp vào `main`.

**Phân vai [Bạn chọn]:** Sonnet viết code; Opus lập kế hoạch, soát và cố vấn; Astra làm hình. Dùng Blender khi giúp hình đẹp hơn.

## 9. Kiểm tra và tiêu chí xong

- Toàn bộ test lõi v2 mang sang và chạy đạt. Chỉ bỏ test của Three.js; test vòng chạy và menu được giữ hoặc chuyển đổi.
- Các bài kiểm tra cân bằng của v2 chạy trong v1 cho kết quả bằng v2 tại cùng commit và cùng hạt ngẫu nhiên. Bài nào vốn đã trượt ở v2 thì ghi lại và báo chủ dự án, không tự chỉnh số.
- Test cho phần mới: đổi tọa độ hai chiều và ngắm, danh sách hình đủ ID, tùy chọn cũ được chuyển, Sân tập không ghi tiến trình, dấu bộ đồ trong Bộ Sưu Tập.
- Kiểm tra kiểu và bản dựng đạt.
- Mở trình duyệt xác nhận game tải, vào trận và không có lỗi. Không kiểm thử bằng chụp màn hình, theo `AGENTS.md`. Chủ dự án là người duyệt hình.
- Menu và trận đánh mở được, bấm được ở khung rộng 360 px; không đặt mức khung hình cho điện thoại.
- Mục tiêu 60 khung hình/giây trên máy tính khi có 80 quái, 100 đạn và 32 vùng hiệu ứng.
- Không còn Three.js, hình tạm hay code lõi v1 bị thay.

## 10. Để người làm quyết định

- Tên file và cách chia thư mục, miễn giữ ranh giới ở mục 4.1.
- Cách nối Phaser với `GameShell`, cách gom sprite và đóng gói hình.
- Công cụ cho từng hiệu ứng và số khung hình.
- Phiên bản thư viện, miễn test đạt.
- Cách dựng hình nộm Sân tập trên lõi v2 mà không đổi luật trận thường.
- Chi tiết vật trang trí ngoài mép sân.
