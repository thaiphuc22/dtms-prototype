<!-- pk-source: 02. VHT gửi/Hợp đồng-20261113/DTMS_Dac_ta_luong_Trigger_Camunda_MS22_MS24.docx -->
<!-- pk-sha256: 0cc3e0dac68f60d7603b503f38a314df265714d9ddb1f06a1e6467b58adb528f -->
<!-- pk-generated: 2026-12-03 bởi scripts/pk-md.py — KHÔNG sửa tay; sửa/thay tệp nguồn rồi chạy lại. -->

# DT-HD-TRIGGER — bản đọc máy sinh

> Nguồn: `project-knowledge/02. VHT gửi/Hợp đồng-20261113/DTMS_Dac_ta_luong_Trigger_Camunda_MS22_MS24.docx`. Trích dẫn thì ghi mã **DT-HD-TRIGGER** và tệp nguồn, không trích bản đọc này. Bảng/định dạng có thể lệch so với bản gốc — khi số liệu quan trọng, mở tệp gốc để đối chiếu.

Phân hệ Quản lý hợp đồng – Hệ thống Đầu tư mua sắm (ĐTMS) VHT

Phạm vi: MS22, MS23 tổng quan, MS23.01–MS23.04, MS24 \| Phiên bản đề xuất 1.0 \| 02/12/2026

Mục tiêu: làm cơ sở thống nhất cách khởi tạo workflow, điều kiện chuyển quy trình và liên kết với các tab trong màn hình Chi tiết hợp đồng.

# 1. Nguyên tắc kiến trúc

- Hợp đồng là đối tượng gốc (contractId); mỗi văn bản phát sinh, đợt bàn giao, nghiệm thu, thanh lý và thanh toán có hồ sơ nghiệp vụ, trạng thái và lịch sử riêng.

- Không triển khai MS22 → MS23.01 → MS23.02 → MS23.03 → MS23.04 → MS24 như một chuỗi tuần tự bắt buộc. Các luồng sau ký được khởi tạo theo sự kiện/điều kiện hợp đồng.

# 2. Bảng tổng hợp trigger 7 luồng

|                  |
|------------------|
| **Mã quy trình** |
| MS22             |
| MS23             |
| MS23.01          |
| MS23.02          |
| MS23.03          |
| MS23.04          |
| MS24             |

- Tích hợp:

<!-- -->

- SAP: yêu cầu đồng bộ tất cả thông tin tại tất cả các bước của hợp đồng với SAP

- Vmail: gửi email nhắc nhở nhà thầu, nhận thông báo giao hàng

- VContract: Ký hợp đồng và nhận hợp đồng ký của NCC

- Voffice: ký nội bộ

# 3. Đặc tả 7 quy trình

## 3.1. MS22 – Thương thảo và ký hợp đồng

|  |  |
|----|----|
| **Thuộc tính** | **Mô tả** |
| Process ID | DTMS_MS22_SIGNING |
| Tab Web | Danh sách hợp đồng \> Lập hợp đồng |
| Trigger nghiệp vụ | Sau khi có kết quả lựa chọn nhà thầu đã phê duyệt và hồ sơ thầu/căn cứ đề xuất mua sắm được chuyển tới Phòng Hợp đồng. |
| Điều kiện tiền đề | Có căn cứ ĐXMS, kết quả thầu, nhà cung cấp; chưa có process MS22 đang hoạt động cho cùng hồ sơ lập hợp đồng. |
| Cách khởi tạo Camunda (đề xuất) | Phòng Hợp đồng nhấn “Lập hợp đồng” → tạo hợp đồng ở trạng thái dự thảo → backend khởi chạy BPMN MS22. |
| Luồng xử lý chính | Tiếp nhận căn cứ; ĐVSD hoàn thiện phụ lục kỹ thuật song song Phòng HĐ hoàn thiện body/phụ lục giá; thương thảo; AI kiểm tra; trưởng phòng ký soạn thảo; lấy ký nháy; Thủ trưởng VHT ký; chuyển nhà cung cấp ký. |
| Điều kiện kết thúc | Hợp đồng có đủ chữ ký hai bên (bao gồm nhà thầu/nhà cung cấp theo hình thức ký áp dụng), lưu bản đã ký. |
| Liên kết/ngoại lệ | Tạo/kích hoạt hồ sơ theo dõi MS23; trích xuất mốc. Nếu ký bị từ chối thì trả đúng nhánh MS22, không khởi tạo MS23. |

## 3.2. MS23 – Theo dõi thực hiện hợp đồng

