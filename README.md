# Võ Nhân

Game võ hiệp chơi trên trình duyệt. Một mình bạn chống lại bầy quái qua 30 ải. Chiêu đánh tự ra. Việc của bạn là di chuyển, né, ngắm, bật buff đúng lúc, và giữa các ải thì học chiêu, sắm đồ. **Buff** là phép tăng sức tạm thời.

- **30 ải** qua bốn vùng:

  | Ải | Vùng | Hành của quái |
  | --- | --- | --- |
  | 1–7 | Trúc Lâm Hắc Phong | Thổ, Kim |
  | 8–15 | Cổ Trấn Đèn Đỏ | Hỏa, Mộc; trùm ải 15 hành Kim và Thủy |
  | 16–23 | Tuyết Sơn Hàn Cốc | Thủy, Kim |
  | 24–30 | Ma Điện Vô Diện | Hỏa, Kim, Thổ; trùm cuối đổi hành |

- **6 trùm:** Trại Chủ Hắc Lâm (ải 5), Hồng Đăng Nương Tử (10), Song Đao Huynh Đệ (15), Hàn Băng Trưởng Lão (20), Huyết Ma Tướng Quân (25), Vô Diện Tông Sư (30). Hạ được trùm cuối là thắng.
- **Tinh anh** là quái mạnh hơn thường, mang thêm một hiệu ứng: Tản Khí, Hộ Giáp, Tốc Hành, Phân Tách, Hỏa Hoạn, Hàn Sương, Liên Kết hoặc Phản Chấn.
- **Hai phái** để chọn, mỗi phái 12 chiêu.

## Cài đặt và chạy

Game làm trước hết cho máy tính có bàn phím và chuột. Tay cầm và màn hình cảm ứng cũng chơi được.

