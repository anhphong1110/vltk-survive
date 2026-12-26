# Võ Nhân — Trúc Lâm chân thực, chặng 1

**Trạng thái:** Đã duyệt thiết kế ngày 25/12/2026 để lập kế hoạch bản HTML chuyển động. Chưa duyệt bộ hình chuyển động hay cho phép thay hình trong game.

## Mục tiêu

Người chơi muốn cảm giác võ hiệp chân thật nhất có thể và được xem hình chọn cho game trước khi sửa mã. Dáng người, sức nặng vũ khí, chất vải, nền đá và ánh sáng phải thuyết phục cả khi thu nhỏ. Khi đông quái, vẫn phải nhận ra Trương Cổ, phân biệt địch và đồng minh, thấy mũi tên và vùng cần né. Không biến một cảnh minh họa đẹp thành nền có sẵn người hoặc chiêu đứng yên.

Áp dụng cho bản chơi thử Chính Tông, Trương Cổ, màn 1–5 và sân tập. Giữ luật chơi, tên, chỉ số, nhịp đánh, phạm vi chiêu, vùng va chạm, ngắm chuột, camera, điều khiển, âm thanh và bản lưu. Không mở chặng mới, thêm thời tiết ngẫu nhiên, đổi góc máy hay chuyển sang game 3D.

**Bổ sung khi duyệt kế hoạch:** Người chơi muốn nhìn ô chiêu và lúc thi triển nhớ tới Côn Lôn trong Võ Lâm 1 trên PC. Giữ người và cảnh chân thực, nhưng không lấy độ giống ảnh chụp làm thước đo cho kỹ năng. Giữ tên Trương Cổ, phái Huyền Lôi, trượng và lối Trống. Các liên hệ với Côn Lôn dưới đây là gợi ý mỹ thuật để duyệt, không phải đổi phái hay chuyển nguyên chiêu.

## Các phương án đã cân nhắc

| Cảnh | Được và mất |
| --- | --- |
| A · Nắng cả chặng | Dễ đọc nhất, nhưng trận trùm không có thay đổi không khí. |
| B · Mưa đêm cả chặng | Sét nổi bật, nhưng nền ướt dễ lẫn với tên bắn và quái ở mép rừng. |
| **C · Người dùng chọn** | **Màn 1–4 ban ngày, màn 5 mưa đêm.** Tạo tương phản khi gặp trùm, cần hai bản ánh sáng cho cùng địa hình. |

| Trương Cổ | Được và mất |
| --- | --- |
| A · Mặt trước/sau kết hợp lật ngang | Tái dùng cách vẽ hiện tại, ít khung hơn, thiếu dáng nhìn ngang thật sự. |
| **B · Người dùng chọn** | **Tám hướng theo con trỏ.** Cần thêm tư thế, đổi lại hướng nhìn và tay ra chiêu bám hướng ngắm tự nhiên hơn. |

**Người dùng chọn bước chân độc lập** thay vì dùng chung một dáng chạy cho mỗi hướng ngắm. Tốn thêm khung nhưng tránh cảm giác trượt chân khi lùi hoặc đi ngang. Áp dụng cả lúc vừa chạy vừa ra chiêu. Ví dụ: ngắm phải, đi trái thì mặt và trượng vẫn hướng phải, chân bước lùi sang trái.

Các chi tiết dưới đây là đề xuất thiết kế, không phải những lựa chọn người dùng đã duyệt riêng.

## Bộ hình để duyệt

Bản HTML 01 trên máy làm việc: `.superpowers/brainstorm/30879-1798195344/content/vo-nhan.html`. Bốn bảng PNG bên cạnh là hình ý tưởng mới, chưa phải tệp chạy trong game. Thư mục này không nằm trong bản phát hành. Nếu không có bản cục bộ, dùng mô tả dưới đây để dựng lại mẫu và xin duyệt, không mặc định một mẫu thay thế đã được chấp thuận.

