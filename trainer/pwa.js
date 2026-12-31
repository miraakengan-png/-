// Басты экран нұсқасы: интернетсіз жұмыс үшін файлдарды телефонға сақтау.
window.pwa = () => {
  if (!('serviceWorker' in navigator)) return;
  const FILMS = ["img/ex/bench.webp","img/ex/cable.webp","img/ex/calf.webp","img/ex/crunch.webp","img/ex/curl.webp","img/ex/dbbench.webp","img/ex/dbcalf.webp","img/ex/dbpress.webp","img/ex/dbrdl.webp","img/ex/dbrow.webp","img/ex/face.webp","img/ex/goblet.webp","img/ex/hammer.webp","img/ex/incline.webp","img/ex/lateral.webp","img/ex/legcurl.webp","img/ex/legpress.webp","img/ex/lunge.webp","img/ex/ohtri.webp","img/ex/plank.webp","img/ex/press.webp","img/ex/pull.webp","img/ex/pullup.webp","img/ex/rdl.webp","img/ex/revfly.webp","img/ex/row.webp","img/ex/squat.webp","img/ex/tri.webp"];
  addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; const c = await caches.open('miras-films-6db70f12'); let n = 0;
      for (const u of FILMS) { if (!await c.match(u)) { try { await c.add(u); } catch (e) { break; } } n++; }
      window.offline = [n, FILMS.length];
    } catch (e) {}
  });
};
