# Võ Nhân, đợt hai: bản thiết kế

Ngày: 2026-12-25. Trạng thái: đã duyệt.

**Cập nhật sau bản thử:** mục 5, 7 và 11 dưới đây ghi các quyết định mới về chơi lại, thay luật mang bảo vật ở kế hoạch chặng 1 cũ. Xem [kế hoạch kỹ năng và trang bị](../plans/2026-12-25-vo-nhan-ky-nang-trang-bi.md) và [lộ trình các phiên bản](../../lo-trinh-vo-nhan.md). Các mục này mô tả đích cần làm, không phải tính năng đã phát hành.

Ký hiệu: **[Bạn chọn]** là điều chủ dự án đã quyết. **[Đã nghe]** là đề xuất chủ dự án đã đọc và không sửa. **[Đề xuất]** là phần mới, chưa trao đổi.

Bản này sửa `2026-12-24-doc-bo-giang-ho-design.md`. Mục nào không nhắc tới ở đây thì bản cũ còn hiệu lực.

| Mục bản cũ | Thay đổi |
|---|---|
| 4 (điều khiển, tiệm) | Thay bằng mục 4, 5, 7 |
| 5 (ba chế độ) | Thay bằng mục 6 |
| 6 (bốn chiêu mỗi phái) | Giữ 40 chiêu, xếp vào cây ở mục 5 và phụ lục A. Bỏ ghép chiêu, 4 cấp thành 10 cấp |
| 7 (quái, boss) | Giữ cách đánh, đổi hình và tên theo mục 8 |
| 8 (hình) | Thay kiểu pixel bằng mục 9. Âm thanh giữ nguyên |
| 9 (cột mốc) | Đổi điều kiện mở A Linh, thêm Bộ sưu tập trang bị và bảo vật không cấp sức mạnh |

## 1. Mục đích

Bản 1 chơi được nhưng chủ dự án chưa ưng năm điểm: hình, cửa hàng bán chiêu, chiêu tự nhắm, thiếu buff chủ động, chữ khó đọc. Đợt hai sửa cả năm.

Mục đích gốc không đổi: game kiếm hiệp gợi kỷ niệm cũ, chơi cùng bạn bè, xong một ván muốn chơi ván nữa. Đợt này thêm cảm giác tự tay đánh trúng và tự luyện võ công.

## 2. Phạm vi

**Mục tiêu:** ngắm chuột, buff ở hai nút chuột, cây kỹ năng cho 10 phái, kinh nghiệm và vàng, cửa hàng trang bị, bảo vật của boss, vẽ lại toàn bộ hình, chữ nét.

**Không làm:** nội lực (mana), cường hóa trang bị, giữ cấp chiêu giữa các ván, điều khiển cảm ứng, chơi qua mạng, đăng game lên mạng.

**Điều phải tránh:**
- Lấy, trích xuất, giải mã, đồ lại hay chép tài nguyên từ `Vo-lam-chi-mong-Offline-main`, jxdocs hoặc game khác. Thư mục đó là bản sao client game thương mại, không có giấy phép dùng lại. Chỉ tham khảo không khí chung: góc nhìn nghiêng, dáng người cao, nền tối, chiêu phát sáng.
- Dùng tên chiêu, phái, nhân vật của Võ Lâm Truyền Kỳ.
- Hiệu ứng sáng che mất quái và đòn sắp đánh.
- Ván nào cũng nâng giống nhau.

## 3. Cách dựng

| Cách | Được | Mất |
|---|---|---|
| **Trọn một phái trước, rồi nhân ra [Bạn chọn]** | Chỉnh ngắm, cây, hình trên một phái | Phải đợi thêm một chặng mới đủ 10 nhân vật |
| Đổi luật cả 10 phái trước, vẽ sau | Sớm đủ 10 phái | Hình thấy cuối cùng, chỉnh luật phải chỉnh 10 lần |
| Làm một lượt | Chỉ xem một lần | Sai hướng thì sửa cả 10 phái |

