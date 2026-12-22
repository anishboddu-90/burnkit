"""Build the offline app from the reviewed, local sources."""
from pathlib import Path
from html import escape
import json

root = Path(__file__).resolve().parents[1]
web = root / "web"
def build():
    page = (web / "template.html").read_text(encoding="utf-8")
    for key, path in [("STYLE", web / "style.css"), ("DATA", root / "data/trees.json"),
                      ("ENGINE", web / "engine.js"), ("APP", web / "app.js")]:
        text = path.read_text(encoding="utf-8")
        if key == "DATA":
            assert len(json.loads(text)) == 32508
        assert "</script" not in text.lower() and page.count(f"/*{key}*/") == 1
        page = page.replace(f"/*{key}*/", text)
    # Embed only our reviewed local puzzle, as inert text until the player opens it.
    puzzle = (web / "move9.html").read_text(encoding="utf-8")
    assert page.count("/*MOVE9*/") == 1
    page = page.replace("/*MOVE9*/", escape(puzzle, quote=False))
    (root / "BurnKit.html").write_text(page, encoding="utf-8")
if __name__ == "__main__":
    build()
