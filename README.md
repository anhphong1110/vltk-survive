# Võ Nhân

Game võ hiệp chơi trên trình duyệt. Bạn chọn một trong 10 nhân vật, một mình chống lại bầy quái qua 20 màn (trùm ở màn 5, 10, 15 và 20). Chiêu thức tự ra đòn, việc của bạn là di chuyển, né, ngắm bằng con trỏ chuột (chiêu sét nảy và chiêu giáng xuống đất đi theo hướng ngắm), và giữa các màn thì vào tiệm mua chiêu và vật phẩm, bán hoặc ghép chiêu. Lúc đầu có 3 nhân vật, những người còn lại mở dần khi bạn đạt các cột mốc.

## Cài đặt và chạy

Cần máy tính có bàn phím.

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
| `Space` | Lướt né (không trúng đòn trong chốc lát, sau đó phải chờ hồi) |
| `Esc` | Tạm dừng và mở menu; bấm lần nữa để chơi tiếp |
| `Enter` hoặc bấm chuột | Đi tiếp khi qua màn hoặc khi gục ngã |

Game tự tạm dừng khi bạn chuyển sang cửa sổ hoặc thẻ khác.

Khi tạm dừng, menu có **Chơi tiếp**, **Tùy chọn** và **Về menu** (bấm ra ngoài khung cũng là chơi tiếp). Về menu phải xác nhận: lượt chơi sẽ mất, quái đã hạ trong màn đang dở không được tính, nhân vật đã mở vẫn giữ.

Trong menu và tiệm: chọn bằng phím mũi tên, `W` `A` `S` `D` hoặc `Tab`; xác nhận bằng `Enter`, `Space` hoặc bấm chuột. `Esc` để quay lại ở các màn chọn nhân vật, cột mốc, tùy chọn và kết quả; trong tiệm, `Esc` mở menu đó và bấm lần nữa để đóng. Nút **Thông tin** trong tiệm cho xem chỉ số, trang bị đang có, sức mạnh từng cấp chiêu và tương khắc.

Mục **Tùy chọn** cho phép giảm chớp sáng, tắt rung màn hình, chỉnh âm lượng nhạc và tiếng động.

## Ba chế độ

- **Chính Tông:** chỉ dùng chiêu của phái mình, có nội công và cộng hưởng.
- **Dung Hợp:** nửa chiêu phái mình, nửa chiêu phái khác, có đủ mọi cơ chế.
- **Loạn Võ:** chiêu phái nào cũng như nhau, chỉ còn tương sinh.

Tương khắc (cả ba chế độ): chiêu đánh quái thuộc hành bị khắc gây thêm 25% sát thương, theo vòng Kim → Mộc → Thổ → Thủy → Hỏa → Kim.

## Đưa game lên mạng

Gõ `npm run build`. Game đóng gói nằm trong thư mục `dist`; chỉ cần đưa thư mục này lên một nơi chứa web tĩnh, kể cả trong thư mục con. Hai nơi có gói miễn phí:

- **Netlify Drop:** mở [app.netlify.com/drop](https://app.netlify.com/drop) rồi kéo thả thư mục `dist` vào trang.
- **GitHub Pages:** tạo một kho (repository) trên GitHub (tài khoản miễn phí cần để kho ở chế độ công khai, *public*), tải toàn bộ **nội dung bên trong** `dist` lên, rồi vào *Settings → Pages* và chọn nhánh vừa tải lên.

Bấm đúp vào `dist/index.html` sẽ không chạy được, game cần được phục vụ qua web. Để thử bản đóng gói trên máy, gõ `npx vite preview` rồi mở địa chỉ hiện ra.

## Tiến trình được lưu ở đâu

Nhân vật đã mở, cột mốc, bảo vật và tùy chọn được lưu ngay trong trình duyệt (localStorage, mục `docBoGiangHo`), không gửi đi đâu. Mỗi trình duyệt và mỗi địa chỉ web có bản lưu riêng; xóa dữ liệu trang web là mất. Lượt chơi đang dở không được lưu: đóng hoặc tải lại trang là phải bắt đầu lượt mới. Đừng chơi ở hai thẻ cùng lúc: thẻ này có thể ghi đè tiến trình thẻ kia vừa lưu.

## Kiểm tra (dành cho người sửa game)

- `npm test`: bộ kiểm tra thông thường.
- `npm run test:balance`: cho máy tự chơi để kiểm tra độ cân bằng, chạy khoảng 10 phút.

## Bản quyền

Game, hình ảnh và nhạc đều là bản gốc, được tạo bằng mã. Tiếng quái sinh con cũng được tạo bằng mã; các tiếng động còn lại lấy từ những bộ miễn phí bản quyền (CC0). Nguồn cụ thể ghi trong [CREDITS.md](CREDITS.md).