**Chặng 1, bản chơi thử:** Trương Cổ, chế độ Chính Tông, màn 1-5 ở Trúc Lâm, ba loại quái (thổ phỉ, sói, cung thủ), boss đầu. Có đủ ngắm chuột, cây, ba buff, cửa hàng, bảo vật, chữ mới. Năm màn này chạy đúng nhịp thật, nên sẽ không kịp mở hết cây. Vì vậy có thêm **sân tập**: cho sẵn đủ kinh nghiệm học cả cây, nâng lúc nào cũng được, có quái đứng yên và quái chạy để đánh thử, không tính kỷ lục hay cột mốc **[Đã nghe]**. **Chủ dự án chơi và đồng ý rồi mới sang chặng 2.**

**Chặng 2:** 9 phái còn lại, ba loại quái, ba boss, hai cảnh, hai chế độ, cân bằng 20 màn.

Làm trên nhánh riêng. `main` giữ bản cũ chơi được cho tới khi chủ dự án đồng ý gộp.

Giữ Phaser, TypeScript, Vite và phần lõi trong `src/sim` (va chạm, sinh quái, boss, âm thanh, lưu).

## 4. Điều khiển

- WASD hoặc phím mũi tên để chạy, Space để lướt, Esc để tạm dừng. Lướt theo hướng đang chạy như cũ.
- **Mọi chiêu đã học tự ra liên tục về phía con trỏ [Bạn chọn].**
- **Chuột trái và phải mỗi nút giữ một buff, bấm để bật [Bạn chọn].** Q và E làm được việc tương tự, cho người dùng bàn di chuột **[Đề xuất]**.
- Chiêu vẫn ra khi không có quái **[Đã nghe]**. Ngoại lệ: Nhiên Huyết tốn máu nên chỉ ra khi có quái trong tầm **[Đề xuất]**.
- Nhân vật quay mặt về phía con trỏ, kể cả khi chạy lùi **[Đề xuất]**.
- Con trỏ ra ngoài khung game thì giữ hướng cuối cùng. Chuột phải không mở menu của trình duyệt.
- Con trỏ trong trận là một tâm ngắm dễ thấy.

### Từng loại chiêu ngắm thế nào

| Loại | Cách ngắm |
|---|---|
| Đạn, đao bay về | Bay theo hướng từ nhân vật tới con trỏ. Nhiều viên thì xòe quanh hướng đó. Phi Diệp bay theo hướng ngắm rồi mới đuổi quái |
| Sét nảy, roi | Trúng quái gần nhất trong hình nón 20 độ mỗi bên quanh hướng ngắm, rồi nảy như cũ. Không có quái thì đánh vào khoảng không theo hướng đó |
| Đánh xuống, đặt vùng, hố hút | Rơi tại con trỏ, tối đa đến hết tầm đánh. Nhiều cái thì rải quanh con trỏ |
| Thú gọi ra | Ưu tiên quái gần con trỏ nhất |
| Quanh mình, xoay quanh, khiên, vùng dưới chân, khắp màn hình | Không cần ngắm, giữ như cũ **[Đã nghe]**, trừ bốn chiêu dưới đây |

**Nhân vật nào cũng phải ngắm [Bạn chọn].** Bốn chiêu quanh mình đổi thành hướng về con trỏ, và đánh đau hơn vì trúng ít quái hơn:

| Nhân vật | Chiêu | Hình mới |
|---|---|---|
| Lục Trấn Nhạc | Chấn Chung Kích | Sóng chuông hình quạt phía trước |
| | Vạn Đinh | Đinh xòe quạt phía trước, cấp 10 dày nhất |
| Đoàn Liệt | Liệt Quyền | Đấm liên hoàn hình quạt hẹp |
| | Hỏa Cước | Đá quét nửa vòng phía trước |

Thiết Bích, Tâm Diệm và Nhiên Huyết vẫn ở quanh mình.

Tương sinh, tương khắc, trạng thái và nội công tính như cũ.

