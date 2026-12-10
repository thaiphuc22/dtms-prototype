// Kho comment prototype 03/12 chiều (#452–#472, cụm Thầu): MS19 tách Thẩm định / Phê duyệt HSMT (#472, DX-THAU-01), bước 1 có hạng mục của gói (#459);
// form KHLCNT (#455, #456, #458); tab TTr KHLCNT đủ khối + Ghi lại (#452); màn xử lý hồ sơ MS18 hiện đủ thông tin hồ sơ (#457).
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const BA = /SCR-|UC-|P-THAU|DX-THAU|GIẢ LẬP|PROTO-|undefined|NaN/;
const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const card = (page, title) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: title }) });
const act = (page, label) => page.locator('.task-acts [data-act]', { hasText: label }).click();
const ok = (page) => page.locator('.vmodal #ok').click();
const done = (page) => expect(page).toHaveURL(/#\/viec-cua-toi$/);
const start = (page, code, target) => page.evaluate(([c, t]) => Flow.startLc(c, { name: c, target: t }), [code, target]);
const tasks = (page, hs) => page.evaluate((c) => Flow.caseOf(c).tokens.map((t) => [String(t.task), t.who]), hs);
async function openTask(page, n) {
  const [who, id] = await page.evaluate((k) => { for (const p of D.personas) { const t = Flow.caseTokens(p.id).find((x) => String(x.task) === String(k)); if (t) return [p.id, t.id]; } return []; }, n);
  expect(id, `việc bước ${n}`).toBeTruthy();
  await as(page, who);
  await goto(page, '#/task/' + id);
  await expect(page.locator('.task-acts [data-act]').first()).toBeVisible();
  return who;
}

test('#472: MS19 Thẩm định HSMT Đạt → Phê duyệt HSMT (Người có thẩm quyền) → Phát hành; Không phê duyệt → về Lập HSMT', async ({ page }) => {
  const G = 'GT-2026-0029';
  await fresh(page, '#/viec-cua-toi');
  const HS = await start(page, G, '3.7');
  expect(await tasks(page, HS)).toEqual([['3.7', 'binh']]);
  expect(await page.evaluate((c) => Flow.caseOf(c).history.map((h) => String(h.task)).filter((t) => t.startsWith('3.')), HS)).toEqual(['3.1', '3.2']);
  await openTask(page, '3.7');
  await expect(page.locator('main')).toContainText('Phê duyệt HSMT');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  await act(page, 'Kết quả phê duyệt HSMT');
  await expect(page.locator('.vmodal')).toContainText('Kết luận thẩm định của Tổ thẩm định');
  await ok(page); await done(page);
  expect((await tasks(page, HS)).map((t) => t[0])).toEqual(['3.3']);
  expect(page.errors).toEqual([]);
});

test('#459: MS19 bước 1 Khởi tạo tổ chức LCNT có bảng Hạng mục của gói thầu', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  await start(page, 'GT-2026-0029', 1);
  await openTask(page, 1);
  await act(page, 'Khởi tạo tổ chức LCNT');
  const m = page.locator('.vmodal');
  await expect(m).toContainText('Hạng mục của gói thầu');
  const t = m.locator('.ef-table', { hasText: 'Tên hàng hóa / dịch vụ' });
  expect(await t.locator('tbody tr').count()).toBeGreaterThan(0);
  await expect(t.locator('tbody tr').first()).not.toContainText('NaN');
  expect(page.errors).toEqual([]);
});

test('#455, #456, #458: form KHLCNT — Người soạn thảo chỉ xem, bỏ Người lập, khối Hồ sơ nguồn có trạng thái phê duyệt và kinh phí còn lại', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await as(page, 'thau');
  await goto(page, '#/khlcnt/create');
  await expect(page.locator('#kh-drafter')).toBeDisabled();
  await expect(page.locator('#kh-drafter')).not.toHaveValue('');
  await expect(page.locator('main label', { hasText: /^Người lập/ })).toHaveCount(0);
  const src = card(page, 'Hồ sơ nguồn');
  for (const id of ['[data-vsel="kh-kind"]', '[data-vsel="kh-src"]', '#kh-remain']) await expect(src.locator(id)).toHaveCount(1);
  await expect(src).not.toContainText('Trạng thái phê duyệt hồ sơ nguồn'); // #591 (09/12): bỏ ô
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('#452: tab TTr KHLCNT đủ khối, Ghi lại lưu nội dung; #457: màn xử lý hồ sơ MS18 có Thông tin hồ sơ KHLCNT', async ({ page }) => {
  const KH = 'KHLCNT-2026-0017';
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'thau');
  await goto(page, '#/khlcnt/' + encodeURIComponent(KH));
  await page.locator(`[data-kh-start="${KH}"]`).click();
  await page.locator('#kh-start-ok').click();
  await expect(page).toHaveURL(/#\/task\/HSKH-2026-0017:k/);
  // #457
  const info = page.locator('main');
  for (const t of ['Mã hồ sơ', 'Tên hồ sơ', 'Hồ sơ nguồn', 'Đơn vị lập', 'Tổng giá các gói thầu']) await expect(info).toContainText(t);
  expect(await page.locator('main').innerText()).not.toMatch(BA);

  // #452: KHLCNT đang kiểm tra (đã có Tờ trình) — sửa được, Ghi lại lưu nội dung
  const K2 = 'KHLCNT-2026-0016';
  await goto(page, '#/khlcnt/' + encodeURIComponent(K2));
  await page.locator('.dx-tabs [data-ttab]', { hasText: 'TTr KHLCNT' }).click();
  for (const t of ['Danh sách thành viên tổ thẩm định', 'Hội đồng đầu tư và căn cứ', 'Cơ sở phân chia các gói thầu', 'Giải trình nội dung KHLCNT', 'Văn bản kèm theo']) await expect(card(page, t)).toHaveCount(1);
  const box = page.locator('main [data-ttr]').first();
  const key = await box.getAttribute('data-ttr');
  await box.fill('Nội dung tờ trình đã chỉnh sửa');
  await page.locator('main [data-ttr-save]').click();
  await goto(page, '#/viec-cua-toi');
  await goto(page, '#/khlcnt/' + encodeURIComponent(K2));
  await page.locator('.dx-tabs [data-ttab]', { hasText: 'TTr KHLCNT' }).click();
  await expect(page.locator(`main [data-ttr="${key}"]`)).toHaveValue('Nội dung tờ trình đã chỉnh sửa');
  expect(page.errors).toEqual([]);
});
