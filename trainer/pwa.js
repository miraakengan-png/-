// Басты экран нұсқасы: интернетсіз жұмыс үшін файлдарды телефонға сақтау.
window.pwa = () => {
  if (!('serviceWorker' in navigator)) return;
  // 3D жүретін телефонға қозғалыс файлдары, жүрмейтініне дайын кадрлар сақталады
  const gl = 'DecompressionStream' in window && !!window.WebGL2RenderingContext, FILMS = gl ? ["m3/bench.json","m3/body.json","m3/cable.json","m3/calf.json","m3/crunch.json","m3/curl.json","m3/dbbench.json","m3/dbcalf.json","m3/dbpress.json","m3/dbrdl.json","m3/dbrow.json","m3/face.json","m3/flex.json","m3/goblet.json","m3/hammer.json","m3/idle.json","m3/incline.json","m3/lateral.json","m3/legcurl.json","m3/legpress.json","m3/lunge.json","m3/ohtri.json","m3/plank.json","m3/press.json","m3/pull.json","m3/pullup.json","m3/rdl.json","m3/revfly.json","m3/row.json","m3/squat.json","m3/tri.json"] : ["img/ex/bench.webp","img/ex/cable.webp","img/ex/calf.webp","img/ex/crunch.webp","img/ex/curl.webp","img/ex/dbbench.webp","img/ex/dbcalf.webp","img/ex/dbpress.webp","img/ex/dbrdl.webp","img/ex/dbrow.webp","img/ex/face.webp","img/ex/goblet.webp","img/ex/hammer.webp","img/ex/incline.webp","img/ex/lateral.webp","img/ex/legcurl.webp","img/ex/legpress.webp","img/ex/lunge.webp","img/ex/ohtri.webp","img/ex/plank.webp","img/ex/press.webp","img/ex/pull.webp","img/ex/pullup.webp","img/ex/rdl.webp","img/ex/revfly.webp","img/ex/row.webp","img/ex/squat.webp","img/ex/tri.webp"];
  addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; const c = await caches.open('miras-films-8e4133ce'); let n = 0;
      for (const u of FILMS) { if (!await c.match(u)) { try { await c.add(u); } catch (e) { break; } } n++; }
      window.offline = [n, FILMS.length];
    } catch (e) {}
  });
};