### Buff

- Bật xong kéo dài vài giây, rồi chờ hồi **[Đã nghe]**. Mức khởi điểm: kéo dài 6 giây, hồi 15 giây tính từ lúc bật. Không tốn gì. Đầu màn luôn sẵn sàng.
- Đang có buff thì quanh nhân vật có vòng sáng và ô buff trên màn hình đếm lùi.
- Buff đầu tiên học được tự vào chuột trái, buff thứ hai vào chuột phải. Có nhiều hơn hai thì người chơi tự gắn ở trang Võ Công.

## 5. Cây kỹ năng

- Mỗi phái một cây **rẽ hai lối [Bạn chọn]**, học lại từ đầu mỗi ván **[Đã nghe]**.
- **Kinh nghiệm từ quái dùng thẳng để nâng chiêu. Chiêu đạt cấp nhất định thì mở chiêu sau [Bạn chọn].**
- Nâng giữa hai màn, không nâng trong trận. Kinh nghiệm chưa dùng được giữ sang màn sau.

```
                  ┌─ Chiêu A ── Buff A ── Cường hóa A ─┐
 Chiêu gốc ───────┤                                    ├── Tuyệt chiêu
    │             └─ Chiêu B ── Buff B ── Cường hóa B ─┘
 Buff chung
```

| Ô | Cấp tối đa | Mở khi |
|---|---|---|
| Chiêu gốc | 10 | Có sẵn cấp 1 khi bắt đầu |
| Buff chung | 5 | Chiêu gốc cấp 2 |
| Chiêu A, Chiêu B | 10 | Chiêu gốc cấp 4 |
| Buff A, B | 5 | Chiêu cùng lối cấp 4 |
| Cường hóa A, B | 5 | Buff cùng lối cấp 2 |
| Tuyệt chiêu | 10 | Cường hóa A **hoặc** B cấp 2 |

- Bốn hình dạng của mỗi chiêu ở bản 1 thành mốc cấp 1, 4, 7, 10 **[Đã nghe]**. Các cấp ở giữa tăng số.
- Cường hóa luôn có tác dụng, không cần bấm.
- Cấp càng cao càng tốn. Cả ván chỉ đủ cho một lối chính và một phần lối kia **[Đã nghe]**. Mục tiêu cân bằng: đi một lối thì mở tuyệt chiêu quanh màn 10-12, và cuối màn 19 mua được khoảng 60-70% giá trị cả cây.
- Có nút hoàn lại các lần nâng trong cùng lần nghỉ, để sửa bấm nhầm **[Đề xuất]**.
- Mỗi ô hiện tên, cấp, tác dụng hiện tại, tác dụng cấp sau, giá, và nếu còn khóa thì thiếu điều kiện gì.

### 5.1. Biến thể và bí kíp trong một ván

**[Bạn chọn] Kết hợp:** chủ động chọn biến thể chiêu gốc để định hình lối chơi, sau đó chọn bí kíp trong các lựa chọn ngẫu nhiên. Không bắt người chơi chờ đúng lá thăm mới thử được hướng mình muốn. Biến thể đổi cách dùng chiêu; bí kíp bổ sung tương tác trong ván. Không thay hai nhánh, thêm ô buff hay tính biến thể như chiêu mới cho cộng hưởng.

**[Đã nghe]** Mục tiêu cho Huyền Lôi là 4 chiêu đánh × 3 biến thể. Mỗi chiêu chỉ dùng một biến thể tại một thời điểm. Mỗi lựa chọn phải thay đổi cách ngắm, di chuyển hoặc phối hợp chứ không đơn thuần tăng sát thương.

