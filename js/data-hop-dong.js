/* Dữ liệu MỚI của phân hệ Hợp đồng (MS22–MS24) (`hop-dong`) — T77 S3 (D-129). BA của phân hệ sửa tệp này, không thêm vào js/data.js.
   Nạp ngay sau data.js / sx-data.js (index.html), trước flow.js và các màn: đọc / bổ sung window.D được.
   Mẫu:
     D.menu.find((g) => g.label === "<nhóm menu>").children.push({ label: "<mục mới>", path: "<route>" });
     D.openPoints["P-HD-01"] = { scr: "SCR-…", q: "<câu hỏi>", def: "GIẢ LẬP …" };
   Màn mới đăng ký route ở tệp màn của phân hệ: (window.AppRoutes = window.AppRoutes || []).push({ match, active, render }) — xem js/app.js. */
(function () {
  const D = window.D; // eslint-disable-line no-unused-vars
  /* T79 (D-131): điểm treo mới của phân hệ Hợp đồng — phần còn lại so với hệ thống cũ (file Convert 19/11, ảnh HT-HD-IMG2). */
  Object.assign(D.openPoints, {
    'P-HD-01': { scr: 'SCR-86', src: 'HT-HD-IMG2 6525; DX-18', q: 'Xuất nhập khẩu: quy trình mới chưa có bước ghi tờ khai hải quan, thuế nhập khẩu, giấy phép nhập khẩu, giấy xác nhận hàng ANQP, chứng nhận người sử dụng cuối cùng — ai nhập, ở bước nào, hợp đồng nào phải có',
      def: 'GIẢ LẬP — theo đề xuất DX-18: nhóm trường XNK trong eForm bước giao nhận MS23.02 (Phòng Hợp đồng nhập khi hàng thông quan), hiện khi nhà thầu nước ngoài hoặc mẫu hợp đồng 9 / 10; dữ liệu mẫu (số tờ khai, thuế NK 5%, CO / CQ bản sao) suy từ hợp đồng' },
    'P-HD-02': { scr: 'SCR-86', src: 'HT-HD-IMG2 6521, 6534', q: 'Mã tài sản của hàng hoá đã nhận: lấy từ SAP / phân hệ QLTS sau ghi tăng hay ĐTMS cấp; đồng bộ lúc nào',
      def: 'GIẢ LẬP — chỉ xem, đồng bộ từ SAP sau khi ghi tăng (có nghiệm thu Đạt của đợt); chưa ghi tăng hiện "Chưa ghi tăng"; dịch vụ "Không áp dụng". Tích hợp SAP chưa giao PIC' },
    'P-HD-03': { scr: 'SCR-85', src: 'HT-HD-IMG2 6507, 6508, 6540; DX-17', q: 'Hợp đồng không qua LCNT (từ tờ trình / ĐXMS đã phê duyệt + khoản mục chi phí): những trường hợp nào được phép, giới hạn giá trị, ai duyệt',
      def: 'GIẢ LẬP — theo đề xuất DX-17: chọn ĐXMS đã phê duyệt chưa đưa vào KHLCNT, hoặc phần công việc không áp dụng LCNT của KHLCNT (Điều 23 khoản 2 điểm e — BM01); giá trị hợp đồng không vượt giá trị ĐXMS / phần đó; nhà thầu chọn từ danh mục; khoản mục chi phí chọn trong danh sách cố định (chưa có danh mục khoản mục của ĐXMS)' },
    'P-HD-04': { scr: 'SCR-85, SCR-86', src: 'HT-HD-IMG2 6507, 6512; DG-MS24; DG-MS23.03', q: 'Người chuyển tiền, Đầu mối dự án / đơn vị, Đầu mối KCS: chọn theo người cụ thể hay theo vai trò của ma trận; danh sách người được chọn',
      def: 'GIẢ LẬP — chọn ở SCR-85 (sửa ở MS22 bước 1): Người chuyển tiền trong nhân sự Phòng Hợp đồng; Đầu mối dự án là người của đơn vị sử dụng; Đầu mối KCS = Phòng Đảm bảo hàng hóa (hàng hoá) hoặc Đơn vị sử dụng (dịch vụ). Hợp đồng mẫu lấy theo persona' },
    'P-HD-05': { scr: 'SCR-86', src: 'HT-HD-IMG2 6512, 6518', q: 'Loại chi phí của dòng phân bổ: là thuộc tính của khoản mục chi phí (danh mục) hay của đề tài / dự án; danh sách giá trị',
      def: 'GIẢ LẬP — ánh xạ theo loại đề tài / dự án: KHCN → Chi phí nghiên cứu KHCN; Hoạt động TX → Chi phí hoạt động thường xuyên; Dự án đầu tư → Chi phí đầu tư; SXKD → Chi phí sản xuất kinh doanh' },
    'P-HD-06': { scr: 'SCR-84, SCR-86', src: 'QT-10.2.5; DG-MS23.03; HT-HD-IMG2 6524', q: 'Mức nghiệm thu PAC / FAC của từng hợp đồng và thời hạn ký từng biên bản: AI trích từ điều khoản hợp đồng hay chọn theo mẫu hợp đồng',
      def: 'GIẢ LẬP — mức nghiệm thu là trường của hợp đồng (AI trích ở MS23, sửa được — D-131 Q3): hàng hoá cần lắp đặt / tích hợp → PAC → FAC, hàng hoá khác → FAC, dịch vụ → nghiệm thu dịch vụ; thời hạn: PAC 15 ngày từ HOC, FAC theo mốc nghiệm thu tổng thể, thanh lý 30 ngày từ khi hết hạn hợp đồng' },
    'P-HD-07': { scr: 'SCR-84, SCR-86', src: 'Kho comment 01/12 Nhi #184, #309; HT-HD-IMG2', q: 'Hình thức ký Ký MSC, Đặc biệt (hệ thống cũ): dùng trong trường hợp nào ở quy trình mới (MS22 chỉ có VContract / ký giấy); có đổi luồng ký không',
      def: 'GIẢ LẬP — Hình thức ký có 4 giá trị Ký cứng, Ký điện tử, Ký MSC, Đặc biệt (lọc, cột, Chi tiết); hợp đồng ký VContract = Ký điện tử, ký giấy = Ký cứng; Ký MSC / Đặc biệt chỉ đến từ Nhập hợp đồng, chưa đổi luồng ký MS22' },
    /* Kho comment 02/12 (Nhi #343–#386). */
    'P-HD-08': { scr: 'SCR-86', src: 'Kho comment 02/12 Nhi #358', q: 'Tab Lô hàng theo HĐ: lô hàng là đợt giao hàng theo kế hoạch hợp đồng hay lô nhập kho (ASN / phiếu nhập của Quản lý kho); cần những trường nào, có gắn PO / ASN không',
      def: 'GIẢ LẬP — mỗi đợt giao hàng của hợp đồng (MS23 mốc giao hàng → MS23.02 đợt bàn giao) là một lô: mã lô, đợt, ngày giao kế hoạch / thực tế, địa điểm, hàng hoá trong lô, giá trị lô chưa VAT, số biên bản bàn giao, trạng thái (Chưa giao / Quá hạn giao / Đã giao / KCS)' },
    'P-HD-09': { scr: 'SCR-85, SCR-86', src: 'Kho comment 02/12 Nhi #343, #366, #367', q: 'Trường Hàng hóa là ô tóm tắt hay danh mục chọn; hợp đồng gộp nhiều gói thầu có bắt buộc cùng đối tác, cùng KHLCNT không; chọn Loại hợp đồng HĐ Khung / HĐ PO ở màn Thêm mới thì có sinh thỏa thuận khung / đơn hàng không',
      def: 'GIẢ LẬP — nhiều gói thầu: bắt buộc cùng đối tác trúng thầu (kiểm khi Lưu), không bắt buộc cùng KHLCNT. Đã có nguồn (03/12): Hàng hóa là dropdown 11 loại (#388); HĐ PO gắn một HĐ khung (HD-NOTE Q&A 2, #460); HĐ Khung chạy thương thảo, ký, thanh lý, HĐ PO chạy thực hiện (người dùng chốt 03/12) — xem P-HD-11' },
    /* Bộ Hợp đồng 03/12 (HD-NOTE, BM-HD-DS) — luồng Thêm mới hợp đồng. */
    'P-HD-10': { src: 'HD-NOTE Q&A 1, Note 1; BM-HD-DS; INDEX C21', q: 'Chọn mẫu hợp đồng theo Loại HĐ × Hàng hóa × Điều kiện thanh toán: khi nào dùng nhóm đơn giản (7.x, 8.x, 11.x) thay nhóm phức tạp; Vật tư linh kiện, Xây dựng dùng mẫu nào; số mẫu HĐ ngoại (Mẫu 8 / 10 trong danh mục, 9 / 10 trong bộ tệp)',
      def: 'GIẢ LẬP — chọn nhóm phức tạp (1.x hàng hóa, 3.x dịch vụ phi tư vấn, 5 tư vấn); thỏa thuận khung 2 / 4 / 6; đối tác nước ngoài → 10 (hàng hóa) / 9 (dịch vụ) theo tên tệp; Vật tư linh kiện theo mẫu hàng hóa sẵn có; Xây dựng và tổ hợp không có mẫu → "soạn tay ở MS22". Danh mục SCR-103 (T108 L5): 11.0–11.2 thêm dạng chưa có tệp, Ngừng áp dụng; 7.3 / 7.4 / 7.5 / 7.7 / 8.x giữ, ghi chờ VHT xác nhận (❓ C21 b, c); mẫu 2 / 4 / 6 bản 18/11 (C21 d)', scr: 'SCR-85, SCR-103' },
    'P-HD-11': { scr: 'SCR-85, SCR-87', src: 'HD-NOTE Q&A 2; BM-HD-2026-2', q: 'Hợp đồng Loại HĐ Khung tạo ở Thêm mới: thời hạn hiệu lực của thỏa thuận khung lấy ở đâu (nhập khi tạo / AI trích từ thỏa thuận khung đã ký)',
      def: 'GIẢ LẬP — giá trị HĐ khung = tổng hạng mục, hiệu lực từ ngày ký (chưa ký: ngày tạo) đến hết 24 tháng; HĐ PO chỉ gọi được trong thời hạn này' },
    /* P-HD-12 (HĐ PO có chạy MS22 không) — người dùng chốt 03/12: HĐ PO không thương thảo, ký, thanh lý; chạy thực hiện. HĐ Khung chạy MS22 + MS23.04, không chạy thực hiện. */
  });
  /* T108 L1 (INDEX C20 c, BA 03/12): MS24 — Đơn vị đề xuất mua sắm của hợp đồng lập yêu cầu chuyển tiền (bước 1, bổ sung bước 3) sau khi hệ thống nhắc
     đến đợt; Phòng Hợp đồng tiếp nhận từ bước 2. Ghi đè cấu hình bước của js/data.js (vai trò trên bước = cấu hình, không đổi BPMN).
     Đợt cuối của hợp đồng có yêu cầu thanh lý chỉ mở khi biên bản thanh lý đã ký (BM-HD-2026 mẫu trong nước: đợt cuối sau BB nghiệm thu và BB thanh lý; BB-2909 §2.4). */
  [1, 3].forEach((n) => Object.assign(D.flows.MS24[n], { who: 'dvsd', q: ['P-144', 'P-HD-13'] }));
  D.demoSets.find((s) => s.key === 'MS24').scenes[0].who = 'dvsd';
  Object.assign(D.hdPayPlan['HĐ-2026-0052'][2], { cond: 'Sau nghiệm thu và Biên bản thanh lý đã ký — 60% giá trị hợp đồng', liq: true });
  Object.assign(D.openPoints, {
    'P-144': Object.assign({}, D.openPoints['P-144'], { def: 'BA 03/12 (INDEX C20 c): Đơn vị đề xuất mua sắm của hợp đồng lập yêu cầu chuyển tiền khi hệ thống email / thông báo nhắc đến đợt thanh toán; Phòng Hợp đồng tiếp nhận, kiểm tra từ bước 2. Lệch QT-10.2.5 bước 2, 11 (ĐVMS lập YCCT) — theo BA. Đơn vị cụ thể: P-HD-13' }),
    'P-HD-13': { scr: 'SCR-86, SCR-102', src: 'INDEX C20 c (BA 03/12); QT-10.2.5 bước 2, 11; T107 nguồn gói thầu', q: '"Đơn vị đề xuất mua sắm" của hợp đồng (người nhận nhắc đến đợt, người lập yêu cầu chuyển tiền MS24) là đơn vị nào khi gói thầu gộp nhiều ĐXMS của nhiều đơn vị',
      def: 'GIẢ LẬP — Đơn vị sử dụng trên hợp đồng (D-168); tài khoản demo: Chuyên viên Đơn vị sử dụng' },
    /* Kho comment 04/12 (#480, #481, #483, #484 — người dùng duyệt 04/12). */
    'P-HD-14': { scr: 'SCR-86', src: 'Kho comment Nhi #480, #481; DG-MS23.04 §C.1; INDEX C20 b', q: 'Hợp đồng nhập từ hệ thống cũ (không có hồ sơ nghiệm thu MS23.03 trên hệ thống) lập biên bản thanh lý thế nào; đợt bàn giao của hợp đồng chưa có hồ sơ theo dõi MS23 ghi ở đâu',
      def: 'GIẢ LẬP — Phòng Hợp đồng bấm Tạo BB thanh lý (khởi tạo MS23.04 bằng cùng message G1, hợp đồng sang Thanh lý) khi hợp đồng yêu cầu thanh lý, đã giao đủ; Thêm mới đợt bàn giao: có MS23 thì vào bước 3 ghi nhận thông báo giao hàng, chưa có thì ghi đợt theo thông báo trên hợp đồng' },
    'P-HD-15': { scr: 'SCR-85, SCR-102', src: 'Kho comment Nhi #484; D-169; BM-HD-DS', q: 'Mẫu hợp đồng không hiển thị khi Thêm mới: hệ thống tự xác định sai mẫu (nhất là hợp đồng từ tờ trình) thì ai được đổi, đổi ở bước nào',
      def: 'GIẢ LẬP — mẫu tự xác định khi Lưu, chỉ xem ở MS22 bước soạn dự thảo; đề xuất Phòng Hợp đồng đổi mẫu ở bước này trước khi gửi đối tác, ghi Lịch sử tác động' },
    'P-HD-16': { scr: 'SCR-86, SCR-87', src: 'Kho comment Nhi #483; P-81 (03/12)', q: 'Đơn hàng ĐH-… của hệ thống cũ chuyển thành HĐ PO: đơn còn đang chạy (Chờ nhà thầu xác nhận, Đang giao) có tiếp tục theo quy trình mới không; "Đã giao đủ" đã qua nghiệm thu chưa; hệ thống cũ có lưu bàn giao / thanh toán theo đơn hàng không',
      def: 'GIẢ LẬP — mỗi đơn hàng là một HĐ PO gắn HĐ khung (mã cũ giữ nguyên, kế thừa dữ liệu khung, hạng mục "Toàn bộ phạm vi"); trạng thái: Chờ nhà thầu xác nhận / Đang giao → Đôn đốc giao hàng (MS23 chờ khởi tạo), Đã giao đủ → Nghiệm thu, Đã thanh toán / Đã hoàn thành → Hoàn thành (ghi một dòng thanh toán đủ giá trị); bàn giao, nghiệm thu cũ để trống' },
    /* Kho comment 10/12 (Nhi #522). */
    'P-HD-17': { scr: 'SCR-86', src: 'Kho comment Nhi #522; HD-NOTE Q&A 10; BM-HD-2026', q: 'Điều kiện thanh lý tùy điều khoản từng hợp đồng: trường chữ Điều kiện thanh lý lấy từ đâu (AI trích từ hợp đồng đã ký hay nhập tay khi tạo hợp đồng), ai được sửa; hệ thống có còn kiểm điều kiện tối thiểu (bàn giao, nghiệm thu, thanh toán xong) trước khi cho tạo yêu cầu thanh lý không',
      def: 'GIẢ LẬP — AI trích điều khoản thanh lý ở MS23 bước 1 cùng Yêu cầu biên bản thanh lý, sửa bằng Sửa thông tin; hợp đồng mẫu chưa có thì hiện câu chung của mẫu trong nước. Hệ thống vẫn kiểm bàn giao, nghiệm thu, thanh toán đã xong (#509, người dùng 04/12; Q-HD-02)' },
  });
  /* T108 L2 (INDEX C20 a, b): MS23.03 cổng G3 — có thanh lý hay không đọc trường Yêu cầu biên bản thanh lý của hợp đồng (HopDong.tlYc: AI trích ở MS23, sửa được;
     mẫu 9, 10 không có thanh lý), chốt vào biến hồ sơ tlYc; người dùng ở bước 6 chỉ chọn ký chung / ký riêng. Thật: biến cổng do bộ xử lý hành động của bước 6 đặt từ dữ liệu
     hợp đồng (K1 — cấu hình + dữ liệu, không thêm bước, không đổi BPMN). Ký chung chỉ khi biên bản thanh lý đã hoàn thiện (G2, bước 7 chờ). Thanh lý vẫn khởi tạo tại G1
     (❓ C20 a: BA trả lời "Đúng" chưa rõ bên); không chặn thanh lý khi chưa thanh toán đủ — ngược lại đợt thanh toán cuối chờ biên bản thanh lý (L1). */
  D.flows['MS23.03'].g3.run = (v, u) => {
    if (v.tlYc == null) v.tlYc = window.HopDong.tlYc(window.Flow.state.parent);
    v.plan = v.plan || (!v.tlYc ? 'KHONG' : u.tnPhuongAn === 'CHUNG' ? 'CHUNG' : 'RIENG');
  };
  const ntSet = D.demoSets.find((s) => s.key === 'MS23.03'), noTl = ntSet.branches.find((b) => b.name === 'Hợp đồng không yêu cầu thanh lý');
  noTl.pre = { legs: [['MS23.03', 9, null, { tlYc: false }]] };
  Object.assign(D.openPoints, {
    'P-155': Object.assign({}, D.openPoints['P-155'], { src: 'DG-MS23.03 §C.6; DG-MS23.04 §C.1; INDEX C20 b',
      def: 'GIẢ LẬP — chốt một lần ở MS23.03 bước 6, chỉ chọn ký chung / ký riêng; có thanh lý hay không theo trường Yêu cầu biên bản thanh lý của hợp đồng (AI trích ở MS23, sửa được; mẫu 9, 10 không có thanh lý — BM-HD-2026), không chọn tay. Ký chung chỉ khi biên bản thanh lý đã hoàn thiện (G2) — C20 b. MS23.04 bước 1 chỉ xác nhận' }),
    'P-160': Object.assign({}, D.openPoints['P-160'], { src: 'DG-MS23.04; INDEX C20 a; BM-HD-2026; BB-2909 §2.4',
      def: 'GIẢ LẬP — không chặn thanh lý khi chưa thanh toán đủ: thanh lý khởi tạo tại G1 (biên bản nghiệm thu hoàn thiện), đợt thanh toán cuối mở sau khi biên bản thanh lý đã ký (28 mẫu hợp đồng trong nước; BB-2909 §2.4). Còn ❓ C20 a: BA trả lời "Đúng" chưa rõ là thanh lý tại G1 hay sau khi thanh toán 100%' }),
  });
  /* T108 L3 (INDEX C20 d, BA 03/12): sửa đổi hợp đồng = Phụ lục hợp đồng của MS23.01 qua đề xuất duyệt (QT-10.2.4 bước 9); MS23.01 chỉ lập sau khi hợp đồng đã ký.
     Sửa dữ liệu nhập sai (không phải sửa đổi) ở Chi tiết hợp đồng, có Lịch sử tác động — js/hop-dong.js EDIT_F. */
  D.openPoints['P-161'] = Object.assign({}, D.openPoints['P-161'], { src: D.openPoints['P-161'].src + '; INDEX C20 d (BA 03/12); QT-10.2.4 bước 9',
    def: 'BA 03/12: sửa đổi hợp đồng là loại Phụ lục hợp đồng, qua đề xuất duyệt (bước 2, 3), chỉ lập khi hợp đồng đã ký. Còn GIẢ LẬP — danh mục bốn loại Phụ lục hợp đồng, Biên bản làm việc, Biên bản phạt, Văn bản khác; chỉ Phụ lục hợp đồng là sửa đổi hợp đồng. Sửa dữ liệu nhập sai không qua MS23.01: nút Sửa thông tin ở Chi tiết hợp đồng (trường không thuộc nội dung đã ký), ghi Lịch sử tác động' });

  /* T108 L4 (INDEX C20 e, g; BB-0110 §2.3, §2.5; QT-10.2.5 bước 3a, 4.a): MS23 nhắc giao hàng gửi email cho nhà thầu trước hạn 7 ngày, đồng gửi người liên quan,
     lưu lịch sử đã nhắc; thông báo giao hàng chuyển theo lĩnh vực hợp đồng (hàng hóa → Phòng Quản lý tài sản; dịch vụ → Đơn vị sử dụng, Phòng Thầu nhận bản sao);
     MS23.02 hạn bổ sung / thay thế cố định 7 ngày lịch từ ngày lập biên bản không đạt. Thật: người nhận là cấu hình theo lĩnh vực, hạn là hằng số quy trình (K1). */
  /* Lĩnh vực hợp đồng → phần hàng hóa / dịch vụ: Phi tư vấn, Tư vấn = dịch vụ; Hỗn hợp = cả hai; còn lại = hàng hóa. */
  const partsOf = (v) => { const f = window.HopDong.fieldOf(v.hd); return f === 'Hỗn hợp' ? ['HH', 'DV'] : ['Phi tư vấn', 'Tư vấn'].includes(f) ? ['DV'] : ['HH']; };
  const isHH = (v) => partsOf(v).includes('HH');
  D.hdNotifyOf = (parts) => [parts.includes('HH') ? 'Phòng Quản lý tài sản' : '', parts.includes('DV') ? 'Đơn vị sử dụng; bản sao Phòng Thầu' : ''].filter(Boolean).join('; ');
  const run2 = D.flows.MS23[2].run, run4 = D.flows.MS23[4].run;
  D.flows.MS23[2].run = (v, u) => {
    const n0 = (v.reminds || []).length;
    run2(v, u);
    if (v.reminds && v.reminds.length > n0) Object.assign(v.reminds[v.reminds.length - 1], { to: 'Nhà thầu (email liên hệ trên hợp đồng)',
      cc: 'Đầu mối theo dõi; Đơn vị sử dụng' + (isHH(v) ? '; Phòng Quản lý tài sản' : ''), ch: 'Email', st: 'Đã gửi' });
  };
  D.flows.MS23[4].run = (v, u) => {
    run4(v, u);
    const n = v.notices[v.notices.length - 1];
    n.to = D.hdNotifyOf(partsOf(v));
  };
  const calAdd = (s, n) => { const [d, m, y] = s.split('/').map(Number), x = new Date(y, m - 1, d + n); return [x.getDate(), x.getMonth() + 1].map((p) => String(p).padStart(2, '0')).join('/') + '/' + x.getFullYear(); };
  D.hdBsDays = 7;
  D.flows['MS23.02'].h8.run = (v) => { v.bgHan = calAdd(window.Flow.dateOf(window.Flow.state.clock), D.hdBsDays); };
  Object.assign(D.openPoints, {
    'P-122': Object.assign({}, D.openPoints['P-122'], { src: 'DG-MS23.02 §D 4, 5; INDEX C20 g (BA 03/12); BB-0110 §2.5; BM-HD-2026-1.0',
      def: 'BA 03/12: hạn bổ sung, thay thế cố định 7 ngày theo quy trình VHT, tính từ ngày lập biên bản không đạt, không lấy theo từng hợp đồng; ngày giao bổ sung phải trong hạn; Phòng Quản lý tài sản quyết định ở bước 7. Còn ❓ C20 g: ngày lịch hay ngày làm việc — tạm ngày lịch (chữ mẫu hợp đồng hàng hóa "bảy (07) ngày kể từ ngày hai Bên lập Biên bản"; mẫu 3.0 ghi "07 ngày làm việc")' }),
    'P-136': Object.assign({}, D.openPoints['P-136'], { src: 'DG-MS23 §D 2; BB-0110 §2.3; INDEX C20',
      def: 'Có nguồn (BB-0110 §2.3): AI gửi email cho đối tác, có màn lịch sử đã nhắc. GIẢ LẬP — mỗi mốc giao hàng chưa hoàn thành nhắc một lần, trước hạn 7 ngày; đồng gửi Đầu mối theo dõi, Đơn vị sử dụng (hàng hóa thêm Phòng Quản lý tài sản); dừng khi mốc đã có ngày giao thực tế' }),
    'P-138': Object.assign({}, D.openPoints['P-138'], { src: 'DG-MS23 §D 4; INDEX C20 e (BA 03/12); QT-10.2.5 bước 3a, 4.a; BB-0110 §2.3',
      def: 'BA 03/12: hàng hóa → Phòng Quản lý tài sản (nhận hàng, bàn giao); dịch vụ → Đơn vị sử dụng (theo dõi nhà thầu, xác nhận dịch vụ). GIẢ LẬP — hợp đồng lĩnh vực Hỗn hợp gửi cả hai; Phòng Thầu nhận bản sao với hợp đồng dịch vụ (❓ C20 e); lĩnh vực lấy theo hợp đồng; gửi mỗi lần nhà thầu thông báo' }),
  });
  /* T108 L6: P-81 đóng theo quyết định người dùng 03/12 — đơn hàng của khung là HĐ PO; đơn hàng ĐH-… cũ chỉ xem. */
  D.openPoints['P-81'] = Object.assign({}, D.openPoints['P-81'], { src: D.openPoints['P-81'].src + '; người dùng 03/12 (Q-HD-01); HD-NOTE Q&A 2',
    def: 'Người dùng 03/12: đơn hàng = HĐ PO — hợp đồng gắn HĐ khung (kế thừa hạng mục, giá trị khung còn lại), chạy thực hiện MS23 (giao hàng MS23.02, nghiệm thu MS23.03) và thanh toán MS24; không thương thảo, ký, thanh lý riêng. Đơn hàng ĐH-… nhập từ hệ thống cũ chỉ xem, giữ trạng thái cũ' });
  /* T108 L6: sổ điểm treo MS24 — P-147 thêm căn cứ BA 03/12 (C20 c, L1): người kiểm tra bước 2, đợt cuối chờ biên bản thanh lý, nhắc đến đợt. */
  D.openPoints['P-147'] = Object.assign({}, D.openPoints['P-147'], { src: 'DG-MS24 §D 5; BB-0110 §2.8; BB-2909 §2.4; INDEX C20 c',
    def: 'Có nguồn: Phòng Hợp đồng kiểm tra ở bước 2 (BB-0110 §2.8); đến đợt hệ thống email / thông báo nhắc Đơn vị đề xuất mua sắm (C20 c); đợt cuối của hợp đồng có yêu cầu thanh lý mở sau khi biên bản thanh lý đã ký (BB-2909 §2.4, 28 mẫu trong nước BM-HD-2026). Kế hoạch, số tiền từng đợt sinh theo phương thức thanh toán của mẫu hợp đồng (T67 H4). GIẢ LẬP — nội dung checklist căn cứ; đợt có mốc chưa có ngày thực tế thì chưa tạo được hồ sơ; người xử lý chọn nút' });
})();
