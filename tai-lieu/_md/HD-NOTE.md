<!-- pk-source: 02. VHT gửi/Hợp đồng-20261113/Note HĐ.xlsx -->
<!-- pk-sha256: 9659ac5790344f65832e3609aaa1ac4d5b56965076d2c41dbcb2677736ebad0f -->
<!-- pk-generated: 2026-12-03 bởi scripts/pk-md.py — KHÔNG sửa tay; sửa/thay tệp nguồn rồi chạy lại. -->

# HD-NOTE — bản đọc máy sinh

> Nguồn: `project-knowledge/02. VHT gửi/Hợp đồng-20261113/Note HĐ.xlsx`. Trích dẫn thì ghi mã **HD-NOTE** và tệp nguồn, không trích bản đọc này. Bảng/định dạng có thể lệch so với bản gốc — khi số liệu quan trọng, mở tệp gốc để đối chiếu.


## Sheet: Q&A

| STT | Câu hỏi | Trả lời |
|---|---|---|
| 1.0 | Mẫu HĐ thường sẽ khác nhau với từng thoả thuận (VD: TT10_30_60) không ? Nếu có thì có những loại TT nào ? Cần cung cấp đủ mẫu cho từng loại hàng hoá, từng hình thưc thanh toán | Mẫu HĐ phụ thuộc: Loại HĐ, Hàng hóa, Điều kiện thanh toán |
| 2.0 | HĐ khung là sẽ soạn theo mẫu Thoả thuận khung đúng không? Mỗi loại hàng hoá cũng sẽ soạn theo 1 mẫu Thoả thuận khung riêng? Hợp đồng PO thì mẫu như nào có theo từng loại hàng hoá không ? | Có 1 mẫu, HĐ PO sẽ phải gán vào 1 HĐ khung |
| 3.0 | 1 gói thầu có được chia nhiều hợp đồng không, trường Giá trị thầu phân bổ và Giá trị HĐ phân bổ ý nghĩa là gì, có được phép sửa Giá trị HĐ phân bổ không, nếu có thì phải theo quy tắc gì? | cho phép sửa giá trị HĐ phân bổ |
| 4.0 | Khi nào thì được điều chỉnh HĐ, có chặn là chỉ được tạo khi nào không và chỉ được điều chỉnh gì không? | cho phép sửa và thay đổi mọi lúc |
| 5.0 | Checklist chính là danh sách phụ lục đúng không ? Khi soạn HĐ thì soạn phụ lục cùng hay soạn file riêng? Có 1 file checklist để tick chọn đã đủ phụ lục cho từng loại HĐ chưa hay không ? | Checklist là tất cả các file lien quan của HĐ, không xác định trước được checklist này |
| 7.0 | Phụ lục 1 gồm danh mục hàng hoá sẽ gồm các thông tin gì | xin mẫu => đã có. Hiện tại thông tin sẽ lấy từ gói thầu |
| 8.0 | Lô hàng theo HĐ được chia ở đâu ? Các thông tin về số lô của hàng hoá ...? | Theo phụ lục 1 |
| 9.0 | Phu luc 5: 1 HD co nhieu mau bao lanh khong hay chi dung 1, khi soan phu luc thi hien thi het cac mau ra cho nguoi dung dung khong ? Trong cac mau không thay co ty le bao lanh thi lay o dau ? | k cần điền gì cả, đối tác là người điền đây chỉ là phụ lục cho đối tác |
| 10.0 | Hợp đồng nào cũng có biên bản thanh lý đúng không? | phụ thuộc trong hợp đồng sẽ yêu cầu biên bản thanh lý hay không |


## Sheet: Note

