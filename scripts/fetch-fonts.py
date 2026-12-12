"""Build local Source Han Sans CN subsets. Requires fonttools and brotli.
Pass the directory containing Adobe's Regular.otf, Medium.otf and LICENSE.txt.
"""
from pathlib import Path
import shutil
import sys
from fontTools import subset

source = Path(sys.argv[1])
root = Path(__file__).resolve().parent.parent
out = root / 'assets/fonts'
chars = ''.join((root / f).read_text(encoding='utf8') for f in
                ['index.html','world.js','scene-audio.js','wardrobe.js'])
chars += ''.join(chr(i) for i in range(32,127))
shutil.copyfile(source / 'LICENSE.txt', out / 'source-han-sans-OFL.txt')
css = []
for style, weight in [('Regular',400),('Medium',500)]:
    name = f'han-{weight}.woff2'
    options = subset.Options()
    font = subset.load_font(str(source / (style+'.otf')),options)
    sub = subset.Subsetter(options)
    sub.populate(text=chars)
    sub.subset(font)
    # Use a distinct internal family for the modified font.
    for item in font['name'].names:
        if item.nameID in (1,3,4,6,16):
            label = 'TerraSans' if item.nameID in (1,16) else 'TerraSans-'+style
            item.string = label.encode(item.getEncoding())
    for key in ('FamilyName','FullName'):
        setattr(font['CFF '].cff.topDictIndex[0],key,'TerraSans-'+style)
    font['CFF '].cff.fontNames[0] = 'TerraSans-'+style
    font.flavor = 'woff2'
    font.save(out / name)
    css.append(f"@font-face{{font-family:'Terra Sans';font-style:normal;font-weight:{weight};font-display:swap;src:url('assets/fonts/{name}') format('woff2')}}")
(root/'fonts.css').write_text('\n'.join(css)+'\n',encoding='utf8')
