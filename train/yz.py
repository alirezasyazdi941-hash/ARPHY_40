"""مدل Alireza Yazdi LM با NumPy: بارگذاری، توکن‌سازی، رفت، برگشت، خروجی int8. بدون وابستگی دیگر."""
import json, re
import numpy as np

K1, C2 = 0.7978845608, 0.044715

def load(root):
    meta = json.load(open(root + '/alireza-yazdi-mini.json', encoding='utf8'))
    buf = open(root + '/alireza-yazdi-mini.bin', 'rb').read()
    P = {}
    for t in meta['tensors']:
        n = int(np.prod(t['shape']))
        if t['dtype'] == 'f32':
            P[t['name']] = np.frombuffer(buf, '<f4', n, t['offset']).astype(np.float32)
        else:
            q = np.frombuffer(buf, np.int8, n, t['offset']).reshape(t['shape']).astype(np.float32)
            s = np.frombuffer(buf, '<f4', t['shape'][0], t['scaleOffset'])
            P[t['name']] = (q * s[:, None]).astype(np.float32)
    return meta, P

def save(meta, P, root):
    """همان چیدمان فایل اصلی؛ کوانتش int8 با یک مقیاس برای هر سطر"""
    size = max(t['scaleOffset'] + 4 * t['shape'][0] if t['dtype'] == 'i8' else t['offset'] + 4 * int(np.prod(t['shape'])) for t in meta['tensors'])
    old = len(open(root + '/alireza-yazdi-mini.bin', 'rb').read())
    out = bytearray(max(size, old))
    for t in meta['tensors']:
        x = P[t['name']]
        if t['dtype'] == 'f32':
            out[t['offset']:t['offset'] + 4 * x.size] = x.astype('<f4').tobytes()
        else:
            s = np.maximum(np.abs(x).max(axis=1), 1e-8) / 127
            q = np.clip(np.rint(x / s[:, None]), -127, 127).astype(np.int8)
            out[t['offset']:t['offset'] + q.size] = q.tobytes()
            out[t['scaleOffset']:t['scaleOffset'] + 4 * s.size] = s.astype('<f4').tobytes()
    open(root + '/alireza-yazdi-mini.bin', 'wb').write(bytes(out))

class Tok:
    def __init__(self, meta):
        self.map, self.drop = meta['norm']['map'], set(meta['norm']['drop'])
        self.rank = {(a, b): i for i, (a, b) in enumerate(meta['merges'])}
        self.bytes = [bytes([i]) for i in range(256)]
        for a, b in meta['merges']:
            self.bytes.append(self.bytes[a] + self.bytes[b])
        self.re = re.compile(meta['split'])
        self.cache = {}
    def encode(self, text):
        text = ''.join(self.map.get(c, c) for c in text if c not in self.drop)
        out = []
        for w in self.re.findall(text):
            if w not in self.cache:
                ids = list(w.encode('utf8'))
                while len(ids) > 1:
                    r, i = min((self.rank.get((ids[i], ids[i + 1]), 1 << 30), i) for i in range(len(ids) - 1))
                    if r == 1 << 30: break
                    ids[i:i + 2] = [256 + r]
                self.cache[w] = ids
            out += self.cache[w]
        return out
    def decode(self, ids):
        return b''.join(self.bytes[i] for i in ids if i < len(self.bytes)).decode('utf8', 'replace')

def rms(x, w):
    k = 1 / np.sqrt((x * x).mean(-1, keepdims=True) + 1e-5)
    return x * k * w, (x, k, w)

def rms_back(g, c):
    x, k, w = c
    gy = g * w
    dw = (g * x * k).reshape(-1, x.shape[-1]).sum(0)
    return gy * k - x * (k ** 3) * (gy * x).mean(-1, keepdims=True), dw