|  |  |
|----|----|
| **Thuộc tính** | **Mô tả** |
| Process ID | DTMS_MS23_MONITOR (tùy chọn BPMN) |
| Tab Web | Chi tiết hợp đồng \> Tiến độ thực hiện |
| Trigger nghiệp vụ | MS22 đã kết thúc thành công và hệ thống đã ghi nhận hợp đồng có đủ chữ ký. |
| Điều kiện tiền đề | Đã có hồ sơ hợp đồng và bản ký hợp lệ; chưa có hồ sơ theo dõi cho contractId. |
| Cách khởi tạo Camunda (đề xuất) | Backend phát sự kiện CONTRACT_SIGNED → tạo mốc tiến độ, hồ sơ theo dõi; tùy kiến trúc kích hoạt monitor BPMN hoặc scheduler. |
| Luồng xử lý chính | AI đọc hợp đồng và trích xuất mốc; hệ thống nhắc giao hàng; tiếp nhận thông báo bàn giao; phát sự kiện cho MS23.01–MS23.04 khi phát sinh; nhận kết quả ký để cập nhật ngày thực tế. |
| Điều kiện kết thúc | Không có mốc kết thúc cho từng sự kiện; theo dõi hết hiệu lực khi hợp đồng được đóng/hoàn tất theo điều kiện đã chốt. |
| Liên kết/ngoại lệ | Không chạy tuần tự các luồng con. Một HĐ có nhiều hoạt động đồng thời; cập nhật kết quả biên bản đã ký không được trùng lặp. |

## 3.3. MS23.01 – Văn bản phát sinh

|  |  |
|----|----|
| **Thuộc tính** | **Mô tả** |
| Process ID | DTMS_MS23_01_DOCUMENT |
| Tab Web | Chi tiết hợp đồng \> Văn bản phát sinh |
| Trigger nghiệp vụ | Phát sinh yêu cầu lập văn bản khi thực hiện hợp đồng: phụ lục sửa đổi, biên bản xử lý, văn bản vi phạm hoặc văn bản khác. |
| Điều kiện tiền đề | Hợp đồng tồn tại; sự việc và loại văn bản được định danh; nếu sửa đổi HĐ phải thực hiện phê duyệt đề xuất sửa đổi trước soạn/ký phụ lục. |
| Cách khởi tạo Camunda (đề xuất) | Phòng HĐ/ĐVMS tạo hồ sơ văn bản, chọn loại và căn cứ → “Trình xử lý” → tạo process instance cho documentId. |
| Luồng xử lý chính | Ghi nhận phát sinh → nếu sửa HĐ thì lập và duyệt đề xuất sửa đổi → AI kiểm tra căn cứ → soạn, hoàn thiện → phê duyệt để ký → lựa chọn hình thức ký → nhận bản đủ chữ ký. |
| Điều kiện kết thúc | Văn bản có đủ chữ ký theo loại văn bản; gửi lại nhà cung cấp (khi áp dụng) và cập nhật thông tin hiệu lực. |
| Liên kết/ngoại lệ | Nếu thay đổi tiến độ, giá trị hoặc điều khoản thì cập nhật mốc MS23 và căn cứ các MS24 liên quan; giữ phiên bản trước khi thay đổi. |

## 3.4. MS23.02 – Bàn giao hàng hóa/dịch vụ

|  |  |
|----|----|
| **Thuộc tính** | **Mô tả** |
| Process ID | DTMS_MS23_02_DELIVERY |
| Tab Web | Chi tiết hợp đồng \> Bàn giao |
| Trigger nghiệp vụ | Nhà cung cấp thông báo giao hàng hoặc bàn giao dịch vụ theo hợp đồng/đơn hàng. |
| Điều kiện tiền đề | Có hợp đồng/PO hiệu lực, đợt bàn giao xác định được; kiểm tra tránh trùng thông báo và mã đợt. |
| Cách khởi tạo Camunda (đề xuất) | Phòng HĐ/ĐVMS ghi nhận thông báo → tạo deliveryId → khởi chạy quy trình bàn giao. |
| Luồng xử lý chính | Phân nhánh hàng hóa/dịch vụ. Hàng hóa: giao nhận, KCS, xử lý không đạt, kiểm tra đủ hàng/chứng từ, soạn và ký HOC; dịch vụ: ĐVSD xác nhận kết quả/khối lượng và chuyển căn cứ nghiệm thu. |
| Điều kiện kết thúc | Hàng hóa: HOC đã ký, ngày bàn giao thực tế; dịch vụ: có căn cứ xác nhận thực hiện chuyển MS23.03. |
| Liên kết/ngoại lệ | Không đạt: lựa chọn từ chối hoặc bổ sung/thay thế theo điều khoản; có thể phát sinh xử lý vi phạm MS23.01 hoặc hủy HĐ/PO. Thời hạn bổ sung/thay thế trong tài liệu là 7 ngày, cách tính cần xác nhận. |

