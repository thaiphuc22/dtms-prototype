// Quản trị quy trình dùng chung (khung qt, 08/12/2026): chuyển hẳn cụm Quản lý quy trình khỏi ĐTMS, thêm Danh mục nghiệp vụ,
// Thử chọn quy trình, Phân hệ đăng ký. Thiết kế: docs/quy-trinh-chung/thiet-ke-service-quy-trinh.md (cds-vht).
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

// Người quản trị quy trình (persona qt) — mở route trong cùng phiên.
const open = async (page, hash) => {
  if (!page.qtReady) { await fresh(page, '#/viec-cua-toi'); await page.evaluate(() => Flow.setPersona('qt')); page.qtReady = true; }
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.locator('main')).not.toBeEmpty();
};

const pick = async (page, id, text) => {
  await page.locator(`[data-vsel="${id}"]`).click();
  await page.locator('.vsel-opt:visible').filter({ hasText: text }).first().click();
};

test('thẻ Quản trị quy trình ở Danh sách phân hệ, route cũ chuyển sang khung qt, ĐTMS không còn nhóm menu', async ({ page }) => {
  await open(page, '#/phan-he');
  await page.locator('[data-ss="workflow-admin"]').click();
  await expect(page).toHaveURL(/#\/qt\/quy-trinh$/);
  await expect(page.locator('.sb-head .t')).toHaveText('Quản trị quy trình');
  await expect(page.locator('.sb-nav [data-go="qt/nghiep-vu"]')).toBeVisible();
  for (const [from, to] of [['#/quy-trinh', /#\/qt\/quy-trinh$/], ['#/ma-tran', /#\/qt\/ma-tran/], ['#/giam-sat-tien-trinh', /#\/qt\/giam-sat-tien-trinh$/]]) {
    await open(page, from);
    await expect(page).toHaveURL(to);
  }
  await open(page, '#/viec-cua-toi');
  await expect(page.locator('.sb-nav [data-toggle="Quản lý quy trình"]')).toHaveCount(0);
  await expect(page.locator('.sb-nav [data-go="viec-cua-toi"]')).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('Quy trình và Giám sát có cột / lọc Phân hệ, gồm quy trình KHCN', async ({ page }) => {
  await open(page, '#/qt/quy-trinh');
  await expect(page.locator('th', { hasText: 'Phân hệ' })).toBeVisible();
  await expect(page.locator('tbody').getByText('DTMS_MS01').first()).toBeVisible();
  await pick(page, 'wf-app', 'Quản trị khoa học công nghệ');
  await expect(page.locator('tbody').getByText('khcn-rd02-01').first()).toBeVisible();
  await expect(page.locator('tbody').getByText('DTMS_MS01')).toHaveCount(0);
  await open(page, '#/qt/giam-sat-tien-trinh');
  await pick(page, 'gs-app', 'Quản trị khoa học công nghệ');
  await expect(page.locator('tbody').getByText('HS-KHCN-2026-0041')).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('resolve: quy tắc thí điểm theo khối, ngày hiệu lực, ghim phiên bản, lỗi', async ({ page }) => {
  await open(page, '#/qt/nghiep-vu');
  const r = await page.evaluate(() => {
    const q = window.QtChung;
    const s = (x) => (x.ok ? `${x.w.code} v${x.v.version}` : x.err);
    return {
      k1: s(q.resolve('KHCN', 'RD02.01', { khoi: 'KHOI_1' }, '08/12/2026')),
      k1Early: s(q.resolve('KHCN', 'RD02.01', { khoi: 'KHOI_1' }, '30/11/2026')),
      k2: s(q.resolve('KHCN', 'RD02.01', { khoi: 'KHOI_2' }, '08/12/2026')),
      missing: s(q.resolve('KHCN', 'RD02.01', {}, '08/12/2026')),
      bad: s(q.resolve('KHCN', 'RD02.01', { khoi: 'KHOI_9' }, '08/12/2026')),
      pinned: s(q.resolve('KHCN', 'RD02.02', {}, '08/12/2026')),
      off: s(q.resolve('DTMS', 'KDT_DC_CT', {}, '08/12/2026')),
      other: s(q.resolve('DTMS', 'RD02.01', {}, '08/12/2026')),
      ms01: s(q.resolve('DTMS', 'MS01', {}, '08/12/2026')),
      condErr: q.checkCond('khoi = "KHOI_9"', [{ name: 'khoi', type: 'enum', values: [['KHOI_1', 'Khối 1']] }]),
      condVar: q.checkCond('loai = "A"', []),
      condSyntax: q.checkCond('khoi = ', [{ name: 'khoi', type: 'enum', values: [] }]),
    };
  });
  expect(r.k1).toBe('RD02.01-TD v1');
  expect(r.k1Early).toBe('RD02.01 v1');
  expect(r.k2).toBe('RD02.01 v1');
  expect(r.missing).toBe('CONTEXT_INVALID');
  expect(r.bad).toBe('CONTEXT_INVALID');
  expect(r.pinned).toBe('RD02.02 v1');
  expect(r.off).toBe('BUSINESS_NOT_AVAILABLE');
  expect(r.other).toBe('BUSINESS_NOT_AVAILABLE');
  expect(r.ms01).toMatch(/^MS01 v\d+$/);
  expect(r.condErr).toContain('không có trong danh mục');
  expect(r.condVar).toContain('chưa khai');
  expect(r.condSyntax).not.toBe('');
});

test('Danh mục nghiệp vụ: lọc, xem chi tiết, thêm mới có kiểm lỗi', async ({ page }) => {
  await open(page, '#/qt/nghiep-vu');
  await expect(page.locator('tbody tr').first()).toBeVisible();
  await page.locator('tbody').getByText('RD02.01', { exact: true }).first().click();
  await expect(page).toHaveURL(/#\/qt\/nghiep-vu\/\d+$/);
  await expect(page.getByText('khoi = "KHOI_1"').first()).toBeVisible();
  await expect(page.locator('h3', { hasText: 'Lịch sử thay đổi' })).toBeVisible();

  await open(page, '#/qt/nghiep-vu/create');
  await page.locator('#qt-save').click();
  await expect(page.getByText('Bạn cần nhập Mã nghiệp vụ')).toBeVisible();
  await page.locator('[data-qtf="code"]').fill('MS01');
  await page.locator('[data-qtf="name"]').fill('Thử trùng mã');
  await page.locator('#qt-save').click();
  await expect(page.getByText('Mã nghiệp vụ đã tồn tại trong phân hệ')).toBeVisible();

  await page.locator('[data-qtf="code"]').fill('MS_THU');
  await page.locator('[data-qtf="name"]').fill('Mua sắm thử nghiệm quy tắc');
  await page.locator('[data-qtf="rules.0.cond"]').fill('loai = "A"');
  await page.locator('#qt-save').click();
  await expect(page.getByText('Biến loai chưa khai trong Biến ngữ cảnh')).toBeVisible();
  await page.locator('[data-qtf="rules.0.cond"]').fill('');
  await pick(page, 'qt-r-0-proc', 'MS01');
  await page.locator('#qt-save').click();
  await expect(page).toHaveURL(/#\/qt\/nghiep-vu\/\d+$/);
  await expect(page.getByText('MS_THU').first()).toBeVisible();
  expect(await page.evaluate(() => { const x = window.QtChung.resolve('DTMS', 'MS_THU', {}, '08/12/2026'); return x.ok && x.w.code; })).toBe('MS01');
  expect(page.errors).toEqual([]);
});

test('Thử chọn quy trình ghi nhật ký; Phân hệ đăng ký liệt kê tenant', async ({ page }) => {
  await open(page, '#/qt/thu-chon');
  await pick(page, 'qt-try-khoi', 'KHOI_1');
  const before = await page.evaluate(() => window.QtChung.logs().length);
  await page.locator('[data-qt="try"]').click();
  await expect(page.locator('[data-qt-result="OK"]')).toBeVisible();
  await expect(page.locator('pre', { hasText: 'dtms' })).toHaveCount(0);
  await expect(page.locator('pre').getByText(/khcn-rd02-01-thi-diem/)).toBeVisible();
  expect(await page.evaluate(() => window.QtChung.logs().length)).toBe(before + 1);

  await open(page, '#/qt/phan-he');
  await expect(page.locator('tbody').getByText('svc-dtms')).toBeVisible();
  await expect(page.locator('tbody').getByText('khcn', { exact: true })).toBeVisible();
  expect(page.errors).toEqual([]);
});
