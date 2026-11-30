// @ts-check
// Phân hệ Người dùng tập trung — Phân quyền (SRS Phân quyền hệ thống V0.3, DTMS_CN_0352…0359).
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const BA = /SCR-|UC-|DTMS_CN|task 0|Prototype|minh hoạ|GIẢ LẬP/;
const asAdmin = async (page, hash) => {
  await fresh(page, '#/phan-he');
  await page.evaluate(() => Flow.setPersona('qt'));
  await page.evaluate((h) => { location.hash = h; }, hash);
};
// Gán nhóm quyền trên màn Chỉnh sửa người dùng (chưa lưu) — để hộp thoại phạm vi lưu được (phân hệ có vai trò).
const giveGroups = async (page, names) => {
  await page.locator('[data-vsel="pq-ue-groups"]').click();
  for (const n of names) await page.locator('.vsel-panel .vsel-opt', { hasText: n }).click();
  await page.keyboard.press('Escape');
};
const row = (page, text) => page.locator('main .vtable tbody tr', { hasText: text });

test('Quản lý người dùng: cây đơn vị gồm đơn vị con, tab Loại tài khoản, từ khóa; cột Nhóm quyền hiện tên nhóm', async ({ page }) => {
  await asAdmin(page, '#/iam/nguoi-dung');
  await expect(page.locator('.sb-head .t')).toHaveText('Người dùng tập trung');
  await expect(page.locator('.sb-nav [data-go="iam/nguoi-dung"]')).toHaveClass(/active/);
  await expect(page.locator('[data-pq-tab="ALL"] .n')).toHaveText('26');
  // AC-0352-04: hai thẻ tên nhóm quyền
  await expect(row(page, 'Nguyễn Văn Hùng').locator('.pq-gtag')).toHaveText(['Nhóm Chủ nhiệm nhiệm vụ', 'Nhóm Thư ký khoa học']);
  // AC-0352-05: LDAP hiện như SSO
  await page.locator('[data-pq-tab="SSO"]').click();
  await expect(row(page, 'Lê Quang Huy').locator('.pq-type')).toHaveText('SSO');
  await page.locator('[data-pq-tab="ALL"]').click();
  // AC-0352-02: tick Khối cơ quan → gồm các phòng con
  await page.locator('[data-pq-unit="kcq"]').click();
  await expect(row(page, 'Trần Thị Thủy')).toHaveCount(1);
  await expect(row(page, 'Vũ Đình Khoa')).toHaveCount(1);
  await expect(row(page, 'Nguyễn Văn Hùng')).toHaveCount(0);
  await expect(page.locator('[data-pq-unit="tct"]')).toHaveClass(/part/);
  // AC-0352-03: tab Local + từ khóa
  await page.locator('[data-pq-tab="Local"]').click();
  await page.locator('#pq-kw').fill('khoa');
  await page.locator('#pq-kw').press('Enter');
  await expect(page.locator('main .vtable tbody tr')).toHaveCount(1);
  await expect(row(page, 'Vũ Đình Khoa')).toHaveCount(1);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Vai không phải Quản trị hệ thống thấy trang không có quyền (AC-0352-06)', async ({ page }) => {
  await fresh(page, '#/iam/nguoi-dung');
  await expect(page.locator('main')).toContainText('Bạn không được phép truy cập vào nội dung này');
  await expect(page.locator('main .vtable')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('Chỉnh sửa người dùng: gán nhóm quyền, bảng tóm tắt; nhóm ngưng hoạt động; lưu ghi lại danh sách', async ({ page }) => {
  await asAdmin(page, '#/iam/nguoi-dung');
  await row(page, 'Phạm Minh Đức').locator('a.link-red').click();
  await expect(page).toHaveURL(/#\/iam\/nguoi-dung\/u04$/);
  await expect(page.locator('.pg-title')).toContainText('Chỉnh sửa người dùng');
  // AC-0353-04: nhóm ngưng hoạt động không có trong danh sách chọn
  await page.locator('[data-vsel="pq-ue-groups"]').click();
  await expect(page.locator('.vsel-panel')).not.toContainText('Nhóm Chuyên gia phản biện');
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'Nhóm Lãnh đạo đơn vị' }).click();
  await page.keyboard.press('Escape');
  const sum = page.locator('[data-pq-ue] .vcard').nth(1).locator('tbody tr');
  await expect(sum).toHaveCount(2);
  await expect(sum.first()).toContainText('Lãnh đạo phê duyệt');
  await page.locator('[data-pq-ue-save]').click();
  await expect(page.locator('.toast')).toContainText('Cập nhật người dùng thành công');
  await page.locator('.sb-nav [data-go="iam/nguoi-dung"]').click();
  await expect(row(page, 'Phạm Minh Đức').locator('.pq-gtag')).toHaveText(['Nhóm Lãnh đạo đơn vị']);
  // Rà soát 30/11 (#259): nhóm đã gán bị ngưng hoạt động ẩn khỏi thông tin người dùng, liên kết vẫn giữ khi lưu
  await page.locator('#pq-kw').fill('thủy');
  await page.locator('#pq-kw').press('Enter');
  await expect(row(page, 'Trần Thị Thủy').locator('.pq-gtag')).toHaveText(['Nhóm Người lao động']);
  await page.evaluate(() => { location.hash = '#/iam/nguoi-dung/u02'; });
  await expect(page.locator('[data-vsel="pq-ue-groups"]')).toContainText('Nhóm Người lao động');
  await expect(page.locator('[data-vsel="pq-ue-groups"]')).not.toContainText('Nhóm Chuyên viên');
  await expect(page.locator('[data-pq-ue] .vcard').nth(1).locator('tbody')).not.toContainText('Nhóm Chuyên viên');
  await page.locator('[data-pq-ue-save]').click();
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('dtms-proto-phan-quyen')).users.find((u) => u.id === 'u02').groups);
  expect(kept).toEqual(['NQ_CV', 'NQ_NLD']);
  // AC-0353-06: email trống — chỉ người dùng hệ thống (Local) sửa được Email; SSO chỉ đọc
  await page.evaluate(() => { location.hash = '#/iam/nguoi-dung/u05'; });
  await expect(page.locator('.pg-title')).toContainText('Chỉnh sửa người dùng hệ thống');
  await page.locator('[data-pq-f="email"]').fill('');
  await page.locator('[data-pq-ue-save]').click();
  await expect(page.locator('main')).toContainText('Bạn cần nhập Email');
  expect(page.errors).toEqual([]);
});

