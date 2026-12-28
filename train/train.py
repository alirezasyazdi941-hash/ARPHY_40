"""چرخه‌ی خودکار: سنجش ← آموزش ← سنجش ← فقط اگر بهتر شد پذیرفتن.
   python3 train/train.py [دقیقه]   (از ریشه‌ی پروژه؛ نقطه‌ی بازیابی در train/ckpt.npz، اجرای دوباره ادامه می‌دهد)
   آزمون پنهان: عبارت‌بندی «X یعنی چه؟» که نه در آموزش است و نه در انتخاب مدل."""
import os, sys, json, time, random, difflib, shutil
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import yz

CTX = 160

def data(meta, tk):
    rows = [json.loads(l) for l in open(ROOT + '/alireza-yazdi-atlas-train.jsonl', encoding='utf8') if l.strip()]
    base = [(r['q'][:-len(' چیست؟')], r['a']) for r in rows if r['q'].endswith(' چیست؟') and not r['q'].startswith(('کاربرد', 'محدودیت', 'دربارهٔ'))]
    syn = json.load(open(ROOT + '/lex-fa-syn.json', encoding='utf8'))['entries']
    syn = [(w, s[0]) for w, s in syn if len(s[0]) < 80]
    r = random.Random(7); r.shuffle(base); r.shuffle(syn)
    ask = lambda q: f'پرسش: {q}\nپاسخ:'
    src = lambda q, a: f'منبع: {a}\nپرسش: {q}\nپاسخ:'
    train = [(ask(x['q']), x['a']) for x in rows] * 3
    for t, a in base:
        train += [(ask(f'{t} چیه؟'), a), (ask(f'{t} را تعریف کن.'), a), (ask(f'دربارهٔ {t} بگو.'), a), (src(f'{t} چیست؟', a), a)]
    train += [(ask(f'مترادف {w} چیست؟'), s) for w, s in syn]
    sets = {
        'dev': [(ask(f'منظور از {t} چیست؟'), a) for t, a in base[:40]],
        'test': [(ask(f'{t} یعنی چه؟'), a) for t, a in base[40:80]],
        'known': [(ask(f'{t} چیست؟'), a) for t, a in base[80:110]],
        'source': [(src(f'{t} یعنی چه؟', a), a) for t, a in base[110:130]],
        'syn': [(ask(f'هم‌معنی {w} چیست؟'), s) for w, s in syn[:40]],
        'syndev': [(ask(f'برای {w} مترادف بگو.'), s) for w, s in syn[40:80]],
    }
    # حفظ گفت‌وگوهای قبلی: جواب مدل اصلی (ذخیره‌شده پیش از آموزش) دوباره آموزش داده می‌شود
    chat = json.load(open(HERE + '/chat-replay.json', encoding='utf8'))
    train += [(ask(q), a) for q, a in chat[20:]] * 4
    sets['chat'] = [(ask(q), a) for q, a in chat[:20]]  # بیرون از بازآموزی
    enc = lambda p, a: ([meta['bos']] + tk.encode(p), tk.encode(' ' + a) + [meta['eos']])
    train = [e for e in (enc(*x) for x in train) if len(e[0]) + len(e[1]) <= CTX]
    return train, sets

def evaluate(P, meta, tk, items, maxnew=70):
    """رمزگشایی حریصانه؛ درست = شباهت نویسه‌ای بیش از ۰٫۸"""
    prompts = [[meta['bos']] + tk.encode(p) for p, _ in items]
    out = [[] for _ in items]
    order = sorted(range(len(items)), key=lambda i: len(prompts[i]))
    for s in range(0, len(order), 10):
        live = order[s:s + 10]
        for _ in range(maxnew):
            if not live: break
            seqs = [prompts[i] + out[i] for i in live]
            T = max(map(len, seqs))
            x = np.zeros((len(seqs), T), np.int64)
            for j, q in enumerate(seqs): x[j, :len(q)] = q
            lg = yz.forward(P, x)[0]
            nxt = [int(lg[j, len(q) - 1].argmax()) for j, q in enumerate(seqs)]
            keep = []
            for i, t in zip(live, nxt):
                if t != meta['eos'] and len(prompts[i]) + len(out[i]) < 380:
                    out[i].append(t); keep.append(i)
            live = keep
    norm = lambda t: ' '.join(tk.decode(tk.encode(t)).split())
    sim = [difflib.SequenceMatcher(None, norm(tk.decode(o).split('\nپرسش')[0]), norm(a)).ratio() for o, (_, a) in zip(out, items)]
    return sum(v > 0.8 for v in sim), len(items), float(np.mean(sim))

