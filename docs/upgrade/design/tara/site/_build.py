# Substitutes shared <!--HEAD--> <!--NAV--> <!--FOOT--> into src/*.html -> *.html. Run: python _build.py
import glob,os,re
STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7aa7ff"/><stop offset=".55" stop-color="#9a82ff"/><stop offset="1" stop-color="#ff8a86"/></linearGradient></defs><path fill="url(#tg)" d="M12 1C13 8 16 11 23 12 16 13 13 16 12 23 11 16 8 13 1 12 8 11 11 8 12 1Z"/></svg>'
PAGES=[('index','Home'),('features','Features'),('download','Download'),('privacy','Privacy'),('about','About')]
def nav(cur):
    cu=' aria-current="page"'
    l=''.join('<a href="%s.html"%s>%s</a>'%(p,cu if p==cur else '',t) for p,t in PAGES[1:])
    return f'<a class="skip" href="#main">Skip to content</a><header class="nav"><div class="wrap"><a class="brand" href="index.html">{STAR}Tara</a><nav aria-label="Main">{l}</nav></div></header>'
FOOT='''<footer class="ft"><div class="wrap"><div><a class="brand" href="index.html" style="margin-bottom:6px">'''+STAR+'''Tara</a><p>Tara 0.1, a first version. Pre-release: no public download yet. Windows is a trademark of Microsoft; Tara is an independent project and is not affiliated with or endorsed by Microsoft.</p></div><div><a href="features.html">Features</a><br><a href="download.html">Download</a><br><a href="privacy.html">Privacy</a><br><a href="about.html">About</a></div><div><a href="https://github.com/MithunSidhaarth/tara">Source on GitHub</a><p>Screens on this site are illustrations, not captures of the app.</p></div></div></footer>'''
HEAD='''<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#06070d"><link rel="icon" href="../assets/tara-256.png"><link rel="stylesheet" href="../page.css"><link rel="stylesheet" href="../tara.css"><link rel="stylesheet" href="../widgets.css"><link rel="stylesheet" href="site.css">'''
SCR='<script src="../tara.js"></script><script src="../widgets.js"></script><script src="site.js"></script>'
for f in glob.glob('src/*.html'):
    n=os.path.basename(f)[:-5]; s=open(f,encoding='utf8').read()
    s=s.replace('<!--HEAD-->',HEAD).replace('<!--NAV-->',nav(n)).replace('<!--FOOT-->',FOOT).replace('<!--SCRIPTS-->',SCR)
    open(n+'.html','w',encoding='utf8').write(s)
print('built')
