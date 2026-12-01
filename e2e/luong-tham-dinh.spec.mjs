// Tab Thẩm định ở Chi tiết ĐXMS (01/12, người dùng chốt): lịch sử thẩm định CQCM theo lần, MS01 + MS02 điều chỉnh.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const go = (page, code) => page.evaluate((c) => { location.hash = '#/luong/' + encodeURIComponent(c) + '/tham-dinh'; }, code);
const jump = (page, task, proc) => page.evaluate(([t, p]) => { Flow.jumpTo(t, 'lan', {}, p, undefined, null, false); return Flow.state.dxms; }, [task, proc]);
const panel = (page, n) => page.locator(`[data-tdh-panel="${n}"]`);

test('tab Thẩm định có ở Chi tiết ĐXMS, hồ sơ mẫu dựng lần theo bước đang chờ', async ({ page }) => {
  await fresh(page, '#/luong');
  await go(page, 'ĐXMS-2026-0138'); // hồ sơ mẫu đang ở bước 20
  await expect(page.locator('[data-ltab="tham-dinh"]')).toHaveClass(/on/);
  await expect(panel(page, 1)).toContainText('Lần 01 · Thẩm định hồ sơ');
  await expect(panel(page, 1)).toContainText('Lần hiện tại');
  await expect(panel(page, 1).locator('tbody tr')).toHaveCount(3);
  await expect(panel(page, 1).locator('[data-tdh-cq="TC"]')).toContainText('Chờ chỉ huy duyệt');
  await go(page, 'ĐXMS-2026-0121'); // chưa tới bước thẩm định
  await expect(page.locator('[data-dx-tab="tham-dinh"]')).toContainText('Chưa có lần thẩm định.');
  expect(page.errors).toEqual([]);
});

test('luồng đang chạy MS01: lần thẩm định + lần kiểm tra lại, lần cũ thu gọn, mở nội dung chưa đạt', async ({ page }) => {
  await fresh(page, '#/luong');
  const code = await jump(page, '35', 'MS01.01');
  await go(page, code);
  await expect(page.locator('[data-tdh-panel]')).toHaveCount(3);
  await expect(panel(page, 3)).toContainText('Kiểm tra lại hồ sơ hoàn chỉnh');
  await expect(panel(page, 3).locator('[data-tdh-cq="PC"]')).toContainText('Đang kiểm tra lại');
  await expect(panel(page, 1).locator('tbody')).toHaveCount(0); // lần cũ thu gọn
  await page.locator('[data-tdh-lan="1"]').click();
  const pc = panel(page, 1).locator('[data-tdh-cq="PC"]');
  await expect(pc).toContainText('Đã ký');
  await expect(pc.locator('[data-tdh-kl]')).toContainText('Yêu cầu sửa');
  await expect(pc.locator('[data-tdh-file] button.vbtn.icon')).toHaveCount(2); // Xem, Tải xuống — nút icon (01/12)
  await expect(page.locator('[data-tdh-panel="1"] thead th').nth(1)).toHaveText('Tài liệu thẩm định'); // sau STT, đổi tên từ Phiếu BM-04 (01/12)
  await pc.locator('[data-tdh-row]').click();
  await expect(panel(page, 1).locator('.td-det')).toContainText('Biện pháp thực hiện');
  expect(page.errors).toEqual([]);
});

test('CQCM không được gửi lại ở lần sau vẫn có dòng, giữ kết quả lần trước', async ({ page }) => {
  await fresh(page, '#/luong');
  const code = await jump(page, '35', 'MS01.01');
  await page.evaluate(() => { // lần 02 chỉ gửi Ban Tài chính, Phòng Chất lượng
    const H = Flow.state.history, idx = H.map((h, i) => (String(h.task) === '17' && h.who && /^Đồng ý/.test(h.action || '') ? i : -1)).filter((i) => i >= 0);
    const to = H.findIndex((h, i) => i > idx[1] && String(h.task) === '27' && h.who);
    Flow.state.history = H.filter((h, i) => !(i > idx[1] && i < to && h.cqcm === 'PC'));
  });
  await go(page, code);
  await page.locator('[data-tdh-lan="2"]').click();
  const pc = panel(page, 2).locator('[data-tdh-cq="PC"]');
  await expect(pc).toContainText('Không gửi lại');
  await expect(pc).toContainText('Giữ kết quả Lần 01');
  await expect(pc.locator('[data-tdh-kl]')).toContainText('Yêu cầu sửa');
  expect(page.errors).toEqual([]);
});

test('ai thấy gì: CQCM khác không mở phiếu; ĐVĐX chưa thấy kết luận khi BM-04 chưa ký', async ({ page }) => {
  await fresh(page, '#/luong');
  const code = await jump(page, '35', 'MS01.01');
  await page.evaluate(() => { Flow.state.persona = 'hoa'; }); // chuyên viên Ban Pháp chế
  await go(page, code);
  await page.locator('[data-tdh-lan="1"]').click();
  await expect(panel(page, 1).locator('[data-tdh-cq="PC"] [data-tdh-file] [aria-label="Xem"]')).toHaveCount(1);
  await expect(panel(page, 1).locator('[data-tdh-cq="TC"] [data-tdh-file] button')).toHaveCount(0);
  await expect(panel(page, 1).locator('[data-tdh-cq="TC"] [data-tdh-row]')).toHaveCount(0);
  await expect(panel(page, 1).locator('[data-tdh-cq="TC"] [data-tdh-kl]')).toContainText('Yêu cầu sửa');
  // ĐVĐX: phiếu chưa ký (bước 20) không có kết luận
  const c2 = await jump(page, '20', 'MS01.01');
  await go(page, c2);
  await page.evaluate(() => { Flow.state.persona = 'minh'; App.render(); });
  await expect(panel(page, 1).locator('[data-tdh-cq="PC"]')).toContainText('Chờ chỉ huy duyệt');
  await expect(panel(page, 1).locator('[data-tdh-cq="PC"] [data-tdh-kl]')).toHaveText('-');
  expect(page.errors).toEqual([]);
});

test('ĐXMS điều chỉnh (MS02) dùng cùng tab', async ({ page }) => {
  await fresh(page, '#/luong');
  const code = await jump(page, '36', 'MS02');
  await go(page, code);
  await expect(page.locator('[data-tdh-panel]')).toHaveCount(3);
  await expect(panel(page, 3).locator('[data-tdh-cq="PC"]')).toContainText('Chờ xác nhận ký');
  expect(page.errors).toEqual([]);
});
