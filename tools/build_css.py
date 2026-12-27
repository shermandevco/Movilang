"""Збирає всі стилі сайту в один файл app.css (один запит замість дев'яти).

Редагуйте вихідні styles*.css, потім запустіть із кореня репозиторію:
    python3 tools/build_css.py
і збільште ?v= у посиланні на app.css в index.html.

Порядок файлів = порядок каскаду, той самий, що був у index.html. Не міняйте його.
Шрифти Onest і Bricolage Grotesque лежать у /assets/fonts (OFL), без Google Fonts.
"""
import os

ORDER = ['styles.css', 'styles-v2.css', 'styles-v3.css', 'styles-ux.css', 'styles-kino.css', 'styles-cx.css',
         'styles-v5.css', 'styles-eco.css', 'styles-world.css', 'styles-arc.css',
         'styles-ekran.css', 'styles-sub.css', 'styles-kr.css']

LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
LATIN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
CYR = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'
CYR_EXT = 'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F'

FACES = [
    ('Sofia Sans XC', '400 900', 'sofia-xc-850-cyrillic.woff2', CYR),
    ('Sofia Sans XC', '400 900', 'sofia-xc-850-latin-ext.woff2', LATIN_EXT),
    ('Sofia Sans XC', '400 900', 'sofia-xc-850-latin.woff2', LATIN),
    ('Onest', '100 900', 'onest-cyrillic-ext-wght-normal.woff2', CYR_EXT),
    ('Onest', '100 900', 'onest-cyrillic-wght-normal.woff2', CYR),
    ('Onest', '100 900', 'onest-latin-ext-wght-normal.woff2', LATIN_EXT),
    ('Onest', '100 900', 'onest-latin-wght-normal.woff2', LATIN),
    ('Bricolage Grotesque', '200 800', 'bricolage-grotesque-latin-ext-standard-normal.woff2', LATIN_EXT),
    ('Bricolage Grotesque', '200 800', 'bricolage-grotesque-latin-standard-normal.woff2', LATIN),
    ('Nunito', '200 1000', 'nunito-cyrillic-ext-wght-normal.woff2', CYR_EXT),
    ('Nunito', '200 1000', 'nunito-cyrillic-wght-normal.woff2', CYR),
    ('Nunito', '200 1000', 'nunito-latin-ext-wght-normal.woff2', LATIN_EXT),
    ('Nunito', '200 1000', 'nunito-latin-wght-normal.woff2', LATIN),
    ('Unbounded', '200 900', 'unbounded-cyrillic-ext-wght-normal.woff2', CYR_EXT),
    ('Unbounded', '200 900', 'unbounded-cyrillic-wght-normal.woff2', CYR),
    ('Unbounded', '200 900', 'unbounded-latin-ext-wght-normal.woff2', LATIN_EXT),
    ('Unbounded', '200 900', 'unbounded-latin-wght-normal.woff2', LATIN),
]


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = ['/* ЗГЕНЕРОВАНО tools/build_css.py з ' + ', '.join(ORDER) + '. Не редагуйте вручну. */\n']
    for fam, w, f, rng in FACES:
        out.append("@font-face{font-family:'%s';font-style:normal;font-display:swap;font-weight:%s;"
                   "src:url(/assets/fonts/%s) format('woff2');unicode-range:%s}\n" % (fam, w, f, rng))
    for name in ORDER:
        with open(os.path.join(root, name), encoding='utf-8') as fh:
            out.append('\n/* ===== ' + name + ' ===== */\n' + fh.read().rstrip() + '\n')
    with open(os.path.join(root, 'app.css'), 'w', encoding='utf-8') as fh:
        fh.write(''.join(out))
    print('app.css', sum(len(x) for x in out) // 1024, 'KB')


if __name__ == '__main__':
    main()