- `truc-lam.png`: cùng lối đá cũ, tre hai bên, lá rụng và khoảng sân thoáng. Nắng xiên vàng nhạt, bóng tre xanh ô liu. Đêm xanh lạnh, đá ướt, ít đốm đèn ấm ở rìa. Sân tập dùng ban ngày.
- Trương Cổ tóc búi, áo ngà, đai đất son, trượng đồng làm điểm nhận diện. Thay cách thể hiện dùi trống hiện tại bằng trượng, gọi trống khi đánh Lôi Trống. Giữ dấu hiệu phân biệt không trang bị và ba phẩm chất vũ khí trên trượng. Không thay cả bộ quần áo theo từng món đồ.
- Thổ phỉ mang đao và khăn, sói xám dáng thấp, cung thủ có cung dài và bao tên, Trại Chủ Hắc Lâm vai phủ lông, giáp phiến và rìu nặng. Phân biệt ngũ hành bằng mảng màu đủ lớn trên khăn, đai hoặc vòng cổ, không nhuộm toàn thân. Lâu la từ Hổ Phù có dấu hiệu đồng minh riêng. Giữ cách quay quái hiện tại; tám hướng chỉ áp dụng cho Trương Cổ.
- `chieu-thuc.png`: Liên Lôi là tia xanh trắng nối lần lượt các mục tiêu; Trấn Phù là phù vàng son giáng đúng điểm, bụi đá ngắn; Lôi Trống là sóng hổ phách từ chân người đánh, cuốn lá ở vành; Thiên Kiếp là các tia riêng đánh từ trên xuống, không tẩy trắng toàn cảnh. Hình minh họa không thêm đẩy lùi hay đổi thời tiết theo chiêu.
- `vo-cong.png`: chín ô theo thứ tự từng hàng: Liên Lôi, Tụ Lôi, Thiên Kiếp / Lôi Trống, Trống Trận, Dư Âm / Trấn Phù, Hộ Thân Phù, Dẫn Lôi. Đây là thứ tự trên bảng ảnh, không phải bố cục cây mới. Phân biệt ba buff bằng điện tụ, nhịp trống và màn phù bảo vệ; Dư Âm lặp sóng, Dẫn Lôi gọi sét tại điểm nổ.
- `trang-bi.png`: năm hàng vũ khí, áo, mũ, giày, trang sức; mỗi hàng năm món theo thứ tự `GEAR` trong `src/data/gear.ts` tại thời điểm thiết kế. Ghép theo ID ổn định, không lấy vị trí cửa hàng làm khóa. Hổ Phù Hắc Lâm là hổ đồng đúc riêng. Không dùng lại ảnh trống hay bùa làm đồ bán.
- Tông giao diện: nền xanh đen mờ, viền đồng, chữ ngà. Áp dụng cho khung, biểu tượng, tiền rơi, thanh trong trận và các màn hiện có từ menu, chọn nhân vật đến Võ Công, Cửa Hàng, cột mốc và kết quả. Giữ chữ tiếng Việt, vị trí nút, trạng thái khóa, lựa chọn bàn phím, hồi chiêu và so sánh chỉ số. Không đổi bố cục để giống trang duyệt.

### Ký ức Côn Lôn: phần cần so sánh trong bản 02