def make_replay(P, meta, tk):
    phrases = json.load(open(ROOT + '/nader-lex.json', encoding='utf8'))
    qs = []
    for p in phrases:
        base = p.get('base') if isinstance(p, dict) else None
        if isinstance(base, dict) and base.get('fa'): qs.append(base['fa'])
    qs = list(dict.fromkeys(qs))[:120]
    prompts = [[meta['bos']] + tk.encode(f'پرسش: {q}\nپاسخ:') for q in qs]
    pairs = []
    for q, ids in zip(qs, prompts):
        out = []
        for _ in range(40):
            t = int(yz.forward(P, np.array([ids + out]))[0][0, -1].argmax())
            if t == meta['eos']: break
            out.append(t)
        a = tk.decode(out).split('\nپرسش')[0].strip()
        if a: pairs.append((q, a))
    json.dump(pairs, open(HERE + '/chat-replay.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)

def report(P, meta, tk, sets, names):
    res = {n: evaluate(P, meta, tk, sets[n]) for n in names}
    print('  ' + ' | '.join(f'{n} {c}/{t} (شباهت {m:.2f})' for n, (c, t, m) in res.items()), flush=True)
    return res

GUARD = ('dev', 'known', 'source', 'chat')
WATCH = GUARD + ('syndev',)

def acceptable(r, before):
    """هیچ مهارت قبلی بیش از ۲ مورد عقب نرود"""
    return all(r[n][0] >= before[n][0] - 2 for n in GUARD)

score = lambda r: sum(r[n][2] for n in WATCH) / len(WATCH)

def main(minutes):
    meta, P = yz.load(ROOT); tk = yz.Tok(meta)
    if not os.path.exists(HERE + '/chat-replay.json'): make_replay(P, meta, tk)
    train, sets = data(meta, tk)
    print(f'{len(train)} نمونه‌ی آموزشی، {sum(len(a)+len(b) for a, b in train)} توکن', flush=True)
    print('پیش از آموزش:'); before = report(P, meta, tk, sets, sets)
    start = {k: v.copy() for k, v in P.items()}
    best, best_score = start, score(before)
    ck = HERE + '/ckpt.npz'
    m = {k: np.zeros_like(v) for k, v in P.items()}; v = {k: np.zeros_like(x) for k, x in P.items()}; step = 0
    if os.path.exists(ck):
        z = np.load(ck); P = {k: z['p.' + k] for k in P}; m = {k: z['m.' + k] for k in m}; v = {k: z['v.' + k] for k in v}; step = int(z['step'])
        print('ادامه از گام', step)
    rng = random.Random(step + 1)
    t0 = t_eval = time.time(); losses = []; batches = []
    while time.time() - t0 < minutes * 60:
        if not batches:
            pool = train[:]; rng.shuffle(pool); pool.sort(key=lambda e: (len(e[0]) + len(e[1])) // 16)
            batches = [pool[i:i + 16] for i in range(0, len(pool), 16)]; rng.shuffle(batches)
        b = batches.pop()
        T = max(len(a) + len(c) for a, c in b) - 1
        x = np.zeros((len(b), T), np.int64); y = x.copy(); w = np.zeros((len(b), T), np.float32)
        for j, (a, c) in enumerate(b):
            s = a + c; n = len(s) - 1
            x[j, :n] = s[:-1]; y[j, :n] = s[1:]; w[j, :n] = 0.1; w[j, len(a) - 1:n] = 1
        loss, G = yz.loss_and_grad(P, x, y, w); losses.append(loss); step += 1
        lr = 6e-4 * min(1, step / 100)
        gn = np.sqrt(sum(float((g * g).sum()) for g in G.values()))
        clip = min(1, 1 / (gn + 1e-9))
        for k, g in G.items():
            g = g * clip
            m[k] = 0.9 * m[k] + 0.1 * g; v[k] = 0.99 * v[k] + 0.01 * g * g
            P[k] -= lr * (m[k] / (1 - 0.9 ** step)) / (np.sqrt(v[k] / (1 - 0.99 ** step)) + 1e-8) + (lr * 0.01 * P[k] if P[k].ndim == 2 else 0)
        if step % 50 == 0:
            print(f'گام {step} خطا {np.mean(losses[-50:]):.3f} زمان {time.time()-t0:.0f}s', flush=True)
        if time.time() - t_eval > 360 or time.time() - t0 >= minutes * 60:
            np.savez(ck, step=step, **{'p.' + k: x for k, x in P.items()}, **{'m.' + k: x for k, x in m.items()}, **{'v.' + k: x for k, x in v.items()})
            r = report(P, meta, tk, sets, WATCH)
            if acceptable(r, before) and score(r) > best_score: best, best_score = {k: x.copy() for k, x in P.items()}, score(r); print('  بهتر شد؛ نگه داشته شد', flush=True)
            t_eval = time.time()
    if best is start:
        print('هیچ دوری بهتر از مدل اصلی نبود؛ فایل مدل تغییر نکرد.'); return
    for f in ('.bin', '.json'):
        if not os.path.exists(HERE + '/original' + f): shutil.copy(ROOT + '/alireza-yazdi-mini' + f, HERE + '/original' + f)
    yz.save(meta, best, ROOT)
    print('پس از آموزش و کوانتش int8 (همان فایلی که برنامه می‌خواند):')
    report(yz.load(ROOT)[1], meta, tk, sets, sets)

if __name__ == '__main__':
    main(float(sys.argv[1]) if len(sys.argv) > 1 else 30)