| Chiêu | Hướng 1 | Hướng 2 | Hướng 3 |
|---|---|---|---|
| Liên Lôi | Liên Hoàn: nảy xa, không lặp mục tiêu | Hồi Lôi: ít lần nảy hơn, được quay lại mục tiêu cũ | Lôi Ấn: đánh dấu, dùng Trấn Phù hoặc Lôi Trống kích nổ |
| Trấn Phù | Bùa phát nổ tại điểm ngắm | Bùa phong ấn khống chế vùng | Bùa đặt bẫy chờ quái đi vào |
| Lôi Trống | Sóng xung kích đẩy ra | Sóng hút quái vào | Sóng hộ thể ưu tiên phòng thủ |
| Thiên Kiếp | Mưa sét rải rộng | Sét truy đuổi mục tiêu di chuyển | Lôi trận giữ một khu vực |

**[Đề xuất để thử]** Chọn khi nâng từng chiêu đánh lên cấp 4, không tốn thêm kinh nghiệm; mốc 7 và 10 phát triển tiếp biến thể đã chọn. Hoàn lại lần nâng thì hoàn cả lựa chọn; vào ải mới khóa lựa chọn của lần nghỉ trước. Sân tập thử được mọi biến thể, không ghi thành tích.

Sau một số ải, chọn **1 trong 3** bí kíp khác nhau, không mua bằng vàng. Ví dụ: Ngũ Lôi Oanh Đỉnh (lần đánh thứ năm gọi sét), Lôi Đình Vạn Quân (chí mạng phân tia), Di Hoa Tiếp Mộc (truyền dấu khi hạ quái), Phong Lôi Bộ (lướt để lại điện), Âm Dương Đảo Chuyển (sóng ngược), Thiên Nhân Hợp Nhất (hai chiêu cùng trúng một địch). Chỉ mời bí kíp có thể dùng. Mốc nhận, sức mạnh và quy mô 12 bí kíp riêng/phái, 20 chung là đề xuất, không phải chỉ tiêu cho bản thử.

## 6. Ba chế độ [Đã nghe, trừ chỗ ghi khác]

| Chế độ | Cây được học | Nội công | Cộng hưởng phái | Tương sinh |
|---|---|---|---|---|
| Chính Tông | Phái mình | Có | Có | Không |
| Dung Hợp | Phái mình và một phái thứ hai | Có | Có | Có |
| Loạn Võ | Cả 10 phái | Không | Không | Có |

**[Đề xuất]** cho các điểm sau:
- Dung Hợp: chọn phái thứ hai ngay sau khi chọn nhân vật. Chọn được mọi phái, kể cả phái của nhân vật chưa mở.
- Chiêu gốc của phái khác phải mua cấp 1 bằng kinh nghiệm. Ở Loạn Võ, mỗi cây mới mở đắt hơn cây trước. Không giới hạn số chiêu mang theo.
- Cộng hưởng phái không còn đếm ô. Tổng cấp các chiêu của phái đạt 10, 20, 30 thì chiêu phái đó +10%, +25%, +50% sát thương. Buff và cường hóa không tính.
- Tương sinh trong bảng trên chỉ tính theo hành của các chiêu đã học. Liên kết ngũ hành giữa các món đồ ở mục 7 là luật riêng, hoạt động cả trong Chính Tông.

## 7. Vàng, cửa hàng và bảo vật

**Quái cho vàng và kinh nghiệm [Bạn chọn].** Vàng thay cho bạc, rơi trên sân và tự hút khi đến gần như cũ. Kinh nghiệm cộng ngay khi quái chết, không phải nhặt **[Đề xuất]**.

Giữa hai màn có hai trang, **Võ Công** và **Cửa Hàng**, qua lại tùy ý, và nút "Vào màn kế" ở cả hai **[Đã nghe]**.

**Cửa hàng chỉ bán trang bị, trả bằng vàng [Bạn chọn].**
- Năm chỗ mặc: vũ khí, áo, mũ, giày, trang sức. Mua món mới thì thay món cũ **[Đã nghe]**. Món cũ tự bán lại nửa giá **[Đề xuất]**.
- Nền bản thử: 25 món, mỗi chỗ 5 món: 2 thường, 2 quý, 1 hiếm. Màn càng sau càng dễ gặp đồ tốt **[Đề xuất]**. Mỗi chỗ có ít nhất hai hướng chỉ số khác nhau, để đồ tốt nhất tùy vào lối đánh.
- Mỗi lần nghỉ bày 4 món. Giữ đổi hàng và khóa món như cũ. Khi xem một món, luôn hiện so sánh với món đang mặc.
- 20 món cũ được thay hết. Tên dùng lại được nếu hợp chỗ mặc.

