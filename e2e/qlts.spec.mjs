// @ts-check
// Phân hệ Quản lý tài sản (T102, BBLV QLTS 01/12/2026): mượn trả, lấy hàng trước, nợ hàng NXK, báo cáo công nợ.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const BA = /SCR-|UC-|DTMS_CN|task 0|Prototype|minh hoạ|GIẢ LẬP/;
const ROUTES = ['qlts/muon-tra', 'qlts/lay-truoc', 'qlts/no-hang', 'qlts/bao-cao/muon-tra', 'qlts/bao-cao/lay-truoc', 'qlts/bao-cao/no-hang'];
const ROW_LINK = 'main .vtable tbody tr a.link[data-go^="qlts/"]';

const go = (page, h) => page.evaluate((x) => { location.hash = '#/' + x; }, h);
const as = (page, id) => page.evaluate((p) => Flow.setPersona(p), id);
const pick = async (page, id, text) => {
  await page.locator(`[data-vsel="${id}"]`).click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: text }).first().click();
};
const line = (page, n, f) => page.locator(`[data-ql="${n}:${f}"]`);
const save = (page) => page.locator('form[data-qlts-form] button[type="submit"]').click();
const info = (page) => page.locator('main .ginfo').first();

test('Vào phân hệ từ Danh sách Phân hệ; sidebar riêng; mọi danh sách, báo cáo và chi tiết hiện không lỗi, không chữ BA', async ({ page }) => {
  await fresh(page, '#/phan-he');
  await page.locator('[data-ss="project-goods"]').click();
  await expect(page).toHaveURL(/#\/qlts/);
  await expect(page.locator('.sb-head .t')).toHaveText('Quản lý tài sản');
  await as(page, 'thukho');
  for (const r of ROUTES) {
    await go(page, r);
    await expect(page.locator('main')).not.toBeEmpty();
    expect(await page.locator('main').innerText(), r).not.toMatch(BA);
  }
  for (const r of ROUTES.slice(0, 3)) {
    await go(page, r);
    const n = await page.locator(ROW_LINK).count();
    expect(n, r).toBeGreaterThan(0);
    for (let i = 0; i < n; i += 1) {
      await go(page, r);
      await page.locator(ROW_LINK).nth(i).click();
      await expect(page.locator('main .ginfo').first(), `${r} #${i}`).toBeVisible();
      expect(await page.locator('main').innerText()).not.toMatch(BA);
    }
  }
  expect(page.errors).toEqual([]);
});

test('Mượn trả: thiếu trường báo lỗi; lập phiếu → Thủ kho giao đủ → trả thực + xuất kho → tự động đóng', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra');
  await page.locator('main [data-go="qlts/muon-tra/create"]').click();
  await save(page);
  await expect(page.locator('main')).toContainText('Bạn cần chọn Mục đích mượn.');
  await expect(page.locator('main')).toContainText('Có dòng hàng hoá thiếu thông tin bắt buộc');
  await pick(page, 'qf-unit', 'Trung tâm Vô tuyến');
  await pick(page, 'qf-purpose', 'Mượn');
  await pick(page, 'qf-kho', 'Kho thiết bị đo kiểm');
  await page.locator('[data-qf="due"]').fill('31/12/2026');
  await line(page, 0, 'name').fill('Máy phân tích phổ cầm tay');
  await line(page, 0, 'uom').fill('Cái');
  await line(page, 0, 'qty').fill('2');
  await line(page, 0, 'origin').fill('Kho thiết bị đo kiểm');
  await page.locator('[data-qlts-add]').click();
  await line(page, 1, 'name').fill('Cáp RF 2m');
  await line(page, 1, 'uom').fill('Sợi');
  await line(page, 1, 'qty').fill('4');
  await line(page, 1, 'origin').fill('Kho thiết bị đo kiểm');
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/muon-tra\/MT-000007$/);
  await expect(info(page)).toContainText('Mở');
  await expect(page.locator('[data-qlts-giao]')).toHaveCount(0);
  await as(page, 'thukho');
  await page.locator('[data-qlts-giao]').click();
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('Đang giao');
  await expect(info(page)).toContainText('2/2 dòng giao đủ');
  // Dòng 1 trả thực (thử vượt số còn nợ), dòng 2 xuất kho có mã phiếu
  await page.locator('[data-qlts-tra]').click();
  await page.locator('.vmodal [data-qlts-on="2"]').uncheck();
  await page.locator('.vmodal [data-qlts-q="1"]').fill('3');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-qe="1"]')).toContainText('Không vượt 2');
  await page.locator('.vmodal [data-qlts-q="1"]').fill('2');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('1/2 dòng trả đủ');
  await page.locator('[data-qlts-tra]').click();
  await pick(page, 'qlts-dlg-kind', 'Xuất kho');
  await page.locator('.vmodal [data-qlts-pxk-v]').fill('PXK-2026-1301');
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('Tự động đóng');
  await expect(page.locator('[data-qlts-close]')).toHaveCount(0);
  await page.getByText('Lịch sử giao trả', { exact: true }).click();
  await expect(page.locator('main')).toContainText('PXK-2026-1301');
  expect(page.errors).toEqual([]);
});

