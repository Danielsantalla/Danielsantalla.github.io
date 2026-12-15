import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class SiteFooterTests(unittest.TestCase):
    def test_shared_footer_on_content_pages(self):
        pages = [ROOT / 'index.html', ROOT / '404.html']
        for folder in ('about', 'portfolio', 'playground', 'privacy', 'say-hi', 'desktop-fishes', 'artstudiovr-comingsoon', 'artstudiovrprivacypolicy', 'tools-projects', 'tutorials', 'work'):
            pages.extend(p for p in (ROOT / folder).rglob('index.html') if p.relative_to(ROOT).as_posix() != 'playground/paper-plane/index.html')
        expected = None
        for path in pages:
            with self.subTest(page=str(path.relative_to(ROOT))):
                html = path.read_text(encoding='utf-8')
                footers = re.findall(r'<footer\\b.*?</footer>', html, re.S)
                self.assertEqual(len(footers), 1)
                if expected is None:
                    expected = footers[0]
                self.assertEqual(footers[0], expected)
                for url in ('/say-hi/', '/privacy/', 'https://www.linkedin.com/in/danielsantalla/', 'https://twitter.com/danielsantalla', 'https://www.youtube.com/channel/UCWdqVrdYuF4hTBkK53Ml_Dw', 'https://www.patreon.com/danielsantalla'):
                    self.assertIn(f'href="{url}"', footers[0])
                self.assertNotIn('href="/rss.xml"', footers[0])

    def test_rss_discovery_remains(self):
        html = (ROOT / 'tutorials/index.html').read_text(encoding='utf-8')
        self.assertIn('type="application/rss+xml"', html)
        self.assertNotIn('Subscribe via RSS', html)
        self.assertTrue((ROOT / 'rss.xml').is_file())
