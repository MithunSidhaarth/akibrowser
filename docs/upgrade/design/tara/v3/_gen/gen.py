# Build Tara widget pages: shell.html + <name>.part -> <out>/w-<name>.html
import sys, pathlib, re
here = pathlib.Path(__file__).parent
out = pathlib.Path(sys.argv[1])
shell = (here / 'shell.html').read_text(encoding='utf-8')
for name in sys.argv[2:]:
    parts = dict(re.findall(r'^@@(\w+)\n(.*?)(?=^@@|\Z)', (here / f'{name}.part').read_text(encoding='utf-8'), re.S | re.M))
    page = shell
    for k in ['TITLE', 'DEF', 'BAR', 'SEGS', 'CSS', 'BODY', 'JS', 'NOTE']:
        page = page.replace('{{' + k + '}}', parts.get(k, '').strip())
    assert '{{' not in page.replace('${', ''), name
    (out / f'w-{name}.html').write_text(page, encoding='utf-8', newline='\n')
    print('wrote', out / f'w-{name}.html')
