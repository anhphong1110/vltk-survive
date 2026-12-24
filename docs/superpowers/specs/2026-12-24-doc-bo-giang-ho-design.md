# Độc Bộ Giang Hồ: bản thiết kế

Ngày: 2026-12-24. Trạng thái: đã duyệt.

Ký hiệu: **[Bạn chọn]** là điều chủ dự án đã quyết. **[Đề xuất]** là phần người thiết kế điền vào, có thể sửa.

## 1. Mục đích

Game sinh tồn qua màn trên trình duyệt, chủ đề kiếm hiệp, làm cho chủ dự án và bạn bè chơi. **[Bạn chọn]**

- Gợi lại kỷ niệm về game kiếm hiệp ngày xưa.
- Chơi xong một ván là muốn chơi tiếp: khám phá cột mốc, qua màn, thử hết nhân vật.
- Niềm vui chính là phối võ công các phái thành những build khác nhau.

## 2. Phạm vi

**Mục tiêu:** 10 phái, 10 nhân vật, 40 chiêu, 3 chế độ, 20 màn, 4 boss, cột mốc mở khóa, lưu trên trình duyệt.

**Không làm ở bản này:** chơi chung qua mạng, tài khoản, bảng xếp hạng chung, chế độ vô tận, điều khiển cảm ứng, nạp tiền.

**Điều phải tránh:**
- Sao chép Võ Lâm Truyền Kỳ hoặc game khác. Tên, nhân vật, môn phái, chiêu, hình, bản đồ, giao diện, nhạc và âm thanh đều là bản gốc, trừ cảnh vật và tiếng động lấy từ bộ có giấy phép (mục 8). Không dùng, trích xuất hay vẽ lại tài nguyên từ jxdocs.
- Các nhân vật chơi giống nhau.
- Hiệu ứng che mất đòn sắp đánh khiến người chơi chết oan.

## 3. Cách dựng

| Cách | Được | Mất |
|---|---|---|
| **Phaser + TypeScript [Bạn chọn]** | Có sẵn va chạm, âm thanh, điều khiển, vẽ bằng WebGL | Tải nặng hơn, theo cách tổ chức của Phaser |
| PixiJS + tự viết | Vẽ nhanh, dễ tinh chỉnh | Tự làm nhiều hệ thống |
| Canvas thuần | Nhẹ nhất | Dễ giật khi hiệu ứng dày |

Chọn Phaser vì dồn được công sức vào nội dung và cân bằng. Đóng gói bằng Vite thành trang web tĩnh **[Đề xuất]**.

## 4. Một ván

1. Chọn chế độ, rồi chọn nhân vật. Bắt đầu với chiêu số 1 của phái và 0 bạc.
2. Sống sót đến hết giờ. Màn 1 dài 30 giây, tăng dần đến 60 giây từ màn 7 **[Đề xuất]**.
3. Quái chết rơi bạc, đi gần thì tự hút. Hết màn, bạc còn trên sân được thu về và máu hồi đầy.
4. Vào tiệm, rồi sang màn kế.
5. Màn 5, 10, 15, 20 có boss. Màn boss kết thúc khi boss chết, không tính giờ.
6. Hạ boss màn 20 là thắng và kết thúc ván **[Bạn chọn]**. Hết máu là thua.

Đóng trang giữa ván thì mất ván đó, tiến trình mở khóa vẫn còn **[Đề xuất]**.

### Sân đấu [Bạn chọn: rộng vừa]

- Rộng khoảng 1,5 lần màn hình mỗi chiều, có biên cố định, camera đi theo nhân vật.
- Chiêu "khắp màn hình" phủ phần đang nhìn thấy, không phủ cả sân.
- Quái xuất hiện ngoài tầm nhìn hoặc có dấu báo trước, không hiện ngay trên người chơi.
- Khi boss ở ngoài màn hình, có mũi tên ở mép báo hướng.

### Điều khiển [Bạn chọn: di chuyển + khinh công]

