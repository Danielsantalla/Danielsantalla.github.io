import importlib.util
from pathlib import Path
import tempfile
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("site_sitemaps", ROOT / "scripts/site_sitemaps.py")
s = importlib.util.module_from_spec(spec)
spec.loader.exec_module(s)

class SitemapTests(unittest.TestCase):
    def test_discovery_and_video(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            def page(path, canonical, extra=""):
                p = root / path / "index.html"
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(f'<link rel="canonical" href="{canonical}">{extra}', encoding="utf-8")
            base = s.ORIGIN
            page(".", base + "/")
            page("new", base + "/new/")
            page("old", base + "/new/")
            page("private", base + "/private/", '<meta name="robots" content="noindex,follow">')
            page("video", base + "/video/", '<video src="/clip.mp4"></video><script type="application/ld+json">{"@type":"VideoObject","name":"A & B","description":"Demo","thumbnailUrl":"https://danielsantalla.com/cover.jpg","contentUrl":"https://danielsantalla.com/clip.mp4"}</script>')
            (root / "clip.mp4").touch()
            (root / "cover.jpg").touch()
            s.generate(root)
            def locations(name):
                return {x.text for x in ET.parse(root / name).findall(f".//{{{s.NS}}}loc")}
            self.assertEqual(locations("sitemap.xml"), {base + "/", base + "/new/", base + "/video/"})
            self.assertEqual(locations("video-sitemap.xml"), {base + "/video/"})
            self.assertEqual(ET.parse(root / "video-sitemap.xml").find(f".//{{{s.VIDEO}}}title").text, "A & B")
            (root / "clip.mp4").unlink()
            s.generate(root)
            self.assertEqual(locations("video-sitemap.xml"), set())
