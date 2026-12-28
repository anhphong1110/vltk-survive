export type IconGroup = 'skills' | 'gear' | 'legendary' | 'manual' | 'potion' | 'relic' | 'event' | 'gem' | 'pickup' | 'affix'

export interface IconRef {
  readonly group: IconGroup
  readonly id: string
}

const names = (list: string): readonly string[] => list.split(' ')

export const ICON_IDS: Readonly<Record<IconGroup, readonly string[]>> = {
  affix: names('tanKhi hoGiap tocHanh phanTach hoaHoan hanSuong lienKet phanChan'),
  event: names('thuongNhanHacThi tanQuyenCamThuat hoTongTieuCuc tyThiCaoNhan batQuaiTran suoiLinhDuoc homDoBiNguyen anSiTruyenCong khoBauHoangPhe'),
  gear: names('voBao nonLa khanVan haiCo giayDaTrau tuiThom thietKiem trucThuong giapMay ngocBoi thienLoiChuy thienLoiQuan thienLoiNgoa thienLoiPhu huyenVuGiap huyenVuKhoi huyenVuNgoa huyenVuAn'),
  gem: names('kim-1 moc-1 thuy-1 hoa-1 tho-1 kim-2 moc-2 thuy-2 hoa-2 tho-2 kim-3 moc-3 thuy-3 hoa-3 tho-3'),
  legendary: names('canLongVan giapVayDong huyetTamY muLongHac ungCuoiGio ngocBoiSongNgu doanHonDao voAnhQuan hanBangLy amDuongBoi'),
  manual: names('lienHoanQuyet chanCoPho tranDoLuc nhatKichPho kiemLuanKinh phienThienPho tienThuatLuc hoiPhongDao phaGiapLuc phiYenBo lienKichPho doanTamKinh thienDiaTran nguHanhChanGiai quyTucCong thietBoSam'),
  pickup: names('xp gold gear'),
  potion: names('lucDan tocDan tamDan huyetDan thietDan'),
  relic: names('laBanLech hoLoGom chuongNgocNut tuiGioRach denDauCan'),
  skills: names('lienLoi loiTrong tranPhu danLoiQuyNguyen loiTruongTran thienLoiVong nguLoiOanhDinh banThachLoiGiap thienTeTanLoi loiKiemTran lietDiaChan hoTheLoiCuong hoaLienTram chuTuocAn cuuDuongLienHoa duongViemHoTam hoaTienLienChau phiDaoHoiToan viemBocTram hoaVuManThien xichViemXung phuongHoangNietBan phanThanQuyet nhienHuyetCong'),
}

export const iconId = (source: string): string => source.slice(source.lastIndexOf(':') + 1)

export const hasIcon = ({ group, id }: IconRef): boolean => ICON_IDS[group].includes(iconId(id))

export const iconFile = ({ group, id }: IconRef): string => `icons/${group}/${iconId(id)}.webp`

export const iconUrl = (icon: IconRef): string => `${import.meta.env.BASE_URL}assets/art/${iconFile(icon)}`