- WASD hoặc phím mũi tên để di chuyển. Chiêu tự nhắm và tự đánh.
- Space để lướt: 0,2 giây, không nhận sát thương khi lướt, hồi 3 giây.
- Esc để tạm dừng.

### Tiệm

- 4 món mỗi lượt, gồm chiêu và trang bị. Đổi hàng tốn bạc, giá tăng sau mỗi lần đổi trong cùng một tiệm.
- Khóa được món để giữ sang tiệm sau. Bán chiêu được nửa giá.
- Mang tối đa 6 chiêu, được trùng nhau. Hai chiêu giống nhau cùng cấp ghép thành một chiêu cấp cao hơn, tối đa cấp 4.
- Trang bị không giới hạn số lượng, chỉ cộng chỉ số. Bản đầu có 20 món.

Chỉ số: máu, giáp, sát thương, tốc đánh, tầm đánh, tốc chạy, chí mạng, hút máu, hồi khinh công, may mắn.

## 5. Ba chế độ [Bạn chọn: có cả ba]

| Chế độ | Chiêu bán trong tiệm | Nội công | Cộng hưởng phái | Tương sinh |
|---|---|---|---|---|
| Chính Tông | Chỉ phái mình | Có | Có | Không |
| Dung Hợp | 50% phái mình, 50% phái khác | Có | Có | Có |
| Loạn Võ | Mọi chiêu, tỉ lệ bằng nhau | Không | Không | Có |

Cả ba mở từ đầu và lưu kỷ lục riêng. Dung Hợp là chế độ được cân bằng kỹ nhất.

- **Cộng hưởng phái:** đếm số ô chiêu cùng phái, kể cả trùng. Mốc 2, 4, 6 cho +10%, +25%, +50% sát thương của phái đó.
- **Tương sinh** (Kim > Thủy > Mộc > Hỏa > Thổ > Kim): mỗi cặp hành kề nhau đang mang cho +8% sát thương toàn bộ, tối đa 5 cặp.
- **Tương khắc** (Kim > Mộc > Thổ > Thủy > Hỏa > Kim): chiêu đánh quái thuộc hành bị khắc gây +25% sát thương. Áp dụng ở mọi chế độ.

## 6. Phái, nhân vật và chiêu [Đề xuất, trừ số lượng 10 phái]

Chiêu đầu tiên trong mỗi hàng là chiêu khởi đầu.