## 3.5. MS23.03 – Nghiệm thu hàng hóa/dịch vụ

|  |  |
|----|----|
| **Thuộc tính** | **Mô tả** |
| Process ID | DTMS_MS23_03_ACCEPTANCE |
| Tab Web | Chi tiết hợp đồng \> Nghiệm thu |
| Trigger nghiệp vụ | Có KCS tài sản/dịch vụ đã ký hoặc căn cứ nghiệm thu phù hợp theo hợp đồng và phạm vi đợt nghiệm thu. |
| Điều kiện tiền đề | Xác định được phạm vi nghiệm thu, loại biên bản (PAC/TAM, FAC/TAC hoặc dịch vụ), kết quả KCS/căn cứ; thiếu chứng từ hoặc chưa đạt thì xử lý bổ sung/khắc phục. |
| Cách khởi tạo Camunda (đề xuất) | Người phụ trách chọn “Lập hồ sơ nghiệm thu” trên căn cứ đủ điều kiện hoặc hệ thống gợi ý khởi tạo từ sự kiện KCS; tạo acceptanceId và process. |
| Luồng xử lý chính | Tiếp nhận KCS → kiểm tra → AI hỗ trợ soạn biên bản → hoàn thiện nội dung (MS23.03 chuyển biên bản nghiệm thu đã hoàn thiện nhưng chưa ký ) → kiểm tra ký chung thanh lý hay không → AI kiểm tra → Trưởng phòng HĐ → Giám đốc → Văn thư → TGĐ → cập nhật biên bản đã ký. |
| Điều kiện kết thúc | Biên bản nghiệm thu có đủ chữ ký và ngày nghiệm thu thực tế được ghi nhận. |
| Liên kết/ngoại lệ | Nếu hợp đồng yêu cầu thanh lý, chuyển MS23.03 sang MS23.04. Ký chung: chờ MS23.04 xong rồi ký cả hai; ký riêng: nghiệm thu hoàn tất trước, sau đó MS23.04 mới được tiếp tục nhánh ký riêng. |

## 3.6. MS23.04 – Thanh lý hợp đồng

|  |  |
|----|----|
| **Thuộc tính** | **Mô tả** |
| Process ID | DTMS_MS23_04_LIQUIDATION |
| Tab Web | Chi tiết hợp đồng \> Thanh lý (mặc định hệ thống tạo) |
| Trigger nghiệp vụ | MS23.03 hoàn thiện nội dung biên bản nghiệm thu tại điểm MS23.03 chuyển biên bản nghiệm thu đã hoàn thiện nhưng chưa ký và hợp đồng có yêu cầu biên bản thanh lý. |
| Điều kiện tiền đề | Xác minh yêu cầu thanh lý và điều kiện bảo lãnh. Ký chung dùng nghiệm thu hoàn thiện chưa ký; ký riêng chờ nghiệm thu ký đầy đủ và đủ điều kiện bảo lãnh. |
| Cách khởi tạo Camunda (đề xuất) | Kích hoạt hồ sơ/liquidationId từ điểm MS23.03 chuyển biên bản nghiệm thu đã hoàn thiện nhưng chưa ký; xác định phương án ký chung hoặc ký riêng. |
| Luồng xử lý chính | Ký chung: soạn, kiểm tra biên bản thanh lý → trả G2 cho MS23.03 ký chung → nhận G3. Ký riêng: chờ nghiệm thu hoàn tất → quyết toán giá trị → soạn và kiểm tra → Trưởng phòng HĐ → Giám đốc VHT → Văn thư → TGĐ. |
| Điều kiện kết thúc | Biên bản thanh lý đủ chữ ký được lưu, gửi và cập nhật thông tin thanh lý về hợp đồng. |
| Liên kết/ngoại lệ | Không có yêu cầu thanh lý thì không tạo process. Không dùng Call Activity chờ hoàn tất toàn bộ MS23.04 ở nhánh ký chung vì luồng còn phải chờ G3 từ MS23.03. |

## 3.7. MS24 – Thanh toán hợp đồng theo từng đợt

