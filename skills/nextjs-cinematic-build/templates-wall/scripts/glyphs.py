"""Letter outlines for the wall, so that figures and names are drawn from the heading font itself.
Needed only for another font or for characters that src/components/wall/glyphs.ts does not have.
Run from the project root:
  uvx --with fonttools,brotli,skia-pathops python scripts/glyphs.py <font.ttf|woff2> <weight> "<characters>" > src/components/wall/glyphs.ts
The font's licence must allow it (the SIL Open Font License does)."""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.pens.recordingPen import DecomposingRecordingPen as Pen

file, weight, chars = sys.argv[1], int(sys.argv[2]), sys.argv[3]
font = TTFont(file)
if 'fvar' in font: font = instantiateVariableFont(font, {'wght': weight})
cmap, glyphs = font.getBestCmap(), font.getGlyphSet()
removeOverlaps(font, [cmap[ord(c)] for c in chars if ord(c) in cmap])  # overlapping strokes would cut holes in a letter
cmap, glyphs = font.getBestCmap(), font.getGlyphSet()
missing = [c for c in chars if ord(c) not in cmap]
if missing: sys.exit(f'this font has no {" ".join(missing)}')

def draw(ch):
    pen = Pen(glyphs); glyphs[cmap[ord(ch)]].draw(pen); return pen.value
k = 100 / max(p[1] for _, args in draw('I') for p in args)  # cap height becomes 100

def num(v):
    v = round(v, 1); return int(v) if v == int(v) else v
def outlines(ch):
    shapes, cur = [], []
    for op, a in draw(ch):
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'qCurveTo':
            for i in range(len(a) - 1):
                c, s = a[i], cur[-1]; e = a[i + 1] if i == len(a) - 2 else ((c[0] + a[i + 1][0]) / 2, (c[1] + a[i + 1][1]) / 2)
                for t in (.5, 1): cur.append(tuple((1 - t) ** 2 * s[j] + 2 * t * (1 - t) * c[j] + t * t * e[j] for j in (0, 1)))
        elif op == 'curveTo':
            s, (c, d, e) = cur[-1], a
            for t in (1 / 3, 2 / 3, 1): cur.append(tuple((1 - t) ** 3 * s[j] + 3 * t * (1 - t) ** 2 * c[j] + 3 * t * t * (1 - t) * d[j] + t ** 3 * e[j] for j in (0, 1)))
        elif op in ('closePath', 'endPath'):
            if cur[-1] == cur[0]: cur.pop()
            shapes.append([num(v) for x, y in cur for v in (x * k, 100 - y * k)])
    return shapes

out = {ch: [num(font['hmtx'][cmap[ord(ch)]][0] * k), outlines(ch)] for ch in sorted(set(chars + ' '))}
name = font['name'].getDebugName(4)
print(f'// Letter outlines from {name}, weight {weight} (scripts/glyphs.py). The headings use the same face.')
print('// Each entry: advance width, then closed outlines as x,y pairs. Cap height is 100, y points down.')
print('export const GLYPHS: Record<string, [number, number[][]]> = ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';')