| Phái (hành) | Nhân vật | Nội công | Bốn chiêu |
|---|---|---|---|
| Thiết Sơn Môn (Kim) | Lục Trấn Nhạc, thợ rèn mang khiên chuông | Phản 30% sát thương nhận vào | Chấn Chung Kích: sóng quanh mình. Thiết Bích: khiên chặn đòn. Lạc Chùy: búa rơi. Vạn Đinh: đinh bắn tỏa |
| Phi Vân Lâu (Kim) | Tô Yến, người đưa thư | Càng đứng xa càng đánh đau | Hồi Yến Đao: đao bay về. Xuyên Vân: phi đao xuyên hàng. Mãn Thiên Vũ: mưa đao. Ảnh Đao: đao xoay quanh mình |
| Thanh Đằng Cốc (Mộc) | Mạc Thanh Đằng, thầy thuốc | Độc cộng dồn không giới hạn | Độc Vụ: vũng độc. Triền Căn: rễ trói. Bạo Nang: nang độc nổ. Phi Diệp: lá độc đuổi mục tiêu |
| Bách Linh Trại (Mộc) | A Linh, người gọi thú | Thú gọi ra đánh nhanh hơn 30% | Gọi Báo: báo vồ. Gọi Ưng: ưng bổ nhào. Ong Đàn: bầy ong. Linh Mộc: cây thần hồi máu |
| Hàn Nguyệt Các (Thủy) | Bạch Sương, kiếm khách | Đánh quái đang chậm dễ chí mạng | Nguyệt Nha: trăng khuyết băng, vỡ thành mảnh. Sương Vực: vùng chậm. Băng Trụ: cột băng. Kiếm Vũ: kiếm khí tỏa tròn |
| Triều Âm Đảo (Thủy) | Hải Triều, ngư phủ | Hút máu gấp đôi | Nộ Triều: sóng đẩy lùi. Oa Lưu: xoáy nước. Thủy Tiên: roi nước. Vũ Đạn: giọt nước nảy |
| Xích Diệm Trại (Hỏa) | Hồng Lạc, thợ pháo hoa | Quái đang cháy chết thì nổ | Pháo Lôi: pháo nổ lan. Hỏa Lộ: vệt lửa dưới chân. Hỏa Xà: rắn lửa. Thiên Hoa: pháo hoa rơi khắp màn hình |
| Phần Tâm Đường (Hỏa) | Đoàn Liệt, võ sĩ | Càng ít máu càng đánh nhanh | Liệt Quyền: đấm liên hoàn. Hỏa Cước: đá vòng. Nhiên Huyết: tốn máu, nổ lớn. Tâm Diệm: lửa quanh mình |
| Huyền Lôi Quán (Thổ) | Trương Cổ, đạo sĩ mang trống đồng | Chiêu nảy trúng thêm 3 mục tiêu | Liên Lôi: sét nảy. Trấn Phù: bùa nổ. Lôi Trống: sóng trống. Thiên Kiếp: sét đánh khắp màn hình |
| Hoàng Sa Bảo (Thổ) | Sa Mạn, người dẫn đường sa mạc | Có khiên cát, tự hồi khi không trúng đòn | Lưu Sa: hố hút quái. Sa Bạo: bão cát xoay. Thạch Trận: đá mọc. Sa Nhẫn: lưỡi cát |

**Chỉ số gốc [Đề xuất]:** mỗi nhân vật có máu, giáp, tốc chạy, tầm đánh và tốc đánh ban đầu khác nhau, áp dụng ở cả ba chế độ. Nhờ vậy nhân vật vẫn khác nhau trong Loạn Võ, nơi không có nội công.

**Nội công tác động theo loại hiệu ứng, không theo phái [Đề xuất]:** mỗi chiêu gắn nhãn như nảy, độc, cháy, chậm, triệu hồi, hút máu. Nội công có tác dụng với mọi chiêu mang nhãn phù hợp. Ví dụ, nội công của Trương Cổ cho mọi chiêu nảy thêm 3 mục tiêu, kể cả Vũ Đạn.

Chiêu mạnh lên theo cấp bằng cách **đổi hình**, không chỉ tăng số: cấp 2 rộng hơn hoặc thêm tia, cấp 3 thêm hiệu ứng phụ, cấp 4 thêm một tầng nổ.

## 7. Quái và boss [Đề xuất]

Quái là đồ vật và cảnh vật thành tinh, có 5 hành, màu mắt cho biết hành.

- **Chum tinh:** chạy thẳng vào người chơi.
- **Đèn lồng ma:** đứng xa bắn đạn chậm.
- **Rối giấy:** đi theo đàn, máu ít.
- **Sư tử đá:** báo đòn rồi húc thẳng.
- **Chuông nứt:** chết thì nổ sau khi báo đòn.
- **Mõ gỗ:** tăng tốc cho quái ở gần.

Boss: màn 5 **Chum Tổ** (đẻ chum con), màn 10 **Hoa Đăng Nương** (vòng đạn), màn 15 **Song Sư** (hai sư tử húc chéo), màn 20 **Vô Diện Tông Sư** (dùng chiêu của đủ 5 hành).

Mọi đòn nặng đều có vùng đỏ báo trước ít nhất 0,7 giây.

## 8. Hình và âm thanh

