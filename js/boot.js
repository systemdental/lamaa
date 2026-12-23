/* ===== التشغيل (آخر ملف، بعد ما كل الشاشات تتحمّل) ===== */
function bootApp() {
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
