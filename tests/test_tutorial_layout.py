import hashlib
import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class TutorialLayoutTests(unittest.TestCase):
    def test_detail_pages_have_one_title_and_preserve_notes(self):
        paths = list((ROOT / 'tutorials').glob('*/index.html'))
        self.assertEqual(len(paths), 14)
        for path in paths:
            with self.subTest(page=path.parent.name):
                html = path.read_text()
                notes = re.search(r'<div class="tutorial-notes">(.*?)</div>', html).group(1)
                self.assertNotRegex(notes, r'<h[1-6]\b')
                self.assertTrue(notes.startswith('<p>'))
                self.assertIn('class="tutorial-date"', notes)
                self.assertEqual(len(re.findall(r'<h1\b', html)), 1)
                self.assertIn('class="one-line"', html)
                self.assertIn('class="post-video"', html)
                self.assertIn('<a href="/privacy/">Privacy</a>', html)
                self.assertNotIn('class="social-legal"', html)
                self.assertNotIn('class="metrics-legend"', html)

    def test_new_youtube_lessons_are_discoverable_and_have_local_posters(self):
        import json
        import xml.etree.ElementTree as ET
        mapping = json.loads((ROOT / 'data/social-sources.json').read_text())['tutorials']
        new = {
            '/tutorials/interactive-snow-in-unity/': 'BpqPm8URw3Y',
            '/tutorials/drawing-in-unity/': 'sVFRzxD9wBQ',
            '/tutorials/portals-in-shader-graph/': 'wnJ2MqqirtU',
            '/tutorials/electric-orbs-vfx/': 'GWTXHarZKgE',
            '/tutorials/3d-parallax-in-2d/': 'oIpOtreDylQ',
        }
        listing = (ROOT / 'tutorials/index.html').read_text()
        sitemap = {loc.text for loc in ET.parse(ROOT / 'sitemap.xml').findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
        rss = {item.findtext('link') for item in ET.parse(ROOT / 'rss.xml').findall('.//item')}
        for path, video_id in new.items():
            with self.subTest(path=path):
                canonical = 'https://danielsantalla.com' + path
                self.assertIn(canonical, sitemap)
                self.assertIn(canonical, rss)
                self.assertIn(f'href="{path}"', listing)
                self.assertIn({'path': path, 'youtube_id': video_id}, mapping)
                html = (ROOT / path.strip('/') / 'index.html').read_text()
                self.assertIn(f'href="{canonical}"', html)
                self.assertIn(f'https://www.youtube.com/watch?v={video_id}', html)
                self.assertIn('Technical Breakdown', html)
                self.assertIn(f'data-youtube-id="{video_id}"', html)
                self.assertIn(f'/assets/posts/youtube-{video_id}.jpg', html)
                self.assertTrue((ROOT / f'assets/posts/youtube-{video_id}.jpg').is_file())
                self.assertNotIn('<iframe', html)
                self.assertIn('/assets/site-analytics.js', html)

    def test_tutorials_load_current_layout_version(self):
        version = hashlib.sha256((ROOT / 'style.css').read_bytes()).hexdigest()[:12]
        for path in (ROOT / 'tutorials').rglob('index.html'):
            with self.subTest(page=str(path.relative_to(ROOT))):
                self.assertIn(f'href="/style.css?v={version}"', path.read_text())


if __name__ == '__main__':
    unittest.main()