def forward(P, ids, L=4, H=4):
    """ids: (B, T) → logits (B, T, V) و حافظه‌ی برگشت"""
    B, T = ids.shape
    x = P['wte'][ids] + P['wpe'][:T]
    E = x.shape[-1]; hd = E // H
    mask = np.triu(np.full((T, T), -1e9, np.float32), 1)
    cache = []
    for l in range(L):
        b = f'b{l}.'
        h1, c1 = rms(x, P[b + 'ln1'])
        qkv = h1 @ P[b + 'qkv'].T
        q, k, v = (qkv[..., i * E:(i + 1) * E].reshape(B, T, H, hd).transpose(0, 2, 1, 3) for i in range(3))
        a = q @ k.transpose(0, 1, 3, 2) / np.sqrt(hd) + mask
        a -= a.max(-1, keepdims=True); np.exp(a, out=a); a /= a.sum(-1, keepdims=True)
        o = (a @ v).transpose(0, 2, 1, 3).reshape(B, T, E)
        x = x + o @ P[b + 'proj'].T
        h2, c2 = rms(x, P[b + 'ln2'])
        u = h2 @ P[b + 'fc'].T
        th = np.tanh(K1 * (u + C2 * u * u * u))
        g = 0.5 * u * (1 + th)
        x = x + g @ P[b + 'mproj'].T
        cache.append((c1, h1, q, k, v, a, o, c2, h2, u, th, g))
    h, cf = rms(x, P['lnf'])
    return h @ P['wte'].T, (ids, cache, cf, h)

def loss_and_grad(P, ids, target, weight, L=4, H=4):
    logits, (_, cache, cf, h) = forward(P, ids, L, H)
    B, T, V = logits.shape
    p = logits - logits.max(-1, keepdims=True); np.exp(p, out=p); p /= p.sum(-1, keepdims=True)
    n = weight.sum()
    picked = np.take_along_axis(p, target[..., None], -1)[..., 0]
    loss = float(-(np.log(picked + 1e-9) * weight).sum() / n)
    np.put_along_axis(p, target[..., None], (picked - 1)[..., None], -1)
    p *= (weight / n)[..., None].astype(np.float32)
    G = {}
    G['wte'] = p.reshape(-1, V).T @ h.reshape(-1, h.shape[-1])
    gx, G['lnf'] = rms_back(p @ P['wte'], cf)
    E = gx.shape[-1]; hd = E // H
    flat = lambda a: a.reshape(-1, a.shape[-1])
    for l in range(L - 1, -1, -1):
        b = f'b{l}.'
        c1, h1, q, k, v, a, o, c2, h2, u, th, g = cache[l]
        G[b + 'mproj'] = flat(gx).T @ flat(g)
        gg = gx @ P[b + 'mproj']
        du = 0.5 * (1 + th) + 0.5 * u * (1 - th * th) * K1 * (1 + 3 * C2 * u * u)
        gu = gg * du
        G[b + 'fc'] = flat(gu).T @ flat(h2)
        g2, G[b + 'ln2'] = rms_back(gu @ P[b + 'fc'], c2)
        gx = gx + g2
        G[b + 'proj'] = flat(gx).T @ flat(o)
        go = (gx @ P[b + 'proj']).reshape(B, T, H, hd).transpose(0, 2, 1, 3)
        ga = go @ v.transpose(0, 1, 3, 2)
        gv = a.transpose(0, 1, 3, 2) @ go
        gs = a * (ga - (ga * a).sum(-1, keepdims=True)) / np.sqrt(hd)
        gq = gs @ k
        gk = gs.transpose(0, 1, 3, 2) @ q
        gqkv = np.concatenate([z.transpose(0, 2, 1, 3).reshape(B, T, E) for z in (gq, gk, gv)], -1)
        G[b + 'qkv'] = flat(gqkv).T @ flat(h1)
        g1, G[b + 'ln1'] = rms_back(gqkv @ P[b + 'qkv'], c1)
        gx = gx + g1
    np.add.at(G['wte'], ids, gx)
    G['wpe'] = np.zeros_like(P['wpe']); G['wpe'][:T] = gx.sum(0)
    return loss, G