|  |  |
|----|----|
| **Thuộc tính** | **Mô tả** |
| Process ID | DTMS_MS24_PAYMENT |
| Tab Web | Chi tiết hợp đồng \> Thanh toán |
| Trigger nghiệp vụ | Đến đợt tạm ứng/thanh toán theo tiến độ, giao hàng, nghiệm thu hoặc điều khoản hợp đồng; phát sinh bộ hồ sơ thanh toán. |
| Điều kiện tiền đề | Có HĐ hiệu lực, xác định đợt/số tiền/người nhận, đủ hoặc có thể bổ sung căn cứ thanh toán; phải chống tạo trùng một đợt. |
| Cách khởi tạo Camunda (đề xuất) | Hệ thống nhắc đợt đến hạn; chuyên quản/ĐVMS xác nhận “Lập hồ sơ thanh toán” → tạo paymentId và process MS24. |
| Luồng xử lý chính | Tập hợp hồ sơ → Phòng HĐ kiểm tra, trả bổ sung nếu thiếu → xuất đề nghị chuyển tiền theo template → nếu HĐ yêu cầu thì lập bảng tổng hợp và ký → hoàn thiện đề nghị chuyển tiền → ký theo tuyến → Phòng TCKT chi trả, tải minh chứng → đồng bộ SAP. |
| Điều kiện kết thúc | Đợt thanh toán đã thực hiện và cập nhật trạng thái/minh chứng, kết quả đồng bộ SAP được ghi nhận. |
| Liên kết/ngoại lệ | Hai tuyến ký riêng cho bảng tổng hợp và đề nghị chuyển tiền; hoàn tất một đợt không có nghĩa HĐ thanh toán xong. Tình huống lỗi chi trả/SAP cần đặc tả bổ sung. |

# 4. Quy tắc tích hợp Camunda – Web – dữ liệu

- Mọi process instance con phải gắn contractId, businessObjectType, businessObjectId và correlation/event id. Lưu thêm processInstanceKey, processDefinitionId, version và trạng thái.

- Tab Chi tiết hợp đồng hiển thị danh sách hồ sơ con; thao tác trong mỗi hồ sơ chỉ hoàn thành User Task tương ứng. Menu Công việc của tôi tổng hợp task từ mọi hợp đồng.

- Backend thực hiện kiểm tra quyền, validate nghiệp vụ và lưu lịch sử trước/sau khi tương tác Camunda; FE không gọi trực tiếp engine để bỏ qua kiểm soát.

- Tách trạng thái hợp đồng, trạng thái hồ sơ nghiệp vụ, trạng thái workflow và trạng thái đồng bộ tích hợp; không dùng Completed của Camunda để kết luận hợp đồng đã hoàn tất.

- Thực hiện idempotency cho event tạo hồ sơ, nhận callback ký và đồng bộ SAP; có cơ chế retry, ghi nhận lỗi và đối soát.

- Những văn bản đã ký được lưu phiên bản, ngày hiệu lực; chỉ cập nhật mốc thực tế hoặc giá trị có hiệu lực trên cơ sở kết quả được phê duyệt/ký đầy đủ.

|  |  |
|:--:|:--:|
| **Điểm** | **Ý nghĩa** |
| **G1** | MS23.03 chuyển biên bản nghiệm thu đã hoàn thiện nhưng chưa ký sang MS23.04 để kiểm tra điều kiện thanh lý. |
| **G2** | MS23.04 chuyển biên bản thanh lý đã hoàn thiện về MS23.03 để trình ký chung với nghiệm thu. |
| **G3** | MS23.03 chuyển kết quả ký chung về MS23.04 để cập nhật biên bản thanh lý đã ký đầy đủ. |

# 6. Tài liệu tham chiếu

- MS22 – Thương thảo và ký hợp đồng, diễn giải nghiệp vụ phiên bản 1.0.

- MS23 – Theo dõi thực hiện hợp đồng tổng quan và MS23.01–MS23.04, diễn giải nghiệp vụ phiên bản 1.0.

- MS24 – Thanh toán hợp đồng theo từng đợt, diễn giải nghiệp vụ phiên bản 1.0.

- Transfer nghiệp vụ BA – Bức tranh tổng thể MS22–MS24.

- QT.CNVTQĐ.ĐTXD.10.2.4 – Quy trình quản lý hợp đồng, 2026.

- QT.CNVTQĐ.ĐTXD.10.2.5 – Quy trình quản lý đơn hàng và thực hiện hợp đồng, 2026.
