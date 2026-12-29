#!/usr/bin/env python3
"""由 voice_plan.json 自動產出「配音稿與時間軸」HTML。
台詞、角色、時間、鏡頭組全部取自同一份資料，不再手寫第二套文字。
用法：python3 make_script_sheet.py --out <path.html>
"""
import argparse, html, json
from pathlib import Path

HERE = Path(__file__).resolve().parent

CSS = """
:root{--bg:#0b1013;--panel:#121a1e;--line:#5c4d33;--gold:#c3a36c;--paper:#e8e0d0;--seal:#9a3b30;--mute:#8fa1a8}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--paper);font-family:"Songti TC","Noto Serif CJK TC","PingFang TC",serif;line-height:1.75}
.wrap{max-width:900px;margin:0 auto;padding:42px 26px 80px}
h1{font-size:30px;font-weight:600;margin:0 0 6px;letter-spacing:.06em}
.sub{color:var(--gold);font-size:14px;letter-spacing:.12em;margin-bottom:28px}
.rule{height:1px;background:linear-gradient(90deg,var(--gold),transparent);margin:26px 0}
h2{font-size:19px;color:var(--gold);font-weight:600;margin:30px 0 12px;letter-spacing:.08em}
p,li{color:#d8d1c2;font-size:15px}
.note{background:var(--panel);border-left:2px solid var(--seal);padding:14px 18px;margin:18px 0;font-size:14px;color:#c9c2b4}
table{width:100%;border-collapse:collapse;margin:14px 0}
th,td{border-bottom:1px solid #2a363c;padding:13px 10px;text-align:left;vertical-align:top;font-size:14px}
th{color:var(--gold);font-weight:600;font-size:13px;letter-spacing:.08em;border-bottom:1px solid var(--line)}
.tc{font-family:ui-monospace,Menlo,monospace;color:var(--mute);white-space:nowrap;font-size:13px}
.role{color:var(--gold);white-space:nowrap;font-size:13px}
.line{font-size:16px;color:var(--paper);letter-spacing:.03em}
.hint{color:var(--mute);font-size:12.5px;margin-top:4px}
button{background:transparent;border:1px solid var(--line);color:var(--gold);border-radius:3px;font-size:12px;padding:4px 10px;cursor:pointer;font-family:inherit}
button:hover{background:#1d272c;border-color:var(--gold)}
.silent{color:var(--mute);font-style:italic}
.card{background:var(--panel);border:1px solid #253138;padding:18px 20px;margin:14px 0}
.card h3{margin:0 0 8px;font-size:15px;color:var(--gold)}
pre{background:#0e1417;border:1px solid #223038;padding:14px;overflow:auto;font-family:"Songti TC",serif;font-size:14px;white-space:pre-wrap;color:var(--paper)}
footer{margin-top:40px;border-top:1px solid var(--line);padding-top:18px;color:var(--mute);font-size:13px}
"""

ROLE_HINT = {
    '旁白': '低沉、壓得住',
    '張仲景': '急切但穩',
    '孫思邈': '嘆服、略沉',
}
SCENE_LABEL = {
    'zhang': '張仲景伏案', 'sun': '孫思邈', 'folio': '古籍書卷',
    'plague-a': '疫後空宅・推近', 'plague-b': '疫後空宅・平移',
    'consult-a': '診病對談・推近', 'consult-b': '診病對談・平移',
    'pulse-a': '把脈特寫・推近', 'pulse-b': '把脈特寫・平移',
    'later-a': '後世展卷・推近', 'later-b': '後世展卷・平移',
}


