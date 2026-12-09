import sys
slug, sha = sys.argv[1], sys.argv[2]
s = open(__file__.replace('creative_sql.py', 'creative-apply.sql')).read()
print(s.replace('__SLUG__', slug).replace('__URL__', 'https://raw.githubusercontent.com/shermandevco/Movilang/%s/tools/fixes/creative-%s.json' % (sha, slug)))
