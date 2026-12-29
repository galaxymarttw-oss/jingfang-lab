#!/usr/bin/env python3
"""真人演出 × 古籍意象交錯剪輯（漢代場景 × 明劇美學）
單一資料源：voice_plan.json（台詞／角色／時間軸／鏡頭組）
→ 字幕卡、鏡頭調度、配音對軸全部讀同一份資料，台詞與劇情不會各說各話。
鏡頭池 11 支（3 支影片＋8 支劇照運鏡），每支以 cursor 連續推進，
相鄰段落不重複取同一畫面起點；片尾固定署名 我把中醫玩活了 經方研習室。
用法：python3 render_live.py --out <path.mp4>
"""
import argparse, json, os, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
LIVE = HERE / 'live'
W, H, FPS = 768, 1344, 24
FFMPEG = os.environ.get('FFMPEG') or subprocess.check_output(
    [sys.executable, '-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())']
).decode().strip()

FONT_CANDIDATES = [
    '/System/Library/Fonts/PingFang.ttc',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
]
SERIF_CANDIDATES = [
    '/System/Library/Fonts/Songti.ttc',
    '/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc',
    '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc',
]


def font(size, serif=False, bold=False):
    cands = (SERIF_CANDIDATES if serif else []) + FONT_CANDIDATES
    for p in cands:
        if os.path.exists(p):
            for idx in (1, 0) if bold else (0, 1):
                try:
                    return ImageFont.truetype(p, size, index=idx)
                except Exception:
                    pass
    return ImageFont.load_default()


def wrap(draw, text, fnt, max_w):
    lines = []
    for para in str(text).split('\n'):
        cur = ''
        for ch in para:
            trial = cur + ch
            if draw.textlength(trial, font=fnt) > max_w and cur:
                lines.append(cur)
                cur = ch
            else:
                cur = trial
        lines.append(cur)
    return lines


def text_block(draw, text, x, y, max_w, fnt, fill, line_gap=14, align='left',
               stroke=0, stroke_fill=None):
    for ln in wrap(draw, text, fnt, max_w):
        w = draw.textlength(ln, font=fnt)
        xx = x if align == 'left' else (x + (max_w - w) / 2)
        draw.text((xx, y), ln, font=fnt, fill=fill,
                  stroke_width=stroke, stroke_fill=stroke_fill)
        y += draw.textbbox((0, 0), ln, font=fnt)[3] + line_gap
    return y


def rgba(c, a=255):
    return tuple(c) + (a,)


PAPER = (232, 224, 208)
SEAL = (150, 52, 42)
GOLD = (188, 158, 106)
SLATE = (128, 148, 158)


def overlay_png(path, draw_fn):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(im))
    im.save(path)


def vignette(d, strength=125):
    for y in range(H):
        if y < 460:
            a = int(strength * (1 - y / 460) ** 1.5)
        elif y > 820:
            a = int((strength + 20) * ((y - 820) / (H - 820)) ** 1.3)
        else:
            continue
        d.line([(0, y), (W, y)], fill=(8, 14, 18, a))


def header(d, act, title, sub):
    d.rectangle([46, 62, 104, 120], outline=rgba(SEAL, 220), width=2)
    d.text((58, 70), '劇', font=font(30, serif=True, bold=True), fill=rgba(SEAL, 235))
    d.text((122, 66), title, font=font(31, serif=True), fill=rgba(PAPER, 235),
           stroke_width=1, stroke_fill=(0, 0, 0, 140))
    d.line([(122, 112), (W - 46, 112)], fill=rgba(GOLD, 95), width=1)
    d.text((122, 122), act + '　·　' + sub, font=font(20), fill=rgba(GOLD, 215),
           stroke_width=1, stroke_fill=(0, 0, 0, 120))


def speaker(d, name):
    d.line([(46, 944), (46 + 26 + len(name) * 28, 944)], fill=rgba(SEAL, 215), width=2)
    d.text((46, 952), name, font=font(26, serif=True), fill=rgba(GOLD, 235),
           stroke_width=1, stroke_fill=(0, 0, 0, 140))