| STT | Màn hình | Mô tả | Note |
|---|---|---|---|
| 1.0 | Thêm mới | Khi thêm mới thành công thì chạy vào luồng MS22:<br>- Soạn hợp đồng tự fill thông tin đã nhập: mỗi loại hàng hoá 1 biểu mẫu khác nhau<br>- Soạn phụ lục đi kèm<br>- Gửi dự thảo & phụ lục cho nhà thầu để thương thảo qua email<br>- Thống nhất với nhà thầu qua email<br>- Trình ký<br>- Gửi hợp đồng đã ký cho nhà thầu ký cứng/vcontract<br>- Nhà thầu gửi lại HĐ đã ký hoặc nhận kết quả ký trên Vcontract => HĐ chính thức được ký, hoàn thành luồng MS22 | - Cần bổ sung tab Văn bản đầu ra<br>- Bổ sung trường: Điều kiện thanh toán (10-30-60, 10-90, 100)<br>- Biểu mẫu hợp đồng phụ thuộc vào: Loại HĐ (HĐ Thường, HĐ Khung, HĐ PO), Hàng hoá, Điều kiện thanh toán (10-30-60, 10-90, 100)<br>- HĐ PO sẽ gán với 1 HĐ Khung, 1 HĐ Khung sẽ có nhiều HĐ PO bên trong |
| 2.0 | Theo dõi | - Detect thông tin hợp đồng để đọc được các mốc dự kiến trong HĐ<br>- Theo dõi các mốc của hợp đồng:<br>+ Đến mốc giao hàng: gửi email nhắc nhở giao hàng trước 7 ngày, cc tới người liên quan<br>+ Khi đối tác thông báo giao hàng, hệ thống tiếp nhận và chuyển luồng MS23.02 (Bàn giao)<br>+ Khi phát sinh văn bản phạt, thay đổi tại bất kỳ giai đoạn nào => người dùng tạo văn bản phát sinh, chạy luồng MS23.01<br>+ Khi phát sinh nghiệm thu, thanh lý, thanh toán => phòng HĐ cần vào tạo yêu cầu tại tab tương ứng |  |
| 3.0 | Bàn giao | - Đối tác thông báo giao hàng qua email, phòng HĐ vào tạo thông bá bàn giao<br>- YC bàn giao cần gửi đến các phòng ban liên quan (Phòng QL tài sản nếu là hàng hoá và qua phòng Thầu nếu là dịch vụ) để chuẩn bị tiếp nhận<br>- Nếu là hàng hoá, QL Tài sản thực hiện quy trình nhập kho + KCS<br>- Từ kết quả KCS:<br>+ Không đạt: Lập biên bản không đạt và chọn phương án xử lý. Nếu cho khắc phục thì quay lại bước nhập kho, nếu không thì chuyển phòng HĐ để Huỷ hoặc Tạo văn bản phạt<br>+ Đạt: Phòng HĐ hoàn thiện hồ sơ và update thông tin bàn giao vào hệ thống |  |
| 4.0 | Nghiệm thu | - Có kết quả KCS hoặc căn cứ là phòng HĐ có thể vào tạo YC nghiệm thu<br>- Phòng HĐ soạn thảo BB nghiệm thu, ở đây có thể chọn ký chung với BB thanh lý nếu BB thanh lý đã hoàn thiện<br>- Trình ký chung hoặc riêng với BB thanh lý<br>- Hệ thống update nội dung nghiệm thu theo BB nghiệm thu và BB thanh lý |  |
| 5.0 | Thanh lý | - Khi nghiệm thu và thanh toán xong 100% tất cả các đợt<br>- Phòng HĐ vào hoàn thiện hồ sơ thanh lý (nếu HĐ có yêu cầu) và thực hiện trình ký, có thể trình ký cùng BB nghiệm thu hoặc ký riêng |  |
| 6.0 | Thanh toán | - ĐV ĐXMS lập YCCT khi phát sinh đợt thanh toán theo HĐ<br>- Phòng HĐ tổng hợp hồ sơ, hoá đơn, thông tin thanh toán<br>- Chỉnh sửa và trình ký yêu cầu CT và hoá đơn qua các phòng ban<br>- Sau khi được ký, phòng TCKT thực hiện thanh toán và cập nhật trạng thái thanh toán kèm minh chứng<br>- Hệ thống update thông tin thanh toán |  |
| 7.0 | VB phát sinh | - Có thể phát sinh tại tất cả các bước: thay đổi/phạt/biên bản làm việc/...<br>- Phòng HĐ tạo yêu cầu, trình ký và hệ thống tự cập nhật thông tin vào HĐ |  |