### 7.1. Đồ bộ và ngũ hành

**[Bạn chọn]** Đồ cùng bộ mở chỉ số và khả năng ẩn. Các món có tương sinh, tương khắc. Chỉ tính đồ nhân vật đang mặc trong ván, không tính món từng sở hữu, món đã bán hay đồ trưng bày.

**[Đã nghe]** Mỗi bộ có đủ năm vị trí, cộng dồn các mốc 2/3/4/5 món. Phối 3+2 nhận cả hai nhóm thưởng đúng mốc; không bắt buộc mặc trọn bộ mới hữu ích. Ví dụ Thiên Lôi: 2 tăng sát thương điện, 3 thêm lần nảy, 4 chí mạng có thể gọi sét, 5 mở Thiên Lôi Giáng Thế. Các hướng khác: Huyết Ma (hút máu dư thành khiên), Phong Thần (lướt tạo phân thân), Huyền Vũ (phản đòn), Băng Tâm (đóng băng), Vạn Độc (lây độc), Vô Ảnh (chí mạng liên tiếp).

- Hành từng món độc lập với tên bộ. Xét theo chiều **vũ khí → áo → mũ → giày → trang sức → vũ khí**. Kim sinh Thủy, Thủy sinh Mộc, Mộc sinh Hỏa, Hỏa sinh Thổ, Thổ sinh Kim. Món trước sinh món sau thì mở dòng ẩn của món sau.
- Nếu khắc (Kim → Mộc → Thổ → Thủy → Hỏa → Kim), chỉ khóa dòng ẩn của món nhận. Thiếu món trước hoặc không tương sinh thì dòng này chưa mở. Không trừ chỉ số gốc, không hủy thưởng bộ. Không cần cả vòng sáng mới được hưởng từng liên kết.
- Xem trước khi mua phải cho biết chỉ số, mốc bộ và dòng ẩn sẽ được/mất trên toàn bộ đồ mặc. Đổi một món có thể làm đổi dòng ẩn của món kế bên.
- **[Đề xuất, chưa chốt cân bằng]** Dòng phụ ngẫu nhiên và năm phẩm chất Thường/Tinh phẩm/Hiếm/Hoàng kim/Truyền thuyết, túi dự trữ trong ván, tăng cơ hội gặp món còn thiếu, đổi hành bằng vàng. Thử khả năng ghép bộ với 4 ô cửa hàng trước khi thêm các cơ chế này. Không tạo kho xuyên ván.

### 7.2. Bảo vật và giới hạn một ván

**Boss rơi vật phẩm đặc biệt mà cửa hàng không có [Bạn chọn].** Gọi là bảo vật. Mỗi boss luôn rơi món của mình.
- **[Bạn chọn]** Qua ải trong cùng ván giữ đồ cho đúng nhân vật và dùng được bảo vật vừa nhận ở các ải còn lại. Thắng, thua, bỏ cuộc hay hết bản thử rồi chơi lại từ ải 1 đều không mang theo trang bị, thưởng bộ, liên kết, vàng, kinh nghiệm, cấp đã học, biến thể, bí kíp hoặc bảo vật. Vẫn có chiêu gốc cấp 1.
- Bỏ lựa chọn mang bảo vật đầu ván và thưởng vàng thay thế vì từng có nó. Đã ghi vào bộ sưu tập không ngăn nhận lại sức mạnh trong một ván khác khi hạ đúng boss. Bảo vật không chiếm vị trí trang bị.
- Bảo vật của boss cuối chỉ ghi nhận sưu tập nếu không còn ải kế. Vì vậy Hổ Phù ở bản thử 5 ải chưa có dịp phát huy; khi mở ải 6 sẽ dùng được ngay trong ván vừa thắng ải 5.

