#!/usr/bin/env python3
"""真人演出 × 古籍意象交錯剪輯（漢代場景 × 明劇美學）
單一資料源：scenes.json；片尾固定署名 我把中醫玩活了 經方研習室
美學：低飽和、青灰暗部、琥珀燭光、克制留白、宋體＋朱印、35mm 顆粒
用法：python3 render_live.py --out <path.mp4>
"""
import argparse, json, os, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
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
    lines = wrap(draw, text, fnt, max_w)
    for ln in lines:
        w = draw.textlength(ln, font=fnt)
        xx = x if align == 'left' else (x + (max_w - w) / 2)
        draw.text((xx, y), ln, font=fnt, fill=fill,
                  stroke_width=stroke, stroke_fill=stroke_fill)
        y += draw.textbbox((0, 0), ln, font=fnt)[3] + line_gap
    return y


def rgba(c, a=255):
    return tuple(c) + (a,)


PAPER = (232, 224, 208)      # 舊絹白，不刺眼
SEAL = (150, 52, 42)         # 沉朱砂
GOLD = (188, 158, 106)       # 暗金
SLATE = (128, 148, 158)      # 青灰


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


def header(d, act, title, jing):
    """明劇式克制的朱印＋細線，不用色塊"""
    d.rectangle([46, 62, 104, 120], outline=rgba(SEAL, 220), width=2)
    d.text((58, 70), '劇', font=font(30, serif=True, bold=True), fill=rgba(SEAL, 235))
    d.text((122, 66), title, font=font(31, serif=True), fill=rgba(PAPER, 235),
           stroke_width=1, stroke_fill=(0, 0, 0, 140))
    d.line([(122, 112), (W - 46, 112)], fill=rgba(GOLD, 95), width=1)
    d.text((122, 122), act + '　·　' + jing, font=font(20), fill=rgba(GOLD, 215),
           stroke_width=1, stroke_fill=(0, 0, 0, 120))


def speaker(d, name):
    d.line([(46, 948), (46 + 26 + len(name) * 28, 948)], fill=rgba(SEAL, 215), width=2)
    d.text((46, 956), name, font=font(26, serif=True), fill=rgba(GOLD, 235),
           stroke_width=1, stroke_fill=(0, 0, 0, 140))


def caption(d, text, size=44, y=1012):
    text_block(d, text, 46, y, W - 92, font(size, serif=True, bold=True),
               rgba(PAPER), line_gap=12, stroke=1, stroke_fill=(0, 0, 0, 165))


def footer(d, origin=True):
    d.line([(46, 1252), (W - 46, 1252)], fill=rgba(GOLD, 90), width=1)
    d.text((46, 1268), '純教學 · 不診斷、不開方、不給個人劑量', font=font(19),
           fill=rgba(PAPER, 175))
    if origin:
        d.text((46, 1298), '我把中醫玩活了 經方研習室', font=font(21, bold=True),
               fill=rgba(GOLD, 235))


