"""Self-host Google Fonts subsets containing the site's actual characters."""
from pathlib import Path
import re
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/fonts'
OUT.mkdir(parents=True, exist_ok=True)
source = ''.join((ROOT / name).read_text(encoding='utf-8') for name in
                 ('index.html', 'world.js', 'wardrobe.html', 'wardrobe.js', 'scene-audio.js'))
chars = ''.join(sorted(set(chr(i) for i in range(32, 127)) | set(re.findall(r'[\u3000-\u9fff\uff00-\uffef·—…“”‘’]', source))))
headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'}
def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=45) as response:
        return response.read()

css = []
for family, alias, weight, filename in [('Noto Serif SC', 'Terra Serif', 500, 'serif-500'), ('Noto Sans SC', 'Terra Sans', 400, 'sans-400'), ('Noto Sans SC', 'Terra Sans', 500, 'sans-500')]:
    query = urllib.parse.urlencode({'family': f'{family}:wght@{weight}', 'display': 'swap', 'text': chars})
    remote_css = fetch('https://fonts.googleapis.com/css2?' + query).decode()
    match = re.search(r'url\((https://[^)]+)\)\s+format\([\'"]?(woff2?|truetype)', remote_css)
    if not match:
        raise RuntimeError(f'No font URL found for {family} {weight}')
    fmt = match[2]
    name = f'{filename}.{dict(woff="woff", woff2="woff2", truetype="ttf")[fmt]}'
    data = fetch(match[1])
    (OUT / name).write_bytes(data)
    css.append(f"@font-face{{font-family:'{alias}';font-style:normal;font-weight:{weight};font-display:swap;src:url('assets/fonts/{name}') format('{fmt}')}}")
    print(f'{family} {weight}: {len(data)} bytes, {len(chars)} characters')
for directory, family in [('notoserifsc', 'Noto Serif SC'), ('notosanssc', 'Noto Sans SC')]:
    (OUT / f'{directory}-OFL.txt').write_bytes(fetch(f'https://raw.githubusercontent.com/google/fonts/main/ofl/{directory}/OFL.txt'))
(ROOT / 'fonts.css').write_text('\n'.join(css) + '\n', encoding='utf-8')
