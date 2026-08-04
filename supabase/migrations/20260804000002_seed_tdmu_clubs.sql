-- Seed CLB/Đội/Nhóm TDMU from official contact list
-- Skips inactive / non-club rows (TCM, Đội Phản ứng Nhanh, Ban Tình nguyện)

insert into public.clubs (name, description, type, faculty)
values
  -- ===== CLB thuộc Hội Sinh viên Trường (STUDENT) =====
  (
    'Câu Lạc bộ Sinh viên Khởi nghiệp (TSSC)',
    'Người liên hệ: Phạm Chí Trọng. Trực thuộc Hội Sinh viên trường Đại học Thủ Dầu Một.',
    'STUDENT',
    'Hội Sinh viên Trường'
  ),
  (
    'Câu Lạc bộ Sinh viên 5 Tốt',
    'Người liên hệ: Đinh Nguyễn Nhựt Duy, Nguyễn Hồng Thắm. Trực thuộc Hội Sinh viên trường Đại học Thủ Dầu Một.',
    'STUDENT',
    'Hội Sinh viên Trường'
  ),
  (
    'Câu Lạc bộ Những nhà sáng lập (TFC)',
    'Người liên hệ: Nguyễn Thượng Thùy Linh, Phạm Thị Trang. Trực thuộc Hội Sinh viên trường Đại học Thủ Dầu Một.',
    'STUDENT',
    'Hội Sinh viên Trường'
  ),
  (
    'Câu Lạc bộ Kỹ năng',
    'Người liên hệ: Trần Thị Phượng, Đào Anh Thư, Thuỳ Linh. Trực thuộc Hội Sinh viên trường Đại học Thủ Dầu Một.',
    'STUDENT',
    'Hội Sinh viên Trường'
  ),
  (
    'Câu Lạc bộ Văn nghệ (CTU)',
    'Người liên hệ: Nguyễn Thị Quỳnh Như, Nguyễn Gia Huy. Trực thuộc Hội Sinh viên trường Đại học Thủ Dầu Một.',
    'STUDENT',
    'Hội Sinh viên Trường'
  ),

  -- ===== CLB/Đội thuộc Đoàn Trường (STUDENT) =====
  (
    'Đội Xung Kích',
    'Người liên hệ: Nguyễn Thị Bảo Nhi, Mai Phương. Trực thuộc Đoàn trường Đại học Thủ Dầu Một.',
    'STUDENT',
    'Đoàn Trường'
  ),
  (
    'Câu Lạc bộ Hữu nghị Việt Lào (V-L)',
    'Người liên hệ: Hà Thị Anh Thư. Trực thuộc Đoàn trường Đại học Thủ Dầu Một.',
    'STUDENT',
    'Đoàn Trường'
  ),
  (
    'Câu Lạc bộ Hạt giống đỏ',
    'Người liên hệ: Lê Nguyễn Phi Long. Trực thuộc Đoàn trường Đại học Thủ Dầu Một.',
    'STUDENT',
    'Đoàn Trường'
  ),
  (
    'Câu Lạc bộ Lý luận Trẻ',
    'Người liên hệ: Lê Nhật Tiến. Trực thuộc Đoàn trường Đại học Thủ Dầu Một.',
    'STUDENT',
    'Đoàn Trường'
  ),
  (
    'Câu Lạc bộ Sinh viên Nghiên cứu Khoa học',
    'Người liên hệ: Huỳnh Thế An. Trực thuộc Đoàn trường Đại học Thủ Dầu Một.',
    'STUDENT',
    'Đoàn Trường'
  ),

  -- ===== CLB thuộc Đoàn/LCH Cơ sở (FACULTY) =====
  (
    'Câu Lạc bộ Truyền thông, Nghệ thuật và Du lịch (MAT)',
    'Người liên hệ: Lê Hải Đường. Trực thuộc Đoàn Hội Khoa Công nghiệp Văn hóa, Thể thao và Du lịch.',
    'FACULTY',
    'Khoa Công nghiệp Văn hóa, Thể thao và Du lịch'
  ),
  (
    'Câu Lạc bộ Kỹ năng Sư phạm',
    'Người liên hệ: Nguyễn Quang Khánh. Trực thuộc Đoàn Hội Khoa Sư Phạm.',
    'FACULTY',
    'Khoa Sư phạm'
  ),
  (
    'Câu Lạc bộ Văn Học - Báo Chí - Truyền thông',
    'Người liên hệ: Mai Đoàn Gia Anh, Đoàn Khánh Linh. Trực thuộc Đoàn Hội Khoa Sư Phạm.',
    'FACULTY',
    'Khoa Sư phạm'
  ),
  (
    'Câu Lạc bộ Trẻ thơ',
    'Người liên hệ: Thanh Vân, Minh Tiên. Trực thuộc Đoàn Hội Khoa Sư Phạm.',
    'FACULTY',
    'Khoa Sư phạm'
  ),
  (
    'Câu Lạc bộ Lễ tân REC',
    'Người liên hệ: Huỳnh Mai. Trực thuộc Đoàn Hội Khoa Sư Phạm.',
    'FACULTY',
    'Khoa Sư phạm'
  ),
  (
    'Câu Lạc bộ học thuật Trường Kinh tế Tài chính (FAC)',
    'Người liên hệ: Nguyễn Ngọc Quý. Trực thuộc Đoàn Hội Trường Kinh tế Tài chính.',
    'FACULTY',
    'Trường Kinh tế Tài chính'
  ),
  (
    'Câu Lạc bộ Nhà Lãnh Đạo tương lai (FLC)',
    'Người liên hệ: Quách Huệ Nhàn. Trực thuộc Đoàn Hội Trường Kinh tế Tài chính.',
    'FACULTY',
    'Trường Kinh tế Tài chính'
  ),
  (
    'Câu Lạc bộ Bảo vệ Môi trường và Khởi nghiệp',
    'Người liên hệ: Nguyễn Thị Loan. Trực thuộc Đoàn Hội Trường Luật và Quản lý phát triển.',
    'FACULTY',
    'Trường Luật và Quản lý phát triển'
  ),
  (
    'Câu Lạc bộ Luật gia Tương lai',
    'Người liên hệ: Nguyễn Ngọc Hải Châu. Trực thuộc Đoàn Hội Trường Luật và Quản lý phát triển.',
    'FACULTY',
    'Trường Luật và Quản lý phát triển'
  ),
  (
    'Câu Lạc bộ Hành chính',
    'Người liên hệ: Nguyễn Vũ Đại Dương. Trực thuộc Đoàn Hội Trường Luật và Quản lý phát triển.',
    'FACULTY',
    'Trường Luật và Quản lý phát triển'
  ),
  (
    'Câu Lạc bộ Tiếng Anh và Truyền thông',
    'Người liên hệ: Trần Thanh Huyền. Trực thuộc Đoàn Hội Trường Luật và Quản lý phát triển.',
    'FACULTY',
    'Trường Luật và Quản lý phát triển'
  ),
  (
    'Câu Lạc bộ AIOT',
    'Người liên hệ: Khương Hồng Thanh. Trực thuộc Đoàn Hội Viện Đào tạo Công nghệ Thông tin, Chuyển đổi số.',
    'FACULTY',
    'Viện Đào tạo CNTT, Chuyển đổi số'
  ),
  (
    'Câu Lạc bộ Công nghệ Mạng và Đa phương tiện',
    'Người liên hệ: Bùi Minh Châu. Trực thuộc Đoàn Hội Viện Đào tạo Công nghệ Thông tin, Chuyển đổi số.',
    'FACULTY',
    'Viện Đào tạo CNTT, Chuyển đổi số'
  ),
  (
    'Câu Lạc bộ IT',
    'Người liên hệ: Khương Hồng Thanh. Trực thuộc Đoàn Hội Viện Đào tạo Công nghệ Thông tin, Chuyển đổi số.',
    'FACULTY',
    'Viện Đào tạo CNTT, Chuyển đổi số'
  ),
  (
    'Câu Lạc bộ Sketchers',
    'Người liên hệ: Ngô Hiển Long. Trực thuộc Đoàn Hội Viện Đào tạo Kiến Trúc, Xây dựng và Giao thông.',
    'FACULTY',
    'Viện Đào tạo Kiến trúc, Xây dựng và Giao thông'
  ),
  (
    'Câu Lạc bộ Nghệ thuật',
    'Người liên hệ: Lâm Trung Hiếu. Trực thuộc Đoàn Hội Viện Đào tạo Ngoại Ngữ.',
    'FACULTY',
    'Viện Đào tạo Ngoại Ngữ'
  ),
  (
    'Câu Lạc bộ Tiếng Anh TESC-Dreamers',
    'Người liên hệ: Lâm Trung Hiếu. Trực thuộc Đoàn Hội Viện Đào tạo Ngoại Ngữ.',
    'FACULTY',
    'Viện Đào tạo Ngoại Ngữ'
  ),
  (
    'Câu Lạc bộ Hán Ngữ',
    'Người liên hệ: Lâm Trung Hiếu. Trực thuộc Đoàn Hội Viện Đào tạo Ngoại Ngữ.',
    'FACULTY',
    'Viện Đào tạo Ngoại Ngữ'
  ),
  (
    'Câu Lạc bộ IIOT',
    'Người liên hệ: Khương Hồng Thanh. Trực thuộc Đoàn Hội Viện Kỹ thuật Công nghệ.',
    'FACULTY',
    'Viện Kỹ thuật Công nghệ'
  ),
  (
    'Câu Lạc bộ Kỹ Thuật Robot',
    'Người liên hệ: Anh Vũ, Trần Ngọc Nguyên Hảo. Trực thuộc Đoàn Hội Viện Kỹ thuật Công nghệ.',
    'FACULTY',
    'Viện Kỹ thuật Công nghệ'
  ),
  (
    'Câu Lạc bộ Tư duy Mở',
    'Người liên hệ: Phương Linh, Trần Sử Yến Nhi. Trực thuộc Đoàn Hội Viện Công nghệ Xanh và bền vững.',
    'FACULTY',
    'Viện Công nghệ Xanh và bền vững'
  ),
  (
    'Câu Lạc bộ Tình nguyện Lửa hồng',
    'Trực thuộc Đoàn Hội Viện Kỹ thuật Công nghệ.',
    'FACULTY',
    'Viện Kỹ thuật Công nghệ'
  );
