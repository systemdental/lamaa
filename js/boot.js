/* ===== التشغيل (آخر ملف، بعد ما كل الشاشات تتحمّل) ===== */
let appBooted = false;
function bootApp() {
  if (appBooted) { renderSidebarFoot(); route(); return; }
  appBooted = true;
  applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
  document.getElementById('brandName').textContent = APP.name;
  initSearch();
  renderSidebarFoot();
  window.addEventListener('hashchange', route);
  route();
}
// على اللينك بتاع العيادة: الداتا على Supabase. في المعاينة: على الجهاز بس.
const publicPage = /^#\/(book|plan)\b/.test(location.hash);
if (Cloud.wanted() && !publicPage) cloudBoot();
else { loadDB(); bootApp(); }