def footer(d, origin=True):
    d.line([(46, 1252), (W - 46, 1252)], fill=rgba(GOLD, 90), width=1)
    d.text((46, 1268), '純教學 · 不診斷、不開方、不給個人劑量', font=font(19),
           fill=rgba(PAPER, 175))
    if origin:
        d.text((46, 1298), '我把中醫玩活了 經方研習室', font=font(21, bold=True),
               fill=rgba(GOLD, 235))


def make_overlays(tmp, V, S):
    """字幕卡直接取配音稿全文：一張卡 = 一句台詞 + 說話角色。"""
    act, sub = S['act'], S['chapter']
    jobs = []

    for i, ln in enumerate(V['lines']):
        # 閉包綁定
        def line_card(d, _ln=ln):
            vignette(d, 95)
            header(d, act, '傷寒論 · 太陽病', sub)
            speaker(d, _ln['role'])
            text_block(d, _ln['text'], 46, 1000, W - 92,
                       font(34, serif=True, bold=True), rgba(PAPER),
                       line_gap=9, stroke=1, stroke_fill=(0, 0, 0, 170))
            footer(d)
        jobs.append((f'ov_line{i}.png', line_card))

    def evidence(d):
        vignette(d, 115)
        header(d, act, '傷寒論 · 太陽病', sub)
        d.rectangle([46, 466, W - 46, 838], fill=(8, 14, 18, 190),
                    outline=rgba(GOLD, 130), width=1)
        d.text((70, 492), '逐字證據 · 非台詞', font=font(24, serif=True), fill=rgba(GOLD))
        d.line([(70, 534), (W - 70, 534)], fill=rgba(GOLD, 80), width=1)
        text_block(d, '太陽之為病，脈浮，\n頭項強痛而惡寒', 70, 572, W - 140,
                   font(46, serif=True, bold=True), rgba(PAPER), line_gap=16,
                   stroke=1, stroke_fill=(0, 0, 0, 130))
        d.text((70, 776), '《傷寒論》第 1 條 · 故宮趙開美本 T0-1 逐字對校',
               font=font(21, serif=True), fill=rgba(GOLD, 210))
        d.text((46, 878), '古籍畫面為 AI 演繹意象，非館藏影像',
               font=font(19), fill=rgba(PAPER, 175),
               stroke_width=1, stroke_fill=(0, 0, 0, 140))
        footer(d)
    jobs.append(('ov_evidence.png', evidence))

    def outro(d):
        vignette(d, 205)
        d.rectangle([0, 0, W, H], fill=(6, 11, 14, 165))
        d.rectangle([70, 430, W - 70, 900], fill=(8, 14, 18, 225),
                    outline=rgba(GOLD, 155), width=1)
        d.text((W // 2 - 100, 480), '第 一 幕 · 完', font=font(36, serif=True, bold=True),
               fill=rgba(GOLD))
        d.line([(130, 552), (W - 130, 552)], fill=rgba(GOLD, 95), width=1)
        m1, m2 = (S['quiz']['mnemonic'].split('，', 1) + [''])[:2]
        text_block(d, m1 + '，', 90, 588, W - 180, font(40, serif=True, bold=True),
                   rgba(PAPER), line_gap=8, align='center')
        text_block(d, m2, 90, 664, W - 180, font(40, serif=True, bold=True),
                   rgba(PAPER), line_gap=8, align='center')
        d.line([(130, 754), (W - 130, 754)], fill=rgba(SEAL, 190), width=2)
        d.text((112, 780), '我把中醫玩活了 經方研習室', font=font(24, bold=True),
               fill=rgba(GOLD))
        text_block(d, 'jingfang-classic-lab.app.workbuddy.host/?sharecode=PETC3VUOLA',
                   80, 828, W - 160, font(15), rgba(PAPER, 210), line_gap=6, align='center')
        d.text((100, 862), '純教學用途 · 不診斷、不開方、不給個人劑量', font=font(19),
               fill=rgba(PAPER, 190))
        d.text((100, 892), '漢代場景 · 明劇美學演繹，人物非史實影像', font=font(18),
               fill=rgba(SLATE, 210))
    jobs.append(('ov_outro.png', outro))

    for name, fn in jobs:
        overlay_png(str(tmp / name), fn)
    return {name: str(tmp / name) for name, _ in jobs}


GRADE = ('eq=contrast=1.06:saturation=0.66:brightness=-0.028,'
         'colorbalance=rs=-0.04:gs=-0.012:bs=0.05:'
         'rm=0.01:gm=0.00:bm=-0.02:'
         'rh=0.07:gh=0.025:bh=-0.05,'
         'noise=alls=4:allf=t,'
         'vignette=PI/6')

# make_still_clips.py 產出的 8 支運鏡素材已含一輪基礎調色，
# 這裡只做亮度補償，避免二次壓暗變成「死氣沈沈」
GRADE_STILL = ('eq=contrast=0.98:brightness=0.055:gamma=1.04:saturation=0.94,'
               'noise=alls=3:allf=t,'
               'vignette=PI/8')

STILL_CLIPS = {'plague-a', 'plague-b', 'consult-a', 'consult-b',
               'pulse-a', 'pulse-b', 'later-a', 'later-b'}

# 同一素材第 N 次取用時換一個鏡頭語言，避免「同一畫面一直回放」
VARIANTS = [
    '',
    'crop=iw*0.86:ih*0.86:(iw-ow)*0.38:(ih-oh)*0.42,scale=768:1344',
    'hflip',
    'eq=gamma=1.10:brightness=0.02',
]

CLIPS = {
    'zhang': 'act1-zhang.mp4',
    'sun': 'act1-sun.mp4',
    'folio': 'act1-folio.mp4',
    'plague-a': 'act1-plague-a.mp4',
    'plague-b': 'act1-plague-b.mp4',
    'consult-a': 'act1-consult-a.mp4',
    'consult-b': 'act1-consult-b.mp4',
    'pulse-a': 'act1-pulse-a.mp4',
    'pulse-b': 'act1-pulse-b.mp4',
    'later-a': 'act1-later-a.mp4',
    'later-b': 'act1-later-b.mp4',
}


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def probe(path):
    r = subprocess.run([FFMPEG, '-i', str(path)], stdout=subprocess.PIPE,
                       stderr=subprocess.STDOUT, text=True, errors='replace')
    import re
    m = re.search(r'Duration:\s*(\d+):(\d+):(\d+\.\d+)', r.stdout)
    if not m:
        raise RuntimeError('cannot probe: ' + str(path))
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))


