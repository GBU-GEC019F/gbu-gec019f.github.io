"""Directory completeness, trust boundaries, and historical-session validation."""
import copy
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import build


class DirectoryTests(unittest.TestCase):
    def test_all_groups_visible_without_invented_links(self):
        rows = build.group_directory()
        self.assertEqual({r['group'] for r in rows}, set(build.GROUPS))
        self.assertEqual(len(rows), 17)
        for row in rows:
            self.assertEqual(row['session'], 'fall-2026')
            for p in row['projects']:
                if p['stage'] == 'planned':
                    self.assertFalse(p['repository'] or p['demo'])
                else:
                    self.assertTrue(p['repository'].startswith('https://github.com/'))
                self.assertNotIn('submission', p)

    def test_invalid_urls_private_fields_and_duplicate_groups_rejected(self):
        fixture = copy.deepcopy(build.group_directory()[0])
        cases = []
        bad = copy.deepcopy(fixture); bad['student_id'] = 'private'; cases.append([bad])
        bad = copy.deepcopy(fixture); bad['projects'][0].update(stage='prototype',repository='javascript:alert(1)'); cases.append([bad])
        bad = copy.deepcopy(fixture); bad['projects'][0]['demo'] = 'https://example.com/'; cases.append([bad])
        cases.append([fixture, fixture])
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory); (root/'data').mkdir()
            with patch.object(build, 'ROOT', root):
                for rows in cases:
                    (root/'data/group-directory.json').write_text(json.dumps(rows),encoding='utf-8')
                    with self.subTest(rows=rows), self.assertRaises(ValueError):
                        build.group_directory()
                old = copy.deepcopy(fixture)
                new = copy.deepcopy(fixture); new['session'] = 'spring-2027'
                (root/'data/group-directory.json').write_text(json.dumps([old,new]),encoding='utf-8')
                self.assertEqual(len(build.group_directory()),2)


if __name__ == '__main__': unittest.main()