test('Phạm vi dữ liệu Theo phạm vi: Phân hệ, đối tượng, người thuộc phòng ban, không có Thao tác được phép, đổi phân hệ xoá lựa chọn', async ({ page }) => {
  await asAdmin(page, '#/iam/nguoi-dung/u04');
  await giveGroups(page, ['Nhóm Lãnh đạo đơn vị', 'Nhóm Người lao động']);
  await page.locator('[data-pq-line-add]').click();
  const dlg = page.locator('.vmodal');
  // AC-0354-01: mặc định
  await expect(dlg.locator('.pq-kc.on')).toContainText('Theo phạm vi');
  // Rà soát 30/11 (#262): không có khối Thao tác được phép; thao tác theo vai trò (Lãnh đạo phê duyệt: Xem, Xử lý)
  await expect(dlg.locator('[data-pq-op]')).toHaveCount(0);
  await expect(dlg).not.toContainText('Thao tác được phép');
  await expect(dlg.locator('[data-pq-fnote]')).toContainText('Xem, Xử lý');
  // Chưa chọn đối tượng
  await dlg.locator('[data-pq-dlg-save]').click();
  await expect(dlg).toContainText('Bạn cần chọn Đối tượng quản lý');
  // AC-0354-03: Loại hồ sơ chưa chọn loại; đơn vị mặc định của đối tượng = đơn vị của người dùng
  await dlg.locator('[data-pq-obj="HS"]').click();
  await expect(dlg.locator('[data-pq-up-tg="HS"]')).toContainText('Khối cơ quan - TCT CNC');
  await dlg.locator('[data-pq-dlg-save]').click();
  await expect(dlg).toContainText('Bạn cần chọn Loại hồ sơ');
  // AC-0354-02: bỏ Loại hồ sơ, chọn Nhiệm vụ, tất cả người dùng
  await dlg.locator('[data-pq-obj="HS"]').click();
  await dlg.locator('[data-pq-obj="NV"]').click();
  await dlg.locator('[data-vsel="pq-d-who"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'Dữ liệu của tất cả người dùng' }).click();
  await dlg.locator('[data-pq-dlg-save]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  const line = page.locator('.pq-st tbody tr').first();
  await expect(line).toContainText('Theo phạm vi');
  await expect(line).toContainText('Gồm các đơn vị con');
  await expect(line).toContainText('Thấy toàn bộ hồ sơ trong nhiệm vụ');
  // Rà soát 30/11 (#260): bảng phạm vi không có cột Thao tác được phép
  await expect(page.locator('.pq-st thead')).not.toContainText('Thao tác được phép');
  await expect(line.locator('.pq-op')).toHaveCount(0);
  await expect(line).toContainText('Hiệu lực');
  // AC-0354-08: ĐTMS · Đề xuất mua sắm → nhãn Đơn vị đề xuất; Độ mật Thường (rà soát 30/11, #263: thay Mức nhạy tối đa)
  await page.locator('[data-pq-line-add]').click();
  await dlg.locator('[data-vsel="pq-d-mod"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'ĐTMS' }).click();
  await dlg.locator('[data-pq-obj="DX"]').click();
  await expect(dlg.locator('[data-pq-dk="units:DX"] label')).toHaveText('Đơn vị đề xuất');
  await expect(dlg.locator('[data-pq-dk="sens:DX"] label')).toHaveText('Độ mật');
  await expect(dlg.locator('[data-vsel="pq-d-sens-DX"]')).toContainText('Thường');
  await dlg.locator('[data-vsel="pq-d-sens-DX"]').click();
  await expect(page.locator('.vsel-panel .vsel-opt')).toHaveText(['Thường', 'Mật']);
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'Thường' }).click();
  // AC-0354-04 / 05: người thuộc phòng ban theo đơn vị; đổi đơn vị bỏ người không còn thuộc
  await dlg.locator('[data-vsel="pq-d-who"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'thuộc phòng ban' }).click();
  await expect(dlg.locator('.pq-pall')).toContainText('Đã chọn 0/');
  await expect(dlg.locator('[data-pq-pmore]')).toBeVisible();
  await dlg.locator('#pq-p-kw').fill('thủy');
  await dlg.locator('[data-pq-p="u02"]').click();
  await expect(dlg.locator('.pq-chip')).toContainText(['Trần Thị Thủy']);
  // AC-0354-11: đổi phân hệ → xoá đối tượng, người đã chọn
  await dlg.locator('[data-vsel="pq-d-mod"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'HRTOOL' }).click();
  await expect(dlg.locator('.pq-obj.on')).toHaveCount(0);
  await expect(dlg.locator('[data-pq-obj="BL"]')).toBeVisible();
  // AC-0354-12: Nhiệm vụ HRTOOL có Quan hệ đơn vị
  await dlg.locator('[data-pq-obj="HNV"]').click();
  await expect(dlg.locator('[data-pq-rel]')).toHaveText(['Đơn vị chủ trì', 'Đơn vị phân bổ']);
  // Nhiệm vụ HRTOOL không có "Dữ liệu về chính người dùng" → bỏ tick
  await dlg.locator('[data-pq-obj="HNV"]').click();
  // AC-0354-09: Bảng lương có Dữ liệu về chính người dùng
  await dlg.locator('[data-pq-obj="BL"]').click();
  await dlg.locator('[data-vsel="pq-d-who"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'Dữ liệu về chính người dùng' }).click();
  // Câu hỏi 21: không lọc theo đơn vị — ẩn trường Đơn vị; lưu được
  await expect(dlg.locator('[data-pq-dk="units:BL"]')).toHaveCount(0);
  await dlg.locator('[data-pq-dlg-save]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  const self = page.locator('.pq-st tbody tr').last();
  await expect(self).toContainText('Dữ liệu về chính người dùng');
  await expect(self.locator('td').nth(4)).toHaveText('Không áp dụng');
  expect(page.errors).toEqual([]);
});

test('Phạm vi dữ liệu Theo bản ghi cụ thể: tìm, chọn; thao tác theo vai trò; xoá dòng hỏi xác nhận; Hủy hỏi rời trang', async ({ page }) => {
  await asAdmin(page, '#/iam/nguoi-dung/u05');
  await page.locator('[data-pq-line-add]').click();
  const dlg = page.locator('.vmodal');
  await dlg.locator('[data-pq-kind="BG"]').click();
  // AC-0355-06
  await dlg.locator('[data-pq-dlg-save]').click();
  await expect(dlg).toContainText('Bạn cần chọn Bản ghi');
  // AC-0355-01
  await dlg.locator('#pq-rec-kw').fill('radar');
  await expect(dlg.locator('[data-pq-rec="NV-2026-014"]')).toContainText('Chủ trì: Trung tâm Radar');
  await expect(dlg.locator('[data-pq-rec="HS-0231"]')).toContainText('Thuộc NV-2026-014 · Radar tầm xa');
  // Thao tác trên bản ghi theo vai trò Thư ký khoa học (Xem, Thêm, Sửa), không chọn trên dòng
  await dlg.locator('[data-pq-rec="HS-0231"]').click();
  await dlg.locator('[data-pq-rec="NV-2026-014"]').click();
  await expect(dlg.locator('[data-pq-op]')).toHaveCount(0);
  await expect(dlg.locator('[data-pq-fnote]')).toContainText('Xem, Thêm, Sửa');
  await dlg.locator('[data-pq-dlg-save]').click();
  const line = page.locator('.pq-st tbody tr').nth(1);
  await expect(line).toContainText('Theo bản ghi cụ thể');
  await expect(line).toContainText('Không áp dụng');
  await expect(line).toContainText('Nhiệm vụ · NV-2026-014');
  // AC-0356-03: Hủy xác nhận xoá → dòng còn
  await line.locator('[data-pq-line-del]').click();
  await page.locator('.vconfirm [data-close]').first().click();
  await expect(page.locator('.pq-st tbody tr')).toHaveCount(2);
  // AC-0354-07 / 0356-04: rời trang không lưu → không ghi
  await page.locator('[data-pq-ue-cancel]').click();
  await page.locator('#cf-ok').click();
  await expect(page).toHaveURL(/#\/iam\/nguoi-dung$/);
  await page.evaluate(() => { location.hash = '#/iam/nguoi-dung/u05'; });
  await expect(page.locator('.pq-st tbody tr')).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test('Dòng có đơn vị ngưng hoạt động hiện Không hiệu lực (BR-PQ-C-14)', async ({ page }) => {
  await asAdmin(page, '#/iam/nguoi-dung/u09');
  await expect(page.locator('.pq-st tbody tr').first()).toContainText('Không hiệu lực');
  expect(page.errors).toEqual([]);
});

test('Nhóm quyền: thêm mới, mã trùng, chọn vai trò theo phân hệ, gán / bỏ người dùng', async ({ page }) => {
  await asAdmin(page, '#/iam/nhom-quyen');
  await expect(page.locator('.sb-nav [data-go="iam/nhom-quyen"]')).toHaveClass(/active/);
  // AC-0357-02
  await page.locator('#pq-gkw').fill('TKKH');
  await page.locator('#pq-gkw').press('Enter');
  await expect(page.locator('main .vtable tbody tr')).toHaveCount(1);
  // AC-0357-04: mã trùng
  await page.locator('[data-pq-g-add]').click();
  await page.locator('#ag-code').fill('NQ_TKKH');
  await page.locator('#ag-name').fill('Nhóm thử');
  await page.locator('#ag-save').click();
  await expect(page.locator('.vmodal')).toContainText('Mã nhóm quyền đã tồn tại.');
  // AC-0357-03
  await page.locator('#ag-code').fill('NQ_KTV');
  await page.locator('#ag-name').fill('Nhóm Kỹ thuật viên');
  await page.locator('#ag-save').click();
  await expect(page).toHaveURL(/#\/iam\/nhom-quyen\/NQ_KTV$/);
  await expect(page.locator('.toast')).toContainText('Thêm mới thành công');
  // AC-0358-01 / 02: tick vai trò, số trên tab; tab khác chỉ vai trò của phân hệ đó
  await page.locator('[data-pq-role="KHCN_CV"]').click();
  await expect(page.locator('[data-pq-mtab="KHCN"] .n')).toHaveText('1');
  // Rê chuột lên thẻ thao tác: nhóm chức năng có thao tác đó
  await expect(page.locator('[data-pq-role="KHCN_CV"]').locator('xpath=ancestor::tr').locator('.pq-op', { hasText: 'Xóa' })).toHaveAttribute('title', 'Xóa: Nhiệm vụ, Hồ sơ, Hội đồng');
  await page.locator('[data-pq-mtab="DMDC"]').click();
  await expect(page.locator('[data-pq-ge] .vcard').nth(1).locator('tbody tr')).toHaveText([/Quản trị danh mục/, /Xem danh mục/]);
  // AC-0359-01 / 03: gán người, người đã thuộc nhóm không hiện
  await page.locator('[data-pq-assign]').click();
  await page.locator('#pq-as-kw').fill('ducpm');
  await page.locator('[data-pq-as="u04"]').click();
  await page.locator('#pq-as-ok').click();
  await expect(page.locator('[data-pq-ge] .vcard').nth(2)).toContainText('Người dùng thuộc nhóm quyền (1)');
  await page.locator('[data-pq-assign]').click();
  await page.locator('#pq-as-kw').fill('ducpm');
  await expect(page.locator('[data-pq-as="u04"]')).toHaveCount(0);
  await page.locator('.vmodal [data-close]').first().click();
  // AC-0358-04
  await expect(page.locator('[data-pq-ge] input.vctl').first()).toBeDisabled();
  await page.locator('[data-pq-ge-save]').click();
  await expect(page.locator('.toast').last()).toContainText('Cập nhật thành công');
  // BR-PQ-03-03: một nguồn gán
  await page.evaluate(() => { location.hash = '#/iam/nguoi-dung/u04'; });
  await expect(page.locator('[data-vsel="pq-ue-groups"]')).toContainText('Nhóm Kỹ thuật viên');
  await page.evaluate(() => { location.hash = '#/iam/nhom-quyen'; });
  await page.locator('#pq-gkw').fill('KTV');
  await page.locator('#pq-gkw').press('Enter');
  await expect(row(page, 'NQ_KTV')).toContainText('Chuyên viên');
  await expect(row(page, 'NQ_KTV').locator('td').nth(5)).toHaveText('1');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Danh sách vai trò: tìm, lọc phân hệ, panel chi tiết có quyền ✓ / ✕ và nhóm quyền chứa vai trò', async ({ page }) => {
  await asAdmin(page, '#/iam/vai-tro');
  await expect(page.locator('.sb-nav [data-go="iam/vai-tro"]')).toHaveClass(/active/);
  await expect(page.locator('main')).not.toContainText('Tính năng đang được phát triển');
  await expect(page.locator('main .vtable thead th')).toHaveText(['STT', 'Mã vai trò', 'Tên vai trò', 'Phân hệ', 'Người cập nhật']);
  await page.locator('#pq-rkw').fill('thư ký');
  await page.locator('#pq-rkw').press('Enter');
  await expect(page.locator('main .vtable tbody tr')).toHaveCount(1);
  await page.locator('[data-pq-rl-sel="KHCN_TKKH"]').click();
  const panel = page.locator('.pq-rd');
  await expect(panel.locator('h2')).toHaveText('KHCN_TKKH');
  await expect(panel.locator('.pq-rd-h p').first()).toHaveText('Thư ký khoa học');
  await expect(panel.locator('.pq-rd-g').first().locator('.ok')).toHaveText(['✓Xem', '✓Thêm', '✓Sửa']);
  await expect(panel.locator('.pq-rd-g').first().locator('.no')).toHaveText(['✕Xóa', '✕Xử lý']);
  await expect(panel.locator('.pq-rd-gl')).toContainText('Nhóm Thư ký khoa học');
  await panel.locator('.pq-rd-gl a', { hasText: 'Nhóm Thư ký khoa học' }).click();
  await expect(page).toHaveURL(/#\/iam\/nhom-quyen\/NQ_TKKH$/);
  await page.evaluate(() => { location.hash = '#/iam/vai-tro'; });
  await page.locator('[data-pq-rl-adv]').click();
  await page.locator('[data-vsel="pq-rl-mod"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'ĐTMS' }).click();
  await page.locator('[data-pq-rl-form] button[type="submit"]').click();
  await expect(page.locator('main .vtable tbody tr')).toHaveCount(4);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Vai trò: thêm mới (mã viết hoa, trùng mã), Toàn quyền, chỉnh sửa; xoá bị chặn khi thuộc nhóm quyền, xoá được khi không', async ({ page }) => {
  await asAdmin(page, '#/iam/vai-tro');
  await page.locator('[data-go="iam/vai-tro/them-moi"]').click();
  await expect(page.locator('.pg-title')).toContainText('Thêm mới vai trò');
  await page.locator('[data-pq-rf-save]').click();
  await expect(page.locator('main')).toContainText('Bạn cần nhập Mã vai trò');
  await expect(page.locator('main')).toContainText('Bạn cần chọn Phân hệ');
  await expect(page.locator('main')).toContainText('Bạn cần chọn phân hệ để hiển thị danh sách phân quyền.');
  await page.locator('[data-pq-rf-f="code"]').pressSequentially('khcn_tkkh');
  await expect(page.locator('[data-pq-rf-f="code"]')).toHaveValue('KHCN_TKKH');
  await page.locator('[data-pq-rf-f="name"]').fill('Thư ký hội đồng');
  await page.locator('[data-vsel="pq-rf-mod"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'Quản lý khoa học công nghệ' }).click();
  await page.locator('[data-pq-rf-save]').click();
  await expect(page.locator('main')).toContainText('Mã vai trò đã tồn tại.');
  await page.locator('[data-pq-rf-f="code"]').fill('KHCN_TKHD');
  await page.locator('[data-pq-rf-all="Hồ sơ"]').click();
  await expect(page.locator('[data-pq-rf-p^="Hồ sơ|"] .pq-cb.on')).toHaveCount(5);
  await page.locator('[data-pq-rf-p="Nhiệm vụ|Xem"]').click();
  await page.locator('[data-pq-rf-save]').click();
  await expect(page).toHaveURL(/#\/iam\/vai-tro$/);
  await expect(page.locator('.toast').last()).toContainText('Tạo vai trò thành công');
  const panel = page.locator('.pq-rd');
  await expect(panel.locator('h2')).toHaveText('KHCN_TKHD');
  await expect(panel.locator('.pq-rd-g').nth(1).locator('.ok')).toHaveCount(5);
  // Chỉnh sửa
  await panel.locator('[data-go="iam/vai-tro/KHCN_TKHD"]').click();
  await expect(page.locator('.pg-title')).toContainText('Chỉnh sửa vai trò');
  await page.locator('[data-pq-rf-f="name"]').fill('Thư ký hội đồng khoa học');
  await page.locator('[data-pq-rf-save]').click();
  await expect(page.locator('.toast').last()).toContainText('Cập nhật vai trò thành công');
  await expect(page.locator('.pq-rd-h p').first()).toHaveText('Thư ký hội đồng khoa học');
  // Nhóm quyền thấy vai trò mới
  await page.evaluate(() => { location.hash = '#/iam/nhom-quyen/NQ_TKKH'; });
  await expect(page.locator('[data-pq-role="KHCN_TKHD"]')).toHaveCount(1);
  // Xoá: vai trò thuộc nhóm quyền bị chặn
  await page.evaluate(() => { location.hash = '#/iam/vai-tro'; });
  await page.locator('[data-pq-rl-sel="KHCN_TKKH"]').click();
  await page.locator('[data-pq-rl-del]').click();
  await expect(page.locator('.toast').last()).toContainText('Vai trò đang thuộc nhóm quyền');
  await expect(page.locator('.vconfirm')).toHaveCount(0);
  // Xoá vai trò không thuộc nhóm nào
  await page.locator('#pq-rkw').fill('TKHD');
  await page.locator('#pq-rkw').press('Enter');
  await page.locator('[data-pq-rl-sel="KHCN_TKHD"]').click();
  await page.locator('[data-pq-rl-del]').click();
  await expect(page.locator('.vconfirm')).toContainText('Thư ký hội đồng khoa học - KHCN_TKHD');
  await page.locator('#cf-ok').click();
  await expect(page.locator('.toast').last()).toContainText('Xóa vai trò thành công');
  await expect(page.locator('[data-pq-rl-sel="KHCN_TKHD"]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('Theo bản ghi cụ thể: thao tác theo vai trò của phân hệ; đổi kiểu về Theo phạm vi có đơn vị mặc định', async ({ page }) => {
  await asAdmin(page, '#/iam/nguoi-dung/u04');
  await giveGroups(page, ['Nhóm Lãnh đạo đơn vị', 'Nhóm Người lao động']);
  await page.locator('[data-pq-line-add]').click();
  const dlg = page.locator('.vmodal');
  await dlg.locator('[data-vsel="pq-d-mod"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'ĐTMS' }).click();
  await dlg.locator('[data-pq-kind="BG"]').click();
  await dlg.locator('[data-pq-rec="DA-2026-019"]').click();
  // ĐTMS: Chỉ huy đơn vị đề xuất (Xem, Xử lý) — không đổi theo bản ghi đã chọn
  await expect(dlg.locator('[data-pq-fnote]')).toContainText('phân hệ ĐTMS: Xem, Xử lý');
  await dlg.locator('[data-pq-rec="ĐXMS-2026-0117"]').click();
  await expect(dlg.locator('[data-pq-fnote]')).toContainText('phân hệ ĐTMS: Xem, Xử lý');
  // Sang Theo phạm vi: đơn vị mặc định; quay lại Theo bản ghi
  await dlg.locator('[data-pq-kind="PV"]').click();
  await dlg.locator('[data-pq-obj="DX"]').click();
  await expect(dlg.locator('[data-pq-up-tg="DX"]')).toContainText('Khối cơ quan - TCT CNC');
  expect(page.errors).toEqual([]);
});

test('Đơn vị chọn trên cây: chọn cha thì con đã gồm và bỏ con đã chọn; phân hệ chưa có vai trò thì khóa Lưu (AC-0354-14)', async ({ page }) => {
  await asAdmin(page, '#/iam/nguoi-dung/u04');
  // Phạm Minh Đức chưa có nhóm quyền → gán Nhóm Lãnh đạo đơn vị (Lãnh đạo phê duyệt: Xem, Xử lý)
  await page.locator('[data-vsel="pq-ue-groups"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'Nhóm Lãnh đạo đơn vị' }).click();
  await page.keyboard.press('Escape');
  await page.locator('[data-pq-line-add]').click();
  const dlg = page.locator('.vmodal');
  await dlg.locator('[data-pq-obj="NV"]').click();
  await dlg.locator('[data-pq-up-tg="NV"]').click();
  await expect(dlg.locator('.pq-up-t')).toContainText('Phòng Công nghệ thông tin · đã gồm');
  await dlg.locator('.pq-up-t [data-pq-du="NV|ttra"]').first().click();
  await expect(dlg.locator('[data-pq-up-tg="NV"] .pq-chip')).toHaveCount(2);
  await dlg.locator('.pq-up-t [data-pq-du="NV|tct"]').first().click();
  await expect(dlg.locator('[data-pq-up-tg="NV"] .pq-chip')).toHaveText(['Tổng công ty Công nghiệp Công nghệ cao Viettel']);
  await expect(dlg.locator('.pq-up-t')).toContainText('Phòng Công nghệ thông tin · đã gồm');
  await expect(dlg.locator('.pq-up-t [data-pq-du="NV|cntt"]')).toHaveCount(0);
  // Có vai trò của phân hệ: báo thao tác theo vai trò, Lưu được
  await expect(dlg.locator('[data-pq-fwarn]')).toHaveCount(0);
  await expect(dlg.locator('[data-pq-fnote]')).toContainText('Phạm Minh Đức làm được thao tác theo vai trò trong nhóm quyền của phân hệ Quản lý khoa học công nghệ: Xem, Xử lý');
  await expect(dlg.locator('[data-pq-dlg-save]')).toBeEnabled();
  // AC-0354-14
  await dlg.locator('[data-vsel="pq-d-mod"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'HRTOOL' }).click();
  await expect(dlg.locator('[data-pq-fwarn]')).toContainText('Phạm Minh Đức chưa có vai trò nào của phân hệ HRTOOL');
  await expect(dlg.locator('[data-pq-fnote]')).toHaveCount(0);
  await expect(dlg.locator('[data-pq-dlg-save]')).toBeDisabled();
  expect(page.errors).toEqual([]);
});

test('Đối tượng quản lý chọn nhiều: mỗi đối tượng có đơn vị riêng theo quan hệ; dòng hiện đủ từng đối tượng', async ({ page }) => {
  await asAdmin(page, '#/iam/nguoi-dung/u04');
  await giveGroups(page, ['Nhóm Lãnh đạo đơn vị', 'Nhóm Người lao động']);
  await page.locator('[data-pq-line-add]').click();
  const dlg = page.locator('.vmodal');
  await dlg.locator('[data-pq-obj="NV"]').click();
  await dlg.locator('[data-pq-obj="VB"]').click();
  await expect(dlg.locator('.pq-obj.on')).toHaveCount(2);
  await expect(dlg.locator('[data-pq-dk="units:NV"] label')).toHaveText('Đơn vị chủ trì');
  await expect(dlg.locator('[data-pq-dk="units:VB"] label')).toHaveText('Đơn vị xây dựng');
  // Đơn vị riêng: Văn bản pháp quy chỉ Phòng Khoa học công nghệ
  await dlg.locator('[data-pq-du-x="VB|kcq"]').click();
  await dlg.locator('[data-pq-up-tg="VB"]').click();
  await dlg.locator('.pq-up-t [data-pq-du="VB|pkhcn"]').first().click();
  await expect(dlg.locator('[data-pq-up-tg="NV"] .pq-chip')).toHaveText(['Khối cơ quan - TCT CNC']);
  await expect(dlg.locator('[data-pq-up-tg="VB"] .pq-chip')).toHaveText(['Phòng Khoa học công nghệ']);
  await dlg.locator('[data-vsel="pq-d-who"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'Dữ liệu của tất cả người dùng' }).click();
  await dlg.locator('[data-pq-dlg-save]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  const line = page.locator('.pq-st tbody tr').first();
  await expect(line.locator('.pq-cello b')).toHaveText(['Nhiệm vụ', 'Văn bản pháp quy']);
  await expect(line).toContainText('Nhiệm vụ · Đơn vị chủ trì: Khối cơ quan - TCT CNC');
  await expect(line).toContainText('Văn bản pháp quy · Đơn vị xây dựng: Phòng Khoa học công nghệ');
  // Mở lại để sửa: giữ đủ hai đối tượng và đơn vị riêng
  await line.locator('[data-pq-line-edit]').click();
  await expect(dlg.locator('.pq-obj.on')).toHaveCount(2);
  await expect(dlg.locator('[data-pq-up-tg="VB"] .pq-chip')).toHaveText(['Phòng Khoa học công nghệ']);
  // Bỏ tick một đối tượng thì bỏ phần riêng của nó
  await dlg.locator('[data-pq-obj="VB"]').click();
  await expect(dlg.locator('[data-pq-dk="units:VB"]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('Rà soát 30/11: cột mới, cây có đơn vị Local, Local có Xóa, nhóm ngưng hoạt động ẩn, Loại hồ sơ mới', async ({ page }) => {
  await asAdmin(page, '#/iam/nguoi-dung');
  // #266: Số điện thoại cạnh Email, Chức danh cạnh Đơn vị, Chức danh khoa học + Lĩnh vực sau Nhóm quyền
  await expect(page.locator('main .pq-ut thead th')).toHaveText(['STT', 'Thao tác', 'Họ và tên', 'Loại tài khoản', 'Mã nhân viên', 'Email', 'Số điện thoại',
    'Đơn vị', 'Chức danh', 'Nhóm quyền', 'Chức danh khoa học', 'Lĩnh vực']);
  const hung = row(page, 'Nguyễn Văn Hùng');
  await expect(hung).toContainText('0912345101');
  await expect(hung).toContainText('Nghiên cứu viên');
  await expect(hung).toContainText('Tiến sĩ');
  await expect(hung).toContainText('Radar');
  // #259: Cao Văn Thịnh chỉ có Nhóm Chuyên gia phản biện (ngưng hoạt động) → không hiện nhóm
  await expect(row(page, 'Cao Văn Thịnh').locator('.pq-gtag')).toHaveCount(0);
  // #267: cây đơn vị có đơn vị Local
  await expect(page.locator('.pq-tree-c [data-pq-unit-l="lc-hdkh"]')).toContainText('Hội đồng Khoa học công nghệ');
  await expect(page.locator('.pq-tree-c [data-pq-unit-l="lc-hdkh"] .pq-type')).toHaveText('Local');
  await page.locator('[data-pq-unit="lc-hdkh"]').click();
  await expect(page.locator('main .pq-ut tbody tr')).toHaveCount(1);
  await expect(row(page, 'Kiều Thị Thanh')).toHaveCount(1);
  await page.locator('[data-pq-unit="lc-hdkh"]').click();
  // #264: Local có Chỉnh sửa và Xóa; SSO chỉ Chỉnh sửa
  await expect(row(page, 'Kiều Thị Thanh').locator('[data-pq-u-del]')).toHaveCount(1);
  await expect(hung.locator('[data-pq-u-del]')).toHaveCount(0);
  await row(page, 'Kiều Thị Thanh').locator('[data-pq-u-del]').click();
  await expect(page.locator('.vconfirm')).toContainText('Kiều Thị Thanh - thanhkt43');
  await page.locator('#cf-ok').click();
  await expect(page.locator('.toast').last()).toContainText('Xóa người dùng thành công');
  await expect(row(page, 'Kiều Thị Thanh')).toHaveCount(0);
  await expect(page.locator('[data-pq-tab="Local"] .n')).toHaveText('4');
  // Chỉnh sửa người dùng SSO (theo FE IAM): thông tin đồng bộ chỉ đọc; sửa Chức danh khoa học, Lĩnh vực
  await page.evaluate(() => { location.hash = '#/iam/nguoi-dung/u07'; });
  await expect(page.locator('.pg-title')).toContainText('Chỉnh sửa người dùng SSO');
  const info = page.locator('[data-pq-ue] .vcard').first();
  await expect(info.locator('.pq-ava-lg')).toHaveText('HM');
  for (const [l, v] of [['Họ và tên', 'Hoàng Thị Mai'], ['Số điện thoại', '0912345107'], ['Học hàm', 'Phó giáo sư'], ['Học vị', 'Tiến sĩ']]) {
    const f = info.locator('.vfield', { has: page.locator('label', { hasText: new RegExp(`^${l}$`) }) });
    await expect(f.locator('input')).toHaveValue(v);
    await expect(f.locator('input')).toBeDisabled();
  }
  await expect(page.locator('[data-vsel="pq-ue-position"]')).toHaveClass(/dis/);
  await expect(info.locator('[data-pq-f]')).toHaveCount(0);
  await page.locator('[data-vsel="pq-ue-field"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'Điện tử' }).click();
  await page.locator('[data-pq-ue-save]').click();
  await expect(page.locator('.toast').last()).toContainText('Cập nhật người dùng thành công');
  // Chỉnh sửa người dùng hệ thống (Local): Thông tin chung đủ trường; Đơn vị chọn được đơn vị Local; kiểm như FE IAM
  await page.evaluate(() => { location.hash = '#/iam/nguoi-dung/u21'; });
  await expect(page.locator('.pg-title')).toContainText('Chỉnh sửa người dùng hệ thống');
  await expect(page.locator('[data-pq-f="username"]')).toHaveValue('nhunglth40');
  await expect(page.locator('[data-pq-f="phone"]')).toHaveValue('0912345121');
  await expect(page.locator('[data-pq-f="dob"]')).toHaveValue('30/01/1995');
  await expect(page.locator('[data-vsel="pq-ue-gender"]')).toContainText('Nữ');
  await expect(page.locator('[data-vsel="pq-ue-position"]')).toContainText('Kỹ sư');
  await expect(page.locator('[data-vsel="pq-ue-field"]')).toContainText('Radar');
  await expect(page.locator('[data-vsel="pq-ue-unit"]')).toContainText('Tổ dự án phòng thí nghiệm siêu cao tần (Local)');
  await page.locator('[data-pq-f="code"]').fill('NV01');
  await page.locator('[data-pq-f="phone"]').fill('abc');
  await page.locator('[data-pq-f="dob"]').fill('01/01/2999');
  await page.locator('[data-pq-ue-save]').click();
  await expect(page.locator('main')).toContainText('Mã nhân viên chỉ được nhập số.');
  await expect(page.locator('main')).toContainText('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 03, 05, 07, 08 hoặc 09.');
  await expect(page.locator('main')).toContainText('Ngày sinh không được lớn hơn ngày hiện tại.');
  // #261: Loại hồ sơ có 7 loại
  await page.evaluate(() => { location.hash = '#/iam/nguoi-dung/u06'; });
  await page.locator('[data-pq-line-add]').click();
  const dlg = page.locator('.vmodal');
  await dlg.locator('[data-pq-obj="HS"]').click();
  await dlg.locator('[data-vsel="pq-d-dt-HS"]').click();
  await expect(page.locator('.vsel-panel .vsel-opt')).toHaveText(['Chủ trương', 'Xét duyệt', 'Điều chỉnh', 'Dừng', 'Tạm dừng', 'Nghiệm thu', 'Quyết toán']);
  expect(page.errors).toEqual([]);
});
