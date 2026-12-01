/* ثيم «غيث» — أغلفة الأقسام والسور (يعمل فقط عند تفعيل الثيم، ولا يمسّ باقي الثيمات) */
(function () {
  'use strict';
  const root = document.documentElement;
  const BASE = 'icons/ghaith/';
  // أغلفة الأقسام حسب المسار
  const COVER = {
    quran: 'quran', surah: 'quran', juz: 'quran', khatma: 'khatma', hifz: 'hifz', hifzp: 'hifz', hifzplan: 'hifz', repeat: 'hifz',
    audio: 'audio', radio: 'radio', ibtihal: 'ibtihal', azkar: 'azkar', zikr: 'azkar', azcat: 'azkar', azfav: 'azkar', azlists: 'azkar', azset: 'azkar', azabout: 'library',
    tasbih: 'tasbih', hadith: 'hadith', qa: 'academy', academy: 'academy', ch30: 'challenge', hj: 'hajj', kids: 'kids',
    enc: 'library', lib: 'library', prayers: 'prayers', mosques: 'mosques', tracker: 'prayers', qibla: 'qibla', calendar: 'calendar',
    qz: 'quiz', dawah: 'dawah', names: 'names', calc: 'calc', fiqh: 'fiqh', bookmarks: 'khatma',
  };
  const POOL = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];
  const url = (n) => `url("${new URL(BASE + n + ".jpg", document.baseURI).href}")`;
  const hash = (str) => { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; };
  const pick = (key, seed) => COVER[key] || POOL[hash(String(seed)) % POOL.length];

  function decorate() {
    if (root.dataset.skin !== 'ghaith') return;
    document.querySelectorAll('#view [data-go]:not([data-gh]), #view .tile[data-c]:not([data-gh])').forEach((el) => {
      if (!el.classList.contains('tile')) return;
      const go = el.dataset.go || '';
      const key = go.split('/')[0];
      el.dataset.gh = '1';
      el.classList.add('gh-cover');
      el.style.setProperty('--cv', url(pick(key, go || el.dataset.c || el.textContent)));
      if (el.parentElement) el.parentElement.classList.add('gh-grid');
    });
    document.querySelectorAll('#view .tile[data-c]:not([data-gh])').forEach((el) => {
      el.dataset.gh = '1'; el.classList.add('gh-cover');
      el.style.setProperty('--cv', url(pick('azkar', el.dataset.c)));
      if (el.parentElement) el.parentElement.classList.add('gh-grid');
    });
    // السور والأجزاء: صورتان في كل صف، ولكل سورة غلافها
    document.querySelectorAll('#view .surah-item:not([data-gh])').forEach((el) => {
      el.dataset.gh = '1';
      el.classList.add('gh-surah');
      const n = +(el.dataset.n || el.dataset.j || 0);
      const set = el.dataset.j ? 'quran' : null;
      el.style.setProperty('--cv', url(set && n % 5 === 0 ? 'quran' : POOL[(n * 3 + (el.dataset.j ? 2 : 0)) % POOL.length]));
      if (el.parentElement) el.parentElement.classList.add('gh-surah-grid');
    });
    // أغلفة الإذاعة والبطاقات الكبيرة
    document.querySelectorAll('#view .rd-hero:not([data-gh])').forEach((el) => { el.dataset.gh = '1'; el.style.setProperty('--cv', url('radio')); });
    document.querySelectorAll('#view .rd-row:not([data-gh]), #view .rd-item:not([data-gh])').forEach((el) => { el.dataset.gh = '1'; });
  }
  let t = 0;
  const schedule = () => { cancelAnimationFrame(t); t = requestAnimationFrame(decorate); };
  const start = () => {
    const v = document.getElementById('view');
    if (!v) return;
    new MutationObserver(schedule).observe(v, { childList: true, subtree: true });
    new MutationObserver(schedule).observe(root, { attributes: true, attributeFilter: ['data-skin'] });
    schedule();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
