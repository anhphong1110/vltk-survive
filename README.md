# Võ Nhân

Game võ hiệp chơi trên trình duyệt. Một mình chống lại bầy quái: chiêu thức tự ra đòn về phía con trỏ chuột, việc của bạn là di chuyển, né, ngắm, bật buff (phép tăng sức tạm thời) đúng lúc, và giữa các màn thì luyện võ công và sắm trang bị.

## Bản hiện tại: trọn 20 màn

Bản này có:

- Một nhân vật: **Trương Cổ**, đạo sĩ phái Huyền Lôi.
- Một chế độ: **Chính Tông** (chỉ dùng chiêu của phái mình, có nội công và cộng hưởng).
- **20 màn** qua ba cảnh: Trúc Lâm (màn 1–7), Cổ Trấn (8–14), Tuyết Sơn (15–20), quái mới xuất hiện dần.
- Bốn trùm ở màn 5, 10, 15 và 20: Trại Chủ Hắc Lâm, Hồng Đăng Nương Tử, Song Đao Huynh Đệ và Vô Diện Tông Sư. Hạ trùm cuối là thắng ván.
- **Sân tập** để thử cả cây võ công và hai bộ trang bị.
- Mỗi lượt một cách đánh: chọn hướng cho chiêu đánh ở cấp 4, nhận bí kíp sau màn 2, 4, 8, 12 và 16, ghép đồ theo bộ và ngũ hành.

Chưa có trong bản này: 9 nhân vật còn lại, chế độ Dung Hợp và Loạn Võ (nút hiện "Có ở chặng sau"). Cột mốc vẫn được ghi (ví dụ qua màn 5 mở Tô Yến) nhưng nhân vật mở được chưa chọn để chơi được.

**Mỗi lượt bắt đầu tay trắng.** Cấp võ công, hướng chiêu, bí kíp, kinh nghiệm, vàng, trang bị và bảo vật chỉ thuộc lượt đang chơi; chơi lại (kể cả từ trang kết quả) là làm lại từ đầu. Thứ được giữ chỉ là lịch sử (nhân vật đã mở, cột mốc, kỷ lục, bộ sưu tập) và tùy chọn; lịch sử không cấp đồ hay sức mạnh.

### Hai lối nên chơi thử

Cả hai cùng nhánh Phong: chỉ học Thiên Tế Tấn Lôi và Cuồng Phong Sậu Điện, chưa học Thiên Lôi Chấn Nhạc. Chiêu tự ra đòn, nên khác biệt nằm ở cách bạn di chuyển (`W` `A` `S` `D`, `Space`) và rê chuột ngắm.

| Lối | Hướng của Thiên Tế Tấn Lôi + Cuồng Phong Sậu Điện | Cách chơi |
| --- | --- | --- |
| Gom đàn | Cuồng Lôi Chấn Địa + Cửu Thiên Cương Phong | Chạy vòng cho quái dồn lại, để cuồng phong kéo chúng vào, ngắm vào đám để sét nảy xa. Cửu Thiên Cương Phong không kéo được trùm. |
| Áp sát kích ấn | Túy Tiên Tá Cốt + Thiên Thanh Địa Trọc | Ngắm để Thiên Tế Tấn Lôi đóng ấn, rồi áp sát trong 4 giây cho cuồng phong (hẹp hơn) chạm quái mang ấn làm ấn nổ. Gió còn phá đạn và giảm sát thương nhận. |

1. **Sân tập, thử nhanh:** bấm `K`, nâng Thiên Tế Tấn Lôi và Cuồng Phong Sậu Điện lên cấp 4, chọn hướng (đổi lúc nào cũng được). Bấm `B` nếu muốn mặc đồ, và mặc giống nhau cho cả hai lối. Sân tập không có bí kíp.
2. **Ván thật, mỗi lối ít nhất một lượt:** muốn đổi hướng sớm thì dồn vào Thiên Tế Tấn Lôi cấp 4 rồi Cuồng Phong Sậu Điện cấp 4; nâng dàn trải thì hướng Cuồng Phong Sậu Điện đến muộn. Bí kíp chỉ có ở ván thật; ghi lại bí kíp đã nhận, vì nó cũng làm kết quả khác đi.