| Boss | Bảo vật | Tác dụng **[Đề xuất]** |
|---|---|---|
| Trại Chủ Hắc Lâm | Hổ Phù Hắc Lâm | Cứ 12 giây gọi hai lâu la đánh giúp |
| Hồng Đăng Nương Tử | Đèn Hồng Châm | Quái chết có cơ hội bắn ra một vòng kim |
| Song Đao Huynh Đệ | Song Đao Khuyết | Mỗi lần ra chiêu có 15% cơ hội ra thêm lần nữa |
| Vô Diện Tông Sư | Mặt Nạ Vô Diện | Buff kéo dài thêm 50% |

## 8. Quái và boss

**Đổi từ đồ vật thành tinh sang người và thú [Bạn chọn].** Cách đánh, nhịp xuất hiện và vùng đỏ báo trước giữ nguyên.

| Bản 1 | Đợt hai | Cách đánh |
|---|---|---|
| Chum tinh | Thổ phỉ | Chạy thẳng vào |
| Rối giấy | Sói | Đi theo đàn, máu ít |
| Đèn lồng ma | Cung thủ | Đứng xa bắn chậm |
| Sư tử đá | Hổ | Báo đòn rồi vồ thẳng |
| Chuông nứt | Kẻ ôm thuốc nổ | Chết thì nổ sau khi báo đòn |
| Mõ gỗ | Lính đánh trống lệnh | Tăng tốc quái ở gần |
| Chum Tổ | Trại Chủ Hắc Lâm | Gọi lâu la |
| Hoa Đăng Nương | Hồng Đăng Nương Tử | Vòng kim |
| Song Sư | Song Đao Huynh Đệ | Hai người lao chéo |
| Vô Diện Tông Sư | Giữ nguyên | Dùng chiêu đủ 5 hành |

Hành của quái hiện bằng màu khăn hoặc dây buộc, thay cho màu mắt **[Đề xuất]**.

## 9. Hình

**Dáng người cao, nền tối nhìn nghiêng, chiêu phát sáng [Bạn chọn]**, theo mẫu 1 trong trang phác thảo ngày 25-12.

- Tỉ lệ người khoảng 6 đầu, hình mịn, viền mảnh, có sáng tối. Không còn điểm ảnh.
- Vẽ bằng mã trong dự án, theo khung xương chung cho người, có đồ nghề và trang phục riêng từng nhân vật. Vẽ sẵn thành ảnh lúc tải game, đủ nét cho màn hình lớn.
- Nhân vật có hướng xuống và lên, lật trái phải. Động tác: đứng, chạy, lướt, vung tay ra chiêu.
- Mười nhân vật giữ nghề, màu và đồ nghề ở bản 1, và phải phân biệt được chỉ qua bóng dáng.
- Vũ khí mua được không đổi hình đồ nghề của nhân vật, mà đổi màu và ánh sáng theo bậc thường, quý, hiếm **[Đề xuất]**. Mỗi trang bị và bảo vật có biểu tượng riêng.
- Mỗi chiêu, buff và cường hóa có biểu tượng riêng trong cây.
- Ba cảnh Trúc Lâm, Cổ Trấn, Tuyết Sơn vẽ lại cùng kiểu.
- Khi quái đông, hiệu ứng tự giảm độ sáng và số hạt. Vùng đỏ và đạn địch luôn nằm trên chiêu của người chơi. Giữ tùy chọn giảm chớp.

## 10. Chữ và giao diện

