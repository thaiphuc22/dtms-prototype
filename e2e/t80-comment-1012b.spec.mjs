// Kho comment prototype 10/12 ChauNNM1 — phần BA Thầu đã chốt 10/12: bảng Gói thầu & Hạng mục ở Thêm mới KHLCNT, Tách / Gộp, bỏ MS18 bước 3 trên
// Việc của tôi (#626); gói chỉ sinh khi KHLCNT Hoàn thành, trạng thái Chưa khởi tạo, nút Khởi tạo TC LCNT (#630); Đơn vị lập KHLCNT chọn từ cây đơn vị,
// không mặc định (#614); bảng Tổ thẩm định = bảng cam kết, bỏ tab Cam kết TTĐ (#625); Người cho ý kiến, Chức vụ nhập text (#627);
// Phiếu trình GQCV trình ký + tệp đã ký bắt buộc (#629, kiểm ở t67-ms18); Nguồn vốn có Vốn ngân sách nhà nước (#609).
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const BA = /SCR-|UC-|P-THAU|DX-THAU|GIẢ LẬP|PROTO-|undefined|NaN|#6\d\d/;
const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const card = (page, title) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: title }) });
const tab = (page, key) => page.locator(`.dx-tabs [data-ttab="${key}"]`).click();

/* Mở Thêm mới KHLCNT với một ĐXMS đã duyệt còn trống (giải phóng nguồn của một KHLCNT mẫu như #121). */
async function openCreate(page) {
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'thau');
  await page.evaluate(() => Thau.KH0.filter((k) => k.code === 'KHLCNT-2026-0018').forEach((k) => { k.src = ['DXMS', 'ĐXMS-2026-0990']; }));
  await goto(page, '#/khlcnt/create');
  await page.locator('#kh-title').fill('KHLCNT thử phân bổ gói thầu');
  const free = await page.evaluate(() => Flow.dxmsAll().map((x) => x.code).filter((c) => Thau.srcInfo('DXMS', c) && Thau.srcInfo('DXMS', c).approved
    && !Thau.khAll().some((k) => (k.srcs || [k.src]).some((s) => s[1] === c)) && !Flow.dxmsAll().some((y) => y.adjFrom === c && (Thau.srcInfo('DXMS', y.code) || {}).approved)));
  expect(free.length).toBeGreaterThan(0);
  await page.locator('[data-vsel="kh-src"]').click();
  await page.locator('.vsel-panel .vsel-opt:not(.dis)').filter({ hasText: free[0] }).first().click();
  await page.keyboard.press('Escape');
  return free[0];
}

