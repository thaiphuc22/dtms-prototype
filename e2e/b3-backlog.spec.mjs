// T16 B3 — Backlog W1_T10 (docs/dtms/prototype-W1T10-backlog-chuan-bi.md §2k): Quản lý hợp đồng (SCR-84…87), Thông báo (SCR-88…91,
// theo notification-template / notification-channel), Tổng quan (SCR-92) và Báo cáo (SCR-93, hr-tools report-dashboard).
import { test, expect } from '@playwright/test';
import { fresh, lastToast, createCase } from './helpers.mjs';

const BA = /SCR-\d|UC-\d|task \d|Prototype|minh hoạ|giả lập/i;
const mainText = (page) => page.evaluate(() => {
  const m = document.querySelector('main').cloneNode(true);
  m.querySelectorAll('.info-i').forEach((x) => x.remove());
  return m.innerText;
});
const as = async (page, who, hash) => {
  await fresh(page, '#/viec-cua-toi');
  await page.evaluate((p) => Flow.setPersona(p), who);
  await page.goto(page.url().replace(/#.*$/, '') + hash);
  await expect(page.locator('main')).not.toBeEmpty();
};
const go = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const card = (page, title) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: title }) });
const rows = (page) => page.locator('main .vtable tbody tr');

test('Menu: Thông báo, Hợp đồng, Báo cáo mở màn thật; route cũ #/ph/… chuyển hướng; không chữ BA', async ({ page }) => {
  await as(page, 'minh', '#/ph/hop-dong');
  await expect(page).toHaveURL(/#\/hop-dong$/);
  for (const [h, t] of [['#/ph/po', 'Danh sách HĐ khung'], ['#/ph/mau-thong-bao', 'Mẫu thông báo'], ['#/ph/kenh-thong-bao', 'Kênh thông báo'],
    ['#/ph/bao-cao', 'Báo cáo tổng hợp'], ['#/ph/bao-cao-lcnt', 'Báo cáo lựa chọn nhà thầu'], ['#/tong-quan', 'Tổng quan']]) {
    await go(page, h);
    await expect(page.locator('.pg-title')).toHaveText(t);
    expect(await mainText(page)).not.toMatch(BA);
  }
  await go(page, '#/bao-cao/tien-do');
  await expect(page.locator('.sb-nav .nav.active')).toHaveText('Báo cáo tiến độ & tồn đọng');
  expect(page.errors).toEqual([]);
});

test('Hợp đồng: danh sách mở được mọi dòng; 10 tab chi tiết không lỗi; cảnh báo bảo đảm, chậm tiến độ, tạm dừng ký', async ({ page }) => {
  await as(page, 'minh', '#/hop-dong');
  const codes = await page.locator('main .vtable tbody tr[data-code]').evaluateAll((r) => r.map((x) => x.dataset.code));
  expect(codes.length).toBe(10); // 17/11: 21 hợp đồng mẫu — trang 1 (10 dòng); mọi hợp đồng mở mọi tab ở t67-du-lieu-mau
  for (const c of codes) {
    await go(page, '#/hop-dong/' + encodeURIComponent(c));
    await expect(page.locator('.pg-title')).toHaveText('Xem chi tiết hợp đồng');
    for (const t of ['info', 'hm', 'lo', 'tt', 'bd', 'td', 'bg', 'pay', 'vb', 'tl']) {
      await page.locator(`.dx-tabs [data-ttab="${t}"]`).click();
      expect(await mainText(page)).not.toMatch(BA);
    }
  }
  await go(page, '#/hop-dong/' + encodeURIComponent('HĐ-2025-0187'));
  await expect(page.locator('.hd-alert.warning').first()).toContainText('Bảo đảm thực hiện hợp đồng hết hiệu lực ngày 31/10/2026');
  await expect(page.locator('.hd-alert.warning').nth(1)).toContainText('Hợp đồng hết hạn ngày 30/11/2026'); // P-80 giả lập: CONTRACT_EXPIRING 90 ngày
  await expect(page.locator('.hd-alert.error')).toContainText('quá hạn 38 ngày');
  await go(page, '#/hop-dong/' + encodeURIComponent('HĐ-2026-0052'));
  await expect(page.locator('.hd-alert.error')).toContainText('Tạm dừng ký hợp đồng');
  await page.locator('.dx-tabs [data-ttab="tt"]').click();
  // 03/12 #417–#419: tab Thương thảo & ký kết = hồ sơ MS22 + dự thảo đã gửi đối tác + bản ký cuối cùng (đối chiếu, so sánh dự thảo xem trong hồ sơ MS22)
  await expect(card(page, 'Dự thảo hợp đồng đã gửi đối tác').locator('tbody tr')).toHaveCount(2);
  await expect(card(page, 'Bản hợp đồng ký cuối cùng gửi đối tác')).toContainText('Có sau khi Thủ trưởng VHT và đối tác ký');
  // HĐ đã thanh lý: khoá chỉnh sửa, không có nút Thêm phụ lục
  await go(page, '#/hop-dong/' + encodeURIComponent('HĐ-2025-0152'));
  await expect(page.locator('.hd-alert.info')).toContainText('đã khoá chỉnh sửa');
  await page.locator('.dx-tabs [data-ttab="vb"]').click();
  await expect(page.locator('[data-hd-annex]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('Hợp đồng: Tạo hợp đồng từ KQLCNT (GT-2026-0027) — sao chép nhà thầu, giá; gói đã có HĐ thì nút thành Xem hợp đồng', async ({ page }) => {
  await as(page, 'minh', '#/goi-thau/GT-2026-0027');
  await page.locator('.pg-head [data-go="hop-dong/create/GT-2026-0027"]').click();
  await expect(page.locator('.pg-title')).toHaveText('Thêm mới hợp đồng');
  // 01/12 #318–#320: chọn Khoản mục chi phí (dòng của gói) → bảng Hạng mục ngay dưới.
  // 03/12 #389: chọn khoản mục rồi Thêm mới vào Hạng mục hợp đồng
  for (const i of await page.evaluate(() => (Thau.pkOf('GT-2026-0027').items || []).map((_, j) => String(j)))) { await page.locator('[data-vsel="hd-km"]').click(); await page.locator(`.vsel-panel [data-opt="${i}"]`).click(); await page.keyboard.press('Escape'); }
  await page.locator('[data-hd-kmadd]').click();
  await expect(page.locator('main h4.sub-h', { hasText: 'Hạng mục hợp đồng' })).toHaveText('Hạng mục hợp đồng');
  await expect(page.locator('input[value="Công ty TNHH Công nghệ Alpha"]')).toHaveCount(1);
  await page.locator('[data-vsel="hd-tt"]').click(); await page.locator('.vsel-panel [data-opt="10 / 90"]').click(); // 03/12: Điều kiện thanh toán bắt buộc
  await page.locator('#hd-save').click();
  expect(await lastToast(page)).toContain('Thêm mới hợp đồng thành công');
  await expect(page.locator('.pg-title')).toHaveText('Xem chi tiết hợp đồng');
  await expect(page.locator('main')).toContainText('Dự thảo'); // 04/12 #501: 5 trạng thái
  await go(page, '#/goi-thau/GT-2026-0027');
  await expect(page.locator('.pg-head')).toContainText('Xem hợp đồng');
  await go(page, '#/goi-thau/GT-2026-0021');
  await expect(page.locator('.pg-head [data-go^="hop-dong/"]')).toHaveText('Xem hợp đồng');
  expect(page.errors).toEqual([]);
});

test('Hợp đồng: phụ lục vượt giới hạn bị chặn; tạo hồ sơ thanh toán từ nghiệm thu; tìm kiếm nâng cao theo Tiến độ', async ({ page }) => {
  await as(page, 'minh', '#/hop-dong/' + encodeURIComponent('HĐ-2026-0012'));
  await page.locator('.dx-tabs [data-ttab="vb"]').click();
  await page.locator('[data-hd-annex]').click();
  await page.locator('#ax-c').fill('Bổ sung 01 router biên');
  await page.locator('#ax-v').fill('4.500.000.000'); // Review 28/11 #195, #196: phân hệ Hợp đồng theo VNĐ
  await page.locator('#ax-ok').click();
  await expect(page.locator('#ax-f2 .msg')).toContainText('vượt giới hạn 32.000.000.000 VNĐ');
  await page.locator('#ax-v').fill('1.200.000.000');
  await page.locator('#ax-ok').click();
  expect(await lastToast(page)).toContain('Tạo văn bản phát sinh thành công'); // 04/12 #508
  await expect(card(page, 'Văn bản phát sinh').locator('tbody tr')).toHaveCount(3);
  await go(page, '#/hop-dong/' + encodeURIComponent('HĐ-2025-0187'));
  await page.locator('.dx-tabs [data-ttab="pay"]').click();
  await expect(page.locator('[data-hd-pay]')).toHaveCount(0); // NT-01 đã có hồ sơ thanh toán
  await go(page, '#/hop-dong');
  await page.locator('[data-tl="hdl:adv"]').click();
  await page.locator('[data-vsel="tf-hdl-prog"]').click();
  await page.locator('.vsel-panel [data-opt="Chậm tiến độ"]').click();
  await page.locator('[data-vsel-clear="tf-hdl-owner"]').click(); // 01/12 #315: Người thực hiện mặc định là người đăng nhập
  await page.locator('[data-tadv="hdl"] button[type="submit"]').click();
  await expect(rows(page)).toHaveCount(3); // T67: + HĐ-2026-0035 giao hàng đợt 2 quá hạn; 17/11: + HĐ-2026-0018 báo cáo RTL đợt 2 quá hạn
  await expect(rows(page).filter({ hasText: 'HĐ-2025-0187' })).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test('HĐ khung: giá trị đã gọi / còn lại; khung nhập từ hệ thống cũ mở Chi tiết hợp đồng; đơn hàng cũ là HĐ PO mở Chi tiết hợp đồng (#483)', async ({ page }) => {
  await as(page, 'minh', '#/thoa-thuan-khung');
  await expect(rows(page)).toHaveCount(6); // 17/11: + TTK-2026-0008, TTK-2025-0004; 03/12: + HĐ khung HĐ-2026-0060
  await go(page, '#/thoa-thuan-khung/TTK-2026-0003'); // T108 sau L6: khung cũ là HĐ Khung — Chi tiết hợp đồng, tab Danh sách HĐ PO
  await page.locator('.dx-tabs [data-ttab="po"]').click();
  await expect(card(page, 'Giá trị HĐ khung')).toContainText('26.700.000.000 VNĐ'); // Review 28/11 #195, #196: phân hệ Hợp đồng theo VNĐ
  await expect(card(page, 'Giá trị HĐ khung')).toContainText('3.300.000.000 VNĐ');
  await card(page, 'Danh sách HĐ PO').locator('a.link', { hasText: 'ĐH-2026-0003-01' }).click();
  await expect(page).toHaveURL(/#\/hop-dong\/(%C4%90|Đ)H-2026-0003-01/);
  await expect(page.locator('.pg-title')).toHaveText('Xem chi tiết hợp đồng');
  await expect(page.locator('.dx-tabs [data-ttab="fw"]')).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

/* 01/12/2026 — service thông báo dùng chung (thiết kế cds-vht docs/thong-bao): mẫu = (phân hệ, sự kiện, kênh); Sự kiện bắt buộc, kênh theo kênh sự kiện bật, mã tự điền <SỰ KIỆN>_<KÊNH>. */
const pickOpt = async (page, id, value) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${value}"]`).click(); };
test('Mẫu thông báo (notification-template): thêm mới kiểm tra bắt buộc / trùng (sự kiện, kênh) / mã trùng; bật tắt có xác nhận; xem chi tiết có sự kiện dùng mẫu', async ({ page }) => {
  await as(page, 'qt', '#/tb/mau-thong-bao');
  await expect(rows(page)).toHaveCount(10);
  // SRS 49 V0.5 BR-TB-01-04: [Thêm mới] mở thẳng màn Tạo mới; chọn Phân hệ → Kênh → Sự kiện
  await page.locator('.pg-head [data-go="tb/mau-thong-bao/create"]').click();
  await expect(page.locator('.pg-title')).toHaveText('Tạo mới mẫu thông báo');
  await expect(page.locator('[data-vsel="tb-event"]')).toHaveClass(/dis/); // chưa chọn kênh
  await expect(page.locator('[data-vsel="tb-app"]')).toContainText('Đầu tư mua sắm');
  await expect(page.locator('[data-tb-vars] .tb-var')).toHaveCount(0); // chưa chọn sự kiện
  await page.locator('#tb-save').click();
  await expect(page.locator('main')).toContainText('Bạn cần chọn Kênh thông báo');
  await expect(page.locator('main')).toContainText('Bạn cần chọn Sự kiện');
  await expect(page.locator('main')).toContainText('Vui lòng nhập Mã mẫu thông báo');
  await expect(page.locator('main')).toContainText('Vui lòng nhập Tên mẫu thông báo');
  // BR-TB-01-05: Sự kiện = sự kiện của phân hệ có bật kênh đã chọn; PROFILE_APPROVED chỉ bật Email → không có khi chọn In-app
  await page.locator('[data-vsel="tb-channel"]').click();
  await expect(page.locator('.vsel-panel .vsel-opt')).toHaveText(['Email', 'In-app', 'SMS']);
  await page.locator('.vsel-panel [data-opt="IN_APP"]').click();
  await page.locator('[data-vsel="tb-event"]').click();
  await expect(page.locator('.vsel-panel [data-opt="PROFILE_APPROVED"]')).toHaveCount(0);
  // Sự kiện đã có mẫu In-app đang hoạt động vẫn chọn được, ghi mã mẫu đang dùng
  await expect(page.locator('.vsel-panel [data-opt="TASK_ASSIGNED"]')).toContainText('(đang dùng mẫu TASK_ASSIGNED_IN_APP)');
  await page.locator('.vsel-panel [data-opt="TASK_OVERDUE"]').click();
  await expect(page.locator('#tb-code')).toHaveValue('TASK_OVERDUE_IN_APP'); // BR-TB-01-06 mã tự điền
  // BR-TB-01-13, 01-14: biến riêng của sự kiện rồi biến chung, rê chuột thấy ý nghĩa
  await expect(page.locator('[data-tb-vars]')).toContainText('Biến hỗ trợ: {{maHoSo}}');
  await expect(page.locator('[data-tb-vars] .tb-var').last()).toHaveText('{{ctaButton}}');
  await expect(page.locator('[data-tb-vars] .tb-var', { hasText: '{{hanXuLy}}' })).toHaveAttribute('title', /Hạn xử lý của bước — ví dụ 05\/12\/2026 17:00/);
  // Mã trùng trong phân hệ; biến lạ → không đúng định dạng
  await page.locator('#tb-name').fill('Cảnh báo việc quá hạn trên ứng dụng');
  await page.locator('#tb-code').fill('task_assigned_email');
  await page.locator('#tb-content').fill('Hồ sơ {{maHoSo}} quá hạn {{taskCode}}');
  await page.locator('#tb-save').click();
  await expect(page.locator('main')).toContainText('Mã mẫu thông báo đã tồn tại trên hệ thống. Vui lòng nhập mã mẫu thông báo khác');
  await expect(page.locator('main')).toContainText('Nội dung mẫu thông báo không đúng định dạng.');
  await page.locator('#tb-code').fill('task overdue in app');
  await page.locator('#tb-content').fill('Kính gửi {{recipientName}}, hồ sơ {{maHoSo}} quá hạn {{thoiGianQuaHan}}. {{ctaLink}}');
  await page.locator('#tb-save').click();
  expect(await lastToast(page)).toContain('Thêm mới mẫu thông báo thành công');
  await expect(rows(page).first()).toContainText('TASK_OVERDUE_IN_APP');
  await expect(rows(page).first()).toContainText('Đầu tư mua sắm');
  await expect(rows(page).first().locator('[data-tb-tg]')).toHaveAttribute('aria-checked', 'true');
  // BR-TB-01-16: tạo thêm mẫu cho (TASK_OVERDUE, In-app) đã có mẫu đang hoạt động → lưu Dừng hoạt động; mã sửa tay vẫn lưu được
  await page.locator('.pg-head [data-go="tb/mau-thong-bao/create"]').click();
  await pickOpt(page, 'tb-channel', 'IN_APP');
  await pickOpt(page, 'tb-event', 'TASK_OVERDUE');
  await page.locator('#tb-code').fill('QUA_HAN_APP_V2');
  await page.locator('#tb-name').fill('Cảnh báo quá hạn trên ứng dụng bản mới');
  await page.locator('#tb-save').click();
  expect(await lastToast(page)).toContain('Mẫu mới được lưu ở trạng thái Dừng hoạt động');
  await expect(rows(page).first()).toContainText('QUA_HAN_APP_V2');
  await expect(rows(page).first().locator('[data-tb-tg]')).toHaveAttribute('aria-checked', 'false');
  // BR-TB-01-11: kích hoạt lại khi đã có mẫu khác đang hoạt động → không cho, nêu mã đang hoạt động
  await rows(page).first().locator('[data-tb-tg]').click();
  expect(await lastToast(page)).toContain('Vui lòng dừng hoạt động mẫu TASK_OVERDUE_IN_APP trước khi kích hoạt mẫu này');
  await expect(page.locator('.vconfirm')).toHaveCount(0);
  await expect(rows(page).first().locator('[data-tb-tg]')).toHaveAttribute('aria-checked', 'false');
  // Dừng mẫu đang hoạt động rồi kích hoạt mẫu mới (mã không theo quy ước) → được
  await rows(page).nth(1).locator('[data-tb-tg]').click();
  await page.locator('#cf-ok').click();
  await rows(page).first().locator('[data-tb-tg]').click();
  await expect(page.locator('.vconfirm')).toContainText('Kích hoạt');
  await page.locator('#cf-ok').click();
  await expect(rows(page).first().locator('[data-tb-tg]')).toHaveAttribute('aria-checked', 'true');
  // Bật / tắt: hộp thoại xác nhận Dừng hoạt động
  await page.locator('[data-tb-tg="1"]').click();
  await expect(page.locator('.vconfirm')).toContainText('Dừng hoạt động');
  await page.locator('#cf-ok').click();
  await expect(page.locator('[data-tb-tg="1"]')).toHaveAttribute('aria-checked', 'false');
  await go(page, '#/tb/mau-thong-bao/detail/2');
  await expect(card(page, 'Sự kiện sử dụng mẫu')).toContainText('TASK_ASSIGNED');
  await expect(card(page, 'Thông tin chung')).toContainText('Đầu tư mua sắm');
  await expect(page.locator('.pg-title')).toHaveText('Chi tiết mẫu thông báo');
  // Rời trang khi đang sửa → hỏi xác nhận
  await page.locator('.pg-head [data-go="tb/mau-thong-bao/edit/2"]').click();
  for (const id of ['#tb-app', '#tb-event', '#tb-channel', '#tb-code']) await expect(page.locator(id)).toBeDisabled(); // BR-TB-01-10
  await page.locator('#tb-name').fill('Giao việc xử lý hồ sơ (sửa)');
  await page.locator('[data-tb-cancel]').click();
  await expect(page.locator('.vconfirm')).toContainText('Bạn có chắc chắn muốn rời khỏi trang?');
  expect(page.errors).toEqual([]);
});

test('Mẫu thông báo dùng chung: Quản trị hệ thống thấy mẫu mọi phân hệ, mã trùng được giữa hai phân hệ; sửa thì khoá Phân hệ (P-QT-02)', async ({ page }) => {
  await as(page, 'qt', '#/tb/mau-thong-bao');
  await page.locator('#mtb-kw').fill('TASK_OVERDUE_EMAIL');
  await page.locator('#mtb-kw').press('Enter');
  await expect(rows(page)).toHaveCount(2);
  await expect(page.locator('main .vtable tbody')).toContainText('Đầu tư mua sắm');
  await expect(page.locator('main .vtable tbody')).toContainText('Quản trị khoa học công nghệ');
  const khcn = rows(page).filter({ hasText: 'Quản trị khoa học công nghệ' });
  await khcn.locator('[data-tb-edit]').click();
  await expect(page.locator('#tb-app')).toBeDisabled();
  await expect(page.locator('main')).toContainText('Biến hỗ trợ: {{taskCode}}');
  // Người dùng ĐTMS (không phải Quản trị hệ thống) chỉ thấy mẫu ĐTMS, không có cột lọc Phân hệ khác
  await as(page, 'minh', '#/tb/mau-thong-bao');
  await page.locator('#mtb-kw').fill('TASK_OVERDUE_EMAIL');
  await page.locator('#mtb-kw').press('Enter');
  await expect(rows(page)).toHaveCount(1);
  expect(await mainText(page)).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Chuông thông báo (vht-notification-bell): hộp thư mọi phân hệ, giao việc theo mẫu In-app, đánh dấu đã đọc, mở thông báo phân hệ khác (P-QT-01)', async ({ page }) => {
  await as(page, 'admin', '#/viec-cua-toi');
  await createCase(page); // có việc chờ → thông báo giao việc
  const n = Number((await page.locator('.topbar .bell .count').allInnerTexts())[0] || 0);
  expect(n).toBeGreaterThan(0);
  await page.locator('.topbar .bell').click();
  const panel = page.locator('.tb-noti');
  await expect(panel.locator('h3')).toHaveText('Thông báo');
  await expect(panel).toContainText('Nhiệm vụ ĐT.2026.015');
  await expect(panel).toContainText('PM đã xác nhận bảng công tháng');
  await expect(panel).toContainText('Dự án DA-SX-2026-001 có hạng mục kế hoạch chậm tiến độ');
  // Thông báo giao việc mới nhất đứng đầu (sắp xếp theo thời gian như hộp thư thật)
  await expect(panel.locator('.tb-noti-i').first()).toHaveClass(/unread/);
  await expect(panel).not.toContainText('{{');
  expect(await panel.innerText()).not.toMatch(BA);
  await expect(panel.locator('.tb-noti-i.unread')).toHaveCount(n);
  if (n) {
    await expect(panel.locator('.tb-noti-i.unread').first()).toContainText('đang chờ bạn xử lý bước');
    await panel.locator('[data-tb-readall]').click();
    await expect(page.locator('.tb-noti .tb-noti-i.unread')).toHaveCount(0);
    await expect(page.locator('[data-tb-readall]')).toHaveCount(0);
  }
  // Thông báo của KHCN (phân hệ chưa dựng) → trang Đang phát triển của phân hệ
  await page.locator('.tb-noti-i', { hasText: 'Nhiệm vụ ĐT.2026.015' }).click();
  await expect(page.locator('.tb-noti')).toHaveCount(0);
  await expect(page).toHaveURL(/#\/ph\/he-khcn$/);
  await expect(page.locator('main')).toContainText('Tính năng đang được phát triển');
  // Mẫu In-app giao việc dừng hoạt động → không sinh thông báo giao việc
  await go(page, '#/tb/mau-thong-bao');
  await page.locator('[data-tb-tg="1"]').click();
  await page.locator('#cf-ok').click();
  await page.locator('.topbar .bell').click();
  await expect(page.locator('.tb-noti')).not.toContainText('đang chờ bạn xử lý bước');
  await page.keyboard.press('Escape');
  await expect(page.locator('.tb-noti')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

// Comment #299–#302 (01/12): bỏ Chỉnh sửa cấu hình, bỏ kênh App — còn ba kênh Email, In-app, SMS, chỉ bật / tắt.
test('Kênh thông báo: 3 kênh Email, In-app, SMS, không có cấu hình; bật SMS có xác nhận Kích hoạt; tắt In-app thì chuông không sinh thông báo giao việc', async ({ page }) => {
  await as(page, 'qt', '#/tb/kenh-thong-bao');
  await expect(page.locator('.ch-card .ch-t')).toHaveText(['Email', 'In-app', 'SMS']);
  await expect(page.locator('main')).not.toContainText('Chỉnh sửa cấu hình');
  await expect(page.locator('main')).not.toContainText('App ');
  await page.locator('[data-ch-tg="SMS"]').click();
  await expect(page.locator('.vconfirm')).toContainText('Bạn có chắc chắn muốn kích hoạt kênh thông báo: SMS không?');
  await page.locator('#cf-ok').click();
  expect(await lastToast(page)).toContain('Đã bật kênh thông báo thành công.');
  await page.locator('[data-ch-tg="IN_APP"]').click();
  await expect(page.locator('.vconfirm')).toContainText('In-app');
  await page.locator('#cf-ok').click();
  await expect(page.locator('[data-ch-tg="IN_APP"]')).toHaveAttribute('aria-checked', 'false');
  expect(page.errors).toEqual([]);
});

test('D-44: bỏ Trigger thông báo — menu Thông báo còn 2 mục, route cũ mở trang Đang phát triển, sự kiện của mẫu không còn link', async ({ page }) => {
  await as(page, 'qt', '#/tb/mau-thong-bao');
  await expect(page.locator('.sb-nav [data-go="trigger-thong-bao"]')).toHaveCount(0);
  await expect(page.locator('.sb-nav [data-go="tb/kenh-thong-bao"]')).toHaveCount(1);
  await go(page, '#/trigger-thong-bao');
  await expect(page.locator('main')).toContainText('Tính năng đang được phát triển');
  await go(page, '#/tb/mau-thong-bao');
  await rows(page).first().locator('a.link').first().click();
  await expect(card(page, 'Sự kiện sử dụng mẫu').locator('a')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('Phân hệ Quản lý thông báo (01/12, chuyển hẳn): thẻ ở Danh sách Phân hệ, khung riêng 2 mục; menu ĐTMS / Sản xuất không còn; route cũ chuyển sang', async ({ page }) => {
  await as(page, 'qt', '#/phan-he');
  await page.locator('[data-ss="notification"]').click();
  await expect(page).toHaveURL(/#\/tb\/mau-thong-bao$/);
  await expect(page.locator('.sb-head .t')).toHaveText('Quản lý thông báo');
  await expect(page.locator('.sb-nav .nav .l')).toHaveText(['Mẫu thông báo', 'Kênh thông báo']);
  await expect(page.locator('.sb-nav [data-go="tb/mau-thong-bao"]')).toHaveClass(/active/);
  await page.locator('.sb-nav [data-go="tb/kenh-thong-bao"]').click();
  await expect(page.locator('.ch-card')).toHaveCount(3); // #302: bỏ kênh App
  // Menu ĐTMS và Sản xuất không còn mục thông báo
  await go(page, '#/viec-cua-toi');
  await expect(page.locator('.sb-nav')).not.toContainText('Mẫu thông báo');
  await go(page, '#/sx/tong-quan');
  await expect(page.locator('.sb-nav')).not.toContainText('Mẫu thông báo');
  // Route cũ giữ phần sau (detail / edit / create)
  for (const [from, to] of [['#/mau-thong-bao/detail/2', /#\/tb\/mau-thong-bao\/detail\/2$/], ['#/kenh-thong-bao', /#\/tb\/kenh-thong-bao$/], ['#/sx/mau-thong-bao/create', /#\/tb\/mau-thong-bao\/create$/]]) {
    await go(page, from);
    await expect(page).toHaveURL(to);
  }
  await expect(page.locator('.pg-title')).toHaveText('Tạo mới mẫu thông báo');
  expect(page.errors).toEqual([]);
});

// [T61] Tổng quan làm gọn còn 4 tab theo đối tượng (D-116) — bản 7 tab (kpi … cb) không còn; kiểm tra chi tiết ở t61-tong-quan.spec.mjs.
test('Tổng quan: 4 tab không lỗi; ô chỉ số khớp dữ liệu; hợp đồng chậm tiến độ; làm mới dữ liệu', async ({ page }) => {
  await as(page, 'minh', '#/tong-quan');
  for (const t of ['dxms', 'kdt', 'goi', 'hd']) {
    await page.locator(`[data-tq4="${t}"]`).click();
    expect(await mainText(page)).not.toMatch(BA);
  }
  await expect(page.locator('.rp-tile', { hasText: 'Tổng số hợp đồng' }).locator('.n')).toHaveText('42'); // 04/12 #483: + 14 HĐ PO (đơn hàng ĐH-… cũ); 03/12 sau T108 L6: + 5 HĐ khung nhập từ hệ thống cũ (TTK-…); 17/11: + 14 hợp đồng mẫu; 03/12: + HĐ khung HĐ-2026-0060, HĐ PO HĐ-2026-0061
  await expect(page.locator('.rp-tile', { hasText: 'Hợp đồng chậm tiến độ' }).locator('.n')).toHaveText('3'); // T67: + HĐ-2026-0035; 17/11: + HĐ-2026-0018
  await page.locator('[data-rp-refresh="tq"]').click();
  expect(await lastToast(page)).toContain('Đã cập nhật số liệu Dashboard');
  expect(page.errors).toEqual([]);
});

test('Báo cáo: 6 nhóm, mọi báo cáo dựng không lỗi; drill-down lọc bảng chi tiết; sắp xếp; xuất báo cáo', async ({ page }) => {
  await as(page, 'minh', '#/bao-cao/tong-hop');
  const groups = { 'tong-hop': 2, dxms: 1, kdt: 1, lcnt: 6, 'hop-dong': 2, 'tien-do': 3 };
  for (const [g, n] of Object.entries(groups)) {
    await go(page, '#/bao-cao/' + g);
    const tabs = page.locator('[data-rptab]');
    await expect(tabs).toHaveCount(n > 1 ? n : 0);
    for (let i = 0; i < n; i += 1) {
      if (n > 1) await tabs.nth(i).click();
      await expect(page.locator('.rp-det')).toBeVisible();
      expect(await mainText(page)).not.toMatch(BA);
    }
  }
  // Drill-down: bấm thanh "Soạn Hợp đồng" của Báo cáo tình hình hợp đồng (03/12 #185: nhãn trạng thái hợp đồng theo hệ thống cũ)
  await go(page, '#/bao-cao/hop-dong');
  await page.locator('[data-rptab="hop-dong:tinh-hinh"]').click();
  await page.locator('.bc-hr', { hasText: 'Dự thảo' }).first().click(); // 04/12 #501: 5 trạng thái
  await expect(page.locator('.rp-det h3')).toContainText('Chi tiết — Theo trạng thái: Dự thảo');
  await expect(page.locator('.rp-det tbody tr')).toHaveCount(1);
  await page.locator('[data-drill-clear]').click();
  await expect(page.locator('.rp-det tbody tr')).toHaveCount(10); // 17/11: 21 hợp đồng — trang đầu 10 dòng
  // Sắp xếp theo giá trị
  await page.locator('.rp-det th', { hasText: 'Giá trị (đồng)' }).click(); // T70: tiền theo đồng (SRS 30 BR-BCC-C-06)
  await expect(page.locator('.rp-det tbody tr').first()).toContainText('ĐH-2026-0008-03'); // 04/12 #483: HĐ PO từ đơn hàng cũ nhỏ nhất 0,28 tỷ
  await page.locator('[data-rp-export]').click();
  expect(await lastToast(page)).toContain('Xuất báo cáo thành công (42 dòng)'); // 04/12 #483: + 14 HĐ PO
  // KPI xử lý theo bước (nhóm C comment Figma)
  await go(page, '#/bao-cao/tien-do');
  await page.locator('[data-rptab="tien-do:kpi-buoc"]').click();
  await expect(page.locator('.rp-tile', { hasText: 'Số lần ký ngoài hệ thống' })).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('Giả lập P-80: ngưỡng cảnh báo là tham số hệ thống (thỏa thuận khung 90 ngày)', async ({ page }) => {
  await as(page, 'admin', '#/thoa-thuan-khung');
  await expect(rows(page).filter({ hasText: 'TTK-2025-0007' })).toContainText('Sắp hết hạn (85 ngày)');
  expect(page.errors).toEqual([]);
});

// Kho comment 01/12 hienvd #297, #298: bỏ nút Thêm đơn hàng (đơn hàng sinh từ nhà cung cấp của gói thầu); Chi tiết đơn hàng có bảng Hàng hoá.
test('P-81 + #483: đơn hàng ĐH-… của hệ thống cũ là HĐ PO của HĐ khung — trạng thái theo bảng chuyển đổi, hàng hoá của đơn ở tab Hàng hóa', async ({ page }) => {
  await as(page, 'minh', '#/thoa-thuan-khung/TTK-2026-0003');
  await expect(page.locator('[data-fw-new]')).toHaveCount(0);
  await page.locator('.dx-tabs [data-ttab="po"]').click();
  await expect(card(page, 'Đơn hàng nhập từ hệ thống cũ')).toHaveCount(0);
  const po = card(page, 'Danh sách HĐ PO');
  await expect(po.locator('tbody tr').filter({ hasText: 'ĐH-2026-0003-01' })).toContainText('Đang thực hiện'); // Đã giao đủ — // 04/12 #501: 5 trạng thái
  await expect(po.locator('tbody tr').filter({ hasText: 'ĐH-2026-0003-03' })).toContainText('Đang thực hiện'); // Đang giao
  await expect(po.locator('tbody tr').filter({ hasText: 'ĐH-2026-0003-04' })).toContainText('Đang thực hiện'); // Chờ nhà thầu xác nhận
  expect(await page.evaluate(() => ['ĐH-2026-0003-01', 'ĐH-2026-0003-04', 'ĐH-2026-0005-01'].map((c) => { const h = HopDong.find(c); return [h.kindK, h.fw, h.st, !!h.ms23Wait, h.value]; })))
    .toEqual([['PO', 'TTK-2026-0003', 'TH', false, 6.2], ['PO', 'TTK-2026-0003', 'TH', true, 5.0], ['PO', 'TTK-2026-0005', 'DONG', false, 0.35]]);
  await po.locator('a.link', { hasText: 'ĐH-2026-0003-01' }).click();
  await page.locator('.dx-tabs [data-ttab="hm"]').click();
  await expect(page.locator('main tbody tr')).toHaveCount(4);
  await expect(page.locator('main')).toContainText('TPS54360BDDAR');
  expect(page.errors).toEqual([]);

});