- Chữ và hình vẽ ở độ nét thật của màn hình, không vẽ nhỏ rồi phóng to.
- Phông Be Vietnam Pro, đóng gói kèm game, ghi giấy phép OFL trong `CREDITS.md` **[Đề xuất]**.
- Ở cửa sổ 1280x720, chữ nhỏ nhất 14 px, chữ nội dung từ 16 px. Chữ sáng trên nền tối, tương phản ít nhất 4,5:1.
- Trong trận hiện: máu, màn và thời gian, vàng, kinh nghiệm, các chiêu đang có, hai ô buff kèm hình chuột trái và phải.
- Mọi trang ngoài trận dùng được bằng chuột và bàn phím như bản 1.

## 11. Cột mốc và lưu trữ

- A Linh mở khi đưa một chiêu lên cấp 10, thay cho ghép chiêu **[Đề xuất]**. Các điều kiện khác giữ nguyên.
- Giữ nhân vật đã mở, kỷ lục, bảng thắng, số quái đã hạ, cài đặt và lịch sử bảo vật cũ. Không chuyển lịch sử thành sức mạnh.
- **[Bạn chọn]** Trang **Bộ sưu tập** ghi các bộ đồ đã thu thập và bảo vật. Chỉ xem, không rút đồ hoặc thưởng chỉ số.
- **[Đã nghe]** Dùng chung cho mọi nhân vật. Tách **đã sưu tầm đủ** (từng có đủ 5 món khác nhau qua nhiều ván) và **đã kích hoạt trọn bộ** (mặc cả 5 cùng lúc trong một ván, ghi nhân vật đầu tiên). Ghi ngay khi nhận hoặc mua thành công; bán lại, chết hay bỏ cuộc không xóa lịch sử. Nhìn thấy, khóa món, mua thất bại, nhặt trùng hoặc thử trong sân tập không tăng số món.

## 12. Ràng buộc kỹ thuật

- Theo AGENTS.md: không viết chú thích, tối đa 500 dòng mỗi file, `src/` chia thư mục theo mảng.
- Luật cây, kinh nghiệm, cửa hàng, buff và bảo vật nằm ngoài Phaser và có kiểm thử. Con số nằm trong file dữ liệu.
- 60 khung hình/giây với 300 quái trên laptop phổ thông.
- Bot và bộ cân bằng viết lại cho cách chơi mới: bot biết ngắm, bật buff, nâng cây, mua đồ.

## 13. Để người dựng quyết

Con số sát thương, giá, lượng kinh nghiệm và vàng; danh sách 25 trang bị trong khuôn mục 7; mức tăng từng cấp; bố cục chi tiết các trang; cách vẽ và lưu ảnh.

## 14. Thế nào là xong

**Chặng 1:** sân tập học được hết cây Trương Cổ. Chơi được màn 1-5 với Trương Cổ từ menu đến khi hạ boss, theo đủ mục 4, 5, 7, 9, 10, 11. Hạ boss xong, bảo vật còn trong Bộ sưu tập sau khi tải lại trang nhưng không có tác dụng ở ván mới. Kiểm thử đạt, bản đóng gói mở không lỗi. Chủ dự án chơi và đồng ý.

**Chặng 2:** 10 nhân vật và 3 chế độ chơi trọn 20 màn. Thắng được khi chưa có bảo vật nào **[Đã nghe]**. Trong bộ cân bằng, bot không mang bảo vật thắng ít nhất một trong số ván thử với mỗi lối của mỗi phái ở Chính Tông, và với mỗi nhân vật ở Dung Hợp và Loạn Võ **[Đề xuất]**. Không còn hình, tiệm và luật ghép của bản 1.

## Phụ lục A. Mười cây

Chiêu là chiêu có sẵn ở bản 1. Tên lối, buff và cường hóa là **[Đề xuất]**.

