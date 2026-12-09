// @ts-check
// Tour Quản lý tài sản (02/12/2026) — tab "Quản lý tài sản" của nút Hướng dẫn (js/tour.js, TOURS_QLTS).
// Mỗi tour chạy hết bằng Tiếp; bước nào cũng thấy phần tử cần chỉ; ở phân hệ QLTS mở sẵn tab QLTS; dữ liệu QLTS đã sửa thì hỏi trước khi nạp lại.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const pop = (page) => page.locator('.tour-pop');
const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-QLTS|P-\d{2,3}\b|DX-\d/;

for (const n of [1, 2, 3, 4, 5]) {
  const id = `qlts-${n}`;
  test(`Tour ${id}: chạy hết các bước, bước nào cũng thấy phần tử cần chỉ`, async ({ page }) => {
    await fresh(page, '#/qlts/viec-cua-toi');
    await page.locator('#tour-btn').click();
    // Đang ở phân hệ QLTS: danh sách tour mở sẵn tab Quản lý tài sản
    await expect(page.locator('.overlay.tour-menu [data-tour-tab="qlts"]')).toHaveClass(/on/);
    await page.locator(`[data-tour-start="${id}"]`).click();
    const total = await page.evaluate(() => Tour.state().total);
    expect(total).toBeGreaterThanOrEqual(3);
    for (let i = 1; i <= total; i++) {
      await expect.poll(() => page.evaluate(() => (Tour.state() || {}).step)).toBe(i);
      await expect(pop(page)).toBeVisible();
      await expect(pop(page).locator('.tp-c')).toHaveText(`${i} / ${total}`);
      await expect(pop(page).locator('.tp-miss'), `tour ${id} bước ${i}`).toHaveCount(0);
      await expect(page.locator('.tour-ring')).toBeVisible();
      expect(await pop(page).innerText(), `tour ${id} bước ${i}`).not.toMatch(BA);
      await pop(page).locator('[data-tour="next"]').click();
    }
    await expect(page.locator('.overlay.tour-done')).toContainText(`Xong tour ${n}`);
    expect(page.errors).toEqual([]);
  });
}

test('Tour QLTS: dữ liệu phân hệ đã sửa thì hỏi trước; Bắt đầu nạp lại dữ liệu mẫu', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra/MT-000014');
  await page.evaluate(() => { const d = Qlts.db(); d.mt.find((x) => x.code === 'MT-000014').closed = { by: 'thukho', at: '2026-12-02 10:00', reason: 'Lý do khác', manual: true }; localStorage.setItem('qlts-proto-v7', JSON.stringify(d)); }); // v7: dữ liệu mẫu 09/12 (D-178)
  await page.locator('#tour-btn').click();
  await page.locator('[data-tour-start="qlts-1"]').click();
  await expect(page.locator('.overlay.tour-confirm')).toContainText('dữ liệu mẫu của phân hệ Quản lý tài sản');
  await page.locator('#tour-go').click();
  await expect.poll(() => page.evaluate(() => !Qlts.db().mt.find((x) => x.code === 'MT-000014').closed)).toBe(true);
  expect(page.errors).toEqual([]);
});
