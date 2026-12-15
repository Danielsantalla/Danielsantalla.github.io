"""Generate discovery sitemaps from the actual public HTML, not repository internals."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

ORIGIN = "https://danielsantalla.com"
NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
VIDEO = "http://www.google.com/schemas/sitemap-video/1.1"
ET.register_namespace("", NS)
ET.register_namespace("video", VIDEO)


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.canonical = []
        self.noindex = False
        self.videos = []
        self.media = set()
        self.in_json = False
        self.buffer = []
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.canonical.append(a.get("href"))
        if tag == "meta" and (a.get("name") or "").lower() in {"robots", "googlebot"}:
            directives = re.split(r"[\s,]+", (a.get("content") or "").lower())
            self.noindex |= "noindex" in directives or "none" in directives
        if tag in {"video", "source"} and a.get("src"):
            src = a["src"]
            self.media.add(ORIGIN + src if src.startswith("/") else src)
        if tag == "script" and a.get("type") == "application/ld+json":
            self.in_json = True
            self.buffer = []

    def handle_data(self, data):
        if self.in_json:
            self.buffer.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self.in_json:
            self.in_json = False
            obj = json.loads("".join(self.buffer))
            nodes = obj if isinstance(obj, list) else obj.get("@graph", [obj])
            self.videos.extend(n for n in nodes if isinstance(n, dict) and n.get("@type") == "VideoObject")


def add(parent, ns, tag, value):
    ET.SubElement(parent, f"{{{ns}}}{tag}").text = value


def local_asset(output, url):
    if not isinstance(url, str) or not url.startswith(ORIGIN + "/"):
        return False
    parts = urlsplit(url)
    path = output / parts.path.lstrip("/")
    return path.resolve().is_relative_to(output.resolve()) and path.is_file()


def generate(output):
    output = Path(output)
    sitemap = ET.Element(f"{{{NS}}}urlset")
    video_sitemap = ET.Element(f"{{{NS}}}urlset")
    # A page must declare its actual public URL, with no conflicting canonical or noindex.
    for path in sorted(output.rglob("index.html")):
        relative = path.parent.relative_to(output).as_posix()
        url = ORIGIN + ("/" if relative == "." else "/" + relative + "/")
        page = Page(path.read_text(encoding="utf-8"))
        if page.noindex or page.canonical != [url]:
            continue
        entry = ET.SubElement(sitemap, f"{{{NS}}}url")
        add(entry, NS, "loc", url)
        valid = []
        for v in page.videos:
            fields = [v.get(k) for k in ("name", "description", "thumbnailUrl", "contentUrl")]
            if not all(isinstance(x, str) and x.strip() for x in fields):
                continue
            title, desc, thumb, content = fields
            if content not in page.media or not local_asset(output, content) or not local_asset(output, thumb):
                continue
            valid.append((title, desc, thumb, content, v.get("uploadDate")))
        if valid:
            entry = ET.SubElement(video_sitemap, f"{{{NS}}}url")
            add(entry, NS, "loc", url)
            for title, desc, thumb, content, date in valid:
                video = ET.SubElement(entry, f"{{{VIDEO}}}video")
                for tag, value in (("thumbnail_loc", thumb), ("title", title[:100]), ("description", desc[:2048]), ("content_loc", content)):
                    add(video, VIDEO, tag, value)
                if isinstance(date, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
                    add(video, VIDEO, "publication_date", date)
    for name, root in (("sitemap.xml", sitemap), ("video-sitemap.xml", video_sitemap)):
        ET.indent(root, space="  ")
        ET.ElementTree(root).write(output / name, encoding="utf-8", xml_declaration=True)
