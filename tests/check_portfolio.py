"""Dependency-free integrity checks. Run: python3 tests/check_portfolio.py"""
import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class PortfolioParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.projects = []
        self.references = []
        self.ids = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if 'data-project' in values:
            self.projects.append(values['data-project'])
        if 'id' in values:
            self.ids.append(values['id'])
        for key in ('src', 'href', 'poster', 'data-src'):
            value = values.get(key, '')
            if value and not value.startswith(('http:', 'https:', '#', 'data:')):
                self.references.append(value)


page = (ROOT / 'index.html').read_text()
parser = PortfolioParser()
parser.feed(page)
data = (ROOT / 'js/projects.js').read_text().split('=', 1)[1].strip().rstrip(';')
projects = json.loads(data)
assert len(projects) == 18, 'Expected the 18 existing portfolio projects'
assert parser.projects == [p['id'] for p in projects], 'Project data and HTML differ'
assert len(parser.ids) == len(set(parser.ids)), 'Duplicate HTML IDs'
assert '[...]' not in page, 'Truncated source content remains'
for path in parser.references:
    assert (ROOT / path).is_file(), f'Missing HTML reference: {path}'
for project in projects:
    if 'video' in project:
        for path in (f'img/{project["video"]}.mp4', f'img/previews/{project["video"]}.mp4', f'img/posters/{project["video"]}.jpg'):
            assert (ROOT / path).is_file(), f'Missing media: {path}'
    else:
        for path in project['images']:
            assert (ROOT / 'img' / path).is_file(), f'Missing case screen: {path}'
for css in (ROOT / 'css').rglob('*.css'):
    for path in re.findall(r'url\([\'\"]?([^\)\'\"]+)', css.read_text()):
        if not path.startswith(('http:', 'https:', 'data:')):
            assert (css.parent / path).is_file(), f'Missing CSS asset: {path}'
print('PASS: 18 projects; all local assets, project media and CSS references exist; unique IDs; no truncated content.')
