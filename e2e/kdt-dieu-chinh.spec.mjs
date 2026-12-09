// T113 (D-174, YC-DC-KDT) — Điều chỉnh hồ sơ chủ trương / phê duyệt KĐT: hồ sơ mới cùng loại gắn hồ sơ gốc, chạy lại quy trình như lập.
// Trạng thái gốc Đang được / Đã được điều chỉnh, KĐT theo hồ sơ điều chỉnh (plan T113 §4.1); Thầu / Hợp đồng (§4.2 T1–T4).
import { test, expect } from '@playwright/test';
import { fresh, lastToast } from './helpers.mjs';

const BA = /SCR-\d|UC-\d|task \d|Prototype|minh hoạ|giả lập|WBS|D-\d|P-\d/i;
const mainText = (page) => page.evaluate(() => {
  const m = document.querySelector('main').cloneNode(true);
  m.querySelectorAll('.info-i').forEach((x) => x.remove());
  return m.innerText;
});
// Cột thứ 4 là Mã hồ sơ (STT, Thao tác, Trạng thái, Mã). Cột Hồ sơ gốc đã bỏ (kho comment 09/12 Nhi #592, #593).
const row = (page, code) => page.locator('.vtable tbody tr', { has: page.locator(`td:nth-child(4) a.link:text-is("${code}")`) }).first();
const openSel = (page, id) => page.locator(`[data-vsel="${id}"]`).click();
const opt = (page, text) => page.locator('.vsel-panel .vsel-opt', { hasText: text }).first();
// Điều chỉnh phê duyệt HS-2026-0012-2 (KĐT-2026-0012, KĐT đã duyệt duy nhất của dữ liệu mẫu) qua màn Thêm mới điều chỉnh — không để sẵn trong dữ liệu mẫu
// vì KĐT-2026-0012 là căn cứ của nhiều test Thầu / Hợp đồng.
async function adjPd(page) {
  await page.goto(page.url().replace(/#.*$/, '#/ho-so-pd-kdt/dieu-chinh'));
  await openSel(page, 'kc-adj-of');
  await opt(page, 'HS-2026-0012-2 —').click();
  await expect(page.locator('#kc-adj-st')).toHaveValue('Hoàn thành');
  await page.fill('#kc-adj-reason', 'Hãng sản xuất lùi lịch giao buồng đo; kéo dài thời gian thực hiện, giữ nguyên tổng mức vốn.');
  await page.click('#kc-save');
  // Người dùng 09/12 (#589): KĐT-2026-0012 đã có KHLCNT → popup cảnh báo, Tiếp tục gửi.
  await expect(page.locator('[data-kc-gate="warn"]')).toBeVisible();
  await page.click('[data-kc-gate-ok]');
  await expect.poll(() => lastToast(page)).toContain('Gửi thành công');
  return page.evaluate(() => (window.Flow.kdtCases().find((c) => c.adj && c.adj.of === 'HS-2026-0012-2') || {}).code);
}

test('Danh sách hồ sơ: nút Điều chỉnh, không có cột Hồ sơ gốc (#592, #593), trạng thái gốc Đã được / Đang được điều chỉnh', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt');
  await expect(page.locator('[data-hk-adj]')).toHaveText('Điều chỉnh');
  await expect(page.locator('.vtable th', { hasText: 'Hồ sơ gốc' })).toHaveCount(0);
  await page.fill('#hk-kw', 'KĐT-2026-0023');
  await page.press('#hk-kw', 'Enter');
  await expect(row(page, 'HS-2026-0023').locator('.vbadge')).toHaveText('Đã được điều chỉnh');
  await expect(row(page, 'HS-2026-0150').locator('.vbadge')).toHaveText('Hoàn thành');
  await expect(row(page, 'HS-2026-0150')).not.toContainText('HS-2026-0023 (lần 1)'); // #592, #593: hồ sơ gốc xem ở Chi tiết hồ sơ
  // 09/12: cột Loại hồ sơ (sau Mã hồ sơ) Tạo mới / Điều chỉnh, như Loại ĐXMS.
  await expect(row(page, 'HS-2026-0150').locator('td').nth(4)).toHaveText('Điều chỉnh');
  await expect(row(page, 'HS-2026-0023').locator('td').nth(4)).toHaveText('Tạo mới');
  const code = await adjPd(page);
  await page.goto(page.url().replace(/#.*$/, '#/ho-so-pd-kdt'));
  await page.fill('#hk-kw', 'KĐT-2026-0012');
  await page.press('#hk-kw', 'Enter');
  await expect(row(page, 'HS-2026-0012-2').locator('.vbadge')).toHaveText('Đang được điều chỉnh');
  await expect(row(page, code).locator('.vbadge')).toHaveText('Đang xử lý');
  await expect(row(page, code)).not.toContainText('HS-2026-0012-2 (lần 1)');
  expect(page.errors).toEqual([]);
});

test('KĐT theo hồ sơ điều chỉnh: Tổng mức vốn mới khi điều chỉnh chủ trương xong; phê duyệt đang điều chỉnh → KHLCNT cũ giữ nguồn, không làm nguồn KHLCNT mới', async ({ page }) => {
  await fresh(page, '#/kdt');
  const st = () => page.evaluate(() => {
    const K = window.Kdt, F = window.Flow, m = K.meta(F.findKdt('KĐT-2026-0012'));
    const s = (c) => K.KDT_ST[K.stOf(F.findKdt(c))][0];
    return { a: s('KĐT-2026-0023'), b: s('KĐT-2026-0012'), va: K.meta(F.findKdt('KĐT-2026-0023')).value, ok: m.approved, adj: m.adjusting,
      src: window.Thau.srcInfo('KDT', 'KĐT-2026-0012').approved };
  });
  expect(await st()).toEqual({ a: 'Hoàn thành chủ trương', b: 'Hoàn thành phê duyệt', va: 58.9, ok: true, adj: false, src: true });
  await adjPd(page);
  expect(await st()).toEqual({ a: 'Hoàn thành chủ trương', b: 'Đang thực hiện phê duyệt', va: 58.9, ok: true, adj: true, src: true });
  // T4: Lập KHLCNT — KĐT đang điều chỉnh hiện mờ kèm lý do.
  await page.goto(page.url().replace(/#.*$/, '#/khlcnt/create'));
  await page.locator('[data-vsel="kh-kind"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'Khoản đầu tư' }).first().click();
  await page.locator('[data-vsel="kh-src"]').click();
  await expect(opt(page, 'KĐT-2026-0012')).toHaveClass(/dis/);
  await expect(opt(page, 'KĐT-2026-0012')).toContainText('(đang điều chỉnh)');
  expect(page.errors).toEqual([]);
});

test('Chi tiết hồ sơ: card Thông tin điều chỉnh ở hồ sơ điều chỉnh, Lịch sử điều chỉnh ở hồ sơ gốc', async ({ page }) => {
  await fresh(page, '#/ho-so-kdt/HS-2026-0150');
  const info = page.locator('[data-kdt-adj-info]');
  await expect(info).toContainText('HS-2026-0023');
  await expect(info).toContainText('Điều chỉnh chủ trương KĐT');
  await expect(info.locator('table')).toHaveCount(0); // người dùng 08/12: bỏ bảng Nội dung điều chỉnh
  await page.goto(page.url().replace(/#.*$/, '#/ho-so-kdt/HS-2026-0023'));
  await expect(page.locator('[data-kdt-adj-hist] tbody tr')).toHaveCount(1);
  await expect(page.locator('[data-kdt-adj-hist]')).toContainText('HS-2026-0150');
  expect(page.errors).toEqual([]);
});

test('Điều kiện điều chỉnh: hồ sơ không đủ điều kiện hiện mờ kèm lý do; Kết quả đã thực hiện từ Thầu', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt/dieu-chinh');
  await expect(page.locator('.pg-title')).toHaveText('Thêm mới điều chỉnh hồ sơ chủ trương KĐT');
  await expect(page.locator('.sb-nav [data-go="ho-so-ct-kdt"]')).toHaveClass(/active/);
  await openSel(page, 'kc-adj-of');
  await expect(opt(page, 'HS-2026-0023 —')).toHaveClass(/dis/);
  await expect(opt(page, 'HS-2026-0023 —')).toContainText('đã được điều chỉnh bởi HS-2026-0150');
  await expect(opt(page, 'HS-2026-0039 —')).toHaveClass(/dis/);
  await expect(opt(page, 'HS-2026-0039 —')).toContainText('hồ sơ phê duyệt HS-2026-0039-2 chưa kết thúc');
  await expect(opt(page, 'HS-2026-0021 —')).not.toHaveClass(/dis/);
  await page.keyboard.press('Escape');
  const th = await page.evaluate(() => window.Kdt.thucHien('KĐT-2026-0012'));
  expect(th.rows.map((r) => r.code)).toEqual(['KHLCNT-2026-0013', 'GT-2026-0026', 'GT-2026-0027', 'GT-2026-0028']);
  expect(Math.round(th.committed * 10) / 10).toBe(134.3);
  expect(th.xong).toBe(false);
  const code = await adjPd(page);
  await page.goto(page.url().replace(/#.*$/, '#/ho-so-pd-kdt/dieu-chinh'));
  await expect(page.locator('.pg-title')).toHaveText('Thêm mới điều chỉnh hồ sơ phê duyệt KĐT');
  await openSel(page, 'kc-adj-of');
  await expect(opt(page, 'HS-2026-0012-2 —')).toContainText(`đang có hồ sơ điều chỉnh ${code}`);
  await page.keyboard.press('Escape');
  expect(await mainText(page)).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Điều chỉnh chủ trương Dừng xử lý: chọn gốc → form điền sẵn, Lý do bắt buộc, Gửi khởi tạo quy trình, gốc Đang được điều chỉnh', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt/dieu-chinh');
  await openSel(page, 'kc-adj-of');
  await opt(page, 'HS-2026-0021 —').click();
  await expect(page.locator('#kc-adj-no')).toHaveValue('1');
  await expect(page.locator('#kc-adj-st')).toHaveValue('Dừng xử lý');
  await expect(page.locator('main .vcard h3', { hasText: 'Kết quả đã thực hiện' })).toHaveCount(0); // người dùng 09/12 (#579): bỏ card
  await expect(page.locator('[data-kc-adj-hint]')).toHaveCount(0); // KĐT chưa sang Thầu
  await expect(page.locator('main .vcard h3', { hasText: 'Nội dung điều chỉnh' })).toHaveCount(0); // người dùng 08/12: bỏ card, như ĐXMS
  await page.fill('#kc-name', 'Đầu tư hệ thống in 3D kim loại công nghiệp (điều chỉnh)');
  await page.click('#kc-save');
  await expect(page.locator('#kc-adj-reason')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('[data-kc-adj-card]')).toContainText('Bạn cần nhập Lý do điều chỉnh.');
  await page.fill('#kc-adj-reason', 'Bổ sung đầu in thứ hai theo kết luận họp giao ban, mở rộng phạm vi sử dụng cho dây chuyền SMT.');
  await page.click('#kc-save');
  await expect.poll(() => lastToast(page)).toContain('Gửi thành công');
  const r = await page.evaluate(() => {
    const K = window.Kdt, F = window.Flow, cs = F.kdtCases();
    const n = cs.find((c) => c.adj && c.adj.of === 'HS-2026-0021'), g = cs.find((c) => c.code === 'HS-2026-0021');
    return { n: !!n, no: n && n.adj.no, reason: n && n.adj.reason, diff: n && n.adj.diff, st: n && n.st, g: K.CASE_ST[K.caseStKey(g)][0], kdt: K.KDT_ST[K.stOf(F.findKdt('KĐT-2026-0021'))][0] };
  });
  expect(r).toEqual({ n: true, no: 1, reason: 'Bổ sung đầu in thứ hai theo kết luận họp giao ban, mở rộng phạm vi sử dụng cho dây chuyền SMT.', diff: undefined, st: 'processing',
    g: 'Đang được điều chỉnh', kdt: 'Đang thực hiện chủ trương' });
  expect(page.errors).toEqual([]);
});

test('Tìm kiếm nâng cao: lọc Loại hồ sơ Tạo mới / Điều chỉnh (09/12)', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt');
  await page.locator('[data-hk="adv"]').click();
  await openSel(page, 'hkf-type');
  await opt(page, 'Điều chỉnh').click();
  await page.locator('[data-hk-adv] button[type="submit"]').click();
  const types = await page.locator('.vtable tbody tr td:nth-child(5)').allInnerTexts();
  expect(types.length).toBeGreaterThan(0);
  expect(new Set(types)).toEqual(new Set(['Điều chỉnh']));
  await expect(row(page, 'HS-2026-0150')).toHaveCount(1);
  await expect(row(page, 'HS-2026-0023')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});