Tra cứu [Võ Lâm 1 VNG → Côn Lôn](https://admin.jxdocs.com/resource-monitor/vltk) và [cách phân lớp kỹ năng](https://admin.jxdocs.com/bai-viet/158). Chỉ dùng tên và ID dưới đây để tìm ví dụ tham khảo. Cột cuối là cách thể hiện mới đề xuất cho Võ Nhân, không phải mô tả chính xác hình gốc.

| Võ Nhân | Mốc tham khảo | Biểu tượng → lúc thi triển |
| --- | --- | --- |
| Liên Lôi | Thiên Tế Tấn Lôi · 172 | Nét sét gãy trên nền chàm → đầu trượng lóe nhỏ, tia bật từng chặng, điểm trúng tắt nhanh. |
| Thiên Kiếp | Ngũ Lôi Chánh Pháp · 182, Lôi Động Cửu Thiên · 375 | Mây nén trên cụm lôi dọc → từng cột sét đánh xuống tách bạch, vệt điện ngắn dưới chân. |
| Trấn Phù, Hộ Thân Phù, Dẫn Lôi | Khí Tâm Phù · 181, Thanh Phong Phù · 171 | Ấn son trên giấy vàng, phân biệt bằng mũi giáng, vòng che và nét rạn → phù hiện, đóng ấn hoặc xoay quanh người, tan theo tác dụng. |
| Tụ Lôi, Lôi Trống, Trống Trận, Dư Âm | Cuồng Lôi Chấn Địa · 179 gợi ý cho lôi lan mặt đất | Điện tụ, mặt trống, dùi chéo, vòng đôi → nhấn nhịp bằng nét sáng ở chân thay vì phủ sương sáng lên người. Trống là dấu riêng của Huyền Lôi. |

Đề xuất vẽ mới với ít mảng màu, nét sáng dứt khoát, nền tối có khoảng trống và một dấu chính đọc được ở 22 px. So với hình chi tiết của bản 01 ngay cạnh nhau. Duyệt trước hai cặp biểu tượng và chuyển động Liên Lôi, Thiên Kiếp ở tốc độ thật, cả trên nắng lẫn mưa, rồi mới nhân phong cách ra bảy ô còn lại. Người chơi đánh giá độ thân thuộc; không lấy tỷ lệ giống hình gốc làm tiêu chí. Không sao lại bố cục đặc trưng, đường nét, khung chuyển động hoặc tệp của trò chơi tham khảo.

## Bản duyệt tiếp theo, trước khi sửa game

Làm trang HTML độc lập, có thể mở lại cùng tệp hình cục bộ. Không nối vào game. Đặt mẫu ở đúng tỷ lệ khung chơi 640 × 360 bên cạnh hình phóng lớn. Cho đổi giữa hai nền, chọn hướng ngắm và hướng di chuyển riêng, thử năm động tác; có phát, dừng và xem từng khung. Cho xem vừa lùi vừa đánh, bước ngang trái/phải, đi chéo, đổi hướng khi đang chạy và lướt. Dùng chính các khung dự kiến đưa vào game, không xoay một ảnh đứng thay cho chuyển động.

Cho xem quái, trùm, đồng minh, dấu ngũ hành, cảnh đông có tên và vùng báo đòn trên cả hai nền. Có mẫu chuyển động bốn chiêu với mốc cấp 1/4/7/10, ba buff và hai cường hóa. Hiển thị chín ô ở cỡ 22 px lẫn phóng lớn, đủ 25 món, Hổ Phù, mẫu thanh trong trận, menu, cây và cửa hàng. Ghi rõ hình nào còn tạm hoặc thay đổi so với bản 01. Không coi việc chọn C và B là duyệt từng hình. Đợi người dùng duyệt hình thực tế trước khi tích hợp.

## Ràng buộc khi tích hợp

- Giữ Phaser và mô phỏng hiện tại. Dùng nền riêng không người, bộ khung có nền trong suốt và hiệu ứng theo sự kiện thật. Không cắt cả cảnh làm nhân vật, không phát video chiêu cố định. JXDocs và Mộng Chí Tôn offline chỉ để tham khảo cách phân loại và chuyển động. Dùng hình tự tạo hoặc có quyền sử dụng; ghi nguồn trong `CREDITS.md` và cập nhật mô tả hình trong README khi thay hình.
- Sân 960 × 540, camera 640 × 360. `waveDef` đang trả cùng `trucLam` cho cả năm màn. Chọn biến thể hiển thị theo màn ngay từ khung đầu, không chỉ theo tên cảnh. Không để mưa sót khi chơi lại hoặc vào sân tập. Giữ đường và rìa tre trùng nhau, không thêm chướng ngại giả. Mưa mảnh sau nhân vật, dừng khi tạm nghỉ.
- Tám hướng cách đều 45°, tâm là bốn trục và bốn đường chéo. Giữ hướng trước khi con trỏ ở tâm hoặc dao động sát ranh giới. Chỉ làm tròn hướng vẽ, không làm tròn đường ngắm hay di chuyển. Động tác gồm đứng, chạy, lướt, thi triển, vừa chạy vừa thi triển. Giữ nhịp hiện tại: 4/8/1/3/8 khung tương ứng; không khởi động lại bước chạy khi đổi hướng hay ra chiêu. Giữ tay cầm trượng nhất quán, chân chạm đất, bóng, đỉnh đầu và điểm phát chiêu đúng vị trí. Vệt lướt theo hướng di chuyển.
- Khi chạy, lấy dịch chuyển thực của nhân vật trên sân, không lấy chuyển động camera hay chỉ nhìn phím bấm. So với hướng ngắm để thể hiện bước tới, lùi, ngang trái và ngang phải. Hướng chéo phối hợp các bước liền kề. Khi bị chặn đứng ở biên sân thì chân dừng. Có thể ghép lớp thân trên và chân đồng bộ ở hông hoặc dựng sẵn khung hoàn chỉnh; không lật cả thân theo chân, không tua ngược động tác ra chiêu.
- Tách hiệu ứng khỏi nền. Dùng điểm trúng, thời điểm, bán kính và số lần nảy từ mô phỏng. Cấp 4 đổi hình, 7 thêm lớp, 10 thêm nổ theo từng chiêu hiện có. Không che tín hiệu địch hay chữ. Tôn trọng giảm chớp, tắt rung và chế độ giảm tải: bớt mưa, phản sáng và hạt trang trí trước, không bỏ cảnh báo hay mục tiêu.
- Nạp tài nguyên cục bộ dùng được khi triển khai trong thư mục con. Chuẩn bị khung dùng chung trước trận, không dựng lại bộ ảnh từng khung hoặc cho từng con quái. Giữ mục tiêu hiện có 60 khung/giây với 300 quái trên laptop phổ thông. Đo riêng ngày và đêm, ghi cấu hình và kết quả thực tế, không suy tốc độ từ ảnh mẫu.

## Điều kiện nghiệm thu

1. Người dùng duyệt bản hình chuyển động độc lập trước khi sửa game. Nếu còn thiếu hình, chỉ rõ phần thiếu, không tự coi ảnh tĩnh là đạt.
2. Kiểm tra đủ khóa hình theo ID, hướng, động tác, phẩm chất; đổi hướng không giật ở ranh giới. Thử tám hướng ngắm với tám hướng chạy, cả khi ra chiêu: chân đi theo đường chạy, trượng theo mục tiêu, không mất nhịp khi chuyển thế. Kiểm tra màn 4 → 5, chơi lại và sân tập không giữ sai ánh sáng.
3. Đối chiếu bằng mắt ở tỷ lệ chơi thật: nhận ra cung thủ, sói, đồng minh, mũi tên và vùng né cả khi Thiên Kiếp xuất hiện trong mưa. Kiểm tra giảm chớp, giảm tải và tạm dừng.
4. Các kiểm thử hành vi hiện có và bản đóng gói chạy được. Thay kỳ vọng chỉ mô tả cách vẽ cũ bằng kiểm tra hợp đồng hiển thị mới; không đổi quy tắc chiến đấu để khớp mỹ thuật.

Người thực hiện quyết định cách tạo và tách khung, định dạng nén, chia bảng ảnh, ngưỡng chống rung hướng, mật độ mưa và cách đo hiệu năng trong các ràng buộc trên. Mọi thay đổi đáng kể về diện mạo so với mẫu đã duyệt phải đưa lại vào trang duyệt.