test('Mượn trả: phiếu quá hạn có cảnh báo; đóng thủ công phải chọn lý do', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra/MT-000002');
  await as(page, 'thukho');
  await expect(page.locator('main .hd-alert.error')).toContainText('quá hạn trả');
  await page.locator('[data-qlts-close]').click();
  const ok = page.locator('.vmodal .vmodal-acts .vbtn').last();
  await ok.click();
  await expect(page.locator('.vmodal [data-qlts-cr-err]')).toBeVisible();
  await page.locator('.vmodal [data-vsel="qlts-close-r"]').click();
  await page.locator('.vsel-panel .vsel-opt').first().click();
  await ok.click();
  await expect(info(page)).toContainText('Đóng thủ công');
  await expect(page.locator('main .hd-alert.error')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('Lấy hàng trước: chọn hợp đồng ĐTMS gợi ý lý do; card hồ sơ ĐTMS; cập nhật tiến độ đến xuất kho → tự động đóng', async ({ page }) => {
  await fresh(page, '#/qlts/lay-truoc/create');
  await pick(page, 'qf-unit', 'Trung tâm Vô tuyến');
  await page.locator('[data-vsel="qf-hd"]').click();
  await page.locator('.vsel-panel .vsel-opt').first().click();
  await expect(page.locator('[data-vsel="qf-reason"]')).toContainText('Đã ký hợp đồng nhưng chưa nhập kho');
  await page.locator('[data-qf="purpose"]').fill('Lắp đặt thử nghiệm trạm gNodeB tại phòng lab');
  await line(page, 0, 'name').fill('Bộ nguồn DC 48V');
  await line(page, 0, 'uom').fill('Bộ');
  await line(page, 0, 'qty').fill('3');
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/lay-truoc\/LT-\d{6}$/);
  await expect(page.locator('main')).toContainText('Hồ sơ mua sắm trên ĐTMS');
  await as(page, 'thukho');
  await page.locator('[data-qlts-prog]').first().click();
  await page.locator('.vmodal [data-qlts-ynv="in:Y"]').click();
  await page.locator('.vmodal [data-qlts-ynv="kcs:Y"]').click();
  await page.locator('.vmodal [data-qlts-ynv="out:Y"]').click();
  await page.locator('.vmodal [data-qlts-pg-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(info(page)).toContainText('Đóng');
  expect(page.errors).toEqual([]);
});

test('Nợ hàng NXK: trùng mã phiếu bị chặn; giao bổ sung từng phần đến Đã hoàn tất', async ({ page }) => {
  await fresh(page, '#/qlts/no-hang');
  await as(page, 'thukho');
  await page.locator('main [data-go="qlts/no-hang/create"]').click();
  await pick(page, 'qf-kho', 'Kho tổng VHT');
  await page.locator('[data-qf="slip"]').fill('PXK-2026-1187');
  await page.locator('[data-qf="party"]').fill('Trung tâm Mạng lõi');
  await line(page, 0, 'name').fill('Module SFP 10G');
  await line(page, 0, 'uom').fill('Cái');
  await line(page, 0, 'req').fill('10');
  await line(page, 0, 'given0').fill('6');
  await save(page);
  await expect(page.locator('main')).toContainText('đã có giao dịch nợ hàng NH-000003');
  await page.locator('[data-qf="slip"]').fill('PXK-2026-1302');
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/no-hang\/NH-000004$/);
  await expect(info(page)).toContainText('Chưa xử lý');
  await page.locator('[data-qlts-nhgt]').click();
  await page.locator('.vmodal [data-qlts-q="1"]').fill('1');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('Đang xử lý');
  await page.locator('[data-qlts-nhgt]').click();
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('Đã hoàn tất');
  await expect(page.locator('[data-qlts-nhgt]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('Báo cáo công nợ: mặc định chỉ dòng còn nợ; bỏ tích hiện thêm dòng đã tất toán', async ({ page }) => {
  for (const [r, key] of [['qlts/bao-cao/muon-tra', 'mt'], ['qlts/bao-cao/lay-truoc', 'lt'], ['qlts/bao-cao/no-hang', 'nh']]) {
    await fresh(page, '#/' + r);
    await as(page, 'thukho');
    const rows = page.locator('main .vtable tbody tr:not(:has(.vtable-empty))');
    const a = await rows.count();
    await page.locator(`[data-qlts-only="${key}"]`).uncheck();
    await expect.poll(() => rows.count(), { message: r }).toBeGreaterThan(a);
  }
  expect(page.errors).toEqual([]);
});