Máy tự chơi di chuyển y như nhau ở mọi lối nên không đánh giá được cảm giác chơi. Bạn hãy so:

- Hai lối có buộc bạn đi và ngắm khác nhau không, hay vẫn chơi y hệt?
- Dọn đàn và hạ trùm: lối nào nhanh hơn, lối nào mất máu nhiều hơn?
- Gom đàn: kéo quái lại giúp sét nảy tốt hơn hay chỉ khiến bạn bị vây?
- Kích ấn: ấn có kịp nổ không, áp sát có đáng rủi ro không?
- Trong ván thật, lựa chọn có đến đủ sớm trước trùm không?

## Cài đặt và chạy

Cần máy tính có bàn phím và chuột hoặc bàn di chuột.

1. Cài [Node.js](https://nodejs.org) phiên bản 22.14 trở lên.
2. Mở cửa sổ dòng lệnh (Terminal trên macOS, PowerShell trên Windows) và chuyển vào thư mục của game.
3. Gõ `npm install` (chỉ cần làm lần đầu, cần mạng).
4. Gõ `npm run dev`, rồi mở địa chỉ hiện ra (thường là `http://localhost:5173`) bằng trình duyệt.

Muốn dừng, bấm `Ctrl + C` trong cửa sổ dòng lệnh.

## Điều khiển

Trong trận:

| Phím | Tác dụng |
| --- | --- |
| `W` `A` `S` `D` hoặc phím mũi tên | Di chuyển |
| Rê chuột | Ngắm; nhân vật quay mặt về phía con trỏ, kể cả khi chạy lùi |
| Chuột trái hoặc `Q` | Bật buff thứ nhất |
| Chuột phải hoặc `E` | Bật buff thứ hai (trên máy Mac, `Ctrl` + bấm chuột cũng được) |
| `Space` | Lướt né theo hướng đang chạy (không trúng đòn trong chốc lát, sau đó phải chờ hồi) |
| `Esc` | Tạm dừng và mở menu; bấm lần nữa để chơi tiếp |
| `K` | Chỉ ở sân tập: mở trang Võ Công |
| `B` | Chỉ ở sân tập: mở trang Trang Bị |
| `Enter` hoặc bấm chuột | Đi tiếp khi qua màn hoặc khi gục ngã |

Con trỏ ra ngoài khung game thì hướng ngắm giữ nguyên. Game tự tạm dừng khi bạn chuyển sang cửa sổ hoặc thẻ khác.

Khi tạm dừng, menu có **Chơi tiếp**, **Tùy chọn** và **Về menu** (ở sân tập có thêm **Võ Công** và **Trang Bị**); bấm ra ngoài khung cũng là chơi tiếp. Về menu phải xác nhận: lượt chơi sẽ mất, quái đã hạ trong màn đang dở không được tính, nhân vật đã mở vẫn giữ.

Ngoài trận: chọn bằng phím mũi tên, `W` `A` `S` `D` hoặc `Tab`; xác nhận bằng `Enter`, `Space` hoặc bấm chuột. `Esc` để quay lại ở các trang chọn nhân vật, cột mốc, tùy chọn và kết quả; ở trang Võ Công và Cửa Hàng giữa hai màn, `Esc` mở menu tạm nghỉ.

Mục **Tùy chọn** cho phép giảm chớp sáng, tắt rung màn hình, chỉnh âm lượng nhạc và tiếng động.

## Đánh như thế nào

Mọi chiêu đã học tự ra liên tục, kể cả khi chưa có quái.

| Chiêu | Cách ngắm |
| --- | --- |
| Thiên Tế Tấn Lôi (chiêu gốc) | Trúng quái gần nhất trong góc hẹp quanh hướng ngắm (20 độ mỗi bên) rồi nảy sang quái khác |
| Thiên Lôi Chấn Nhạc | Giáng xuống chỗ con trỏ, xa nhất đến hết tầm |
| Cuồng Phong Sậu Điện | Cuồng phong quanh người, không cần ngắm |
| Lôi Động Cửu Thiên | Sét đánh khắp màn hình, không cần ngắm |

Buff bật lên kéo dài 6 giây, sau 15 giây kể từ lúc bật thì dùng lại được; đầu mỗi màn luôn sẵn sàng. Buff học được đầu tiên tự vào chuột trái, buff thứ hai vào chuột phải; buff thứ ba phải tự gắn ở trang Võ Công.

Hạ quái được kinh nghiệm ngay, còn vàng rơi trên sân, lại gần là tự hút (hết màn thì thu hết). Hết màn máu đầy lại. Riêng màn trùm: lâu la do trùm gọi, và quái xuất hiện sau giây thứ 60, không cho vàng hay kinh nghiệm.

**Tương khắc:** chiêu đánh quái thuộc hành bị khắc gây thêm 25% sát thương, theo vòng Kim → Mộc → Thổ → Thủy → Hỏa → Kim. Trương Cổ hành Thổ nên đánh đau hơn lên quái hành Thủy (khăn, đai hoặc vòng cổ màu xanh dương).

**Nội công** của Trương Cổ: Thiên Tế Tấn Lôi nảy thêm 3 mục tiêu. **Cộng hưởng:** tổng cấp các chiêu đánh đạt 10, 20, 30 thì sát thương tăng 10%, 25%, 50%.

## Giữa hai màn

Có hai trang, qua lại tùy ý, và nút **Vào màn** kế tiếp ở cả hai. Nút **Thông tin** cho xem chỉ số, bảo vật đang có, cộng hưởng và tương khắc.

### Võ Công: cây kỹ năng

Dùng kinh nghiệm để học và nâng cấp. Cây làm lại từ đầu mỗi lượt chơi, kinh nghiệm chưa dùng được giữ sang màn sau.

| Ô | Cấp tối đa | Mở khi |
| --- | --- | --- |
| Thiên Tế Tấn Lôi | 10 | Có sẵn cấp 1 |
| Tụ Lôi (buff: tăng sát thương) | 5 | Thiên Tế Tấn Lôi cấp 2 |
| **Lối Phong:** Cuồng Phong Sậu Điện | 10 | Thiên Tế Tấn Lôi cấp 4 |
| Trống Trận (buff: ra chiêu nhanh hơn) | 5 | Cuồng Phong Sậu Điện cấp 4 |
| Dư Âm (cường hóa: cuồng phong dội lại) | 5 | Trống Trận cấp 2 |
| **Lối Phù:** Thiên Lôi Chấn Nhạc | 10 | Thiên Tế Tấn Lôi cấp 4 |
| Hộ Thân Phù (buff: giảm sát thương nhận vào) | 5 | Thiên Lôi Chấn Nhạc cấp 4 |
| Dẫn Lôi (cường hóa: bùa nổ gọi thêm sét) | 5 | Hộ Thân Phù cấp 2 |
| Lôi Động Cửu Thiên (tuyệt chiêu) | 10 | Dư Âm hoặc Dẫn Lôi cấp 2 |

Chiêu đánh đổi hình ở cấp 4, thêm hiệu ứng ở cấp 7 và nổ thêm ở cấp 10. Riêng Thiên Tế Tấn Lôi, Cuồng Phong Sậu Điện, Thiên Lôi Chấn Nhạc và Lôi Động Cửu Thiên phải chọn 1 trong 3 hướng khi lên cấp 4 (Hoàn lại được; chỉ Sân tập đổi hướng tự do):

| Chiêu | Ba hướng |
| --- | --- |
| Thiên Tế Tấn Lôi | Cuồng Lôi Chấn Địa (nảy xa), Hồi Lôi (quay lại đánh trùm), Túy Tiên Tá Cốt (đóng ấn để Phù hoặc Phong kích nổ) |
| Cuồng Phong Sậu Điện | Hô Phong Pháp, Cửu Thiên Cương Phong, Thiên Thanh Địa Trọc (phá đạn, giảm sát thương nhận) |
| Thiên Lôi Chấn Nhạc | Khí Tâm Phù, Ki Bán Phù (vùng làm chậm), Thúc Phược Chú |
| Lôi Động Cửu Thiên | Ngũ Lôi Chánh Pháp, Truy Kích, Lôi Trận |

Cấp 7, Hô Phong Pháp thêm làm chậm, Cửu Thiên Cương Phong thêm hút máu, Ki Bán Phù thêm đốt cháy (thay cho đẩy lùi).

Cường hóa luôn có tác dụng, không cần bấm. Nút **Hoàn lại** gỡ lần lượt từng lần nâng trong cùng lần nghỉ; đã vào màn kế thì không gỡ được nữa.

### Bí kíp

Qua màn 2, 4, 8, 12 và 16, game mời tối đa 3 bí kíp hợp với bộ chiêu đang có lúc vừa qua màn (chiêu học thêm trong lần nghỉ đó chưa được tính); chọn đúng 1 trước khi vào màn kế. Lời mời không đổi khi đổi hàng hay đổi trang. Bí kíp đã nhận giữ đến hết lượt và xem lại ở **Thông tin**. Đòn do bí kíp gây ra không kích hoạt bí kíp khác.

| Bí kíp | Tác dụng | Cần |
| --- | --- | --- |
| Ngũ Lôi Oanh Đỉnh | Cứ 5 lần chiêu trúng địch thì gọi thêm một tia sét | |
| Lôi Đình Vạn Quân | Đòn chí mạng phân tia sang 2 địch gần đó | |
| Phong Lôi Bộ | Lướt né để lại vệt điện | |
| Di Hoa Tiếp Mộc | Đòn chiêu hạ địch mang ấn thì ấn chuyển sang địch gần đó | Túy Tiên Tá Cốt và Thiên Lôi Chấn Nhạc hoặc Cuồng Phong Sậu Điện |
| Âm Dương Đảo Chuyển | Sau Cuồng Phong Sậu Điện có một sóng ngược chiều | Cuồng Phong Sậu Điện |
| Thiên Nhân Hợp Nhất | Hai chiêu khác nhau cùng trúng một địch thì nổ lan | Ít nhất 2 chiêu |
| Tụ Điện | Tia đầu Thiên Tế Tấn Lôi trúng cùng một địch 3 lần liền thì gây thêm đòn | Thiên Tế Tấn Lôi |
| Lôi Cương | Cuồng phong trúng 3 địch hoặc một trùm thì được khiên | Cuồng Phong Sậu Điện |
| Phù Dẫn | Thiên Lôi Chấn Nhạc trúng địch thì làm chậm mọi địch quanh điểm chạm | Thiên Lôi Chấn Nhạc |
| Thiên Uy | Lôi Động Cửu Thiên gọi thêm một tia vào địch nhiều máu nhất trên màn hình | Lôi Động Cửu Thiên |
| Hành Vân | Lướt né xong chạy nhanh hơn trong chốc lát | |
| Dư Lực | Bật buff thì hồi một phần máu đã mất (có thời gian hồi) | Ít nhất một buff |

### Cửa Hàng: trang bị

Chỉ bán trang bị, trả bằng vàng. Mỗi lần nghỉ bày 4 món trong số 25 món, mặc ở 5 chỗ: vũ khí, áo, mũ, giày, trang sức. Mỗi món ghi so sánh với món đang mặc, mốc bộ và dòng ẩn sẽ được hay mất; nút **Xem** mở bảng trước/sau đủ 5 chỗ. Mua món mới cho chỗ đã mặc thì món cũ tự bán lại nửa giá. Có thể **Khóa** món để giữ lại cho lần sau, hoặc trả vàng để **Đổi hàng**.

**Ngũ hành và dòng ẩn:** mỗi món có một hành và một dòng ẩn. Vòng liên kết đi một chiều: vũ khí → áo → mũ → giày → trang sức → vũ khí. Hành của món trước **sinh** hành món sau thì dòng ẩn của món sau mở; **khắc** thì bị khóa; còn lại chưa mở. Món bị khóa vẫn giữ chỉ số gốc và vẫn tính vào bộ.

**Bộ đồ:** mỗi bộ có một món cho mỗi chỗ; mốc tính theo số món đang mặc.

| Bộ | Gồm | 2 món | 3 món | 4 món | 5 món |
| --- | --- | --- | --- | --- | --- |
| Thiên Lôi | Chuông Gió Đồng, Áo Bông Dày, Khăn Mắt Mèo, Xà Cạp Vải, Đồng Xu Chỉ Đỏ | Chiêu Huyền Lôi và sét bộ +10% | Chiêu nảy (như Thiên Tế Tấn Lôi) thêm 1 lần | Chí mạng gọi thêm sét (1,5 giây/lần) | Cứ 8 giây sét đánh 4 địch |
| Huyền Vũ | Cán Gỗ Táo, Giáp Da Trâu, Nón Lá Rộng, Giày Cỏ, Ngọc Huyết Dụ | Giáp +3 | Trả đòn cho kẻ đánh | Cứ 8 giây được khiên 15% máu | Bị đánh thì nổ chấn làm chậm (3 giây/lần) |

Qua 20 màn có thể gom trọn một bộ: khóa món đang cần khi chưa đủ vàng, đổi hàng khi dư vàng (máy tự chơi săn bộ thường đủ 5 món trong khoảng màn 5–8).

Trang **Bộ Sưu Tập** ở menu chính (thẻ Bộ trang bị) ghi ngay món bộ bạn mua được, dùng chung cho mọi nhân vật. Nó tách **đã sưu tầm đủ** (từng mua đủ 5 món qua nhiều lượt) với **đã kích hoạt trọn bộ** (mặc cả 5 cùng lúc, kèm nhân vật đầu tiên). Bán lại, gục ngã hay bỏ cuộc không xóa. Trang này chỉ để xem, không cấp đồ hay chỉ số; đồ mặc thử ở Sân tập không được tính.

## Bảo vật

Hạ trùm được bảo vật của nó:

| Trùm (màn) | Bảo vật | Tác dụng |
| --- | --- | --- |
| Trại Chủ Hắc Lâm (5) | Hổ Phù Hắc Lâm | Cứ 12 giây gọi hai lâu la đánh giúp |
| Hồng Đăng Nương Tử (10) | Đèn Hồng Châm | Đòn chiêu hạ quái có 20% cơ hội bắn ra một vòng kim |
| Song Đao Huynh Đệ (15) | Song Đao Khuyết | Mỗi lần ra chiêu đánh có 15% cơ hội ra thêm lần nữa |
| Vô Diện Tông Sư (20) | Mặt Nạ Vô Diện | Kỷ vật khi thắng ván |

Bảo vật chỉ có sức mạnh trong lượt nhặt được nó; chơi lại là bắt đầu tay trắng. Trang **Bộ Sưu Tập** (thẻ Bảo vật) vẫn ghi những món bạn từng nhặt.

## Sân tập

Bấm **Sân tập** ở menu chính. Bạn được cho sẵn đủ kinh nghiệm để học cả cây, nâng hoặc hoàn lại lúc nào cũng được (`K`). Có 5 hình nộm đứng yên và 5 hình nộm đuổi theo; bạn hết máu thì được đầy lại ngay; hình nộm bị hạ sẽ mọc lại. Bấm `B` (hoặc **Trang Bị** trong menu) để mặc thử trọn bộ, phối món hay tháo hết mà không tốn vàng; đổi đồ thì máu và khiên đầy lại. Sân tập không có cửa hàng, không cho vàng và không ghi kỷ lục hay cột mốc.

## Đưa game lên mạng

Gõ `npm run build`. Game đóng gói nằm trong thư mục `dist`; chỉ cần đưa thư mục này lên một nơi chứa web tĩnh, kể cả trong thư mục con. Hai nơi có gói miễn phí:

- **Netlify Drop:** mở [app.netlify.com/drop](https://app.netlify.com/drop) rồi kéo thả thư mục `dist` vào trang.
- **GitHub Pages:** tạo một kho (repository) trên GitHub (tài khoản miễn phí cần để kho ở chế độ công khai, *public*), tải toàn bộ **nội dung bên trong** `dist` lên, rồi vào *Settings → Pages* và chọn nhánh vừa tải lên.

Bấm đúp vào `dist/index.html` sẽ không chạy được, game cần được phục vụ qua web. Để thử bản đóng gói trên máy, gõ `npx vite preview` rồi mở địa chỉ hiện ra.

## Tiến trình được lưu ở đâu

Nhân vật đã mở, cột mốc, kỷ lục, bộ sưu tập (món đã mua, bộ đã mặc trọn, bảo vật) và tùy chọn được lưu ngay trong trình duyệt (localStorage, mục `docBoGiangHo`), không gửi đi đâu. Mỗi trình duyệt và mỗi địa chỉ web có bản lưu riêng; xóa dữ liệu trang web là mất. Lượt chơi đang dở (cả cây võ công, vàng và trang bị) không được lưu: đóng hoặc tải lại trang là phải bắt đầu lượt mới. Đừng chơi ở hai thẻ cùng lúc: thẻ này có thể ghi đè tiến trình thẻ kia vừa lưu.

Tiến trình của bản cũ được giữ khi mở bằng bản này ở cùng địa chỉ. Chiều ngược lại thì không: bản cũ không đọc được bản lưu mới và sẽ ghi đè bằng tiến trình trống.

## Kiểm tra (dành cho người sửa game)

- `npm test`: toàn bộ bộ kiểm tra, gồm cả máy tự chơi; chạy khoảng một phút rưỡi.
- `npm run check:browser`: đóng gói rồi mở game trong Chrome không cửa sổ (cần cài Google Chrome; đường dẫn khác thì đặt `CHROME_PATH`), kiểm tra menu vào trận, đổi cỡ màn hình, ẩn tab, lỗi tải hình và máy không có WebGL.
- `npm run check:waves`: chạy 30 màn bằng Huyền Lôi và ba màn trùm bằng Liệt Hỏa, mỗi màn 3 giây, trong Chrome không cửa sổ; chạy khoảng hai phút.
- `npm run check:fps`: mở cửa sổ Chrome thật 1920×1080, giữ cho quái không chết để đám đông đầy đủ rồi đo tốc độ khung ở màn 22 và 29, rồi vẽ cảnh nặng nhất (80 quái, 100 đạn, 32 vùng, 140 hiệu ứng) một lần cho Huyền Lôi và một lần cho Liệt Hỏa (vùng lửa, mưa sao, quái cháy), đạt khi trung bình từ 58 FPS; cần máy có card đồ họa, chạy khoảng hai phút.
- `npm run test:balance`: cho máy tự chơi bằng Trương Cổ, mỗi lối (Phong, Phù) 8 ván ở màn 1–5, rồi 8 ván trọn 20 màn cho mỗi cách mua (tự do, săn bộ Thiên Lôi, săn bộ Huyền Vũ); in số ván thắng, màn thua, thời gian trùm, số hành trùm cuối kịp đánh, màn học tuyệt chiêu và tiến độ bộ. Chạy khoảng một phút rưỡi.
- `python3 tools/con-lon-art/build.py [tên tấm]`: vẽ lại các tấm hiệu ứng chiêu Huyền Lôi vào `public/assets/art/con-lon` (cần `pip install -r tools/con-lon-art/requirements.txt` và phông Droid Sans Fallback của hệ thống).
- `uv run --with pillow --with numpy python tools/hero-art/build.py` rồi `.../pack.py`: dựng lại hình Tô Yến từ các mảnh vẽ, ghép gọn vào `public/assets/art/heroes/toYen`, kiểm từng điểm ảnh và cắt lại hình đứng của hai tướng.

## Bản quyền

Game, hình ảnh và nhạc đều là bản gốc. Hình được tạo bằng mã, riêng biểu tượng chiêu và trang bị là tranh minh họa do AI vẽ cho dự án. Nhạc và tiếng quái sinh con được tạo bằng mã; các tiếng động còn lại lấy từ những bộ miễn phí bản quyền (CC0). Nguồn cụ thể ghi trong [CREDITS.md](CREDITS.md).