def make_overlays(tmp, S):
    L, q = S['lines'], S['quiz']
    jobs = []

    def f1(d):
        vignette(d, 150)
        header(d, S['act'], S['title'], S['jing'])
        d.line([(46, 946), (W - 46, 946)], fill=rgba(GOLD, 110), width=1)
        text_block(d, '疫氣流行', 46, 978, W - 92, font(48, serif=True, bold=True),
                   rgba(PAPER), line_gap=10, align='center', stroke=1, stroke_fill=(0, 0, 0, 150))
        text_block(d, '族中十亡其七', 46, 1080, W - 92, font(44, serif=True, bold=True),
                   rgba(GOLD), line_gap=10, align='center', stroke=1, stroke_fill=(0, 0, 0, 150))
        footer(d, False)
    jobs.append(('ov1.png', f1))

    def f2(d):
        vignette(d); header(d, S['act'], S['title'], S['jing'])
        speaker(d, '張仲景')
        caption(d, '傷寒之病，救之宜早\n宜辨經，不可紊', 46)
        footer(d)
    jobs.append(('ov2.png', f2))

    def f3(d):
        vignette(d, 140)
        header(d, S['act'], S['title'], S['jing'])
        d.rectangle([46, 466, W - 46, 838], fill=(8, 14, 18, 185),
                    outline=rgba(GOLD, 130), width=1)
        d.text((70, 492), '故宮趙開美本 · T0-1 逐字對校', font=font(24, serif=True),
               fill=rgba(GOLD))
        d.line([(70, 534), (W - 70, 534)], fill=rgba(GOLD, 80), width=1)
        text_block(d, '太陽之為病，脈浮，\n頭項強痛而惡寒', 70, 572, W - 140,
                   font(48, serif=True, bold=True), rgba(PAPER), line_gap=16,
                   stroke=1, stroke_fill=(0, 0, 0, 130))
        d.text((70, 776), '《傷寒論》第 1 條', font=font(22, serif=True), fill=rgba(GOLD, 210))
        d.text((46, 878), '古籍畫面為 AI 演繹意象，非館藏影像', font=font(19),
               fill=rgba(PAPER, 175), stroke_width=1, stroke_fill=(0, 0, 0, 140))
        footer(d)
    jobs.append(('ov3.png', f3))

    def f4(d):
        vignette(d); header(d, S['act'], S['title'], S['jing'])
        speaker(d, '孫思邈')
        caption(d, '先生此書若成\n天下蒼生免於半數之死', 44)
        footer(d)
    jobs.append(('ov4.png', f4))

    def f5(d):
        vignette(d); header(d, S['act'], S['title'], S['jing'])
        speaker(d, '張仲景')
        caption(d, '傷寒有六經\n太陽之為病，脈浮，頭項強痛而惡寒', 39)
        footer(d)
    jobs.append(('ov5.png', f5))

    def f6(d):
        vignette(d, 145)
        header(d, S['act'], S['title'], S['jing'])
        d.rectangle([46, 510, W - 46, 800], fill=(8, 14, 18, 195),
                    outline=rgba(SEAL, 175), width=1)
        d.text((70, 540), '記　誦', font=font(25, serif=True), fill=rgba(GOLD))
        m1, m2 = (q['mnemonic'].split('，', 1) + [''])[:2]
        text_block(d, m1 + '，', 70, 596, W - 140, font(44, serif=True, bold=True),
                   rgba(PAPER), line_gap=10, align='center')
        text_block(d, m2, 70, 676, W - 140, font(44, serif=True, bold=True),
                   rgba(PAPER), line_gap=10, align='center')
        d.text((70, 748), '原創口訣 · ' + S['source'], font=font(20, serif=True),
               fill=rgba(GOLD, 210))
        footer(d)
    jobs.append(('ov6.png', f6))

    def f7(d):
        vignette(d, 155)
        header(d, S['act'], S['title'], S['jing'])
        d.rectangle([46, 470, W - 46, 870], fill=(8, 14, 18, 195),
                    outline=rgba(GOLD, 130), width=1)
        d.text((70, 498), '隨　堂　一　問', font=font(26, serif=True), fill=rgba(SEAL))
        text_block(d, q['stem'], 70, 560, W - 140, font(37, serif=True),
                   rgba(PAPER), line_gap=10)
        d.line([(70, 690), (W - 70, 690)], fill=rgba(GOLD, 95), width=1)
        d.text((70, 712), '答', font=font(25, serif=True), fill=rgba(GOLD))
        text_block(d, q['answer'], 70, 758, W - 140, font(34, serif=True, bold=True),
                   rgba(PAPER), line_gap=8)
        footer(d)
    jobs.append(('ov7.png', f7))

    def f8(d):
        vignette(d, 240)
        d.rectangle([0, 0, W, H], fill=(6, 11, 14, 165))
        d.rectangle([70, 392, W - 70, 946], fill=(8, 14, 18, 225),
                    outline=rgba(GOLD, 155), width=1)
        d.text((W // 2 - 100, 438), '第 一 幕 · 完', font=font(36, serif=True, bold=True),
               fill=rgba(GOLD))
        d.line([(130, 512), (W - 130, 512)], fill=rgba(GOLD, 95), width=1)
        m1, m2 = (q['mnemonic'].split('，', 1) + [''])[:2]
        text_block(d, m1 + '，', 90, 548, W - 180, font(40, serif=True, bold=True),
                   rgba(PAPER), line_gap=8, align='center')
        text_block(d, m2, 90, 624, W - 180, font(40, serif=True, bold=True),
                   rgba(PAPER), line_gap=8, align='center')
        d.line([(130, 714), (W - 130, 714)], fill=rgba(SEAL, 190), width=2)
        d.text((112, 740), '我把中醫玩活了 經方研習室', font=font(24, bold=True),
               fill=rgba(GOLD))
        text_block(d, 'jingfang-classic-lab.app.workbuddy.host/?sharecode=PETC3VUOLA',
                   80, 804, W - 160, font(15), rgba(PAPER, 210), line_gap=6, align='center')
        d.text((100, 868), '純教學用途 · 不診斷、不開方、不給個人劑量', font=font(19),
               fill=rgba(PAPER, 190))
        d.text((100, 900), '漢代場景 · 明劇美學演繹，人物非史實影像', font=font(18),
               fill=rgba(SLATE, 210))
    jobs.append(('ov8.png', f8))

    for name, fn in jobs:
        overlay_png(str(tmp / name), fn)
    return [str(tmp / n) for n, _ in jobs]


# 明劇質感調色：降飽和、青灰暗部、琥珀高光、35mm 微顆粒、暗角
GRADE = ('eq=contrast=1.10:saturation=0.62:brightness=-0.055,'
         'colorbalance=rs=-0.05:gs=-0.015:bs=0.06:'
         'rm=0.01:gm=0.00:bm=-0.02:'
         'rh=0.07:gh=0.025:bh=-0.05,'
         'noise=alls=4:allf=t,'
         'vignette=PI/5')


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--act', default='1')
    ap.add_argument('--silent', action='store_true', help='不混入配音')
    args = ap.parse_args()
    S = json.loads((HERE / 'scenes.json').read_text(encoding='utf-8'))[int(args.act) - 1]
    live = HERE / 'live'
    tmp = live / '_tmp'
    tmp.mkdir(parents=True, exist_ok=True)
    ovs = make_overlays(tmp, S)

    vplan = None
    vp = HERE / 'voice_plan.json'
    if not args.silent and vp.exists():
        v = json.loads(vp.read_text(encoding='utf-8'))
        if str(v.get('act')) == str(args.act):
            vplan = v
    durs = vplan['seg_durs'] if vplan else [1.7, 1.9, 2.2, 2.2, 2.3, 2.1, 2.4, 2.28]

    # 每段字幕內做 1.6–2.1s 快切；鏡頭依說話角色對齊，穿插古籍意象
    PER_OV = [
        ['act1-zhang.mp4', 'act1-folio.mp4'],                       # 鉤子
        ['act1-zhang.mp4', 'act1-folio.mp4', 'act1-zhang.mp4'],     # 張仲景
        ['act1-folio.mp4', 'act1-zhang.mp4', 'act1-folio.mp4'],     # 古籍逐字
        ['act1-sun.mp4', 'act1-folio.mp4', 'act1-sun.mp4'],         # 孫思邈
        ['act1-zhang.mp4', 'act1-sun.mp4', 'act1-zhang.mp4'],       # 張仲景
        ['act1-folio.mp4', 'act1-zhang.mp4'],                       # 口訣
        ['act1-sun.mp4', 'act1-folio.mp4'],                         # 隨堂一問
        ['act1-folio.mp4', 'act1-zhang.mp4'],                       # 片尾
    ]
    segs = []
    k = 0
    for i, dur in enumerate(durs):
        left = dur
        sub = 0
        cyc = PER_OV[i % len(PER_OV)]
        while left > 0.05:
            step = min(left, 2.2 if sub % 2 == 0 else 1.1)
            src = cyc[sub % len(cyc)]
            ss = 0.2 + (sub % 3) * 0.7
            seg = str(tmp / f'seg{k}.mp4')
            run([FFMPEG, '-y', '-loglevel', 'error', '-ss', str(ss), '-t', str(round(step, 3)),
                 '-i', str(live / src), '-loop', '1', '-i', ovs[i],
                 '-filter_complex',
                 f'[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},'
                 f'fps={FPS},setsar=1,{GRADE}[v0];'
                 f'[v0][1:v]overlay=0:0:shortest=1,format=yuv420p[v]',
                 '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', seg])
            segs.append(seg)
            left -= step
            sub += 1
            k += 1

    lst = tmp / 'list.txt'
    lst.write_text('\n'.join(f"file '{p}'" for p in segs), encoding='utf-8')
    silent_mp4 = str(tmp / 'silent.mp4')
    run([FFMPEG, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(lst),
         '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
         '-movflags', '+faststart', silent_mp4])

    if not vplan:
        os.replace(silent_mp4, args.out)
        print('OK (silent)', args.out, os.path.getsize(args.out))
        return

    # 配音對軸混音：模型原生亂語音軌已剔除，只留神經語音台詞
    cmd = [FFMPEG, '-y', '-loglevel', 'error', '-i', silent_mp4]
    for ln in vplan['lines']:
        cmd += ['-i', str(HERE / ln['file'])]
    parts, labels = [], []
    for idx, ln in enumerate(vplan['lines'], 1):
        ms = int(round(ln['start'] * 1000))
        parts.append(f'[{idx}:a]adelay={ms}|{ms},volume=1.12[a{idx}]')
        labels.append(f'[a{idx}]')
    total = vplan['total']
    parts.append(''.join(labels) + f'amix=inputs={len(labels)}:duration=longest:normalize=0,'
                 'alimiter=limit=0.92,apad,atrim=0:' + str(total) +
                 f',afade=t=in:st=0:d=0.15,afade=t=out:st={round(total-0.4,3)}:d=0.4[aout]')
    cmd += ['-filter_complex', ';'.join(parts),
            '-map', '0:v', '-map', '[aout]', '-c:v', 'copy',
            '-c:a', 'aac', '-b:a', '160k', '-ar', '48000',
            '-movflags', '+faststart', args.out]
    run(cmd)
    print('OK (voiced)', args.out, os.path.getsize(args.out), 'dur=', total)


if __name__ == '__main__':
    main()
