/** Invented names for trying the app. Any likeness to a real class is chance. */
export const SAMPLE_NAMES = [
  'Nguyễn Hải An',
  'Trần Thu Ba',
  'Lê Quốc Bình',
  'Phạm Bích Châu',
  'Hoàng Mạnh Cường',
  'Vũ Ngọc Diễm',
  'Đặng Tiến Dũng',
  'Bùi Thùy Dương',
  'Đỗ Trọng Đạt',
  'Hồ Hương Giang',
  'Ngô Thanh Hà',
  'Dương Trung Hiếu',
  'Lý Mai Hoa',
  'Phan Việt Hoàng',
  'Đinh Lan Hương',
  'Trịnh Gia Huy',
  'Mai Đăng Khôi',
  'Tạ Diệu Lan',
  'Cao Thành Long',
  'Lương Tuyết Mai',
  'Võ Nhật Minh',
  'Châu Hoài Nam',
  'Tô Kim Ngân',
  'Hà Bảo Nguyên',
  'Đoàn Yến Nhi',
  'Kiều Tấn Phát',
  'Lâm Hồng Phúc',
  'Quách Minh Quân',
  'Thái Như Quỳnh',
  'La Trường Sơn',
  'Nghiêm Anh Thư',
  'Từ Cẩm Tiên',
  'Văn Đức Toàn',
  'Chu Phương Uyên',
  'Âu Khánh Vy',
]

/** One for each kind of question: maths, physics, chemistry, literature and a language. */
export const SAMPLE_QUESTIONS = [
  {
    subject: 'Toán 9',
    text: String.raw`Giải hệ phương trình bằng phương pháp thế:
$$\begin{cases} 2x - y = 1 \\ x + 3y = 11 \end{cases}$$
Sau đó thử lại nghiệm.`,
    answer: String.raw`Từ phương trình đầu, $y = 2x - 1$. Thay vào phương trình sau: $7x = 14$.
Nghiệm là $(x; y) = (2; 3)$.`,
  },
  {
    subject: 'Vật lí 8',
    text: String.raw`Một khối nhôm nặng $540\,\mathrm{g}$, thể tích $200\,\mathrm{cm^3}$. Tính **khối lượng riêng** của nhôm.`,
    answer: String.raw`$$D = \frac{m}{V} = \frac{540}{200} = 2,7\,\mathrm{g/cm^3}$$`,
  },
  {
    subject: 'Hóa học 8',
    text: String.raw`Chọn hệ số thích hợp để hoàn thành phương trình hóa học:
$$\mathrm{Al + O_2 \xrightarrow{t^o} Al_2O_3}$$`,
    answer: String.raw`$\mathrm{4Al + 3O_2 \xrightarrow{t^o} 2Al_2O_3}$`,
  },
  {
    subject: 'Ngữ văn 6',
    text: '**So sánh** và **ẩn dụ** khác nhau ở điểm nào? Đặt một câu cho mỗi biện pháp.',
    answer:
      'So sánh nêu cả hai sự vật, thường nối bằng từ *như*, *là*, *tựa*. Ẩn dụ gọi sự vật này bằng tên của sự vật khác có nét giống nó.',
  },
  {
    subject: 'Tiếng Anh 7',
    text: 'Đổi câu sau sang **thì quá khứ đơn**:\n*My sister goes to the library on foot.*',
    answer: '*My sister went to the library on foot.*',
  },
]
