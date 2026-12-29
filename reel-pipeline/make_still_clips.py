#!/usr/bin/env python3
"""把真人劇照轉成「有運鏡」的短鏡頭素材，擴充鏡頭池，避免全片重複同一畫面。
每張劇照產 a/b 兩種不同運鏡（推近 / 平移拉遠），統一明劇質感調色。
用法：python3 make_still_clips.py
"""
import os, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIVE = HERE / 'live'
STILLS = LIVE / 'stills'
FFMPEG = os.environ.get('FFMPEG') or subprocess.check_output(
    [sys.executable, '-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())']
).decode().strip()

W, H, FPS, SECS = 768, 1344, 24, 5.0
MAP = {
    'plague':  '疫後空宅.png',
    'consult': '診病對談.png',
    'pulse':   '把脈特寫.png',
    'later':   '後世展卷.png',
}

GRADE = ('eq=contrast=1.10:saturation=0.62:brightness=-0.055,'
         'colorbalance=rs=-0.05:gs=-0.015:bs=0.06:'
         'rm=0.01:gm=0.00:bm=-0.02:'
         'rh=0.07:gh=0.025:bh=-0.05,'
         'noise=alls=4:allf=t,'
         'vignette=PI/5')

# zoompan：d=1 配合 -loop 1 -framerate 24，讓每個輸入幀推進一次運鏡
VARIANTS = {
    'a': "zoompan=z='min(zoom+0.0011,1.24)':"
         "x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)*1.08':"
         f"d=1:s={W}x{H}:fps={FPS}",
    'b': "zoompan=z='min(zoom+0.0007,1.12)':"
         "x='(iw-iw/zoom)*min(0.5+on/600,0.9)':"
         "y='(ih-ih/zoom)*0.55':"
         f"d=1:s={W}x{H}:fps={FPS}",
}


def main():
    frames = int(SECS * FPS)
    for key, img in MAP.items():
        src = STILLS / img
        if not src.exists():
            raise SystemExit('missing still: ' + str(src))
        for var, zp in VARIANTS.items():
            out = LIVE / f'act1-{key}-{var}.mp4'
            cmd = [FFMPEG, '-y', '-loglevel', 'error',
                   '-loop', '1', '-framerate', str(FPS), '-i', str(src),
                   '-frames:v', str(frames),
                   '-vf', f'{zp},{GRADE},format=yuv420p',
                   '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19',
                   '-an', str(out)]
            subprocess.run(cmd, check=True)
            print('OK', out.name, out.stat().st_size)


if __name__ == '__main__':
    main()
