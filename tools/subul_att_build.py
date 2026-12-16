# 사용: python3 tools/subul_att_build.py  → subul/att/*.json 다시 만들기 (원본 PDF 에서 뽑은 값: tools/subul_att_src/*.json)
# 첨부 서류 5종 템플릿(JSON) 만들기 — PDF 에서 뽑은 값(x/*.json)과 서식을 합쳐 hub/subul/att/*.json 으로 저장
import json, calendar, re, os
OUT = os.path.join(os.path.dirname(__file__), '..', 'subul', 'att')
os.makedirs(OUT, exist_ok=True)

def col(n):  # 1 -> A
    s = ''
    while n: n, r = divmod(n - 1, 26); s = chr(65 + r) + s
    return s
def cnum(c):
    n = 0
    for ch in c: n = n * 26 + ord(ch) - 64
    return n
def A(c, r): return f'{col(c)}{r}'

class Doc:
    def __init__(s, id, title, file):
        s.id, s.title, s.file = id, title, file; s.styles = [{}]; s.smap = {'{}': 0}; s.sheets = []; s.flags = []
    def st(s, **k):
        k = {a: b for a, b in k.items() if b not in (None, False)}
        key = json.dumps(k, sort_keys=True, ensure_ascii=False)
        if key not in s.smap: s.smap[key] = len(s.styles); s.styles.append(k)
        return s.smap[key]
    def sheet(s, name, **k):
        sh = Sheet(s, name, **k); s.sheets.append(sh); return sh
    def dump(s):
        d = {'id': s.id, 'title': s.title, 'file': s.file, 'styles': s.styles, 'flags': s.flags, 'sheets': [x.out() for x in s.sheets]}
        if getattr(s, 'roll', None): d['roll'] = s.roll
        json.dump(d, open(f'{OUT}/{s.id}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
        return d

class Sheet:
    def __init__(s, doc, name, label=None, orient='portrait', fit=1, tab=None):
        s.doc, s.name = doc, name; s.label = label or name; s.cells = {}; s.merges = []; s.w = {}; s.h = {}
        s.orient = orient; s.fit = fit; s.opts = {}; s.cmap = {}; s.tab = tab; s.sd = {}
    def put(s, c, r, v=None, e=None, **style):
        if isinstance(c, str): c = cnum(c)
        cell = {}
        if v is not None and v != '': cell['v'] = v
        st = {k: b for k, b in style.items() if b not in (None, False)}
        if 'bd' in st:   # 테두리: 네 변 따로 (나중에 굵기 · 색을 바꾸기 쉽게)
            b = st.pop('bd'); col_ = st.pop('bc', None)
            for k in ('bt', 'bb', 'bl', 'br'): st[k] = b + (col_ or '')
        s.sd[A(c, r)] = st
        if e: cell['e'] = e
        s.cells[A(c, r)] = cell
        return cell
    def side(s, c, r, k, val):
        a = A(c, r)
        if a not in s.cells: s.cells[a] = {}; s.sd[a] = {}
        if val is None: s.sd[a].pop(k, None)
        else: s.sd[a][k] = val
    def outline(s, c1, r1, c2, r2, st='medium#000000'):
        if isinstance(c1, str): c1 = cnum(c1)
        if isinstance(c2, str): c2 = cnum(c2)
        for c in range(c1, c2 + 1): s.side(c, r1, 'bt', st); s.side(c, r2, 'bb', st)
        for r in range(r1, r2 + 1): s.side(c1, r, 'bl', st); s.side(c2, r, 'br', st)
    def vline(s, c, r1, r2, st):   # c 열 오른쪽 선
        if isinstance(c, str): c = cnum(c)
        for r in range(r1, r2 + 1): s.side(c, r, 'br', st); s.side(c + 1, r, 'bl', st)
    def hline(s, r, c1, c2, st):   # r 행 아래 선
        for c in range(c1, c2 + 1): s.side(c, r, 'bb', st); s.side(c, r + 1, 'bt', st)
    def inner(s, c1, r1, c2, r2, h=None, v=None):   # 안쪽 가로 · 세로 선 색/굵기
        for r in range(r1, r2 + 1):
            for c in range(c1, c2 + 1):
                if h and r < r2: s.side(c, r, 'bb', h); s.side(c, r + 1, 'bt', h)
                if v and c < c2: s.side(c, r, 'br', v); s.side(c + 1, r, 'bl', v)
    def merge(s, a, b=None):
        rng = a if b is None else f'{a}:{b}'
        s.merges.append(rng)
    def box(s, c1, r1, c2, r2, v=None, e=None, **style):
        # 병합 + 모든 칸에 같은 서식 (테두리가 병합 칸 전체에 보이도록)
        if isinstance(c1, str): c1 = cnum(c1)
        if isinstance(c2, str): c2 = cnum(c2)
        for r in range(r1, r2 + 1):
            for c in range(c1, c2 + 1):
                s.put(c, r, v if (r, c) == (r1, c1) else None, e if (r, c) == (r1, c1) else None, **style)
        if (r1, c1) != (r2, c2): s.merge(f'{A(c1, r1)}:{A(c2, r2)}')
        return s.cells[A(c1, r1)]
    def width(s, c, w):
        if isinstance(c, str): c = cnum(c)
        s.w[c] = w
    def out(s):
        mc = max([cnum(re.match(r'[A-Z]+', a).group()) for a in s.cells] + list(s.w) or [1])
        mr = max([int(re.search(r'\d+', a).group()) for a in s.cells] or [1])
        for a, st in s.sd.items():
            sid = s.doc.st(**st)
            if sid: s.cells[a]['s'] = sid
            else: s.cells[a].pop('s', None)
        o = {'name': s.name, 'label': s.label, 'cols': mc, 'rows': mr, 'w': {str(k): v for k, v in s.w.items()}, 'h': {str(k): v for k, v in s.h.items()},
             'cells': s.cells, 'merges': s.merges, 'orient': s.orient, 'fit': s.fit}
        if s.opts: o['opts'] = s.opts
        if s.cmap: o['cmap'] = s.cmap
        if getattr(s, 'scr', None): o['scr'] = s.scr
        return o

NF0 = '#,##0;-#,##0;"-"'      # 0 → -
NFH = '#,##0;-#,##0;;'        # 0 → 빈칸
NFN = '#,##0'                  # 0 → 0
W0 = '0'; W0H = '0;-0;;'       # 생수: 쉼표 없이
T = 'thin'; M = 'medium'
GRAY = '#D9D9D9'; YEL = '#FFFF00'
MONTHS = list(range(1, 13))
def mname(m): return f'{m}월'
def ref(sheet, a): return f"'{sheet}'!{a}"

# ============================ 1. 어메니티 재고관리대장 ============================
def amenity():
    data = json.load(open(os.path.join(os.path.dirname(__file__), 'subul_att_src', 'amen.json')))
    d = Doc('amen', '어메니티 재고관리대장', '26년 그로운 어메니티 재고관리대장.xlsx')
    # --- 총 입출고현황
    s = d.sheet('총 입출고현황', label='총괄', orient='landscape')
    for c, w in zip(range(1, 15), [7, 6, 11, 6, 11, 6, 11, 6, 11, 6, 11, 6, 11, 16]): s.width(c, w)
    s.put('N', 1, '단위: [EA]', b=1, ha='right', sz=10)
    s.put('N', 2, 69500, e='n', b=1, ha='right', sz=10, nf='"1EA: "#,##0"원"')
    hd = dict(f='#BFBFBF', b=1, ha='center', va='middle', bd=T, sz=11)
    s.box(1, 3, 14, 3, '26년 어메니티 총 입출고현황', **{**hd, 'bd': M})
    s.box(1, 4, 1, 5, '', dg=1, **hd)
    s.box(2, 4, 7, 4, '입고', **hd); s.box(8, 4, 13, 4, '출고', **hd); s.box(14, 4, 14, 5, '비고', **hd)
    for i, n in enumerate(['샴푸', '린스', '바디워시'] * 2):
        s.box(2 + i * 2, 5, 3 + i * 2, 5, n, **hd)
    s.h[3] = 24; s.h[4] = 22; s.h[5] = 22
    for m in MONTHS:
        r = 5 + m; s.h[r] = 22
        s.put(1, r, mname(m), ha='center', va='middle', bd=T, sz=10)
        for i, src in enumerate(['F', 'G', 'H', 'I', 'J', 'K']):
            q = 2 + i * 2
            s.put(q, r, f"={ref(mname(m), src + '35')}", ha='right', bd=T, sz=10, nf=NF0)
            s.put(q + 1, r, f'={A(q, r)}*$N$2', ha='right', bd=T, sz=10, nf=NF0)
        s.put(14, r, None, e='t', bd=T, sz=10)
    r = 18; s.h[r] = 26
    s.put(1, r, '합계', b=1, ha='center', va='middle', bd=M, sz=10)
    for q in range(2, 14):
        s.put(q, r, f'=SUM({A(q, 6)}:{A(q, 17)})', b=1, ha='right', va='middle', bd=M, sz=10, nf=NF0)
    s.put(14, r, None, bd=M)
    s.inner(1, 6, 14, 17, h='thin#BFBFBF')
    s.outline(1, 3, 14, 18, 'medium')
    # --- 월별
    for m in MONTHS:
        s = d.sheet(mname(m), orient='portrait')
        for c, w in zip(range(1, 17), [5, 11, 6, 6, 7, 6, 6, 7, 6, 6, 7, 6, 6, 7, 8, 12]): s.width(c, w)
        s.box(3, 1, 13, 1, '2026년 어메니티 일일 재고관리 대장', b=1, ha='center', va='middle', sz=13)
        s.put(16, 1, '단위: [EA]', b=1, ha='right', sz=8)
        s.h[1] = 26
        hd = dict(f=GRAY, b=1, ha='center', va='middle', bd=T, sz=8)
        s.box(1, 2, 1, 3, '구분', **hd); s.box(2, 2, 2, 3, '일자', **hd)
        for i, n in enumerate(['전월이월', '입고', '출고', '재고']): s.box(3 + i * 3, 2, 5 + i * 3, 2, n, **hd)
        s.box(15, 2, 15, 3, '검수자', **hd); s.box(16, 2, 16, 3, '비고', **hd)
        for i in range(12): s.put(3 + i, 3, ['샴푸', '린스', '바디워시'][i % 3], **hd)
        nd = calendar.monthrange(2026, m)[1]
        inp = data.get(str(m), {})
        for dd in range(1, 32):
            r = 3 + dd; s.h[r] = 15
            base = dict(bd=T, sz=8, va='middle')
            s.put(1, r, dd, b=1, ha='center', **base)
            s.put(2, r, f'2026-{m:02d}-{dd:02d}' if dd <= nd else None, b=1, ha='center', **base)
            x = inp.get(str(dd), {})
            for k in range(3):
                C, F, I, L = 3 + k, 6 + k, 9 + k, 12 + k
                if dd == 1:
                    if m == 1: s.put(C, r, 0, e='n', b=1, ha='center', nf=NFH, **base)
                    else: s.put(C, r, f"={ref(mname(m - 1), A(L, 34))}", b=1, ha='center', nf=NFH, **base)
                else: s.put(C, r, f'={A(L, r - 1)}', b=1, ha='center', nf=NFH, **base)
                s.put(F, r, x.get(str(3 + k)), e='n', ha='center', nf=NFH, **base)
                s.put(I, r, x.get(str(6 + k)), e='n', ha='center', nf=NFH, **base)
                s.put(L, r, f'={A(C, r)}+{A(F, r)}-{A(I, r)}', ha='center', nf=NFN, **base)
            s.put(15, r, x.get('검수자'), e='t', ha='left', **base)
            s.put(16, r, x.get('비고'), e='t', ha='left', **base)
        r = 35; s.h[r] = 16
        y = dict(f=YEL, b=1, bd=T, sz=8, ha='center', va='middle')
        s.put(1, r, '합계', **y); s.put(2, r, '합계', **y)
        for c in range(3, 17):
            if 6 <= c <= 11: s.put(c, r, f'=SUM({A(c, 4)}:{A(c, 34)})', nf=NFN, **y)
            else: s.put(c, r, None, **y)
        s.inner(1, 4, 16, 34, h='thin#BFBFBF', v='thin#BFBFBF')
        for c in (1, 2, 5, 8, 11, 14, 15): s.vline(c, 2, 35, 'thin')
        s.outline(1, 2, 16, 35, 'medium')
    return d.dump()

# ============================ 2. 객실 구매신청서 ============================
def buy():
    d = Doc('buy', '객실 구매신청서', '객실 구매 신청서.xlsx')
    s = d.sheet('구매신청서', orient='portrait')
    for c, w in zip(range(1, 9), [5, 4, 20, 7, 9, 9, 30, 4]): s.width(c, w)
    s.box(1, 1, 8, 1, '객   실   구   매   신   청   서', b=1, sz=24, ha='center', va='middle', bd=M); s.h[1] = 48
    s.box(1, 2, 8, 2, '(신청일자 2026년 9월 1일)', e='t', ha='right', va='middle', sz=10, bd=T); s.h[2] = 18
    hd = dict(b=1, ha='center', va='middle', bd=T, sz=9, f='#F2F2F2')
    s.box(1, 3, 2, 3, '구  분', **hd)
    for c, n in zip(range(3, 8), ['품  명', 'EA', '현재수량', '구매수량', '낱개수량']): s.put(c, 3, n, **hd)
    s.put(8, 3, None, **hd); s.h[3] = 18
    G = '#EBF1DE'; P = '#F2DCDB'; GR = '#BFBFBF'
    rows = [
        ('생 수', 'EA', 'g', '-', '구매수량 변동이 클것같아 적지 않습니다', G),
        ('각티슈', 'BOX', 61, 50, '', G), ('롤휴지', '팩', 33, 60, '', G),
        ('샴푸(그로운)', 'BOX', 'g', 'g', '1BOX=1EA   / 5리터', G), ('바디워시(그로운)', 'BOX', 'g', 'g', '1BOX=1EA   / 5리터', G), ('컨디셔너(그로운)', 'BOX', 'g', 'g', '1BOX=1EA   / 5리터', G),
        ('비누', 'BOX', 6, 12, '실제 - 1000개, 구매단위 - 750개', G), ('커피', 'BOX', 5, 10, '로스팅 코리아/ 최소 발주 6박스 상향', G),
        ('1회용 수세미', 'PKG', 5, 16, '1PK=100 / 구매예시 12EA=1200장', G), ('1회용 행주', 'BOX', 13, 18, '1BOX=6PK=180매 / 3BOX(540매)단위로 신청', G),
        ('핸드터치', 'EA', 5, 5, '', G),
        ('시트', 'EA', '-', '-', None, P), ('스프레드', 'EA', '-', '-', None, P), ('한실이불피', 'EA', '-', '-', None, P), ('요피', 'EA', '-', '-', None, P),
        ('발매트', 'EA', '-', '-', None, P), ('페이스타올', 'EA', '-', '-', None, P), ('베개피', 'EA', '-', '-', None, P),
        ('특화 시트', 'EA', '-', '-', None, None), ('특화 스프레드', 'EA', '-', '-', None, None), ('특화 베개피', 'EA', '-', '', None, None),
        ('건전지AA', 'EA', 362, 100, '낱개(1알)', None), ('건전지AAA', 'EA', 120, 400, '낱개(1알)', None), ('핸드타올', 'EA', 'g15', '', '', None),
        ('욕실화', 'EA', 2, 2, '1set : 20ea', 'b'), ('비닐봉투(객실大)', '마대', 7, 5, '', 'b'), ('비닐봉투(음식물수거용)', '마대', '-', 3, '', 'b'),
        ('비닐봉투(75L/백색)', '마대', '-', 2, '', 'b'), ('비닐봉투(110L/백색)', '마대', '-', 2, '', 'b'), ('바이오 크린콜', 'EA', 1, 3, '', None),
        ('신형 쓰레기통', 'EA', 1, 5, '1set = 5ea', 'r'), ('커피포트', 'EA', 4, 20, '', None), ('주방가위', 'EA', 8, 30, '', None),
        ('와인오프너', 'EA', 34, 60, '', None), ('쓰레기통 뚜껑', 'EA', 29, 30, '', None), ('과도', 'EA', 30, 50, '', None), ('하이토피아(주방세제)', 'EA', 5, 10, '', None),
    ]
    while len(rows) < 51: rows.append(('', '' if len(rows) == 37 else 'EA', '', '', '', None))
    for i, (nm, ea, cur, q, note, kind) in enumerate(rows):
        r = 4 + i; s.h[r] = 15; base = dict(bd=T, sz=9, va='middle')
        s.put(2, r, i + 1, ha='center', **base)
        fill = kind if kind and kind.startswith('#') else None
        s.put(3, r, nm or None, e='t', ha='center', f=fill, b=(kind == 'b'), **base)
        s.put(4, r, ea or None, e='t', ha='center', **base)
        for c, v in ((5, cur), (6, q)):
            gray = isinstance(v, str) and v.startswith('g')
            vv = v[1:] if gray else v
            if vv == '': vv = None
            if isinstance(vv, str) and vv.isdigit(): vv = int(vv)
            s.put(c, r, vv, e='n', ha='center', f=GR if gray else None, nf=NFN, **base)
        if note is not None:
            s.put(7, r, note or None, e='t', ha='left', fc='#FF0000' if kind == 'r' else None, **base)
    for c in range(3, 8): s.put(c, 55, None, bd=T, sz=9)
    s.h[55] = 15
    s.box(7, 15, 7, 24, '추가로 구매가 필요할거 같습니다.', e='t', f=YEL, ha='center', va='middle', sz=9, bd=T, w=1)
    s.box(1, 4, 1, 54, '객\n\n\n실', b=1, sz=22, ha='center', va='middle', bd=T, w=1)
    s.box(8, 4, 8, 24, '고\n정\n\n구\n매\n\n품\n목', b=1, sz=12, ha='center', va='middle', f='#0070C0', fc='#FFFF00', bd=T, w=1)
    for r in range(25, 55): s.put(8, r, None)
    # 12/16 ✔ 입고 확인 (I열, 화면에서만 — 엑셀 받기 · 올리기 · 인쇄에서 뺌: s.scr)
    s.put(9, 3, '입고\n확인', b=1, ha='center', va='middle', sz=8, f='#E2EFDA', fc='#2E7D32', w=1, bd=T)
    for r in range(4, 55): x = s.put(9, r, None, e='s', b=1, ha='center', va='middle', sz=11, fc='#2E7D32', bd=T); x['o'] = 'in'; x['cm'] = 1
    s.width(9, 6); s.opts['in'] = ['✔']; s.cmap = {'✔': {'f': '#E2EFDA', 'fc': '#2E7D32'}}; s.scr = [9]
    d.roll = {'title': ['구매신청서', 'A2'], 'memo': [], 'copy': [], 'clear': [['구매신청서', f'I{r}', None] for r in range(4, 55)], 'msg': '지금 구매신청서를 이 달 자료로 남기고, 신청일자의 달을 다음 달로 바꿉니다. 품목 · 수량은 그대로 이어서 쓰고, 입고 확인 ✔ 표시는 지웁니다.'}   # 12/16 📅 월별
    return d.dump()

# ============================ 3. 생수 입출고 ============================
def water():
    data = json.load(open(os.path.join(os.path.dirname(__file__), 'subul_att_src', 'water.json')))
    d = Doc('water', '생수 총 입출고 현황', '26년 생수 총 입출고 현황.xlsx')
    s = d.sheet('총 입출고현황', label='총괄', orient='portrait')
    for c, w in zip(range(1, 7), [7, 10, 10, 13, 10, 22]): s.width(c, w)
    hd = dict(f=GRAY, ha='center', va='middle', bd=T, sz=9)
    s.box(1, 1, 6, 1, '26년 생수 총 입출고현황', **hd); s.h[1] = 24
    for c, n in zip(range(1, 7), ['', '입고', '출고', '객실수\n(취사가능객실제외)', '실당평균', '비고']): s.put(c, 2, n, w=1, **hd)
    s.h[2] = 36
    nds = {m: (28 if m == 2 else 31) for m in MONTHS}
    for m in MONTHS:
        r = 2 + m; s.h[r] = 16; base = dict(bd=T, sz=9, va='middle')
        n = nds[m]; sr = 5 + n
        s.put(1, r, mname(m), ha='center', **base)
        s.put(2, r, None, e='n', ha='right', nf=NFH, **base)
        s.put(3, r, None, e='n', ha='right', nf=NFH, **base)
        s.put(4, r, None, e='n', ha='right', nf=NFH, **base)
        s.put(5, r, f'={A(3, r)}/{A(4, r)}', ha='center', nf='#,##0.0', **base)
        s.put(6, r, None, e='t', **base)
    r = 15; s.h[r] = 22; base = dict(bd=M, sz=9, va='middle', b=1)
    s.put(1, r, '합계', ha='center', **base)
    for c in (2, 3, 4): s.put(c, r, f'=SUM({A(c, 3)}:{A(c, 14)})', ha='right', nf=NF0, **base)
    s.put(5, r, '=C15/D15', ha='center', nf='#,##0.0', **base); s.put(6, r, None, **base)
    s.inner(1, 3, 6, 14, h='thin#BFBFBF')
    s.outline(1, 1, 6, 15, 'medium')
    for rr in range(16, 34):
        for c in range(1, 7): s.put(c, rr, None, f='#F2F2F2')
    for m in MONTHS:
        s = d.sheet(mname(m), orient='portrait')
        for c, w in zip(range(1, 10), [7, 8, 8, 8, 8, 7, 7, 18, 7]): s.width(c, w)
        s.box(1, 1, 8, 1, '2026년 생수 일일 재고관리 기록부', b=1, sz=14, ha='center', va='middle'); s.h[1] = 28
        hd = dict(b=1, ha='center', va='middle', bd=T, sz=9)
        s.box(1, 2, 1, 4, mname(m), **hd)
        s.box(2, 2, 4, 2, '창고 재고 관리', f='#FFFFCC', **hd)
        s.box(5, 2, 7, 2, '투입처 이력 관리', f='#CCFFCC', **hd)
        s.box(8, 2, 8, 4, '비고', **hd)
        s.box(2, 3, 3, 3, '전월 이월 :', f='#FFFFCC', **hd)
        o = data[str(m)]
        if m == 1: s.put(4, 3, o['carry'], e='n', f='#FFFFCC', nf=W0, **hd)
        else: s.put(4, 3, f"={ref(mname(m - 1), 'D' + str(4 + nds[m - 1]))}", f='#FFFFCC', nf=W0, **hd)
        s.box(5, 3, 7, 3, None, f='#CCFFCC', **hd)
        for c, n in zip(range(2, 8), ['입고', '출고', '재고량', '호텔형', 'VIP', '기타']): s.put(c, 4, n, **hd)
        s.h[2] = s.h[3] = s.h[4] = 16
        n = nds[m]
        for dd in range(1, n + 1):
            r = 4 + dd; s.h[r] = 15; base = dict(bd=T, sz=9, va='middle'); x = o['rows'].get(str(dd), {})
            s.put(1, r, f'{dd}일', b=1, ha='center', **base)
            s.put(2, r, x.get('입고'), e='n', ha='center', nf=W0H, **base)
            s.put(3, r, x.get('출고'), e='n', ha='center', nf=W0, **base)
            prev = 'D3' if dd == 1 else f'D{r - 1}'
            fv = f'={prev}+B{r}-C{r}'
            if m == 9 and dd == 3:   # 원본에 손으로 넣은 값 (계산하면 1000)
                fv = x.get('재고량'); d.flags.append({'sheet': mname(m), 'cell': f'D{r}', 'msg': '9월 3일 재고량: 원본 2,000 (계산하면 1,000) — 원본 값 그대로 둠'})
                s.put(4, r, fv, e='n', ha='center', nf=W0, **base)
            else: s.put(4, r, fv, ha='center', nf=W0, **base)
            for c, k in zip((5, 6, 7), ('호텔형', 'VIP', '기타')): s.put(c, r, x.get(k), e='n', ha='center', nf=W0, **base)
            nt = re.sub(r'(^| )0$', '', (x.get('note') or '')).strip()
            s.put(8, r, nt or None, e='t', ha='left', **base)
        r = 5 + n; s.h[r] = 16; base = dict(sz=9, va='middle', ha='center')
        s.put(1, r, '합계', **base)
        s.put(3, r, f'=SUM(C5:C{r - 1})', nf=W0H, **base)
        for c in (5, 6, 7): s.put(c, r, f'=SUM({A(c, 5)}:{A(c, r - 1)})', nf=W0H, **base)
        s.put(9, r, f'=C{r}-E{r}-F{r}-G{r}', nf=W0H, **base)
        s.vline(4, 2, r - 1, 'medium'); s.vline(7, 2, r - 1, 'medium')
        s.outline(1, 2, 8, r - 1, 'medium')
    return d.dump()

# ============================ 4. 냉장고 · TV ============================
TVC = {'65_LG': '#00B0F0', '43_삼성': '#8EB4E3', '50_삼성': '#92D050', '85_삼성': '#FCD5B4', '32_LG': '#EEECE1', '43_LG': '#FFFF00',
       '55_삼성': '#F2F2F2', '65_삼성': '#F79646', '43_폴라': '#B7DEE8'}
FRC = {'하이얼 대': '#FDE9D9', '하이얼 소': '#CCC0DA', '대우 대': '#FF9999', '대우 소': '#953735', '빌트인': '#DDD9C4', '레트로 오렌지': '#E6B8B7',
       '레트로 블랙': '#D9D9D9', 'LG디오스 - 대': '#D9D9D9'}
SUFCOL = {1: 2, 2: 3, 3: 4, 4: 5, 5: 7, 6: 8, 7: 10, 8: 11, 9: 12, 10: 13, 11: 14, 12: 16, 13: 17, 14: 18, 15: 19, 16: 20, 17: 21}
def tvfr():
    data = json.load(open(os.path.join(os.path.dirname(__file__), 'subul_att_src', 'tv.json')))
    d = Doc('tvfr', '냉장고 · TV 현황', '냉장고 TV.xlsx')
    for kind in ('tv', 'fr'):
        s = d.sheet('TV 현황' if kind == 'tv' else '냉장고 현황', label='TV' if kind == 'tv' else '냉장고', orient='portrait')
        vals = data[kind]; cmap = TVC if kind == 'tv' else FRC
        s.cmap = {k: ({'f': v, 'fc': '#FFFFFF'} if k == '대우 소' else {'f': v}) for k, v in cmap.items()}
        s.opts['m'] = list(cmap)
        s.width(1, 4)
        for c in range(2, 22): s.width(c, 4.2 if kind == 'tv' else 7)
        for c in (6, 9, 15): s.width(c, 1 if kind == 'tv' else 1.5)
        title = 'TV 현황' if kind == 'tv' else '냉장고 현황'
        if kind == 'tv': s.box(7, 1, 12, 1, title, b=1, sz=10, ha='center', va='middle')
        else: s.box(2, 1, 21, 1, title, b=1, sz=18, ha='center', va='middle')
        s.h[1] = 16 if kind == 'tv' else 30
        if kind == 'fr': s.put(1, 1, '완\n료\n층', b=1, sz=7, f=YEL, ha='center', va='middle', bd=T, w=1)
        fls = list(range(31, 3, -1)); r = 2
        rh, vh = (12, 13) if kind == 'tv' else (14, 26)
        for fl in fls:
            s.h[r] = rh; s.h[r + 1] = vh
            s.box(1, r, 1, r + 1, fl, b=1, sz=8, ha='center', va='middle', bd=T)
            nb = dict(b=1, sz=7 if kind == 'tv' else 10, ha='center', va='middle', bd=T)
            vb = dict(sz=6 if kind == 'tv' else 11, ha='center', va='middle', bd=T, w=1, b=(kind == 'fr'))
            def room(rno, c1, c2):
                v = vals.get(str(rno) if rno != 2901 else '2901', '')
                if rno == 2901 and kind == 'fr': v = 'LG디오스 - 대'
                lab = '2901 (PS)' if rno == 2901 else rno
                s.box(c1, r, c2, r, lab, **nb)
                cell = s.box(c1, r + 1, c2, r + 1, v or None, e='s', **vb)
                cell['o'] = 'm'; cell['cm'] = 1
                if kind == 'fr': cell['mk'] = 1
                if kind == 'fr' and str(rno) in data['marks']: cell['k'] = 1
            if fl in (31, 30):
                room(fl * 100 + 1, 2, 3); room(fl * 100 + 2, 4, 5)
                for sf in range(7, 12): room(fl * 100 + sf, SUFCOL[sf], SUFCOL[sf])
            elif fl == 29:
                room(2901, 2, 5)
                for sf in range(7, 12): room(fl * 100 + sf, SUFCOL[sf], SUFCOL[sf])
            else:
                for sf in range(1, 18):
                    k = str(fl * 100 + sf)
                    if k in vals and not (fl == 4 and sf > 9): room(fl * 100 + sf, SUFCOL[sf], SUFCOL[sf])
            r += 2
        last = r - 1
        if kind == 'tv':
            s.put(23, 1, '※ TV 넘버링 확인후 도면에 기재', b=1, fc='#FF0000', sz=10)
            models = [('32LD350', '(35인치- LG)'), ('UN43K5110BFX\nKR', '(43인치 / 삼성)'), ('43LJ56IC', '(43인치 - LG)'), ('LN40D503F7F', '삼성50인치'),
                      ('32LK330', 'LG 32'), ('UN43N50204F', '삼성 43'), ('32LX530H', 'LG 32'), ('KU55UL7030F', '삼성 55'),
                      ('32CS460', 'LG 32'), ('32LW300C', 'LG 32'), ('32LB555B', 'LG 32'), ('32LY340C', 'LG 32'),
                      ('KU50UA7000FX', '삼성 55'), ('KU50UA7000FX', '85인치-삼성'), ('KU50UA7000FX', '65인치-삼성'), ('65UQ931CONA', '65인치-LG')]
            for c in range(23, 31): s.width(c, 11)
            for i, (mdl, ds) in enumerate(models):
                rr = 2 + (i // 8) * 4; cc = 23 + i % 8
                s.box(cc, rr, cc, rr + 1, i + 1, b=1, sz=10, ha='center', va='middle', bd=T, f=GRAY)
                s.box(cc, rr + 2, cc, rr + 3, f'{mdl}\n{ds}', e='t', b=1, sz=6, ha='center', va='middle', bd=T, w=1)
            items = ['32_LG', '43_삼성', '43_LG', '50_삼성', '55_삼성', '65_삼성', '65_LG', '85_삼성']
            hd = dict(b=1, sz=8, ha='center', va='middle', bd=T, f=GRAY)
            def table(c0, r0, title, names, vals_, note=None):
                s.box(c0, r0, c0 + 1, r0, title, **hd); s.put(c0, r0 + 1, '품명', **hd); s.put(c0 + 1, r0 + 1, '수량', **hd)
                for i, n in enumerate(names):
                    rr = r0 + 2 + i
                    cl = s.put(c0, rr, n, b=1, sz=8, ha='center', va='middle', bd=T); cl['cm'] = 1
                    v = vals_[i]
                    if isinstance(v, str) and v.startswith('='): s.put(c0 + 1, rr, v, sz=8, ha='center', bd=T, nf=NF0)
                    else: s.put(c0 + 1, rr, v, e='n', sz=8, ha='center', bd=T, nf=NFN)
                    if note and note.get(n): s.put(c0 + 2, rr, note[n], e='t', sz=7)
                rr = r0 + 2 + len(names)
                s.put(c0, rr, '합계', **hd); s.put(c0 + 1, rr, f'=SUM({A(c0 + 1, r0 + 2)}:{A(c0 + 1, rr - 1)})', b=1, sz=8, ha='center', bd=T, nf=NFN)
            rng = f'$B$2:$U${last}'
            table(23, 11, '요약', items, [f'=COUNTIF({rng},"{n}")' for n in items])
            items2 = ['32_LG', '43_삼성', '43_폴라', '43_LG', '50_삼성', '55_삼성', '65_삼성', '65_LG', '85_삼성']
            table(26, 11, '전자제품 창고 재고', items2, [2, 6, 1, 0, 0, 1, 0, 4, 0], note={'43_삼성': '-> 1대 감시실 사용', '43_폴라': '-> 1대 감시실 사용'})
            table(29, 11, 'AS대기', items2, [None, 2, 1, None, None, None, None, 1, None])
        else:
            s.width(23, 11); s.width(24, 11); s.width(25, 11)
            c = s.box(23, 3, 23, 4, '하이얼 소\n교체완료\n객실', b=1, sz=8, ha='center', va='middle', w=1, bd=M, bc='#FF0000')
            s.box(24, 6, 26, 7, '2809호 신형 하이얼 소>>투입후 전원불량으로\n신형 하이얼 소 재투입', e='t', b=1, sz=8, f=YEL, ha='center', va='middle', w=1)
            for fl, nm in ((31, '아쿠아째즈'), (29, '팝'), (28, '알앤비'), (27, '핸디캡')):
                s.put(22, 2 + (31 - fl) * 2 + 1, nm, e='t', b=1, sz=7)
            s.width(22, 8)
    d.roll = {'memo': [], 'copy': [], 'clear': [], 'msg': '지금 냉장고 · TV 현황을 이 달 자료로 남깁니다 (월별에서 다시 볼 수 있어요). 내용은 그대로 이어서 씁니다.'}   # 12/16 📅 월별 (제목에 달이 없어 수불서 달을 씀)
    return d.dump()

# ============================ 5. 폐기 린넨 ============================
ITEMS = [('스프레드', 32000), ('시트', 14000), ('이불피', 23000), ('요피', 13500), ('배게솜', 9000), ('배게피', 3400), ('수건', 2330), ('발매트', 2740),
         ('걸레', None), ('행주', None), ('S/U 타올', None), ('요솜', 33000), ('요속피', 8000)]
NOTES = {1: [('26년 1월', '수건 수량 기입 오류 발생 : 캐쳐스 오염 제세탁 수량을 폐기 수량으로 오인하여 내용 수정 및 재송부')],
         2: [('26년 2월', '설날 사우나 이용객 증가로 인하여\n15일 600장 / 17일 609장 / 18일 280장 페이스타올 사우나로 이관 *총 1489장 제공\n객실 타올 폐기 수량에 적용 (오염)으로 기재')],
         3: [('3/30일', '폐기수건 186장 폐타올화')], 4: [('04월 30일', '폐기수건 641장 폐타올화')],
         6: [('26년 6월', '사우나 타올 부족으로 객실 페이스타올 사우나로 이관 *총 1050장 제공')], 10: [('10월 31일', '오염 및 폐기 수건 434장 폐타올화')]}
BLU = '#B4C6E7'; LB = '#DDEBF7'; PK = '#FCE4D6'; RS = '#E6B8B7'; OR = '#FFC000'
def linen():
    data = json.load(open(os.path.join(os.path.dirname(__file__), 'subul_att_src', 'linen.json')))
    d = Doc('linen', '폐기 린넨', '26년 폐기린넨.xlsx')
    s = d.sheet('통합', label='통합', orient='landscape')
    s.width(1, 11)
    for c in range(2, 28): s.width(c, 5.4)
    s.width(28, 8); s.width(29, 8)
    s.box(1, 1, 29, 1, '26년 폐기 린넨 통합 자료', b=1, sz=20, ha='center', va='middle'); s.h[1] = 40
    s.put(1, 2, '■ 린넨 폐기 내역', sz=8)
    hd = dict(f=BLU, ha='center', va='middle', bd=T, sz=9)
    def heads(r, price_row=None):
        for i, (n, p) in enumerate(ITEMS):
            c = 2 + i * 2
            s.box(c, r, c + 1, r, n, **hd)
            s.put(c, r + 1, '훼손', **{**hd, 'f': LB}); s.put(c + 1, r + 1, '오염', **{**hd, 'f': PK})
            if price_row: s.box(c, price_row, c + 1, price_row, p, e='n' if p else None, sz=9, ha='center', nf=NFH)
    heads(4, 3)
    s.box(1, 4, 1, 5, '날짜', **hd); s.box(28, 4, 29, 4, '전체', **hd)
    s.put(28, 5, '훼손', **{**hd, 'f': LB}); s.put(29, 5, '오염', **{**hd, 'f': PK})
    for m in MONTHS:
        r = 5 + m; s.h[r] = 15; base = dict(bd=T, sz=9, ha='center', va='middle')
        s.put(1, r, f'26년 {m}월', **base)
        for i in range(26):
            c = 2 + i
            s.put(c, r, f"={ref(mname(m), A(c, 37))}", f=LB if i % 2 == 0 else PK, nf=NFN, **base)
        s.put(28, r, '=' + '+'.join(A(2 + i * 2, r) for i in range(13)), nf=NFN, **base)
        s.put(29, r, '=' + '+'.join(A(3 + i * 2, r) for i in range(13)), nf=NFN, **base)
    # 년 수량합계 18~20
    s.box(1, 18, 1, 20, '년 수량합계', f=RS, ha='center', va='middle', bd=T, sz=10)
    heads(18)
    s.put(28, 18, '훼손', **{**hd, 'f': LB}); s.put(29, 18, '오염', **{**hd, 'f': PK})
    # heads() 가 19행에 훼손/오염 을 쓰므로 합계 숫자로 덮어씀
    for c in range(2, 30):
        s.put(c, 19, f'=SUM({A(c, 6)}:{A(c, 17)})', b=1, sz=9, ha='center', va='middle', bd=T, nf=NFN)
    for i in range(14):
        c = 2 + i * 2
        s.box(c, 20, c + 1, 20, f'={A(c, 19)}+{A(c + 1, 19)}', b=1, sz=10, ha='center', va='middle', bd=T, f=RS, nf=NFN)
    s.h[18] = 15; s.h[19] = 15; s.h[20] = 18
    rows = [(21, '월 수량평균', OR, lambda c: f'={A(c, 20)}/6', 11, NFN),
            (22, '년 금액합계', RS, None, 9, NF0), (23, '월 금액평균', OR, lambda c: f'={A(c, 22)}/6', 9, NF0)]
    for r, lab, fill, fn, sz, nf in rows:
        s.h[r] = 18
        s.put(1, r, lab, f=fill, b=1, ha='center', va='middle', bd=T, sz=9)
        for i in range(14):
            c = 2 + i * 2
            if r == 22:
                v = f'={A(c, 20)}*{A(c, 3)}' if i < 13 else '=' + '+'.join(A(2 + j * 2, 22) for j in range(13))
            else: v = fn(c)
            s.box(c, r, c + 1, r, v, b=1, sz=sz, ha=('center' if r == 21 else 'right'), va='middle', bd=T, f=fill, nf=nf)
    d.flags.append({'sheet': '통합', 'cell': 'B21', 'msg': '월 수량평균 · 월 금액평균은 원본 식대로 ÷6 (6개월 기준) 입니다'})
    for m in MONTHS:
        s = d.sheet(mname(m), orient='landscape')
        s.width(1, 11)
        for c in range(2, 28): s.width(c, 5.4)
        s.width(28, 8); s.width(29, 8)
        s.put(1, 1, '■ 린넨 폐기 내역', sz=8)
        for i, (n, p) in enumerate(ITEMS):
            c = 2 + i * 2
            s.box(c, 2, c + 1, 2, f"={ref('통합', A(c, 3))}" if p else None, sz=9, ha='center', nf=NFH)
            s.box(c, 3, c + 1, 3, n, **hd)
            s.put(c, 4, '훼손', **{**hd, 'f': LB}); s.put(c + 1, 4, '오염', **{**hd, 'f': PK})
        s.box(1, 3, 1, 4, '날짜', **hd); s.box(28, 3, 29, 3, '전체', **hd)
        s.put(28, 4, '훼손', **{**hd, 'f': LB}); s.put(29, 4, '오염', **{**hd, 'f': PK})
        nd = calendar.monthrange(2026, m)[1]; rows = data[str(m)]['rows']
        for dd in range(1, 32):
            r = 4 + dd; s.h[r] = 14; base = dict(bd=T, sz=9, ha='center', va='middle')
            s.put(1, r, f'2026-{m:02d}-{dd:02d}' if dd <= nd else None, **base)
            x = rows.get(str(dd), {})
            for i in range(26):
                s.put(2 + i, r, x.get(str(i)), e='n', f=LB if i % 2 == 0 else PK, fc='#FF0000' if i % 2 else None, nf=NFH, **base)
            s.put(28, r, '=' + '+'.join(A(2 + i * 2, r) for i in range(13)), nf=NFN, **base)
            s.put(29, r, '=' + '+'.join(A(3 + i * 2, r) for i in range(13)), nf=NFN, **base)
        s.box(1, 36, 1, 37, '합계', f=RS, ha='center', va='middle', bd=T, sz=10)
        for i, (n, p) in enumerate(ITEMS):
            c = 2 + i * 2
            s.box(c, 36, c + 1, 36, n, **hd)
        for c in range(2, 28): s.put(c, 37, f'=SUM({A(c, 5)}:{A(c, 35)})', sz=9, ha='center', va='middle', bd=T, nf=NFN)
        s.box(28, 36, 29, 37, None, bd=T)
        s.put(1, 38, '금액', f=RS, ha='center', va='middle', bd=T, sz=9)
        for i, (n, p) in enumerate(ITEMS):
            c = 2 + i * 2
            s.box(c, 38, c + 1, 38, f'=({A(c, 37)}+{A(c + 1, 37)})*{A(c, 2)}' if p else 0, f=RS, sz=8, ha='right', va='middle', bd=T, nf=NF0)
        s.box(28, 38, 29, 38, '=' + '+'.join(A(2 + i * 2, 38) for i in range(13)), f=RS, sz=8, ha='right', va='middle', bd=T, nf=NF0)
        s.h[36] = s.h[37] = 14; s.h[38] = 15
        hd2 = dict(f=BLU, ha='center', va='middle', bd=T, sz=9)
        s.put(1, 40, '일자', **hd2); s.box(2, 40, 17, 40, '폐기 수량 관련 특이사항', **hd2); s.box(18, 40, 29, 40, '첨부', **hd2); s.h[40] = 30
        nts = NOTES.get(m, [])
        for k in range(4):
            r = 41 + k; s.h[r] = 48
            dt, tx = nts[k] if k < len(nts) else (None, None)
            s.put(1, r, dt, e='t', ha='center', va='middle', bd=T, sz=9, w=1)
            s.box(2, r, 17, r, tx, e='t', ha='center', va='middle', bd=T, sz=9, w=1)
            s.box(18, r, 29, r, None, e='t', ha='center', va='middle', bd=T, sz=9, w=1)
    return d.dump()

# ============================ 사우나 6. 소모품 세부결산 ============================
def sauna_so():
    items = json.load(open(os.path.join(os.path.dirname(__file__), 'subul_att_src', 'sauna_so.json')))
    d = Doc('sso', '사우나 소모품 세부결산', '사우나 소모품.xlsx')
    s = d.sheet('소모품', orient='portrait')
    for c, w in zip(range(1, 13), [5, 22, 9, 7, 10, 7, 10, 7, 10, 7, 10, 16]): s.width(c, w)
    s.box(1, 1, 11, 1, '26년 11월 소모품 세부결산 (단가변동 물품 익월 제외 예정)', b=1, sz=12, ha='center', va='middle'); s.h[1] = 24
    hd = dict(b=1, sz=9, ha='center', va='middle', bd=T)
    s.box(1, 2, 1, 3, 'NO', **hd); s.box(2, 2, 2, 3, '품목', **hd); s.box(3, 2, 3, 3, '단가', **hd)
    for i, t in enumerate(['전월이월', '당월입고', '당월출고', '당월재고']):
        s.box(4 + i * 2, 2, 5 + i * 2, 2, t, **hd); s.put(4 + i * 2, 3, '수량', **hd); s.put(5 + i * 2, 3, '금액', **hd)
    s.h[2] = s.h[3] = 15
    roll_copy = []; roll_clear = []
    for k, x in enumerate(items):
        r = 4 + k; s.h[r] = 26 if 25 <= x['no'] <= 30 else 16
        base = dict(bd=T, sz=8, va='middle')
        s.put(1, r, x['no'], b=1, ha='center', **base)
        s.put(2, r, x['nm'], e='t', b=1, ha='center', **base)
        pr = x['pr']; pr = int(pr) if pr == int(pr) else pr
        s.put(3, r, pr, e='n', ha='right', nf='#,##0.0' if isinstance(pr, float) else NFN, **base)
        for j, key in enumerate(['q0', 'q1', 'q2']):
            q = x[key]; q = int(q) if q is not None else None
            s.put(4 + j * 2, r, q, e='n', ha='center', nf=NF0, **base)
            s.put(5 + j * 2, r, f'={A(4 + j * 2, r)}*C{r}', ha='right', nf=NF0, **base)
        s.put(10, r, f'=D{r}+F{r}-H{r}', ha='center', nf=NF0, **base)
        s.put(11, r, f'=J{r}*C{r}', ha='right', nf=NF0, **base)
        s.put(12, r, x['note'] or None, e='t', sz=8, va='middle')
        roll_copy.append(['소모품', f'J{r}', f'D{r}']); roll_clear += [['소모품', f'F{r}', None], ['소모품', f'H{r}', None]]
    r = 4 + len(items); s.h[r] = 24; last = r - 1
    s.box(1, r, 3, r, '합  계', b=1, sz=13, ha='center', va='middle', bd=T)
    for c in range(4, 12): s.put(c, r, f'=SUM({A(c, 4)}:{A(c, last)})', b=1, sz=10 if c % 2 == 0 else 11, ha='right' if c % 2 else 'center', va='middle', bd=T, nf=NF0)
    s.put(12, r, 4986660, e='n', b=1, sz=11, ha='right', va='middle', nf=NF0)
    s.outline(1, 2, 11, r, 'medium'); s.hline(3, 1, 11, 'medium'); s.hline(last, 1, 11, 'medium')
    d.roll = {'title': ['소모품', 'A1'], 'memo': [['소모품', f'K{r}', f'L{r}']], 'copy': roll_copy, 'clear': roll_clear}
    return d.dump()

# ============================ 사우나 7. 저장품(소모성) 세부결산 ============================
TOWEL = 1570   # 원본 금액 5,204,550 ÷ 3,315장
def sauna_st():
    d = Doc('sst', '사우나 저장품 세부결산', '사우나 저장품.xlsx')
    s = d.sheet('저장품', orient='landscape')
    for c, w in zip(range(1, 10), [5, 20, 12, 12, 12, 18, 14, 18, 11]): s.width(c, w)
    s.box(1, 1, 8, 1, '26년 11월 저장품(소모성) 세부 결산', b=1, sz=13, ha='center', va='middle'); s.h[1] = 24
    hd = dict(b=1, sz=10, ha='center', va='middle', bd=T)
    rc, rl = [], []
    def heads(r, names):
        s.box(1, r, 1, r + 1, 'NO', **hd); s.box(2, r, 2, r + 1, '품명', **hd)
        for i, n in enumerate(names):
            c = 3 + i
            if n in ('금액', '비고'): s.box(c, r, c, r + 1, n, **{**hd, 'b': 0})
            else: s.put(c, r, n, **hd); s.put(c, r + 1, '수량', **hd)
        s.h[r] = s.h[r + 1] = 15
    # 표 1
    heads(2, ['전월이월', '당월입고', '당월출고', '파손으로 인한 불용처리', '재고수량'])
    s.box(8, 2, 8, 3, '비고', **hd)
    t1 = [('드라이기', None), ('목욕의자', 3), ('도끼빗', 2), ('신사빗', 3), ('롤빗', 2), ('모래시계', 2), ('빨래바구니', 4), ('바구니', 5)]
    for i, (n, q) in enumerate(t1):
        r = 4 + i; s.h[r] = 14; base = dict(bd=T, sz=9, va='middle')
        s.put(1, r, i + 1, b=1, ha='center', **base); s.put(2, r, n, e='t', b=1, ha='center', **base)
        s.put(3, r, q, e='n', ha='right', nf=NF0, **base); s.put(4, r, None, e='n', ha='right', nf=NF0, **base)
        s.put(5, r, 0, e='n', ha='right', nf=NF0, **base); s.put(6, r, None, e='n', ha='right', nf=NF0, **base)
        s.put(7, r, f'=C{r}+D{r}-E{r}-F{r}', ha='right', nf=NF0, **base); s.put(8, r, None, e='t', **base)
        rc.append(['저장품', f'G{r}', f'C{r}']); rl += [['저장품', f'D{r}', None], ['저장품', f'E{r}', 0], ['저장품', f'F{r}', None]]
    s.outline(1, 2, 8, 11, 'medium')
    s.box(9, 4, 9, 11, '창고내\n실재고\n기준으로\n출고', b=1, sz=9, ha='center', va='middle', w=1)
    s.put(8, 12, '[단위:EA]', sz=9, ha='right')
    # 표 2 · 3
    def towel(r0, title, names, note, vals, memo_note):
        s.box(1, r0, 8, r0, title, b=1, sz=12, ha='center', va='middle', bd=T); s.h[r0] = 20
        heads(r0 + 1, names + ['금액', '비고'])
        for i, (n, v) in enumerate(zip(['페이스(면)타올', '사우나 도크매트(小)', '사우나 도크매트(大)'], vals)):
            r = r0 + 3 + i; s.h[r] = 20; base = dict(bd=T, sz=10, va='middle')
            s.put(1, r, i + 1, b=1, ha='center', **base); s.put(2, r, n, e='t', b=1, ha='center', **base)
            for j in range(3): s.put(3 + j, r, v[j], e='n', b=(r0 > 15), ha='right', nf=NF0, **base)
            s.put(6, r, f'=C{r}+D{r}-E{r}', b=(r0 > 15), ha='right', nf=NF0, **base)
            s.put(7, r, f'=F{r}*{TOWEL}' if i == 0 else 0, e=None if i == 0 else 'n', b=(r0 > 15), ha='right', nf=NF0, **base)
            rc.append(['저장품', f'F{r}', f'C{r}']); rl.extend([['저장품', f'D{r}', 0 if v[1] == 0 else None], ['저장품', f'E{r}', 0 if v[2] == 0 else None]])
        s.box(8, r0 + 3, 8, r0 + 5, memo_note, e='t', b=(r0 > 15), sz=10, ha='center', va='middle', bd=T, w=1)
        r = r0 + 6; s.h[r] = 16
        s.box(1, r, 2, r, '합계', b=1, sz=10, ha='center', va='middle', bd=T)
        for c in range(3, 7): s.put(c, r, f'=SUM({A(c, r0 + 3)}:{A(c, r0 + 5)})', b=1, sz=10, ha='right', va='middle', bd=T, nf=NF0)
        s.put(7, r, None, bd=T); s.put(8, r, None, bd=T)
        s.outline(1, r0, 8, r, 'medium'); s.hline(r0 + 2, 1, 8, 'medium'); s.hline(r - 1, 1, 8, 'medium')
        return r
    towel(13, '사우나 타올 관리 (창고 재고 기준)', ['전월이월', '당월입고', '당월출고', '재고수량'], None,
          [(0, 0, 0), (0, None, None), (0, None, None)], '창고 실 적재 기준')
    end = towel(21, '사우나 타올 관리 (실 운영수량 기준)', ['전월이월', '입고 (분출)', '출고 (폐기)', '현운영수량'], None,
          [(2580, 1050, 315), (5, None, None), (9, None, None)], '사우나 재고\n캐쳐스 세탁\n전체 포함한\n운영수량')
    s.box(3, end + 1, 6, end + 1, '※ 분출 항목은 객실 타올 제공', b=1, sz=9, ha='center', va='middle')
    for rr in (end + 1, end + 2):
        for c in (1, 2, 7, 8): s.put(c, rr, None, f='#F7F7F7')
    d.flags.append({'sheet': '저장품', 'cell': 'G24', 'msg': '페이스타올 금액 = 수량 × 1,570원 (원본 금액 5,204,550 ÷ 3,315장으로 계산한 단가)'})
    d.roll = {'title': ['저장품', 'A1'], 'memo': [], 'copy': rc, 'clear': rl}
    return d.dump()

# ============================ 8. 고객 대여물품 (12/16) ============================
# 원본: 26년_11월_대여물품_마감_자료.xlsx (시트 '종합' · '11월' 전수조사). 큰 틀은 그대로 두고 손으로 두 번 적던 것만 줄임:
#   · 전수조사 '보유확인' 칸 = O 대신 보관 장소(25F · 15F · 14F · B4)를 골라 넣음 → 종합의 적재장소 수량이 저절로 셈
#   · '객실 대여' 칸에 적은 곳: 지원팀 · 미화 · 식음 · 주방 · 사우나가 들어가면 '사우나, 미화 지원팀, 식음', 나머지는 '객실(대여중)'
#   · 'A/S대기' O → 'A/S 진행 중' 과 고장(a/s대기) · 총 운영 수량 = 적재장소 합 + 폐기 · 가용 = 총 − 고장 − 폐기
#   · 번호 없는 품목(멀티탭 · 선풍기)과 폐기 수량은 종합에 직접 적음
RENT_UNITS = [   # (블록 제목, 종합 품목, 첫 번호, 칸 수, 있는 번호 수, {번호: 보관}, {번호: 대여처}, {번호: A/S}, 비고)
    ('스틱청소기\n( 구형 )', '스틱청소기', 1, 12, 3, {1: '14F', 2: '14F', 3: '14F'}, {}, {}, '1, 2, 3번\n14F 창고 보관 중'),
    ('스틱청소기\n( 신형 )', '스틱청소기', 1, 12, 5, {i: '14F' for i in range(1, 6)}, {}, {}, '1, 2, 3, 4, 5번\n14F 창고 보관 중'),
    ('온수매트', '온수매트', 1, 12, 12, {i: '15F' for i in (1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12)}, {}, {7: 'O'},
     '1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12번\n15F 창고 보관 중 / 7번 시설 전기팀\n에서 A/S 보내놓았습니다.'),
    ('제습기 \n( 구형 )\n( 10, 16L )', '제습기', 1, 12, 11, {i: '15F' for i in (1, 2, 4, 6, 7, 9, 10)}, {3: '2F 주방', 5: '지원팀', 8: '지원팀', 11: 'PLT 안방'}, {},
     '1, 2, 4, 6, 7, 9, 10번 15F 창고 보관\n3번 2F 주방, 11번 PLT 안 방\n5, 8번 지원팀 '),
    ('제습기\n( 신형 )\n( 12L )', '제습기', 13, 12, 8, {13: '15F', 14: '15F', 15: '15F', 16: '15F', 17: 'B4', 18: 'B4', 19: 'B4', 20: 'B4'}, {}, {},
     '13, 14, 15, 16번 15F 창고 보관 중\n17, 18, 19, 20번 B4 전자 제품 창고 '),
    ('냉장고', '냉장고', 1, 12, 5, {3: '25F', 4: '25F', 5: '25F'}, {1: '총지배인님', 2: '미화팀'}, {},
     '1번 1405호 총지배인님 객실\n2번 미화팀 사무실 \n3, 4, 5번 25F 린넨실 보관 중'),
    ('전자레인지', '전자레인지', 1, 12, 6, {1: '25F', 3: '25F', 4: '25F', 5: '25F'}, {2: '총지배인님', 6: '2F 식음'}, {},
     ' 2번 1405호 총지배인님 객실\n 6번 2F 식음 ( 직원 식당 ) 대여\n 1, 3, 4, 5번 25F 린넨실 보관 중'),
    ('스팀다리미', '스팀다리미', 1, 12, 9, {i: '15F' for i in range(1, 10)}, {}, {}, '1, 2, 3, 4, 5, 6, 7, 8, 9번 \n15F 창고 보관 중'),
    ('범보의자\n( 아기용 )', '범보의자', 1, 12, 5, {1: '15F', 2: '15F'}, {3: '2808호', 4: '2604호'}, {}, '1, 2번 15F 창고 보관 중\n3번 2808호, 4번 2604호 대여 중'),
]
RENT_ROWS = [6, 12, 18, 25, 31, 37, 43, 49, 55]
DEPT = ['지원팀', '미화', '식음', '주방', '사우나']
LOCS = ['25F', '15F', '14F', 'B4']
AUTO = '#EEF5FF'    # 자동 계산 칸 (전수조사에서 셈)
def rent():
    d = Doc('rent', '고객 대여물품', '고객 대여물품 마감 자료.xlsx')
    # ---------- 시트 2: 전수조사 (원본 '11월') ----------
    u = d.sheet('전수조사', label='전수 조사', orient='portrait')
    u.opts['loc'] = LOCS; u.opts['ox'] = ['O']
    for c, w in zip(range(1, 20), [11.6, 7.1, 3] + [5.2] * 12 + [7, 7.1, 7, 7]): u.width(c, w)
    hd = dict(b=1, sz=9, ha='center', va='middle', bd=T)
    u.box(3, 1, 10, 2, '대여물품 전수 조사 ', b=1, sz=16, ha='center', va='middle', bd=M)
    u.box(3, 3, 6, 3, '점검 일자 : 26년 12월 1일', e='t', sz=9, ha='center', va='middle', bd=T)
    u.box(7, 3, 10, 3, '점검자 : 박성현', e='t', sz=9, ha='center', va='middle', bd=T)
    for c0, nm in ((13, '기안'), (15, '심의'), (17, '결재')):
        u.box(c0, 1, c0 + 1, 1, nm, sz=9, ha='center', va='middle', bd=T, f='#F2F2F2')
        u.box(c0, 2, c0 + 1, 3, None, e='t', sz=9, ha='center', va='middle', bd=T)
    u.h[2] = 18; u.h[3] = 18
    u.box(2, 5, 17, 5, '※ 보유확인 = 보관 장소(25F · 15F · 14F · B4)를 고르면 종합 시트 수량이 저절로 바뀌어요.  객실 대여 = 객실은 호수 · 부서는 지원팀 · 미화 · 식음처럼', sz=8, fc='#1F5FD0', va='middle', w=1)
    u.h[5] = 24
    blocks = []
    for (title, item, n0, ncol, nhave, have, rent_, asv, memo), r in zip(RENT_UNITS, RENT_ROWS):
        u.box(1, r, 3, r + 1, '구분', f='#F2F2F2', **hd)
        u.box(4, r, 15, r, '넘버링', f='#F2F2F2', **hd)
        u.box(16, r, 19, r + 1, '비고', f='#F2F2F2', **hd)
        u.box(1, r + 2, 1, r + 4, title, b=1, sz=9, ha='center', va='middle', bd=T, w=1)
        for i, lab in enumerate(('보유확인', 'A/S대기', '객실 대여')):
            u.box(2, r + 2 + i, 3, r + 2 + i, lab, sz=8, ha='center', va='middle', bd=T, f=['#FFFFFF', '#FFF2CC', '#E2EFDA'][i])
        for k in range(ncol):
            no = n0 + k; c = 4 + k; gone = k >= nhave
            u.put(c, r + 1, no, **{**hd, 'f': '#A6A6A6' if gone else '#F2F2F2'})
            g = '#A6A6A6' if gone else None
            x = u.put(c, r + 2, have.get(no), e='s', sz=8, b=1, ha='center', va='middle', bd=T, f=g, fc='#1F5FD0'); x['o'] = 'loc'
            x = u.put(c, r + 3, asv.get(no), e='s', sz=9, b=1, ha='center', va='middle', bd=T, f=g, fc='#C00000'); x['o'] = 'ox'
            u.put(c, r + 4, rent_.get(no), e='t', sz=6.5, ha='center', va='middle', bd=T, f=g, w=1)
        u.box(16, r + 2, 19, r + 4, memo, e='t', sz=7, ha='center', va='middle', bd=T, w=1)
        for rr in range(r, r + 5): u.h[rr] = 15
        u.h[r + 4] = 20
        u.outline(1, r, 19, r + 4, 'medium')
        blocks.append((item, r))
    # ---------- 시트 1: 종합 ----------
    s = d.sheet('종합', label='종합', orient='landscape')
    for c, w in zip(range(1, 20), [4, 4.2, 10.6] + [8.4] * 15 + [22]): s.width(c, w)
    s.box(1, 1, 15, 2, '26년 11월 고객 대여 물품 운영 현황', b=1, sz=16, ha='center', va='middle')
    MONTH_ITEMS = [(1, '스틱청소기', 1, 12, None), (2, '스팀다리미', 1, 12, None), (3, '멀티탭', 1, 12, None), (4, '온수매트', 1, 12, '#FCE4D6'),
                   (5, '선풍기', 4, 10, '#DDEBF7'), (6, '제습기', 5, 9, '#DDEBF7'), (7, '냉장고', 1, 12, None), (8, '전자레인지', 1, 12, None)]
    th = dict(b=1, sz=9, ha='center', va='middle', bd=T, f='#F2F2F2')
    s.box(1, 3, 2, 3, '구분', **th)
    for m in range(1, 13): s.put(2 + m, 3, f'{m}월', **th)
    for no, nm, m1, m2, fill in MONTH_ITEMS:
        r = 3 + no
        s.put(1, r, no, b=1, sz=9, ha='center', va='middle', bd=T)
        for m in range(1, 13):
            on = m1 <= m <= m2
            s.put(2 + m, r, nm if on else None, e='t', sz=8, ha='center', va='middle', bd=T, f=fill if on else None)
    s.box(2, 4, 2, 9, '일\n반\n투\n숙', b=1, sz=8, ha='center', va='middle', bd=T, w=1)
    s.box(2, 10, 2, 11, '장\n기\n투\n숙', b=1, sz=8, ha='center', va='middle', bd=T, w=1)
    s.put(16, 7, '< 매월 기본 투입물품리스트', sz=9, b=1)
    s.outline(1, 3, 14, 11, 'medium')
    # 아래 표
    s.box(1, 14, 3, 15, '구분', **th)
    s.box(4, 14, 10, 14, '적재장소', **th)
    LOCN = ['25F 린넨실', '15F 창고', '14F 창고', 'B4 전자제품\n창고', '객실(대여중)', '사우나, 미화\n지원팀, 식음', 'A/S 진행 중']
    for i, n in enumerate(LOCN): s.put(4 + i, 15, n, **{**th, 'sz': 8, 'w': 1})
    s.h[15] = 28
    red = dict(b=1, sz=10, ha='center', va='middle', bd=T, f='#FF0000', fc='#FFFFFF')
    for c0, nm in ((11, '총 운영 수량'), (13, '고장(a/s대기)'), (15, '폐기(a/s 불가)'), (17, '가용 수량')): s.box(c0, 14, c0 + 1, 15, nm, w=1, **red)
    SUM_ITEMS = [('스틱청소기', {}, 3), ('스팀다리미', {}, 3), ('멀티탭', {5: 13, 8: 1}, 6), ('온수매트', {}, 0), ('선풍기', {5: 29, 8: 1}, 16),
                 ('제습기', {}, 0), ('범보의자', {}, 0), ('냉장고', {}, 0), ('전자레인지', {}, 0)]
    def rng(r, k): return f"'전수조사'!D{r + 2 + k}:O{r + 2 + k}"
    for i, (nm, manual, waste) in enumerate(SUM_ITEMS):
        r = 16 + i; s.h[r] = 17
        s.put(1, r, i + 1, b=1, sz=9, ha='center', va='middle', bd=T)
        s.put(3, r, nm, b=1, sz=9, ha='center', va='middle', bd=T)
        bl = [br for it, br in blocks if it == nm]
        base = dict(sz=10, b=1, ha='center', va='middle', bd=T, nf=NFH)
        for k in range(7):
            c = 4 + k
            if not bl: s.put(c, r, manual.get(c), e='n', **base); continue
            if k < 4: f = '+'.join(f'COUNTIF({rng(br, 0)},"{LOCS[k]}")' for br in bl)
            elif k == 4: f = '+'.join(f'COUNTA({rng(br, 2)})' + ''.join(f'-COUNTIF({rng(br, 2)},"*{w}*")' for w in DEPT) for br in bl)
            elif k == 5: f = '+'.join('+'.join(f'COUNTIF({rng(br, 2)},"*{w}*")' for w in DEPT) for br in bl)
            else: f = '+'.join(f'COUNTIF({rng(br, 1)},"O")' for br in bl)
            s.put(c, r, '=' + f, **{**base, 'f': AUTO})
        s.box(11, r, 12, r, f'=SUM(D{r}:J{r})+O{r}', **{**base, 'nf': NFN, 'f': AUTO})
        s.box(13, r, 14, r, f'=J{r}', **{**base, 'nf': NFN, 'f': AUTO})
        s.box(15, r, 16, r, waste, e='n', **{**base, 'nf': NFN})
        s.box(17, r, 18, r, f'=K{r}-M{r}-O{r}', **{**base, 'nf': NFN, 'fc': '#1F5FD0', 'f': AUTO})
    s.box(2, 16, 2, 22, '일\n반\n투\n숙', b=1, sz=8, ha='center', va='middle', bd=T, w=1)
    s.box(2, 23, 2, 24, '장\n기\n투\n숙', b=1, sz=8, ha='center', va='middle', bd=T, w=1)
    s.put(19, 20, '* 선풍기 전 층 린넨실 배분', e='t', sz=9, b=1)
    s.outline(1, 14, 18, 24, 'medium')
    s.box(1, 26, 18, 26, '파란 칸 = 전수조사 시트에서 저절로 세는 칸 (고치려면 전수조사의 보유확인 · A/S대기 · 객실 대여를 고치세요) / 흰 칸 = 직접 적는 칸 (번호 없는 멀티탭 · 선풍기, 폐기 수량)', sz=8, fc='#1F5FD0', va='middle', w=1)
    s.h[26] = 22
    d.sheets = [s, u]   # 종합이 먼저 (원본 순서)
    d.flags.append({'sheet': '종합', 'cell': 'Q19', 'msg': '온수매트 7번이 A/S 중이라 가용 수량이 11 (원본 12 → 고장(a/s대기) 칸이 0으로 돼 있었음)'})
    d.flags.append({'sheet': '종합', 'cell': 'K22', 'msg': '범보의자: 원본 종합은 5대(15F 3대)인데 전수조사에는 4대만 적혀 있음 → 5번 보관 장소를 전수조사에서 골라 주세요'})
    d.roll = {'title': ['종합', 'A1'], 'memo': [], 'copy': [], 'clear': []}
    return d.dump()

# ============================ 9. 린넨 재고조사 (12/16) ============================
# 원본: 린넨 재고 회전량 조사 엑셀 ('데이터입력(원본)' · '린넨 회전량 조사 현황'). 값 = 2026.11.28 조사 (출력물 PDF 2장)
#   · 사용자가 적는 곳은 '데이터 입력' 시트 한 장 (객실 세팅 · 린넨실 · 캐쳐스 2줄 · 창고 보유 · 조사일 · 특이사항)
#   · '회전량 현황' 은 전부 식 — 충족/부족 · 기준 충족 품목 수 · 최저 회전량 · 필요 수량이 저절로
#   · 월 마감 이월: 제목 달 +1, 린넨실 · 캐쳐스 숫자 0 으로, 조사일 비움 (객실 세팅 · 창고 보유는 그대로) — 10/24 요청
LNV_ITEMS = ['시트', '패드', '스프레드피', '스프레드솜', '이불피', '이불솜', '요피', '요솜', '배개피', '배개솜', '페이스타올', '발매트', '걸레', '행주',
             '시트\n(뮤직룸)', '패드\n(뮤직룸)', '스프레드피\n(뮤직룸)', '스프레드솜\n(뮤직룸)', '베개피\n(뮤직룸)']
LNV_ROOM = [466, 466, 466, 466, 714, 714, 714, 714, 1621, 1621, 2093, 418, 0, 0, 30, 30, 30, 30, 60]
LNV_LINEN = [902, 160, 994, 30, 1152, 74, 1236, 200, 2920, 45, 2292, 706, 0, 0, 56, 15, 65, 6, 83]
LNV_C1 = [327, 8, 286, 0, 271, 8, 165, 0, 903, 9, 2220, 290, 0, 0, 22, 0, 27, 0, 30]
LNV_C2 = [309, 0, 303, 0, 334, 0, 293, 0, 1155, 2, 1890, 406, 0, 0, 14, 0, 15, 0, 11]
LNV_STORE = [0] * 19
LNV_REF = [('시트', 466, '침대368실, 트윈49실*2'), ('패드', 466, '침대368실, 트윈49실*2'), ('스프레드피', 466, '침대368실, 트윈49실*2'), ('스프레드솜', 466, '침대368실, 트윈49실*2'),
           ('이불피', 714, '침대객실347실*2, 키즈5실*1, plt&로얄5실*3 / 8~22층5호, 23,24층 특화객실 제외'), ('이불솜', 714, '침대객실347실*2, 키즈5실*1, plt&로얄5실*3 / 8~22층5호, 23,24층 특화객실 제외'),
           ('요피', 714, '침대객실347실*2, 키즈5실*1, plt&로얄5실*3 / 8~22층5호, 23,24층 특화객실 제외'), ('요솜', 714, '침대객실347실*2, 키즈5실*1, plt&로얄5실*3 / 8~22층5호, 23,24층 특화객실 제외'),
           ('배게피', 1621, '4인셋팅382실*4, 2인셋팅30실*2, plt5개, 로얄4실*7'), ('배게솜', 1621, '4인셋팅382실*4, 2인셋팅30실*2, plt5개, 로얄4실*7'), ('발매트', 418, '객실 당 1개 세팅, PLT 2개')]
DI = '데이터입력'
def lnv():
    d = Doc('lnv', '린넨 재고조사', '린넨 재고 회전량 조사.xlsx')
    NAVY = '#1F3864'; HB = '#B4C6E7'; INP = '#FFF2CC'; CALC = '#EEF5FF'; GRN = '#E2EFDA'
    # ---------- 시트 1: 데이터 입력 ----------
    s = d.sheet(DI, label='데이터 입력', orient='landscape')
    s.width(1, 13); [s.width(c, 9.2) for c in range(2, 21)]; s.width(21, 2); s.width(22, 9); s.width(23, 6); s.width(24, 44)
    s.box(1, 1, 11, 1, '■ 2026년 11월 린넨 재고 조사 — 417실 기준(뮤직룸 분할) · 이 시트의 숫자만 갱신', b=1, sz=13, va='middle')
    s.box(12, 1, 13, 1, '조사일', b=1, sz=10, ha='center', va='middle', bd=T, f=HB)
    s.box(14, 1, 15, 1, '2026.11.28', e='t', b=1, sz=10, ha='center', va='middle', bd=T, f=INP)
    s.h[1] = 30
    hd = dict(b=1, sz=9, ha='center', va='middle', bd=T, f=HB, w=1)
    s.put(1, 2, '구분', **hd)
    for i, n in enumerate(LNV_ITEMS): s.put(2 + i, 2, n, **hd)
    s.h[2] = 34
    lab = dict(b=1, sz=9, ha='center', va='middle', bd=T)
    rows = [(3, '객실\n(1회전 세팅)', LNV_ROOM, None), (4, '린넨실', LNV_LINEN, INP), (5, '캐쳐스', LNV_C1, INP), (6, None, LNV_C2, INP), (9, '창고 보유\n(신품)', LNV_STORE, None)]
    for r, nm, vals, fill in rows:
        if nm: s.put(1, r, nm, **{**lab, 'f': '#FFFF00' if fill else None, 'w': 1})
        for i, v in enumerate(vals): s.put(2 + i, r, v, e='n', sz=10, ha='center', va='middle', bd=T, nf=NFN, f=fill)
    s.box(1, 5, 1, 6, '캐쳐스\n(외주 2일분)', **{**lab, 'f': '#FFFF00', 'w': 1})
    for r, nm, f_, nf, fill in ((7, '운영 합계', 'SUM({c}3:{c}6)', NFN, HB), (8, '운영 회전량', 'IF({c}3=0,"",{c}7/{c}3)', '0.00', None),
                               (10, '총 합계', '{c}7+{c}9', NFN, GRN), (11, '총 회전량\n(창고분 포함)', 'IF({c}3=0,"",{c}10/{c}3)', '0.00', None)):
        s.put(1, r, nm, **{**lab, 'f': fill, 'w': 1})
        for i in range(19):
            c = col(2 + i); s.put(2 + i, r, '=' + f_.format(c=c), b=1, sz=10, ha='center', va='middle', bd=T, nf=nf, f=fill or CALC)
    for r in range(3, 12): s.h[r] = 24
    s.h[11] = 30
    s.outline(1, 2, 20, 11, 'medium'); s.vline(15, 2, 11, 'medium')
    # 목표 회전 기준 필요 수량
    s.box(1, 13, 13, 13, '■ 목표 회전 기준 필요 수량  (목표 수량 = 객실 세팅 × 목표 회전 / 필요 수량 = 목표 − 현재 총 합계, 0 이하면 충족)', b=1, sz=10, va='middle')
    NEED = [('시트', 'B', 4.5), ('스프레드피', 'D', 4.5), ('이불피', 'F', 4.5), ('요피', 'H', 4.5), ('배개피', 'J', 4.5), ('페이스타올', 'L', 4.5), ('발매트', 'M', 4.5),
            ('시트\n(뮤직룸)', 'P', 5), ('패드\n(뮤직룸)', 'Q', 5), ('스프레드피\n(뮤직룸)', 'R', 5), ('스프레드솜\n(뮤직룸)', 'S', 5), ('베개피\n(뮤직룸)', 'T', 5)]
    hy = dict(b=1, sz=9, ha='center', va='middle', bd=T, f='#FFE699', w=1)
    s.put(1, 14, '구분', **hy)
    for i, (n, c, tgt) in enumerate(NEED):
        q = 2 + i
        s.put(q, 14, n, **hy)
        s.put(q, 15, tgt, e='n', sz=10, ha='center', va='middle', bd=T, nf='0.0')
        s.put(q, 16, f'=ROUND({c}3*{col(q)}15,1)', sz=10, ha='center', va='middle', bd=T, nf='#,##0.0', f=CALC)
        s.put(q, 17, f'={c}10', sz=10, ha='center', va='middle', bd=T, nf=NFN, f=CALC)
        x = s.put(q, 18, f'={col(q)}16-{col(q)}17', b=1, sz=10, ha='center', va='middle', bd=T, nf='#,##0.0;"잉여 "#,##0.0;"0"', f='#FFFF00')
    for r, n in ((15, '목표 회전'), (16, '목표 수량'), (17, '현재 (총 합계)'), (18, '필요 수량')): s.put(1, r, n, **{**lab, 'f': '#FFFF00' if r == 18 else None})
    s.h[14] = 34
    for r in range(15, 19): s.h[r] = 22
    s.outline(1, 14, 13, 18, 'medium'); s.vline(8, 14, 18, 'medium')
    # 특이사항
    s.box(1, 20, 13, 20, '■ 린넨 재고 관련 특이사항', b=1, sz=10, va='middle')
    s.put(1, 21, '품목', **hd); s.box(2, 21, 16, 21, '특이사항', **hd); s.box(17, 21, 20, 21, '일자', **hd)
    for r in range(22, 27):
        s.put(1, r, None, e='t', sz=9, ha='center', va='middle', bd=T)
        s.box(2, r, 16, r, None, e='t', sz=9, va='middle', bd=T)
        s.box(17, r, 20, r, None, e='t', sz=9, ha='center', va='middle', bd=T)
        s.h[r] = 20
    s.outline(1, 21, 20, 26, 'medium')
    # 오른쪽: 객실 1회전 세팅 기준 (참고)
    s.box(22, 2, 24, 2, '객실 1회전 세팅 기준 (참고)', b=1, sz=9, ha='center', va='middle', bd=T, f='#F2F2F2')
    for i, (n, q, memo) in enumerate(LNV_REF):
        r = 3 + i
        s.put(22, r, n, b=1, sz=8, va='middle', bd=T); s.put(23, r, q, sz=8, ha='center', va='middle', bd=T, nf=NFN); s.put(24, r, memo, sz=7, va='middle', bd=T, w=1)
    s.box(1, 28, 20, 28, '노란 칸 = 조사 때 적는 칸 (린넨실 · 캐쳐스 · 조사일) / 흰 칸 = 바뀔 때만 (객실 세팅 · 창고 보유 · 목표 회전) / 파란 칸 = 저절로 계산.  월 마감 이월을 누르면 린넨실 · 캐쳐스 숫자가 0 으로 바뀌고 제목의 달이 다음 달로 넘어가요.', sz=8, fc='#1F5FD0', va='middle', w=1)
    s.h[28] = 28

    # ---------- 시트 2: 회전량 현황 ----------
    u = d.sheet('회전량 현황', label='회전량 현황', orient='portrait')
    for c, w in zip(range(1, 11), [16, 10, 10, 11, 10, 10, 10, 10, 8, 10]): u.width(c, w)
    u.box(1, 1, 10, 1, '린넨 재고 회전량 조사 현황', b=1, sz=16, ha='center', va='middle', bb=M); u.h[1] = 34
    u.put(1, 2, '기준일', b=1, sz=9, ha='center', va='middle', fc='#8A93A6')
    u.box(2, 2, 3, 2, f"='{DI}'!N1", b=1, sz=9, ha='left', va='middle', fc='#8A93A6')
    u.box(4, 2, 10, 2, '417실(뮤직룸 특화객실 분할 포함)  ·  해운대 권장 회전량 4.5회전 (페이스타올 · 뮤직룸 소품 5회전)', b=1, sz=9, va='middle', fc='#8A93A6')
    kh = dict(sz=8, ha='center', va='middle', bd=T, f='#F2F2F2', fc='#595959')
    kv = dict(b=1, sz=14, ha='center', va='middle', bd=T)
    for c0, t in ((1, '권장 회전량'), (3, '기준 충족 품목'), (5, '최저 회전량'), (7, '창고 신품 보유'), (9, '부족 품목 (뮤직룸 포함)')): u.box(c0, 4, c0 + 1, 4, t, **kh)
    u.box(1, 5, 2, 6, '4.5회전', **{**kv, 'fc': '#1F5FD0'})
    u.box(3, 5, 4, 6, '=COUNTIF(J11:J22,"충족")', **{**kv, 'nf': '0" / 7 품목"'})
    u.box(5, 5, 6, 6, '=MIN(H11:H22)', **{**kv, 'fc': '#C00000', 'nf': '0.00"회전"'})
    u.box(7, 5, 8, 6, f"=COUNTIF('{DI}'!B9:T9,\">0\")", **{**kv, 'fc': '#2E7D32', 'nf': '0" 품목"'})
    u.box(9, 5, 10, 6, '=COUNTIF(J11:J22,"부족")+COUNTIF(J27:J31,"부족")', **{**kv, 'fc': '#C00000', 'nf': '0" 품목"'})
    u.h[4] = 18; u.h[5] = 18; u.h[6] = 18
    th = dict(b=1, sz=8, ha='center', va='middle', bd=T, f=NAVY, fc='#FFFFFF', w=1)
    HEAD = ['품목', '객실\n(1회전 세팅)', '린넨실\n재고', '캐쳐스\n(외주 2일분)', '운영합계', '운영회전량', '창고보유\n(신품)', '총회전량', '목표\n회전', '상태']
    u.cmap = {'충족': {'f': '#E2EFDA', 'fc': '#2E7D32'}, '부족': {'f': '#FDE9E7', 'fc': '#C00000'}}
    def table(r0, title, items):
        u.box(1, r0, 10, r0, title, b=1, sz=10, va='middle', bl='thick#1F5FD0'); u.h[r0] = 20
        for i, n in enumerate(HEAD): u.put(1 + i, r0 + 1, n, **th)
        u.h[r0 + 1] = 28
        for k, (nm, c, tgt) in enumerate(items):
            r = r0 + 2 + k; u.h[r] = 17
            b = dict(sz=9, ha='center', va='middle', bd=T)
            u.put(1, r, nm, **{**b, 'ha': 'left', 'b': 1})
            u.put(2, r, f"='{DI}'!{c}3", nf=NFN, **b)
            u.put(3, r, f"='{DI}'!{c}4", nf=NFN, **b)
            u.put(4, r, f"='{DI}'!{c}5+'{DI}'!{c}6", nf=NFN, **b)
            u.put(5, r, f"='{DI}'!{c}7", nf=NFN, **{**b, 'b': 1})
            u.put(6, r, f"='{DI}'!{c}8", nf='0.00', **b)
            u.put(7, r, f"='{DI}'!{c}9", nf=NFN, **b)
            u.put(8, r, f"='{DI}'!{c}11", nf='0.00', **{**b, 'b': 1, 'f': CALC})
            if tgt is None:
                u.put(9, r, '해당없음', **{**b, 'sz': 7, 'fc': '#8A93A6'}); u.put(10, r, '해당없음', **{**b, 'sz': 7, 'fc': '#8A93A6'})
            else:
                u.put(9, r, tgt, nf='0.0', **{**b, 'fc': '#8A93A6'})
                x = u.put(10, r, f'=IF(H{r}>=I{r},"충족","부족")', **{**b, 'b': 1}); x['cm'] = 1
        u.inner(1, r0 + 2, 10, r0 + 1 + len(items), h='thin#BFBFBF')
        u.outline(1, r0 + 1, 10, r0 + 1 + len(items), 'medium')
        return r0 + 2 + len(items)
    CORE = [('시트', 'B', 4.5), ('패드', 'C', None), ('스프레드피', 'D', 4.5), ('스프레드솜', 'E', None), ('이불피', 'F', 4.5), ('이불솜', 'G', None),
            ('요피', 'H', 4.5), ('요솜', 'I', None), ('배게피', 'J', 4.5), ('배게솜', 'K', None), ('페이스타올', 'L', 5), ('발매트', 'M', 4.5)]
    MUSIC = [('시트(뮤직룸)', 'P', 5), ('패드(뮤직룸)', 'Q', 5), ('스프레드피(뮤직룸)', 'R', 5), ('스프레드솜(뮤직룸)', 'S', 5), ('배게피(뮤직룸)', 'T', 5)]
    r = table(9, '전체 품목 운영 회전량 현황  (핵심 12개 품목)', CORE)          # 11~22
    u.box(1, r, 10, r, '※ 패드 · 스프레드솜 · 이불솜 · 요솜 · 배게솜(충전재)은 외피 대비 교체 주기가 길어 별도 회전목표를 두지 않음(해당없음)  ·  걸레 · 행주는 조사 데이터 없음(추후 도입 예정)', sz=7, fc='#8A93A6', va='middle', w=1); u.h[r] = 22
    r = table(25, '뮤직룸 특화 린넨 현황  (5개 품목 · 목표 5회전)', MUSIC)        # 27~31
    # 과부족
    r0 = 33
    u.box(1, r0, 10, r0, '회전목표 기준 과부족 분석  (목표수량 대비 현재보유 · 목표 회전은 데이터 입력 시트에서)', b=1, sz=10, va='middle', bl='thick#1F5FD0'); u.h[r0] = 20
    for i, n in enumerate(['품목', '목표 회전', '목표수량', '현재보유', '과부족', '상태']): u.put(1 + i, r0 + 1, n, **th)
    u.h[r0 + 1] = 22
    NEEDN = ['시트', '스프레드피', '이불피', '요피', '배게피', '페이스타올', '발매트', '시트(뮤직룸)', '패드(뮤직룸)', '스프레드피(뮤직룸)', '스프레드솜(뮤직룸)', '배게피(뮤직룸)']
    for k, nm in enumerate(NEEDN):
        r = r0 + 2 + k; q = col(2 + k); u.h[r] = 17
        b = dict(sz=9, ha='center', va='middle', bd=T)
        u.put(1, r, nm, **{**b, 'ha': 'left', 'b': 1})
        u.put(2, r, f"='{DI}'!{q}15", nf='0.0', **{**b, 'fc': '#8A93A6'})
        u.put(3, r, f"='{DI}'!{q}16", nf='#,##0.0', **b)
        u.put(4, r, f"='{DI}'!{q}17", nf=NFN, **b)
        u.put(5, r, f"='{DI}'!{q}18", nf='#,##0.0;"잉여 "#,##0.0;"0"', **{**b, 'b': 1, 'f': CALC})
        x = u.put(6, r, f'=IF(E{r}<=0,"충족","부족")', **{**b, 'b': 1}); x['cm'] = 1
    u.inner(1, r0 + 2, 6, r0 + 13, h='thin#BFBFBF'); u.outline(1, r0 + 1, 6, r0 + 13, 'medium')
    d.flags.append({'sheet': DI, 'cell': 'L9', 'msg': '페이스타올 창고 신품: 9월 조사 1,600매 → 11월 조사 0매 (출력물 기준). 신품이 남아 있으면 L9 에 적어 주세요.'})
    d.flags.append({'sheet': DI, 'cell': 'P3', 'msg': '뮤직룸 객실 세팅 수량이 9월 20 · 베개피 40 → 11월 30 · 베개피 60 으로 바뀌어 있어요 (출력물 기준).'})
    clear = [[DI, f'{col(c)}{r}', 0] for r in (4, 5, 6) for c in range(2, 21)] + [[DI, 'N1', None]]
    # 12/16 📈 월별 누적: 달마다 총 합계 · 총 회전량 (목표 미달은 빨강) / seed = 앱 전 엑셀 자료 (기준일 2026.9.18 '데이터입력(원본)')
    SEP = {3: [466, 466, 466, 466, 714, 714, 714, 714, 1621, 1621, 2093, 418, 0, 0, 20, 20, 20, 20, 40],
           4: [1391, 160, 1405, 30, 2264, 74, 2182, 204, 6020, 45, 3576, 1021, 0, 0, 27, 15, 34, 12, 80],
           5: [321, None, 191, 0, 193, 0, 151, 0, 803, 0, 1410, 223, 0, 0, 11, None, 13, None, 25],
           6: [None] * 12 + [0, 0] + [None] * 5,
           9: [0] * 10 + [1600] + [0] * 8}
    sv = {f'{col(2 + i)}{r}': v for r, vals in SEP.items() for i, v in enumerate(vals)}
    sv['N1'] = '2026.9.18'; sv['A1'] = '■ 2026년 9월 린넨 재고 조사 — 417실 기준(뮤직룸 분할) · 이 시트의 숫자만 갱신'
    SUMC = [('시트', 'B', 4.5), ('스프레드피', 'D', 4.5), ('이불피', 'F', 4.5), ('요피', 'H', 4.5), ('배개피', 'J', 4.5), ('페이스타올', 'L', 5), ('발매트', 'M', 4.5),
            ('시트(뮤)', 'P', 5), ('패드(뮤)', 'Q', 5), ('스프레드피(뮤)', 'R', 5), ('스프레드솜(뮤)', 'S', 5), ('베개피(뮤)', 'T', 5)]
    d.roll = {'title': [DI, 'A1'], 'memo': [], 'copy': [], 'clear': clear,
              'sum': {'label': '월별 누적', 'sheet': DI, 'date': 'N1', 'cols': [[n, f'{c}10', f'{c}11', t] for n, c, t in SUMC]},
              'seed': [{'mon': '2026년 9월', 'at': '2026-09-18', 'v': {DI: sv}}],
              'msg': '린넨실 · 캐쳐스 숫자를 모두 0 으로 바꾸고 조사일을 비웁니다. 객실 세팅 · 창고 보유 · 목표 회전 · 특이사항은 그대로 둡니다.'}
    return d.dump()

if __name__ == '__main__':
    for f in (amenity, buy, water, tvfr, linen, sauna_so, sauna_st, rent, lnv):
        d = f(); print(d['id'], [ (s['name'], len(s['cells'])) for s in d['sheets']][:3], len(d['styles']), os.path.getsize(f"{OUT}/{d['id']}.json"))