def esc(s):
    return html.escape(str(s), quote=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    args = ap.parse_args()
    V = json.loads((HERE / 'voice_plan.json').read_text(encoding='utf-8'))
    lines = V['lines']
    total = V['total']
    outro_start = round(total - V['outro'], 2)

    rows = []
    for i, ln in enumerate(lines):
        end = round(ln['start'] + V['seg_durs'][i], 2)
        scenes = '、'.join(SCENE_LABEL.get(s, s) for s in ln['scene'])
        rows.append(f"""<tr>
<td class="tc">{ln['start']:.2f}–{end:.2f}</td>
<td class="role">{esc(ln['role'])}<span class="hint">{esc(ROLE_HINT.get(ln['role'],''))}</span></td>
<td><div class="line">{esc(ln['text'])}</div><div class="hint">畫面：{esc(scenes)}</div></td>
<td><button onclick="cp({i})">複製</button></td>
</tr>""")
    rows.append(f"""<tr>
<td class="tc">{outro_start:.2f}–{total:.2f}</td><td class="role silent">留白</td>
<td class="silent">片尾口訣＋「我把中醫玩活了 經方研習室」（不配音）</td><td></td>
</tr>""")

    full = '\n'.join(ln['text'] for ln in lines)
    js_lines = ',\n'.join("'" + ln['text'].replace("'", "\\'") + "'" for ln in lines)

    doc = f"""<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>第一幕〈疫後立綱〉白話劇情台詞與時間軸</title>
<style>{CSS}</style>
</head>
<body>
<div class="wrap">
<h1>第一幕〈疫後立綱〉・白話劇情台詞與時間軸</h1>
<div class="sub">我把中醫玩活了 經方研習室　｜　漢代場景 × 明劇美學　｜　成片 {total:.2f} 秒</div>

<div class="note">
<strong>配音與字幕同源（edge-tts 免費繁中神經語音，GitHub Actions 可重生成）</strong><br>
本頁每句台詞、角色、時間、鏡頭組皆由 <code>voice_plan.json</code> 自動產生；影片的字幕卡也是直接讀同一份資料，所以<strong>字幕＝配音稿，不會出現兩套文字</strong>。條文原文只留在「逐字證據」1.3 秒短閃卡，並明確標註非台詞，口白不重複念。鏡頭池 11 支、依語意分組輪替，每支素材連續推進不回放同一起點。
</div>

<h2>一、逐句台詞與時間軸</h2>
<table>
<thead><tr><th style="width:120px">時間</th><th style="width:105px">角色／語氣</th><th>台詞與畫面</th><th style="width:64px"></th></tr></thead>
<tbody>
{chr(10).join(rows)}
</tbody>
</table>

<h2>二、一次錄完版（可直接照唸，句間停約半秒）</h2>
<div class="card">
<pre id="full">{esc(full)}</pre>
<button onclick="cp('full')">複製全文</button>
</div>

<h2>三、劇情推進</h2>
<ul>
<li>災情（張家十亡其七）→ 動機（不能再靠猜）→ 方法（三件事一起出現就先當太陽病看）</li>
<li>後世評價（關鍵不是方，是分經）→ 框架（六經，先講第一關）→ 口訣 → 收束（這本書從這裡翻開）</li>
<li>每句換一組畫面，說話角色與鏡頭人物一致；古籍原文只作證據短閃，不當台詞卡</li>
</ul>

<footer>純教學用途，不診斷、不開方、不給個人劑量。人物為 AI 演繹，非史實影像；漢代場景、明劇美學。<br>我把中醫玩活了 經方研習室　·　jingfang-classic-lab.app.workbuddy.host/?sharecode=PETC3VUOLA</footer>
</div>
<script>
const lines=[
{js_lines}
];
function cp(k){{
  const t = k==='full' ? document.getElementById('full').textContent : lines[k];
  navigator.clipboard.writeText(t).then(()=>{{
    const b=event.target, old=b.textContent; b.textContent='已複製'; setTimeout(()=>b.textContent=old,1200);
  }});
}}
</script>
</body>
</html>
"""
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(doc, encoding='utf-8')
    print('OK', out, out.stat().st_size, 'lines=', len(lines), 'total=', total)


if __name__ == '__main__':
    main()