test('#614: Đơn vị lập KHLCNT chọn từ cây đơn vị, không mặc định, bắt buộc', async ({ page }) => {
  await openCreate(page);
  const unit = page.locator('[data-vsel="kh-unit"]');
  await expect(unit).toContainText('Chọn đơn vị');
  await page.locator('#kh-save').click();
  await expect(page.locator('.vfield.invalid .msg')).toContainText('Bạn cần chọn Đơn vị lập KHLCNT.');
  await unit.click();
  const n = await page.locator('.vsel-panel .vsel-opt').count();
  expect(n).toBeGreaterThan(3);
  await page.locator('.vsel-panel .vsel-opt:not(.dis)').nth(1).click();
  await expect(page.locator('.vfield.invalid .msg', { hasText: 'Đơn vị lập KHLCNT' })).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('#626, #630: Thêm mới KHLCNT — Gói thầu & Hạng mục (Tách / Gộp) → Lưu sinh gói; gói chỉ ở Danh sách gói thầu khi KHLCNT Hoàn thành, trạng thái Chưa khởi tạo', async ({ page }) => {
  await openCreate(page);
  await page.locator('[data-vsel="kh-unit"]').click();
  await page.locator('.vsel-panel .vsel-opt:not(.dis)').first().click();
  const al = card(page, 'Gói thầu & Hạng mục');
  const heads = await al.locator('thead th').allInnerTexts();
  for (const h of ['Thao tác', 'Tên gói thầu', 'Hạng mục phân bổ', 'Số lượng tối đa', 'Số lượng phân bổ', 'Đơn giá (VNĐ)', 'Thành tiền trước thuế (VNĐ)', 'Thuế GTGT (%)',
    'Thành tiền sau thuế (VNĐ)', 'Hình thức LCNT', 'Phương thức LCNT', 'Thời gian bắt đầu LCNT', 'Loại hợp đồng']) expect(heads.map((x) => x.trim())).toContain(h);
  await expect(al.locator('thead [data-al-dv]')).toHaveCount(1); // đơn vị Ngày / Tháng / Năm ở tiêu đề
  const rows = al.locator('tbody tr');
  const n0 = await rows.count();
  expect(n0).toBeGreaterThan(0);
  // Tách: chọn dòng có SL phân bổ > 1 → thêm dòng SL 1, dòng gốc trừ 1.
  const i = await page.evaluate(() => [...document.querySelectorAll('[data-al-k="sl"]')].findIndex((x) => Number(x.value) > 1));
  expect(i).toBeGreaterThanOrEqual(0);
  const sl0 = Number(await al.locator(`[data-al="${i}"][data-al-k="sl"]`).inputValue());
  await al.locator(`[data-al-split="${i}"]`).click();
  await expect(rows).toHaveCount(n0 + 1);
  await expect(al.locator(`[data-al="${i}"][data-al-k="sl"]`)).toHaveValue(String(sl0 - 1));
  await expect(al.locator(`[data-al="${i + 1}"][data-al-k="sl"]`)).toHaveValue('1');
  // Gộp: popup các dòng cùng hạng mục, tick → cộng SL vào dòng gốc, xoá dòng đã chọn.
  await al.locator(`[data-al-merge="${i}"]`).click();
  await expect(page.locator('.vmodal [data-al-pick]')).toHaveCount(1);
  await page.locator('.vmodal [data-al-pick]').check();
  await page.locator('.vmodal [data-al-ok]').click();
  await expect(rows).toHaveCount(n0);
  await expect(al.locator(`[data-al="${i}"][data-al-k="sl"]`)).toHaveValue(String(sl0));
  // Tách lần nữa, đặt dòng mới sang gói thứ hai → Lưu sinh 2 gói.
  await al.locator(`[data-al-split="${i}"]`).click();
  const nm = al.locator(`[data-al="${i + 1}"][data-al-k="ten"]`);
  await nm.fill('Gói thầu 02');
  await nm.blur();
  // Vượt số lượng tối đa bị chặn khi Lưu.
  const over = al.locator(`[data-al="${i + 1}"][data-al-k="sl"]`);
  await over.fill(String(sl0 + 5));
  await over.blur();
  await page.locator('#kh-save').click();
  await expect(card(page, 'Gói thầu & Hạng mục')).toContainText('vượt số lượng tối đa');
  await al.locator(`[data-al="${i + 1}"][data-al-k="sl"]`).fill('1');
  await al.locator(`[data-al="${i + 1}"][data-al-k="sl"]`).blur();
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  await page.locator('#kh-save').click();
  await expect(page).toHaveURL(/#\/khlcnt\/KHLCNT-2026-\d+$/);
  const code = decodeURIComponent(page.url().split('#/khlcnt/')[1]);
  const pk = await page.evaluate((c) => Thau.khOf(c).pkgs, code);
  expect(pk.length).toBe(2);
  // #630: KHLCNT chưa Hoàn thành → gói chưa có ở Danh sách gói thầu.
  const listed = (c) => page.evaluate((x) => Thau.PK.filter(Thau.pkLive).map((g) => g.code).filter((g) => x.includes(g)), c); // nguồn dòng của Danh sách gói thầu (phân trang)
  expect(await listed(pk)).toEqual([]);
  // Bỏ MS18 bước 3 trên Việc của tôi: khởi tạo luồng → việc đầu tiên là bước 4.
  await goto(page, '#/khlcnt/' + encodeURIComponent(code));
  await page.locator(`[data-kh-start="${code}"]`).click();
  await page.locator('#kh-start-ok').click();
  await expect(page).toHaveURL(/#\/task\/HSKH-/);
  expect(await page.evaluate(() => Flow.state.tokens.map((t) => String(t.task)))).toEqual(['4']);
  // KHLCNT Hoàn thành → gói hiện, trạng thái Chưa khởi tạo, nút Khởi tạo TC LCNT.
  await page.evaluate((c) => Flow.startKh(c, { level: 'TCT', name: 'x', target: 'END' }), code);
  expect(await listed(pk)).toEqual(pk);
  expect(await page.evaluate((c) => Thau.pkRow(Thau.PK.find((g) => g.code === c)).lc, pk[0])).toBe('CKT');
  await goto(page, '#/goi-thau');
  await page.locator('main input[type=search], main .vsearch input').first().fill(pk[0]);
  await page.keyboard.press('Enter');
  const r = page.locator(`main .vtable tbody tr[data-code="${pk[0]}"]`);
  await expect(r).toHaveCount(1);
  await expect(r).toContainText('Chưa khởi tạo');
  await goto(page, '#/goi-thau/' + pk[0]);
  await expect(page.locator(`[data-lc-start="${pk[0]}"]`)).toHaveText('Khởi tạo TC LCNT');
  await expect(card(page, 'Phạm vi gói thầu').locator('tbody tr').first()).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('#625: tab Thành phần tham gia — bảng Tổ thẩm định là bảng cam kết (minh chứng, xuất Word / PDF); không còn tab Cam kết TTĐ', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0014'));
  await expect(page.locator('.dx-tabs [data-ttab="cam-ket"]')).toHaveCount(0);
  await expect(page.locator('.dx-tabs')).not.toContainText('Cam kết TTĐ');
  await tab(page, 'thanh-phan');
  const t = card(page, 'Tổ thẩm định');
  await expect(t.locator('thead')).toContainText('Vai trò trong Tổ thẩm định');
  await expect(t.locator('thead')).toContainText('Minh chứng cam kết');
  await expect(t).toContainText('Xuất Word');
  await expect(t.locator('tbody tr', { hasText: 'Đã cam kết' }).first()).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('#627: MS18 bước 13 — Người cho ý kiến, Chức vụ nhập text trong từng ý kiến', async ({ page }) => {
  const KH = 'KHLCNT-2026-0016';
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'binh');
  await goto(page, '#/khlcnt/' + encodeURIComponent(KH));
  await page.locator(`[data-kh-sample="${KH}"]`).click();
  await page.locator('.task-acts [data-act]', { hasText: 'Kết quả thẩm định' }).click();
  await page.locator('.vmodal #ok').click();
  await expect(page).toHaveURL(/#\/viec-cua-toi$/);
  const id = await page.evaluate(() => (Flow.caseTokens('thau').find((t) => String(t.task) === '13') || {}).id);
  await as(page, 'thau');
  await goto(page, '#/task/' + id);
  await page.locator('.task-acts [data-act]', { hasText: 'Ghi nhận ý kiến' }).click();
  const m = page.locator('.vmodal');
  await expect(m).toContainText('Người cho ý kiến');
  await expect(m).toContainText('Chức vụ');
  const who = m.locator('input[data-ef="khYKien::0::nguoiYk"]');
  await expect(who).toHaveCount(1);
  await who.fill('Trưởng Ban ĐTXD');
  await m.locator('input[data-ef="khYKien::0::chucVu"]').fill('Trưởng Ban');
  await expect(who).toHaveValue('Trưởng Ban ĐTXD');
  expect(page.errors).toEqual([]);
});

test('#609: danh mục Nguồn vốn có Vốn ngân sách nhà nước', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  const names = await page.evaluate(() => Catalog.rows('nguon-von').map((r) => r.name));
  for (const n of ['Vốn góp của chủ sở hữu', 'Đầu tư phát triển', 'Chi phí sản xuất kinh doanh', 'Quỹ phát triển khoa học công nghệ', 'Vốn ngân sách nhà nước']) expect(names).toContain(n);
  expect(page.errors).toEqual([]);
});
