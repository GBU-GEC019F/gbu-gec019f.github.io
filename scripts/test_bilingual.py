"""Check language parity and the expanded project-group boundary."""
from html.parser import HTMLParser
from pathlib import Path
import unittest
import build

ROOT = Path(__file__).resolve().parents[1]

class Page(HTMLParser):
    def __init__(self, name):
        super().__init__()
        self.links = []
        self.ids = []
        self.lang = None
        self.languages = {}
        self.feed((ROOT / name).read_text(encoding='utf-8'))
    def handle_starttag(self, tag, attributes):
        a = dict(attributes)
        if tag == 'html': self.lang = a.get('lang')
        if 'id' in a: self.ids.append(a['id'])
        if tag == 'a':
            self.links.append(a.get('href', ''))
            if 'data-language' in a: self.languages[a['data-language']] = a

class BilingualTests(unittest.TestCase):
    def test_group_boundaries(self):
        self.assertEqual(build.GROUPS, [f'G{i:02d}' for i in range(1,18)])
        fixture = dict(id='test-only', group='G17', title='Test', summary='Fixture',
                       repository='https://github.com/example/test',
                       submission='https://github.com/example/test/commit/'+'a'*40)
        for group in ('G16','G17'):
            build.validate(dict(fixture,group=group),'projects')
        with self.assertRaises(ValueError): build.validate(dict(fixture,group='G18'),'projects')
        translated = build.validate(dict(fixture,title_zh='测试项目',summary_zh='仅用于验证的说明'),'projects')
        self.assertEqual(translated['title_zh'], '测试项目')
    def test_navigation_and_language_choice(self):
        en, zh = Page('index.html'), Page('zh.html')
        self.assertEqual((en.lang, zh.lang), ('en','zh-CN'))
        for p, active in ((en,'en'),(zh,'zh')):
            self.assertEqual(set(p.languages), {'en','zh'})
            self.assertEqual(p.languages[active].get('aria-current'), 'page')
            self.assertEqual(len(p.ids), len(set(p.ids)))
        self.assertEqual(set(en.ids),set(zh.ids))
        self.assertIn('fall-2026/highlights/?lang=en', en.links)
        self.assertIn('fall-2026/highlights/', zh.links)
        self.assertIn('fall-2026/highlights/progress.html?lang=en', en.links)
        self.assertIn('fall-2026/highlights/progress.html', zh.links)
        for target in ('#projects','#portfolios','#publish','#highlights',
                       'fall-2026/highlights/play.html','fall-2026/highlights/reflections.html',
                       'https://github.com/GBU-GEC019F/gbu-gec019f.github.io/issues/new?template=showcase-submission.yml','#publish'):
            self.assertIn(target,en.links)
            self.assertIn(target,zh.links)
    def test_copy_and_assets(self):
        en=(ROOT/'index.html').read_text(encoding='utf-8')
        zh=(ROOT/'zh.html').read_text(encoding='utf-8')
        self.assertIn('17 project groups',en)
        self.assertIn('17 个项目小组',zh)
        self.assertNotIn('G01–G15',en+zh)
        self.assertIn('15 students',en)  # Existing highlights count is not a group count.
        self.assertIn('15 位同学',zh)
        self.assertIn('项目展厅',zh)
        self.assertIn('CONTRIBUTING.zh-CN.md',zh)
        for name in ('course-logo.png','showcase-cover.png','campus-line-art.png'):
            self.assertTrue((ROOT/'assets/gbu'/name).read_bytes().startswith(b'\x89PNG\r\n\x1a\n'))

if __name__ == '__main__': unittest.main()
