#!/usr/bin/env python3
"""免費繁中神經語音配音（edge-tts，GitHub Actions 可直接執行，無付費 API）
單一資料源：scenes.json；輸出 voice_plan.json 供 render_live.py 對軸混音。
角色語氣走「明劇」路線：沉、克制、句尾收得住。
用法：python3 tts.py --act 1
"""
import argparse, asyncio, json, os, subprocess, sys
from pathlib import Path
import edge_tts

HERE = Path(__file__).resolve().parent
FFMPEG = os.environ.get('FFMPEG') or subprocess.check_output(
    [sys.executable, '-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())']
).decode().strip()

# 角色 → (語音, 語速, 音高)；同男聲以語速／音高拉開年紀與情緒
VOICE = {
    '旁白':   ('zh-TW-YunJheNeural', '+2%',  '-8Hz'),
    '張仲景': ('zh-TW-YunJheNeural', '+8%',  '+0Hz'),
    '孫思邈': ('zh-TW-YunJheNeural', '-4%',  '-18Hz'),
}

# 第一幕逐句台詞（與配音稿時間軸一致；ov 序號對應 render_live.py 的 8 段分鏡）
ACT1 = [
    (0, '旁白',   '疫氣流行，族中十亡其七。'),
    (1, '張仲景', '傷寒之病，救之宜早，宜辨經，不可紊。'),
    (2, '旁白',   '太陽之為病，脈浮，頭項強痛而惡寒。'),
    (3, '孫思邈', '先生此書若成，天下蒼生免於半數之死。'),
    (4, '張仲景', '傷寒有六經。太陽之為病，脈浮，頭項強痛而惡寒。'),
    (5, '旁白',   '浮強惡寒太陽先，項背強痛首當前。'),
]


def probe(path):
    r = subprocess.run([FFMPEG, '-i', str(path)], stdout=subprocess.PIPE,
                       stderr=subprocess.STDOUT, text=True, errors='replace')
    out = r.stdout
    import re
    m = re.search(r'Duration:\s*(\d+):(\d+):(\d+\.\d+)', out)
    if not m:
        raise RuntimeError('cannot probe duration: ' + path)
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))


async def synth(text, voice, rate, pitch, out):
    comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
    await comm.save(str(out))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--act', type=int, default=1)
    args = ap.parse_args()
    out_dir = HERE / 'live' / 'voice' / f'act{args.act}'
    out_dir.mkdir(parents=True, exist_ok=True)
    if args.act != 1:
        raise SystemExit('目前僅第一幕提供逐句台詞；其餘幕次待補台詞表')

    plan = []
    t = 0.25                      # 開場留白
    for idx, role, text in ACT1:
        voice, rate, pitch = VOICE[role]
        mp3 = out_dir / f'line{idx}.mp3'
        asyncio.run(synth(text, voice, rate, pitch, mp3))
        dur = probe(mp3)
        plan.append({'ov': idx, 'role': role, 'text': text, 'voice': voice,
                     'file': str(mp3.relative_to(HERE)), 'start': round(t, 3),
                     'dur': round(dur, 3)})
        t += dur + 0.42           # 句間停頓

    # ov6 記誦句已含於 idx=5；ov7 隨堂一問 2.4s 留白；ov8 片尾 2.6s 留白
    seg_durs = [round(p['dur'] + 0.42, 3) for p in plan] + [2.4, 2.6]
    total = round(0.25 + sum(seg_durs), 3)
    data = {'act': args.act, 'total': total, 'lead': 0.25,
            'seg_durs': seg_durs, 'lines': plan}
    (HERE / 'voice_plan.json').write_text(json.dumps(data, ensure_ascii=False, indent=1),
                                          encoding='utf-8')
    print('OK total=', total, 'segs=', seg_durs)
    for p in plan:
        print(f"  {p['role']:4s} {p['start']:5.2f}s +{p['dur']:4.2f}s  {p['text']}")


if __name__ == '__main__':
    main()
