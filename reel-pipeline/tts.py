#!/usr/bin/env python3
"""免費繁中神經語音配音（edge-tts，GitHub Actions 可直接執行，無付費 API）
單一資料源：ACT1 台詞表（角色／台詞／對應畫面鏡頭），輸出 voice_plan.json
供 render_live.py 同時驅動「字幕卡」與「鏡頭調度」，確保台詞與劇情完全一致。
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
    '旁白':   ('zh-TW-YunJheNeural', '+14%', '-8Hz'),
    '張仲景': ('zh-TW-YunJheNeural', '+18%', '+0Hz'),
    '孫思邈': ('zh-TW-YunJheNeural', '+10%', '-18Hz'),
}

LEAD = 0.25      # 開場畫面先行
GAP = 0.32       # 句間停頓
OUTRO = 2.6      # 片尾署名（無配音）

# (角色, 台詞, 鏡頭組)：劇情依序推進，每句換一組畫面，相鄰不重複
# 條文原文僅留在「逐字證據」短閃卡，口白不重複念，避免像念課文
ACT1 = [
    ('旁白', '那年鬧疫，張家兩百多口，不到十年走了七成，十個裡有七個是傷寒。',
     ['plague-a', 'plague-b']),
    ('張仲景', '不能再靠猜了。同樣發燒，有人怕冷、有人不怕，藥用錯就是一條命。我要把怎麼分辨寫下來。',
     ['zhang', 'consult-a']),
    ('旁白', '他寫的第一條很簡單：脈浮、後頸僵硬頭痛、怕冷。三件事一起出現，就先當太陽病看。',
     ['pulse-a', 'folio', 'pulse-b']),
    ('孫思邈', '後世行醫的人才懂，救命的關鍵不是方，是先把人分到哪一經。',
     ['later-a', 'sun']),
    ('張仲景', '我把傷寒分成六經，今天先講第一關。太陽這關沒看清楚，後面全亂。',
     ['consult-b', 'zhang']),
    ('旁白', '記一句就夠：浮強惡寒太陽先，項背強痛首當前。',
     ['folio', 'plague-a']),
    ('孫思邈', '先認出太陽，才談得上後面五經。這本書，就是從這裡翻開的。',
     ['later-b', 'sun']),
]


def probe(path):
    r = subprocess.run([FFMPEG, '-i', str(path)], stdout=subprocess.PIPE,
                       stderr=subprocess.STDOUT, text=True, errors='replace')
    import re
    m = re.search(r'Duration:\s*(\d+):(\d+):(\d+\.\d+)', r.stdout)
    if not m:
        raise RuntimeError('cannot probe duration: ' + str(path))
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))


async def synth(text, voice, rate, pitch, out):
    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(str(out))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--act', type=int, default=1)
    ap.add_argument('--no-synth', action='store_true', help='沿用既有 mp3，只重算時間軸')
    args = ap.parse_args()
    out_dir = HERE / 'live' / 'voice' / f'act{args.act}'
    out_dir.mkdir(parents=True, exist_ok=True)
    if args.act != 1:
        raise SystemExit('目前僅第一幕提供逐句台詞；其餘幕次待補台詞表')

    plan = []
    t = LEAD
    for idx, (role, text, scene) in enumerate(ACT1):
        voice, rate, pitch = VOICE[role]
        mp3 = out_dir / f'line{idx}.mp3'
        if not args.no_synth:
            asyncio.run(synth(text, voice, rate, pitch, mp3))
        dur = probe(mp3)
        plan.append({'ov': idx, 'role': role, 'text': text, 'scene': scene,
                     'voice': voice, 'file': str(mp3.relative_to(HERE)),
                     'start': round(t, 3), 'dur': round(dur, 3)})
        t += dur + GAP

    seg_durs = [round(p['dur'] + GAP, 3) for p in plan]
    total = round(LEAD + sum(seg_durs) + OUTRO, 3)
    data = {'act': args.act, 'total': total, 'lead': LEAD, 'gap': GAP,
            'outro': OUTRO, 'seg_durs': seg_durs, 'lines': plan}
    (HERE / 'voice_plan.json').write_text(json.dumps(data, ensure_ascii=False, indent=1),
                                          encoding='utf-8')
    print('OK total=', total, 'segs=', seg_durs)
    for p in plan:
        print(f"  {p['role']:4s} {p['start']:5.2f}s +{p['dur']:4.2f}s  {p['text']}")


if __name__ == '__main__':
    main()
