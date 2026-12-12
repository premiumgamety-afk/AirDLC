(function () {
  'use strict';

  // счётчик включённых модулей
  var counter = document.getElementById('cnt');
  var boxes = document.querySelectorAll('.mod input');

  boxes.forEach(function (box) {
    box.addEventListener('change', function () {
      counter.textContent = document.querySelectorAll('.mod input:checked').length;
    });
  });

  // фильтр категорий
  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (t) {
        t.classList.remove('is-on');
      });
      tab.classList.add('is-on');

      var cat = tab.dataset.cat;
      document.querySelectorAll('.mod').forEach(function (mod) {
        mod.classList.toggle('is-hidden', cat !== 'all' && mod.dataset.cat !== cat);
      });
    });
  });

  // копирование IP
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var ip = btn.dataset.copy;
      var done = function () {
        btn.textContent = 'скопировано';
        setTimeout(function () { btn.textContent = 'IP'; }, 1400);
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(ip).then(done, done);
      } else {
        var tmp = document.createElement('textarea');
        tmp.value = ip;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        document.body.removeChild(tmp);
        done();
      }
    });
  });

  // мобильное меню
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');

  burger.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
  });

  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      nav.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });
})();
