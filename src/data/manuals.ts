export type ManualId = 'nguLoi' | 'vanQuan' | 'phongLoiBo' | 'diHoa' | 'amDuong' | 'thienNhan'

export interface ManualDef {
  id: ManualId
  name: string
  effect: string
  condition: string
}

export const MANUAL_WAVES: readonly number[] = [2, 4]

export const MANUAL_CHOICES = 3

export const MANUAL_TUNING = {
  nguLoi: { every: 5, scale: 0.4, reach: 120 },
  vanQuan: { targets: 2, reach: 100, scale: 0.4 },
  phongLoiBo: { radius: 24, spacing: 24, duration: 1, scale: 0.8 },
  diHoa: { reach: 120 },
  amDuong: { delay: 0.6, scale: 0.35 },
  thienNhan: { window: 1.5, cooldown: 3, radius: 40, scale: 0.5 },
} as const

const { nguLoi, vanQuan, phongLoiBo, amDuong, thienNhan } = MANUAL_TUNING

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
    'Cần Lôi Ấn cùng Trấn Phù hoặc Lôi Trống.'),
  define('amDuong', 'Âm Dương Đảo Chuyển',
    `Sau Lôi Trống ${seconds(amDuong.delay)} có sóng ngược ${percent(amDuong.scale)}: kéo vào, Hút Vào thì đẩy ra.`,
    'Cần Lôi Trống.'),
  define('thienNhan', 'Thiên Nhân Hợp Nhất',
    `Hai chiêu khác nhau trúng một địch trong ${seconds(thienNhan.window)} thì nổ lan ${percent(thienNhan.scale)}. Mỗi địch hồi ${seconds(thienNhan.cooldown)}.`,
    'Cần ít nhất 2 chiêu.'),
]

export const manualById = (id: ManualId) => MANUALS.find((manual) => manual.id === id)!
