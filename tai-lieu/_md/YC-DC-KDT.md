<!-- pk-source: 03. Thiết kế (Tài liệu BA)/Yêu cầu tính năng/YC-DC-KDT_Điều chỉnh Chủ trương & Phê duyệt KĐT.docx -->
<!-- pk-sha256: ad935fb29ca7d8d25e12208172c1565fca511cee9486fe886a791f10c597cdd6 -->
<!-- pk-generated: 2026-12-08 bởi scripts/pk-md.py — KHÔNG sửa tay; sửa/thay tệp nguồn rồi chạy lại. -->

# YC-DC-KDT — bản đọc máy sinh

> Nguồn: `project-knowledge/03. Thiết kế (Tài liệu BA)/Yêu cầu tính năng/YC-DC-KDT_Điều chỉnh Chủ trương & Phê duyệt KĐT.docx`. Trích dẫn thì ghi mã **YC-DC-KDT** và tệp nguồn, không trích bản đọc này. Bảng/định dạng có thể lệch so với bản gốc — khi số liệu quan trọng, mở tệp gốc để đối chiếu.

### **1. Tính năng: Điều chỉnh chủ trương KĐT**

<table style="width:94%;">
<colgroup>
<col style="width: 10%" />
<col style="width: 83%" />
</colgroup>
<tbody>
<tr>
<td style="text-align: center;"><strong>Nội dung</strong></td>
<td style="text-align: center;"><strong>Mô tả</strong></td>
</tr>
<tr>
<td style="text-align: center;"><strong>Tên tính năng</strong></td>
<td style="text-align: center;">Điều chỉnh chủ trương KĐT</td>
</tr>
<tr>
<td style="text-align: center;"><strong>Mục đích</strong></td>
<td style="text-align: center;">Cho phép điều chỉnh các nội dung của chủ trương KĐT đã được phê duyệt khi phát sinh thay đổi về mục tiêu, quy mô, phạm vi, tổng mức đầu tư hoặc các nội dung liên quan.</td>
</tr>
<tr>
<td style="text-align: center;"><strong>Tác nhân</strong></td>
<td style="text-align: center;">Đơn vị đề xuất KĐT</td>
</tr>
<tr>
<td style="text-align: center;"><strong>Trigger</strong></td>
<td style="text-align: center;">Người dùng click button <strong>Điều chỉnh</strong> ở màn Chủ trương KĐT =&gt; Chọn hồ sơ chủ trương gốc cần điều chỉnh =&gt; Điều chỉnh thông tin =&gt; Chọn Tạo mới</td>
</tr>
<tr>
<td style="text-align: center;"><strong>Điều kiện trước</strong></td>
<td style="text-align: center;"><ul>
<li><p>TH1: Hồ sơ chủ trương gốc ở trạng thái Đã phê duyệt hoặc dừng xử lý và chưa có phê duyệt KĐT</p></li>
<li><p>TH2: Hồ sơ chủ trương gốc đã có phê duyệt KĐT tương ứng và phê duyệt KĐT ở trạng thái Dừng xử lý hoặc Đã phê duyệt</p></li>
</ul></td>
</tr>
<tr>
<td style="text-align: center;"><strong>Điều kiện sau</strong></td>
<td style="text-align: center;"><ul>
<li><p>Hồ sơ chủ trương điều chỉnh được chuyển quy trình phê duyệt chủ trương KĐT theo nội dung bóc tách đã điều chỉnh</p></li>
<li><p>KĐT gốc được update thông tin theo chủ trương đã điều chỉnh, KĐT gốc được gắn với chủ trương mới nhất</p></li>
<li><p>Chủ trương gốc chuyển trạng thái Đang/Đã được điều chỉnh</p></li>
<li><p>KĐT chuyển trạng thái theo Chủ trương điều chỉnh</p></li>
<li><p>Lịch sử thay đổi của Chủ trương gốc được update tương tự ĐXMS</p></li>
</ul></td>
</tr>
</tbody>
</table>

### **2. Tính năng: Điều chỉnh phê duyệt KĐT**

<table style="width:94%;">
<colgroup>
<col style="width: 10%" />
<col style="width: 83%" />
</colgroup>
<tbody>
<tr>
<td style="text-align: center;"><strong>Nội dung</strong></td>
<td style="text-align: center;"><strong>Mô tả</strong></td>
</tr>
<tr>
<td style="text-align: center;"><strong>Tên tính năng</strong></td>
<td style="text-align: center;">Điều chỉnh phê duyệt KĐT</td>
</tr>
<tr>
<td style="text-align: center;"><strong>Mục đích</strong></td>
<td style="text-align: center;">Cho phép điều chỉnh các nội dung của phê duyệt KĐT đã được phê duyệt</td>
</tr>
<tr>
<td style="text-align: center;"><strong>Tác nhân</strong></td>
<td style="text-align: center;">Đơn vị đề xuất KĐT</td>
</tr>
<tr>
<td style="text-align: center;"><strong>Trigger</strong></td>
<td style="text-align: center;">Người dùng click chọn <strong>Điều chỉnh</strong> tại màn hình Phê duyệt KĐT =&gt; Chọn hồ sơ phê duyệt KĐT gốc =&gt; Thực hiện điều chỉnh thông tin =&gt; Chọn Tạo mới</td>
</tr>
<tr>
<td style="text-align: center;"><strong>Điều kiện trước</strong></td>
<td style="text-align: center;"><ul>
<li><p>Hồ sơ phê duyệt ở trạng thái Đã phê duyệt hoặc Dừng xử lý</p></li>
</ul></td>
</tr>
<tr>
<td style="text-align: center;"><strong>Điều kiện sau</strong></td>
<td style="text-align: center;"><ul>
<li><p>Hồ sơ điều chỉnh chạy vào quy trình Phê duyệt KĐT</p></li>
<li><p>KĐT gốc được gắn với phê duyệt KĐT mới nhất, Chủ trương gốc được gán với phê duyệt KĐT mới nhất</p></li>
<li><p>Phê duyệt gốc chuyển trạng thái Đang/Đã được điều chỉnh</p></li>
<li><p>KĐT chuyển trạng thái theo phê duyệt KĐT điều chỉnh</p></li>
<li><p>Lịch sử thay đổi của Phê duyệt gốc được update tương tự ĐXMS</p></li>
</ul></td>
</tr>
</tbody>
</table>