class ShotPool:
    """每支素材一個連續 cursor：取過的畫面不回頭，回繞時才換變體。"""

    def __init__(self):
        self.dur = {k: probe(LIVE / v) for k, v in CLIPS.items()}
        self.cursor = {k: 0.0 for k in CLIPS}
        self.used = {k: 0 for k in CLIPS}

    def take(self, key, step):
        if key not in CLIPS:
            raise KeyError('unknown clip: ' + key)
        ss = self.cursor[key]
        if ss + step > self.dur[key] - 0.25:
            ss = 0.0
        self.cursor[key] = ss + step
        variant = VARIANTS[self.used[key] % len(VARIANTS)]
        self.used[key] += 1
        return ss, variant


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--act', default='1')
    ap.add_argument('--silent', action='store_true', help='不混入配音')
    args = ap.parse_args()
    V = json.loads((HERE / 'voice_plan.json').read_text(encoding='utf-8'))
    if str(V.get('act')) != str(args.act):
        raise SystemExit('voice_plan 幕次不符')
    S = json.loads((HERE / 'scenes.json').read_text(encoding='utf-8'))[int(args.act) - 1]

    tmp = LIVE / '_tmp'
    tmp.mkdir(parents=True, exist_ok=True)
    ovs = make_overlays(tmp, V, S)
    pool = ShotPool()
    shots = []   # (clip, ss, step, variant, overlay)

    # 開場 0.25s 畫面先行，聲音後進
    first = V['lines'][0]['scene'][0]
    ss, var = pool.take(first, V['lead'])
    shots.append((first, ss, V['lead'], var, ovs['ov_line0.png']))

    for i, ln in enumerate(V['lines']):
        left, sub = V['seg_durs'][i], 0
        while left > 0.05:
            step = round(min(left, 2.3 if sub % 2 == 0 else 1.3), 3)
            clip = ln['scene'][sub % len(ln['scene'])]
            ov = ovs[f'ov_line{i}.png']
            # 第 3 句講「他寫的第一條」時，古籍原文只作 1.3s 證據短閃
            if i == 2 and clip == 'folio' and sub % 3 == 1:
                ov = ovs['ov_evidence.png']
            ss, var = pool.take(clip, step)
            shots.append((clip, ss, step, var, ov))
            left -= step
            sub += 1

    outro = V['outro']
    for j, key in enumerate(['later-b', 'folio']):
        step = round(outro / 2, 3)
        ss, var = pool.take(key, step)
        shots.append((key, ss, step, var, ovs['ov_outro.png']))

    segs = []
    for k, (clip, ss, step, var, ov) in enumerate(shots):
        extra = (var + ',') if var else ''
        grade = GRADE_STILL if clip in STILL_CLIPS else GRADE
        seg = str(tmp / f'seg{k}.mp4')
        run([FFMPEG, '-y', '-loglevel', 'error', '-ss', str(round(ss, 3)),
             '-t', str(step), '-i', str(LIVE / CLIPS[clip]),
             '-loop', '1', '-i', ov,
             '-filter_complex',
             f'[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},'
             f'{extra}fps={FPS},setsar=1,{grade}[v0];'
             f'[v0][1:v]overlay=0:0:shortest=1,format=yuv420p[v]',
             '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', seg])
        segs.append(seg)

    lst = tmp / 'list.txt'
    lst.write_text('\n'.join(f"file '{p}'" for p in segs), encoding='utf-8')
    silent_mp4 = str(tmp / 'silent.mp4')
    run([FFMPEG, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(lst),
         '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
         '-movflags', '+faststart', silent_mp4])

    if args.silent:
        os.replace(silent_mp4, args.out)
        print('OK (silent)', args.out, os.path.getsize(args.out))
        return

    cmd = [FFMPEG, '-y', '-loglevel', 'error', '-i', silent_mp4]
    for ln in V['lines']:
        cmd += ['-i', str(HERE / ln['file'])]
    parts, labels = [], []
    for idx, ln in enumerate(V['lines'], 1):
        ms = int(round(ln['start'] * 1000))
        parts.append(f'[{idx}:a]adelay={ms}|{ms},volume=1.12[a{idx}]')
        labels.append(f'[a{idx}]')
    total = V['total']
    parts.append(''.join(labels) + f'amix=inputs={len(labels)}:duration=longest:normalize=0,'
                 'alimiter=limit=0.92,apad,atrim=0:' + str(total) +
                 f',afade=t=in:st=0:d=0.15,afade=t=out:st={round(total-0.4,3)}:d=0.4[aout]')
    cmd += ['-filter_complex', ';'.join(parts),
            '-map', '0:v', '-map', '[aout]', '-c:v', 'copy',
            '-c:a', 'aac', '-b:a', '160k', '-ar', '48000',
            '-t', str(total), '-movflags', '+faststart', args.out]
    run(cmd)
    print('OK (voiced)', args.out, os.path.getsize(args.out), 'dur=', total,
          'shots=', len(shots), 'clips_used=', sum(1 for v in pool.used.values() if v))
    print('shot_usage=', {k: v for k, v in pool.used.items() if v})


if __name__ == '__main__':
    main()
