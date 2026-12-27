// 📱 휴대폰 아래 메뉴 줄 (2026-12-27 소장님): 첫 화면 · 정비보고서 · 확인할 것 · 찾기 · 전체 메뉴. 손가락으로 쓰는 좁은 화면에서만 보임(index.html CSS)
//   전체 메뉴 = 첫 화면 메뉴 묶음을 아래에서 올라오는 창으로. 누르면 허브의 원래 단추와 같은 길(4자리 그대로)
export function setupNav(c) {   // c = { backLayer, pressAs(find.js), icSvg, home(how), groups(), todoN(), isHome(), show() }
  const { backLayer, pressAs } = c;
  const bar = document.createElement('nav'); bar.className = 'mn'; bar.setAttribute('aria-label', '아래 메뉴'); document.body.appendChild(bar);
  const b = (at, k, t, x) => '<button ' + at + '>' + c.icSvg(k) + (x || '') + '<span>' + t + '</span></button>';
  let sh = null, last = '';
  function update() {
    document.body.classList.toggle('mnav', !!c.show()); if (!c.show()) { bar.innerHTML = last = ''; if (sh) layer.close(); return; }
    const n = c.todoN(), h = b('data-mn="top"' + (c.isHome() ? ' class="on" aria-current="page"' : ''), 'home', '첫 화면') + '<a href="./jbr/" data-jbrwin="1">' + c.icSvg('doc') + '<span>정비보고서</span></a>' +
      b('data-mn="todo"' + (n ? ' aria-label="확인할 것 ' + n + '건"' : ''), 'warn', '확인할 것', n ? '<em>' + (n > 99 ? '99+' : n) + '</em>' : '') + b('data-find="1"', 'find', '찾기') + b('data-mn="all"', 'menu', '전체 메뉴');
    if (h !== last) bar.innerHTML = last = h;
  }
  const layer = backLayer(() => { if (sh) { sh.remove(); sh = null; document.body.classList.remove('find-lock'); } });
  function openAll() {
    if (sh || document.querySelector('.vp,[aria-modal=true]')) return;
    sh = document.createElement('div'); sh.className = 'mn-bg';
    sh.innerHTML = '<div class="mn-sh" role="dialog" aria-modal="true" aria-label="전체 메뉴"><div class="mn-h"><b>전체 메뉴</b><button data-mnx="1" aria-label="닫기">✕</button></div><div class="mn-l">' + c.groups() + '</div></div>';
    document.body.appendChild(sh); document.body.classList.add('find-lock'); layer.open();
    sh.querySelector('[data-mnx]').focus({ preventScroll: true });
    sh.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); layer.close(); } });
    sh.addEventListener('click', e => {
      const r = e.target.closest('.hb-row'); if (!r && e.target !== sh && !e.target.closest('[data-mnx]')) return;
      e.preventDefault(); e.stopPropagation(); layer.close(r ? () => pressAs(r) : null);
    });
  }
  bar.addEventListener('click', e => { const t = e.target.closest('[data-mn]'); if (!t) return; e.stopPropagation(); if (t.dataset.mn === 'all') openAll(); else c.home(t.dataset.mn); });
  return { update };
}
