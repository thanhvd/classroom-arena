import { shuffle } from './selection'

/** An agreement for the class. The app does nothing with it but show and store it (DEC-005). */
export interface Perk {
  title: string
  /** Fits one student and a group, and promises nothing that the app would have to do. */
  text: string
}

export const PERKS: Perk[] = [
  { title: 'Xin thêm điểm', text: 'Trả lời tốt thì được xin thêm điểm. Thầy cô quyết định.' },
  { title: 'Cả lớp góp ý', text: 'Được nghe cả lớp góp ý một lần trước khi trả lời.' },
  { title: 'Thêm người giúp sức', text: 'Được mời một bạn lên bảng làm cùng.' },
  { title: 'Gợi ý bước đầu', text: 'Được thầy cô gợi ý bước làm đầu tiên.' },
  { title: 'Tự lực', text: 'Trả lời trọn vẹn mà không nhờ ai.' },
  { title: 'Làm lại lần nữa', text: 'Nếu chưa đúng thì được trả lời lại một lần.' },
  {
    title: 'Bạn trả lời thay',
    text: 'Được nhờ một bạn trả lời thay. Lượt này vẫn tính cho người được gọi.',
  },
]

/** Three different cards, each with the same chance at each place. */
export const dealPerks = () => shuffle(PERKS).slice(0, 3)
