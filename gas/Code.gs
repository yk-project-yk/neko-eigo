/** ねこと英語：記録の控えと、不具合報告の受付
 *  スプレッドシートの「拡張機能 → Apps Script」に貼り付けて使います。
 *  触るのはこのスプレッドシートだけ。名前や個人情報は受け取りません。 */
const LIMIT = { body: 200000, savePerDay: 300, newPerDay: 20, reportPerDay: 40, mailPerDay: 15 };
const CODE = /^[A-HJKMNP-TV-Z2-9]{4}(-[A-HJKMNP-TV-Z2-9]{4}){3}$/;
const TYPES = ['問題のまちがい', '表示がおかしい', '音が出ない', '記録がおかしい', '要望・その他'];
const HEAD = { 記録: ['引き継ぎコード', '最終更新', '回数', '控え'], 報告: ['日時', '番号', '種類', '問題番号', '内容', '状態', '対応メモ', '画面', 'アプリの版', '機種', '受付ID'] };

/** 最初に1回だけ実行：シートを用意し、許可をもらう */
function setup() {
  sheet_('記録'); sheet_('報告');
  MailApp.getRemainingDailyQuota();
  Logger.log('準備できました。次は「デプロイ」です。');
}
function doGet() { return out_({ ok: true, app: 'neko-eigo' }); }
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const t = e && e.postData && e.postData.contents;
    if (!t || t.length > LIMIT.body) return out_({ ok: false, drop: true });
    const o = JSON.parse(t);
    if (!CODE.test(String(o.c))) return out_({ ok: false, drop: true });
    lock.waitLock(15000);
    if (o.a === 'save') return out_(save_(o));
    if (o.a === 'load') return out_(load_(o));
    if (o.a === 'report') return out_(report_(o));
    return out_({ ok: false, drop: true });
  } catch (err) { return out_({ ok: false }); }
  finally { lock.releaseLock(); }
}
function save_(o) {
  if (typeof o.d !== 'string' || !Number.isInteger(o.n) || o.n < 0) return { ok: false };
  const p = JSON.parse(o.d); if (p.v !== 1 || p.n !== o.n) return { ok: false };
  if (!count_('save', LIMIT.savePerDay)) return { ok: false };
  const sh = sheet_('記録'), r = find_(sh, o.c);
  if (r && Number(sh.getRange(r, 3).getValue()) > o.n) return { ok: true, kept: true }; // 新しい控えを古いもので消さない
  if (!r && !count_('new', LIMIT.newPerDay)) return { ok: false };
  const parts = o.d.match(/[\s\S]{1,45000}/g), row = r || sh.getLastRow() + 1; // 1セル5万文字の上限があるため分ける
  const old = Math.max(0, sh.getLastColumn() - 3);
  if (r && old) sh.getRange(row, 4, 1, old).clearContent();
  sh.getRange(row, 1, 1, 3 + parts.length).setNumberFormat('@').setValues([[o.c, now_(), String(o.n)].concat(parts)]);
  return { ok: true };
}
function load_(o) {
  if (!count_('load', 60)) return { ok: false };
  const sh = sheet_('記録'), r = find_(sh, o.c);
  if (!r) return { ok: false, none: true };
  return { ok: true, d: sh.getRange(r, 4, 1, sh.getLastColumn() - 3).getValues()[0].join('') };
}
function report_(o) {
  const s = (v, n) => { v = String(v == null ? '' : v).slice(0, n); return /^[=+\-@\t]/.test(v) ? '　' + v : v; }; // 数式として動かないようにする
  if (!TYPES[o.t]) return { ok: false, drop: true };
  const sh = sheet_('報告'), id = s(o.id, 30), last = sh.getLastRow();
  if (last > 1 && sh.getRange(2, 11, last - 1, 1).getValues().some(x => x[0] === id)) return { ok: true }; // 二重に届いたとき
  if (!count_('report', LIMIT.reportPerDay)) return { ok: false };
  const row = [now_(), String(o.c).slice(-4), TYPES[o.t], s(o.q, 60), s(o.x, 300), '未対応', '', s(o.w, 20), s(o.v, 20), s(o.u, 60), id];
  sh.getRange(last + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  if (count_('mail', LIMIT.mailPerDay)) try {
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), '【ねこと英語】' + row[2] + (row[3] ? '（' + row[3] + '）' : ''),
      ['不具合・要望の報告が届きました。', '', '種類：' + row[2], '番号：' + row[1], '問題番号：' + (row[3] || 'なし'), '内容：' + (row[4] || 'なし'), '画面：' + row[7], '機種：' + row[9], '', SpreadsheetApp.getActiveSpreadsheet().getUrl()].join('\n'));
  } catch (err) {}
  return { ok: true };
}
function count_(k, max) { // 1日の回数に上限をつける
  const p = PropertiesService.getScriptProperties(), d = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyyMMdd');
  const v = (p.getProperty(k) || '').split(':'), n = v[0] === d ? Number(v[1]) : 0;
  if (n >= max) return false;
  p.setProperty(k, d + ':' + (n + 1)); return true;
}
function find_(sh, c) {
  const last = sh.getLastRow(); if (last < 2) return 0;
  const i = sh.getRange(2, 1, last - 1, 1).getValues().findIndex(x => x[0] === c); return i < 0 ? 0 : i + 2;
}
function sheet_(n) {
  const ss = SpreadsheetApp.getActiveSpreadsheet(); let sh = ss.getSheetByName(n);
  if (!sh) { sh = ss.insertSheet(n); sh.getRange(1, 1, 1, HEAD[n].length).setValues([HEAD[n]]).setFontWeight('bold').setBackground('#d9ecff'); sh.setFrozenRows(1); }
  return sh;
}
function now_() { return Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm'); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