1. Cài [Node.js](https://nodejs.org) phiên bản 22.14 trở lên.
2. Mở cửa sổ dòng lệnh (Terminal trên macOS, PowerShell trên Windows) và chuyển vào thư mục của game.
3. Gõ `npm install` (chỉ cần làm lần đầu, cần mạng).
4. Gõ `npm run dev`, rồi mở địa chỉ hiện ra (thường là `http://localhost:5173`) bằng trình duyệt.

Muốn dừng, bấm `Ctrl + C` trong cửa sổ dòng lệnh.

## Điều khiển

**Tự ngắm** là game tự chọn mục tiêu cho chiêu đánh. Trên máy tính nó tắt sẵn; trên màn hình cảm ứng và khi dùng tay cầm nó bật sẵn. Tay cầm có mục bật tắt riêng trong Cài đặt.

### Bàn phím và chuột

| Phím | Tác dụng |
| --- | --- |
| `W` `A` `S` `D` hoặc phím mũi tên | Di chuyển |
| Rê chuột | Ngắm (khi tắt tự ngắm) |
| `Space` | Lướt né: phóng nhanh một đoạn, không trúng đòn trong chớp mắt, rồi chờ hồi 2,2 giây |
| `Q`, `E` | Bật buff thứ nhất, thứ hai |
| `T` | Bật hoặc tắt tự ngắm |
| `I` | Mở Túi đồ |
| `P` | Tạm dừng |
| `Esc` | Quay lại, tạm dừng |
| `R` | Chơi lại từ ải 1 (giữa ván có hỏi lại; ở màn kết quả thì chơi lại ngay) |
| `M` | Tắt hoặc mở tiếng |

### Tay cầm

Tên nút theo tay cầm kiểu Xbox.

| Nút | Tác dụng |
| --- | --- |
| Cần trái | Di chuyển |
| Cần phải | Ngắm, có hỗ trợ bắt mục tiêu |
| `A` hoặc `RB` | Lướt né |
| `X` hoặc `LB` | Buff thứ nhất |
| `Y` hoặc `LT` | Buff thứ hai |
| `Select` hoặc bấm cần phải (`R3`) | Bật hoặc tắt tự ngắm |
| `Start` | Tạm dừng |

Trong menu: nút chữ thập hoặc cần trái để chọn, `A` đồng ý, `B` quay lại, `X` thao tác phụ, `Y` mở túi đồ, `LB`/`RB` đổi thẻ. Rút tay cầm giữa trận thì game tạm dừng.

### Cảm ứng

Đặt ngón ở nửa trái phía dưới màn hình rồi kéo để di chuyển. Chạm chỗ khác để ngắm (khi tắt tự ngắm). Lướt né, buff, tự ngắm, tạm dừng và túi đồ là các nút trên màn hình.

Game tự tạm dừng khi bạn chuyển sang cửa sổ hoặc thẻ khác. Trong **Cài đặt** có âm lượng, chất lượng đồ họa, tự ngắm, rung màn, giảm chuyển động, giảm chớp sáng và hiện số khung hình.

## Một ván diễn ra thế nào

1. Chọn **Ván mới**, rồi chọn phái. Bạn bắt đầu với một chiêu duy nhất.
2. Hạ hết quái là qua ải. Quái rơi kinh nghiệm và vàng: lại gần là tự hút, qua ải thì thu hết. Lên một cấp được một điểm kỹ năng.
3. Qua ải thì hồi 35% máu tối đa. Hạ trùm thì đầy máu.
4. Sau các ải 2, 5, 10, 15, 20 và 25, bản đồ cho chọn một trong hai đường. Đường bạn chọn quyết định quái đông cỡ nào cho tới trùm kế, và phần thưởng: vàng, cường hóa đồ, ngọc, biến cố hoặc chỗ nghỉ.
5. Ghé **Tiệm** và **Lò Rèn**, rồi vào ải kế.

Ở chỗ nghỉ, chọn hồi 25% máu hoặc tăng 5% máu tối đa.

Gục ngã là hết ván, không chơi tiếp từ chỗ chết được. Ván mới bắt đầu lại từ ải 1 với hai bàn tay trắng. Màn kết quả có nút chép lại seed (số quyết định may rủi của ván), chiêu và đồ đã dùng.

## Hai phái

| Phái | Nhân vật | Hành | Lối đánh | Đánh mạnh lên quái hành |
| --- | --- | --- | --- | --- |
| Huyền Lôi Tông | Trương Cổ | Thổ | Kiểm soát đám đông, sét dây chuyền, kéo gom và ấn nổ | Thủy |
| Liệt Hỏa Đường | Tô Yến | Hỏa | Cơ động, thiêu đốt, bắn xuyên và bùng nổ một mục tiêu | Kim |

**Cách mở Tô Yến:** chơi Trương Cổ và hạ trùm ải 5. Mở rồi thì giữ luôn, kể cả khi ván đó thua.

## Chiêu và cây kỹ năng

Mỗi phái có 9 chiêu đánh (tự ra) và 3 buff (bạn bấm mới có). Điểm kỹ năng tiêu trong **cây kỹ năng**, mở được từ bản đồ, Tiệm và Lò Rèn.

- Cây có ba nhánh: **Độc Tôn** (phá trùm), **Thiên Quân** (dọn đàn), **Hộ Pháp** (sống sót).
- Trong mỗi nhánh, chiêu thứ hai, ba, bốn mở khi bạn đã đặt 3, 6, 10 điểm vào nhánh đó.
- Mỗi chiêu tối đa cấp 6. Chiêu đánh lên cấp 4 phải chọn một trong hai biến thể A hoặc B.
- Mang theo được 4 chiêu đánh và 2 buff. Chiêu học thêm nằm ở kho dự bị, đổi vào được giữa các ải.
- Điểm đã đặt không lấy lại được.

### Huyền Lôi Tông

| Nhánh | Chiêu | Làm gì |
| --- | --- | --- |
| Độc Tôn | Liên Lôi (có sẵn) | Sét nảy qua vài địch |
| Độc Tôn | Lôi Trượng Trấn | Một đòn nặng, phá giáp, làm quái Thủy đánh chậm |
| Độc Tôn | Thiên Tế Tấn Lôi | Cột sét lớn giáng xuống |
| Độc Tôn | Dẫn Lôi Quy Nguyên (buff) | Tăng sát thương và tốc đánh |
| Thiên Quân | Lôi Trống | Nổ quanh người, làm choáng |
| Thiên Quân | Trấn Phù | Vùng bùa làm chậm |
| Thiên Quân | Thiên Lôi Võng | Lưới sét; địch chết trong lưới phóng ra tia sét |
| Thiên Quân | Liệt Địa Chấn | Chấn đất hình quạt, làm chậm |
| Hộ Pháp | Lôi Kiếm Trận | Kiếm sét xoay quanh người |
| Hộ Pháp | Hộ Thể Lôi Cương (buff) | Khiên, giảm sát thương, sét quanh người |
| Hộ Pháp | Bàn Thạch Lôi Giáp (buff) | Thêm giáp, đỡ đòn hệ Mộc, phản đòn |
| Hộ Pháp | Ngũ Lôi Oanh Đỉnh | Năm cột sét, đánh trúng thì hồi máu |

### Liệt Hỏa Đường

| Nhánh | Chiêu | Làm gì |
| --- | --- | --- |
| Độc Tôn | Hỏa Tiễn Liên Châu (có sẵn) | Bắn liền ba mũi tên lửa |
| Độc Tôn | Viêm Bộc Trảm | Chém hai nhát vào địch ở gần |
| Độc Tôn | Chu Tước Ấn | Đóng ấn lên địch rồi làm ấn nổ |
| Độc Tôn | Nhiên Huyết Công (buff) | Trả 4% máu đang có để tăng sát thương |
| Thiên Quân | Phi Đao Hồi Toàn | Đao bay đi rồi quay về, xuyên địch |
| Thiên Quân | Hỏa Liêm Trảm | Chém hình quạt, thiêu đốt |
| Thiên Quân | Hỏa Vũ Mãn Thiên | Mưa lửa xuống một vùng |
| Thiên Quân | Phượng Hoàng Niết Bàn | Một đòn rất mạnh, hồi lâu |
| Hộ Pháp | Xích Viêm Xung | Phóng bóng lửa lao xuyên địch |
| Hộ Pháp | Phần Thân Quyết (buff) | Khiên, giảm sát thương, chạy nhanh, lửa quanh người |
| Hộ Pháp | Dương Viêm Hộ Tâm (buff) | Đòn Hỏa hút máu, đỡ đòn hệ Thủy, không bị làm chậm, máu dưới 40% thì đẩy lùi địch |
| Hộ Pháp | Cửu Dương Liên Hoa | Sen lửa xoay quanh, để lại vệt lửa |

## Ngũ hành và vòng trang bị

**Ngũ hành** là năm loại Kim, Mộc, Thủy, Hỏa, Thổ. Chiêu, quái và đồ đều có hành.

**Khắc** là hành này thắng hành kia: Kim → Mộc → Thổ → Thủy → Hỏa → Kim.

| Khi bạn | Sát thương bạn gây | Sát thương bạn chịu |
| --- | --- | --- |
| Khắc quái | Thêm 25% | Bớt 15% |
| Bị quái khắc | Bớt 15% (hiệu ứng phụ cũng yếu đi 25%) | Thêm 20% |

**Sinh** là hành này nuôi hành kia: Kim → Thủy → Mộc → Hỏa → Thổ → Kim.

**Vòng trang bị:** bạn mặc năm món, nối nhau thành vòng: Vũ khí → Áo → Mũ → Ủng → Bội (ngọc đeo) → Vũ khí. Mỗi món có một **chỉ số ẩn**. Nhìn hành của món đứng trước:

- Nó **sinh** hành món này: món này **mở**, chỉ số ẩn có tác dụng.
- Nó **khắc** hành món này: món này **khóa**, mất chỉ số ẩn. Món đứng trước, nếu đang mở, chỉ còn nửa chỉ số ẩn.
- Còn lại: **đóng**, chưa được gì.

Không có món nào khóa thì được thưởng thêm: mở từ 3 món là **Tam Tài** (thêm 5% sát thương); mở đủ 5 món là **Viên Mãn** (thay bằng thêm 12% sát thương, và bớt một nửa thiệt khi bị khắc).

## Trang bị, truyền thuyết và bộ đồ

Đồ chia bốn bậc: Thường, Quý, Hiếm, Truyền Thuyết. Đồ bậc cao có thêm lỗ để gắn ngọc. Đồ có được từ Tiệm và biến cố. Đổi đồ trong Túi đồ giữa các ải; trong trận chỉ xem được.

### Đồ Truyền Thuyết

Có từ ải 10. Mỗi món có một phép riêng. Đang mặc món nào thì không gặp lại phép của món đó.

| Món | Ô | Phép |
| --- | --- | --- |
| Cán Long Văn | Vũ khí | Chiêu nảy hoặc đánh nhiều nhát: mục tiêu đầu tiên ăn thêm 2 đòn, mỗi đòn 30% |
| Đoạn Hồn Đao | Vũ khí | Đòn chí mạng nạp cho chiêu kế thêm 50% phá giáp và gây chảy máu |
| Giáp Vảy Đồng | Áo | Vỡ khiên hoặc mất nhiều máu thì nổ quanh người, buff thủ hồi nhanh hơn |
| Huyết Tằm Y | Áo | Thêm hút máu; máu hút dư thành khiên |
| Mũ Lông Hạc | Mũ | Lướt xong, chiêu kế xa hơn và nhắm Tinh anh hoặc trùm |
| Vô Ảnh Quan | Mũ | Đứng yên một lát thì chiêu kế nổ thêm |
| Ủng Cưỡi Gió | Ủng | Lướt xuyên nguy hiểm thì hồi ngay lượt lướt và đánh nhanh hơn |
| Hàn Băng Lý | Ủng | Chạy để lại vệt làm chậm; quái chết trong vệt thì nổ |
| Ngọc Bội Song Ngư | Bội | Bật buff thì tung miễn phí chiêu ở ô 1, rộng hơn |
| Âm Dương Bội | Bội | Đổi qua lại giữa các hành hoặc kiểu chiêu thì gây thêm sát thương |

### Bộ đồ

Mặc đủ số món cùng bộ thì được thưởng.

| Bộ | Gồm | Mặc 2 món | Mặc 4 món |
| --- | --- | --- | --- |
| Thiên Lôi | Thiên Lôi Chùy, Quan, Ngoa, Phù | Chiêu nảy và chiêu vùng thêm 12% sát thương | Hai loại chiêu đó trúng địch thì gọi thêm sét (1,5 giây một lần) |
| Huyền Vũ | Huyền Vũ Giáp, Khôi, Ngoa, Ấn | Thêm 40 máu, 6 giáp | Bật buff thì được khiên 20% máu tối đa (6 giây một lần); khiên vỡ làm choáng quái quanh người |

## Tiệm, Lò Rèn và biến cố

**Tiệm** bày 4 món đồ và 2 viên ngọc. Đổi hàng giá 40 vàng; đổi tiếp trong cùng lần ghé thì mỗi lần đắt thêm 20. Bán đồ được 40% giá.

Tiệm còn bán 5 loại đan, uống vào giữ đến hết ván, mỗi lần mua đắt hơn:

| Đan | Mỗi viên | Mua tối đa |
| --- | --- | --- |
| Lực Đan | +5% sát thương | 3 |
| Tốc Đan | +5% tốc đánh | 3 |
| Tâm Đan | +3% chí mạng | 2 |
| Huyết Đan | +30 máu tối đa | 2 |
| Thiết Đan | +2 giáp | 2 |

Ở vùng đầu, mỗi loại mua được nhiều nhất 2 viên.

**Lò Rèn** có ba việc:

- **Cường hóa:** nâng một ô đồ, tối đa +8. Cấp nâng nằm ở ô, thay đồ khác vẫn giữ. Từ +6 phải tới vùng Tuyết Sơn. Đạt +8 được thưởng thêm.
- **Khảm ngọc:** gắn ngọc vào lỗ. Ngọc theo năm hành: Kim Tinh Thạch (chí mạng), Thanh Mộc Ngọc (hút máu), Lam Thủy Ngọc (máu), Xích Hỏa Ngọc (sát thương), Hoàng Thổ Ngọc (giáp). Ngọc bậc 2 có từ ải 8, bậc 3 từ ải 16. Tháo ngọc tốn 60 vàng.
- **Tái luyện & Đổi hành:** đồ từ bậc Quý có một dòng phụ (chỉ số thưởng thêm), tái luyện để quay lại dòng đó, tối đa 5 lần, được chọn giữ dòng cũ hay lấy dòng mới. Đổi hành của món tối đa 3 lần, giúp ghép vòng trang bị.

**Biến cố** là chuyện gặp dọc đường, đổi máu hoặc vàng lấy phần thưởng. Lúc nào cũng được từ chối, và mỗi chuyện chỉ gặp một lần trong ván. Có 9 chuyện: Thương Nhân Hắc Thị, Tàn Quyển Cấm Thuật, Hộ Tống Tiêu Cục, Tỷ Thí Cao Nhân, Bát Quái Trận, Suối Linh Dược, Hòm Đồ Bị Nguyền, Ẩn Sĩ Truyền Công, Kho Báu Hoang Phế. Riêng Ẩn Sĩ Truyền Công có thể cho một bí kíp (sách tăng sức cho một loại chiêu hoặc chỉ số, giữ đến hết ván).

## Bộ Sưu Tập

Mở từ màn hình chính. Đây là sổ ghi những gì bạn đã gặp, qua mọi ván. Nó chỉ để xem, không cho thêm sức mạnh. Quái, đồ, chiêu và biến cố được ghi khi ván kết thúc, dù thắng hay thua. Dấu bộ đồ được ghi ngay. Có bốn thẻ:

- **Quái:** quái thường, trùm, hiệu ứng Tinh anh.
- **Trang bị:** đồ, bộ đồ và đồ Truyền Thuyết. Mỗi bộ ghi hai dấu: **Đã sưu tầm đủ** (từng có đủ món, gộp nhiều ván) và **Đã kích hoạt trọn bộ** (mặc đủ cùng lúc, kèm tên người làm được đầu tiên).
- **Kỹ năng:** chiêu của cả hai phái.
- **Biến cố:** các chuyện đã gặp, kỷ lục của những ván gần đây và Di vật khởi đầu.

Màn hình chính còn có **Lịch sử**, ghi 20 ván gần nhất.

## Cái gì được lưu, ở đâu

Mọi thứ nằm ngay trong trình duyệt (localStorage), không gửi đi đâu.

| Mục | Nội dung |
| --- | --- |
| `vltk2.runInProgress` | Ván đang chơi dở |
| `vltk2.meta` | Phái đã mở, trùm xa nhất đã hạ |
| `vltk2.codex` | Bộ Sưu Tập |
| `vltk2.history` | 20 ván gần nhất |
| `vltk2.settings` | Cài đặt |

Game tự lưu. Đóng trang giữa trận thì lần sau chọn **Tiếp tục** sẽ chơi lại từ đầu ải đó. Chọn **Ván mới** sẽ thay ván đang lưu (game hỏi trước). Mỗi trình duyệt và mỗi địa chỉ web có bản lưu riêng; xóa dữ liệu trang web là mất. Nếu trình duyệt chặn lưu, vẫn chơi được nhưng đóng trang là mất.

**Tiến trình bản game cũ** (mục `docBoGiangHo`) không chuyển sang. Game chỉ đọc nó một lần, khi chưa có cài đặt mới, để lấy âm lượng nhạc và tiếng động, giảm chớp sáng và rung màn. Game không sửa, không xóa mục này.

## Đưa game lên mạng

Gõ `npm run build`. Game đóng gói nằm trong thư mục `dist`; chỉ cần đưa thư mục này lên một nơi chứa web tĩnh, kể cả trong thư mục con. Hai nơi có gói miễn phí:

- **Netlify Drop:** mở [app.netlify.com/drop](https://app.netlify.com/drop) rồi kéo thả thư mục `dist` vào trang.
- **GitHub Pages:** tạo một kho (repository) trên GitHub (tài khoản miễn phí cần để kho ở chế độ công khai, *public*), tải toàn bộ **nội dung bên trong** `dist` lên, rồi vào *Settings → Pages* và chọn nhánh vừa tải lên.

Bấm đúp vào `dist/index.html` sẽ không chạy được, game cần được phục vụ qua web. Để thử bản đóng gói trên máy, gõ `npx vite preview` rồi mở địa chỉ hiện ra.

## Trang xem hình

Gõ `npm run review` rồi mở địa chỉ hiện ra. Trang **Xem hình game** bày nhân vật, quái và trùm, hiệu ứng, cảnh và biểu tượng, vẽ bằng đúng cách game vẽ.

Thấy chỗ chưa ưng: đánh dấu **Cần sửa**, ghi chú, bấm **Chép góp ý** ở cuối trang rồi gửi cho người sửa hình. Dấu và ghi chú được giữ trong trình duyệt. Muốn đóng gói trang này, gõ `npm run build:review` (ra thư mục `review-dist`).

## Kiểm tra (dành cho người sửa game)

| Lệnh | Làm gì |
| --- | --- |
| `npm test` | Toàn bộ bài kiểm tra, trừ bài đo tốc độ |
| `npm run build` | Soát lỗi kiểu rồi đóng gói |
| `npm run check:browser` | Đóng gói, mở game trong Chrome không cửa sổ và thử menu, vào trận, cỡ màn hình điện thoại, ẩn thẻ, lỗi tải hình, máy không có WebGL, trang xem hình. Cần Google Chrome; nằm ở chỗ khác thì đặt `CHROME_PATH` |
| `npm run check:waves` | Chạy 30 ải bằng Huyền Lôi và ba ải trùm bằng Liệt Hỏa, mỗi ải 3 giây |
| `npm run check:fps` | Mở cửa sổ Chrome thật, đo tốc độ khung hình ở cảnh đông nhất; đạt khi từ 58 hình mỗi giây. Cần máy có card đồ họa |
| `npm run test:perf` | Đo tốc độ phần tính toán |
| `npm run test:balance` | Cho máy tự chơi cả hai phái để so sức |

Vẽ lại hình: mỗi thư mục `tools/*-art` giữ công cụ cho một nhóm hình và tệp `sources.json` ghi cách hình được làm.

## Điều đã biết là lệch

- `npm run test:balance` báo lỗi: hai phái lệch nhau 11,8% ở độ nhanh qua ải, mức cho phép là 10%. Số này giống bản thử nghiệm mà luật chơi được lấy từ đó; chưa sửa.
- Bộ Sưu Tập có mục **Di vật khởi đầu**, nhưng hiện chưa có chỗ chọn di vật để mang vào ván.
- Game làm cho máy tính trước. Tay cầm và cảm ứng được hỗ trợ như ghi ở mục [Điều khiển](#điều-khiển).

## Bản quyền

Game, hình ảnh và nhạc đều là bản gốc. Tiếng động gồm phần tự tạo bằng mã và phần lấy từ các bộ miễn phí bản quyền (CC0). Nguồn cụ thể ghi trong [CREDITS.md](CREDITS.md).