| Phái | Gốc | Buff chung | Tuyệt chiêu |
|---|---|---|---|
| Thiết Sơn | Chấn Chung Kích | Đồng Thân: thêm giáp | Vạn Đinh |
| Phi Vân | Hồi Yến Đao | Khinh Thân: chạy nhanh hơn | Lạc Vũ Đao |
| Thanh Đằng | Độc Vụ | Bách Thảo: hồi máu dần | Bạo Nang |
| Bách Linh | Gọi Báo | Thú Hồn: thú đánh đau hơn | Linh Mộc |
| Hàn Nguyệt | Nguyệt Nha | Nguyệt Quang: thêm chí mạng | Kiếm Vũ |
| Triều Âm | Nộ Triều | Thủy Dưỡng: hút máu | Vũ Đạn |
| Xích Diệm | Pháo Lôi | Hưng Phấn: ra chiêu nhanh hơn | Thiên Hoa |
| Phần Tâm | Liệt Quyền | Cuồng Nộ: đánh đau hơn, giảm giáp | Nhiên Huyết |
| Huyền Lôi | Liên Lôi | Tụ Lôi: đánh đau hơn | Thiên Kiếp |
| Hoàng Sa | Lưu Sa | Giáp Cát: khiên chặn sát thương | Sa Nhẫn |

| Phái | Lối | Chiêu | Buff | Cường hóa |
|---|---|---|---|---|
| Thiết Sơn | Khiên | Thiết Bích | Phản Chấn: phản sát thương mạnh hơn | Dày Chuông: khiên chặn nhiều hơn |
| | Búa | Lạc Chùy | Nung Đỏ: chiêu trúng gây cháy | Chùy Kép: thêm búa |
| Phi Vân | Xa | Xuyên Vân | Ưng Nhãn: thêm tầm và chí mạng | Song Phi: thêm phi đao |
| | Gần | Ảnh Đao | Vũ Bộ: ra chiêu nhanh hơn | Đao Màn: thêm đao xoay |
| Thanh Đằng | Rễ | Triền Căn | Địa Căn: thêm giáp, quái gần bị chậm | Rễ Sâu: vùng rễ rộng hơn |
| | Lá | Phi Diệp | Thúc Độc: độc phát nhanh gấp đôi | Lá Kép: thêm lá |
| Bách Linh | Ưng | Gọi Ưng | Săn Mồi: thêm chí mạng | Ưng Đàn: thêm ưng |
| | Ong | Ong Đàn | Mật Ngọt: hút máu | Nọc Ong: ong gây độc |
| Hàn Nguyệt | Sương | Sương Vực | Hàn Khí: chiêu trúng làm chậm | Sương Dày: vùng rộng hơn |
| | Trụ | Băng Trụ | Ngưng Băng: đánh đau hơn lên quái đang chậm | Trụ Đôi: thêm trụ |
| Triều Âm | Xoáy | Oa Lưu | Triều Dâng: chiêu phủ rộng hơn | Xoáy Sâu: xoáy kéo dài hơn |
| | Roi | Thủy Tiên | Lướt Sóng: chạy nhanh, lướt hồi nhanh | Roi Dài: roi vươn xa hơn |
| Xích Diệm | Lửa | Hỏa Lộ | Phong Hỏa: chạy nhanh, lửa cháy lâu hơn | Lộ Rộng: vệt lửa rộng hơn |
| | Rắn | Hỏa Xà | Châm Ngòi: chiêu trúng gây cháy | Song Xà: thêm rắn |
| Phần Tâm | Cước | Hỏa Cước | Truy Phong: ra chiêu và chạy nhanh hơn | Cước Dài: đá rộng hơn |
| | Tâm | Tâm Diệm | Bất Khuất: không thể gục khi đang bật | Diệm Huyết: Tâm Diệm hút máu |
| Huyền Lôi | Trống | Lôi Trống | Trống Trận: ra chiêu nhanh hơn | Dư Âm: sóng trống dội thêm lần nữa |
| | Phù | Trấn Phù | Hộ Thân Phù: giảm sát thương nhận vào | Dẫn Lôi: bùa nổ gọi thêm sét |
| Hoàng Sa | Bão | Sa Bạo | Cát Mù: quái gần bị chậm | Bão Kép: thêm cột bão |
| | Đá | Thạch Trận | Vững Núi: thêm giáp, đánh đau hơn | Đá Dày: thêm đá |
