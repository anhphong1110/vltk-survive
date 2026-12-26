export type ManualId =
  | 'nguLoi' | 'vanQuan' | 'phongLoiBo' | 'diHoa' | 'amDuong' | 'thienNhan'
  | 'tuDien' | 'loiCuong' | 'phuDan' | 'thienUy' | 'hanhVan' | 'duLuc'

export interface ManualDef {
  id: ManualId
  name: string
  effect: string
  condition: string
}

export const MANUAL_WAVES: readonly number[] = [2, 4, 8, 12, 16]

export const MANUAL_CHOICES = 3

export const MANUAL_TUNING = {
  nguLoi: { every: 5, scale: 0.4, reach: 120 },
  vanQuan: { targets: 2, reach: 100, scale: 0.4 },
  phongLoiBo: { radius: 24, spacing: 24, duration: 1, scale: 0.8 },
  diHoa: { reach: 120 },
  amDuong: { delay: 0.6, scale: 0.35 },
  thienNhan: { window: 1.5, cooldown: 3, radius: 40, scale: 0.5 },
  tuDien: { every: 3, scale: 1 },
  loiCuong: { crowd: 3, share: 0.12, duration: 4 },
  phuDan: { radius: 100, power: 0.5 },
  thienUy: { scale: 1 },
  hanhVan: { bonus: 0.3, duration: 1.5 },
  duLuc: { share: 0.25, cooldown: 12 },
} as const

const { nguLoi, vanQuan, phongLoiBo, amDuong, thienNhan, tuDien, loiCuong, phuDan, thienUy, hanhVan, duLuc } = MANUAL_TUNING

const percent = (share: number) => `${Math.round(share * 100)}%`

const seconds = (value: number) => `${String(value).replace('.', ',')} giây`

const define = (id: ManualId, name: string, effect: string, condition: string): ManualDef => ({ id, name, effect, condition })

export const MANUALS: readonly ManualDef[] = [
  define('nguLoi', 'Ngũ Lôi Oanh Đỉnh',
    `Cứ ${nguLoi.every} lần chiêu trúng địch thì gọi một tia sét, mạnh ${percent(nguLoi.scale)} đòn đó.`,
    'Hợp mọi bộ chiêu.'),
  define('vanQuan', 'Lôi Đình Vạn Quân',
    `Đòn chiêu chí mạng phân tia sang ${vanQuan.targets} địch gần đó, mỗi tia ${percent(vanQuan.scale)}.`,
    'Càng nhiều chí mạng càng mạnh.'),
  define('phongLoiBo', 'Phong Lôi Bộ',
    `Lướt né để lại vệt điện ${seconds(phongLoiBo.duration)}, mỗi cú lướt đánh mỗi địch một lần.`,
    'Bấm Space để lướt.'),
  define('diHoa', 'Di Hoa Tiếp Mộc',
    'Đòn chiêu hạ địch đang mang ấn thì ấn chuyển sang địch gần đó.',
    'Cần Túy Tiên Tá Cốt cùng Thiên Lôi Chấn Nhạc hoặc Cuồng Phong Sậu Điện.'),
  define('amDuong', 'Âm Dương Đảo Chuyển',
    `Sau Cuồng Phong Sậu Điện ${seconds(amDuong.delay)} có sóng ngược ${percent(amDuong.scale)}: kéo vào, Cửu Thiên Cương Phong thì đẩy ra.`,
    'Cần Cuồng Phong Sậu Điện.'),
  define('thienNhan', 'Thiên Nhân Hợp Nhất',
    `Hai chiêu khác nhau trúng một địch trong ${seconds(thienNhan.window)} thì nổ lan ${percent(thienNhan.scale)}. Mỗi địch hồi ${seconds(thienNhan.cooldown)}.`,
    'Cần ít nhất 2 chiêu.'),
  define('tuDien', 'Tụ Điện',
    `Tia đầu Thiên Tế Tấn Lôi trúng cùng một địch ${tuDien.every} lần liền thì gây thêm ${percent(tuDien.scale)} đòn đó.`,
    'Cần Thiên Tế Tấn Lôi.'),
  define('loiCuong', 'Lôi Cương',
    `Cuồng Phong Sậu Điện trúng ${loiCuong.crowd} địch hoặc một trùm thì được khiên ${percent(loiCuong.share)} máu trong ${seconds(loiCuong.duration)}.`,
    'Cần Cuồng Phong Sậu Điện.'),
  define('phuDan', 'Phù Dẫn',
    `Thiên Lôi Chấn Nhạc trúng địch thì làm chậm ${percent(phuDan.power)} mọi địch quanh điểm chạm.`,
    'Cần Thiên Lôi Chấn Nhạc.'),
  define('thienUy', 'Thiên Uy',
    `Ra Lôi Động Cửu Thiên gọi thêm một tia ${percent(thienUy.scale)} vào địch nhiều máu nhất trên màn hình.`,
    'Cần Lôi Động Cửu Thiên.'),
  define('hanhVan', 'Hành Vân',
    `Lướt né xong chạy nhanh thêm ${percent(hanhVan.bonus)} trong ${seconds(hanhVan.duration)}, không thêm miễn sát thương.`,
    'Hợp mọi lối.'),
  define('duLuc', 'Dư Lực',
    `Bật buff thì hồi ${percent(duLuc.share)} máu đã mất. Hai phím chung hồi ${seconds(duLuc.cooldown)}.`,
    'Cần ít nhất một buff.'),
]

export const manualById = (id: ManualId) => MANUALS.find((manual) => manual.id === id)!
