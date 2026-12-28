export const CREDIT_AUTHOR = "Dự án Võ Nhân";
export const CREDIT_LICENSE = "Tự tạo, thuộc sở hữu dự án";

export interface CreditEntry {
  readonly title: string;
  readonly author: string;
  readonly license: string;
  readonly source: string;
  readonly note: string;
}

export interface CreditSection {
  readonly heading: string;
  readonly entries: readonly CreditEntry[];
}

function own(title: string, source: string, note: string): CreditEntry {
  return {
    title,
    author: CREDIT_AUTHOR,
    license: CREDIT_LICENSE,
    source,
    note,
  };
}

function cc0(
  title: string,
  author: string,
  source: string,
  note: string,
): CreditEntry {
  return { title, author, license: "CC0 1.0", source, note };
}

export const CREDIT_SECTIONS: readonly CreditSection[] = [
  {
    heading: "Âm thanh",
    entries: [
      own(
        "Bộ hiệu ứng âm thanh",
        "src/audio/sfxSynth.ts",
        "18 hiệu ứng tổng hợp bằng mã, cũng thay khi tiếng thu không nạp được",
      ),
      cc0(
        "80 CC0 RPG SFX",
        "rubberduck",
        "https://opengameart.org/content/80-cc0-rpg-sfx",
        "Tiếng thu: đánh trúng, chí mạng, hạ quái, chiêu, khiên, hồi máu",
      ),
      cc0(
        "RPG Sound Pack",
        "artisticdude",
        "https://opengameart.org/content/rpg-sound-pack",
        "Tiếng thu: nhặt vàng, ra chiêu, cảnh báo, bấm nút",
      ),
      own(
        "Nhạc màn hình chính",
        "src/audio/v1/score.ts (menu)",
        "Vòng lặp ngũ cung",
      ),
      own(
        "Nhạc vùng 1",
        "src/audio/v1/score.ts (trucLam)",
        "Vòng lặp ngũ cung cho ải 1–7",
      ),
      own(
        "Nhạc vùng 2",
        "src/audio/v1/score.ts (coTran)",
        "Vòng lặp ngũ cung cho ải 8–15",
      ),
      own(
        "Nhạc vùng 3",
        "src/audio/v1/score.ts (tuyetSon)",
        "Vòng lặp ngũ cung cho ải 16–23",
      ),
      own(
        "Nhạc vùng 4",
        "src/audio/musicScores.ts (zone4)",
        "Vòng lặp ngũ cung cho ải 24–30",
      ),
      own(
        "Nhạc trùm",
        "src/audio/v1/score.ts (boss)",
        "Vòng lặp trận trùm, thêm lớp cao trào từ pha 2",
      ),
    ],
  },
  {
    heading: "Hình ảnh",
    entries: [
      own(
        "Tranh đêm màn hình chính",
        "public/assets/art/stage/night.webp",
        "Do AI (Astra) vẽ riêng cho dự án",
      ),
      own(
        "Biểu tượng giao diện",
        "src/ui/components/icons.tsx, gearIcons.tsx, nodeIcons.tsx",
        "SVG viết trực tiếp trong mã",
      ),
      own(
        "Hình minh họa trong trận",
        "public/assets/art/",
        "Do AI (Astra) vẽ riêng cho dự án; hiệu ứng chiêu Côn Lôn vẽ bằng mã, chữ bùa dùng phông Droid Sans Fallback (Apache 2.0)",
      ),
    ],
  },
];