- Kiếm hiệp cổ điển: góc nhìn chéo, pixel chi tiết, nền trầm, chiêu phát sáng **[Bạn chọn]**. Mỗi hành một màu: Kim vàng nhạt, Mộc lục, Thủy lam, Hỏa cam, Thổ hổ phách.
- Chiêu phủ kín màn hình ngay từ đầu, sét giật liên tục, quái ngã hàng loạt **[Bạn chọn]**. Vì vậy màn 1 đã có nhiều quái máu thấp, và chiêu khởi đầu đã đánh diện rộng.
- Thứ tự vẽ: nền, xác quái, quái, nhân vật, chiêu, đòn của địch, vùng đỏ, giao diện.
- Tùy chọn: giảm chớp sáng, tắt rung màn hình, âm lượng nhạc và tiếng động.
- Nguồn hình kết hợp **[Bạn chọn]**: nhân vật, quái, boss, chiêu và giao diện là thiết kế mới, tạo từ mã nguồn trong dự án. Mỗi nhân vật có 4 hướng, gồm đứng, chạy và lướt.
- Cây, đá, nhà, nền đất và tiếng động được lấy từ bộ có giấy phép cho dùng lại, ưu tiên CC0, chỉnh màu cho khớp. Mỗi bộ ghi tên, tác giả, link và giấy phép trong `CREDITS.md`. Không rõ giấy phép thì không dùng.
- Làm mẫu trước 1 nhân vật, 1 loại quái và 1 cảnh. Chủ dự án duyệt mẫu rồi mới vẽ hàng loạt **[Đề xuất]**.
- Nhạc nền tổng hợp bằng mã, giai điệu mới. Có thể thay bằng file thu âm có quyền sử dụng về sau.
- Ba cảnh: Trúc Lâm (màn 1-7), Cổ Trấn (8-14), Tuyết Sơn (15-20).

## 9. Cột mốc và lưu trữ [Đề xuất]

Ban đầu mở 3 nhân vật: Trương Cổ, Bạch Sương, Lục Trấn Nhạc.

| Mở | Điều kiện |
|---|---|
| Hồng Lạc | Hạ 1.000 quái, tính cộng dồn |
| Tô Yến | Qua màn 5 |
| Mạc Thanh Đằng | Qua màn 10 |
| A Linh | Ghép được một chiêu cấp 3 |
| Hải Triều | Qua màn 15 |
| Đoàn Liệt | Hạ một boss khi còn dưới 30% máu |
| Sa Mạn | Thắng một ván |

Trang Cột Mốc hiện điều kiện, tiến độ, và bảng thắng 10 nhân vật x 3 chế độ. Nhân vật chưa mở vẫn hiện điều kiện. Chiêu của mọi phái có trong tiệm từ đầu, không cần mở nhân vật.

Dữ liệu lưu trong localStorage, có số phiên bản. Dữ liệu hỏng thì bắt đầu lại và báo cho người chơi.

## 10. Ràng buộc kỹ thuật

- Theo AGENTS.md: không viết chú thích, tối đa 500 dòng mỗi file, `src/` chia thư mục theo mảng.
- Chỉ số phái, chiêu, quái, màn và trang bị nằm trong file dữ liệu riêng.
- Luật chơi (sát thương, cộng hưởng, tiệm, ghép chiêu, mở khóa) tách khỏi Phaser để kiểm thử tự động.
- Mục tiêu 60 khung hình/giây trên laptop phổ thông với 300 quái. Quái, đạn và hiệu ứng được tái sử dụng thay vì tạo mới. Khi máy chậm, giảm hạt trang trí trước.
- Chạy trên Chrome, Safari, Firefox, Edge bản mới. Giao diện tiếng Việt.

## 11. Để người dựng quyết

Con số cân bằng cụ thể, giá bạc, công thức tăng độ khó, danh sách 20 trang bị, bố cục chi tiết các màn hình phụ, nơi đăng trang web.

## 12. Thế nào là xong

- Chơi trọn một ván từ menu đến thắng hoặc thua, ở cả ba chế độ.
- Cả 10 nhân vật chơi được, 40 chiêu hoạt động và ghép được đến cấp 4.
- Cột mốc và kỷ lục còn nguyên sau khi tải lại trang.
- Kiểm thử luật chơi đạt, bản đóng gói mở được trên trình duyệt không báo lỗi.
