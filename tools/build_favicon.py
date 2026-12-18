"""Publish the selected wordmark outlines and refresh the static page headers."""
from pathlib import Path
import os
import re

root = Path(__file__).resolve().parents[1]
source = (root / "docs/favicon/a-light.svg").read_text(encoding="utf8")
icon = root / "assets/ce-wordmark.svg"
assert source.count('fill="#18191b"') == 2
svg = source.replace('fill="#18191b" ', '').replace(
    '><path', '>\n<style>path{fill:#18191b}@media(prefers-color-scheme:dark){path{fill:#f5f6f8}}</style>\n<path', 1
)
icon.write_text(svg + "\n", encoding="utf8")

pages = [root / "index.html", *sorted(root.glob("articles/*/index.html"))]
pages.extend(root / section / "index.html" for section in ("sentences", "favorites", "vocabulary"))
for page in pages:
    href = Path(os.path.relpath(icon, page.parent)).as_posix()
    tag = f'<link rel="icon" type="image/svg+xml" href="{href}">'
    original = page.read_bytes()
    updated, count = re.subn(rb'<link rel="icon" [^>]*>', tag.encode(), original)
    assert count == 1, page
    if updated != original:
        page.write_bytes(updated)
print(f"Checked {len(pages)} page headers: {icon.name}")
