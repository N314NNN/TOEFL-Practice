"""Build the offline HTML with Python 3.9+ and the standard library."""
import argparse
import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def prepare_bank(path, output):
    """Rebase local PDF and audio references. Do not copy the source files."""
    data = json.loads(path.read_text(encoding="utf-8"))
    if not data.get("sets") or not data.get("item_counts"):
        raise ValueError("Expected a structured question bank with sets and item_counts")

    def relative(name):
        if not name:
            return ""
        if any(char in name for char in (":", "?", "#")) or Path(name).is_absolute():
            raise ValueError("Use relative paths for media and documents")
        target = (path.parent / name).resolve(strict=True)
        return Path(os.path.relpath(target, output.parent)).as_posix()

    def rebase(obj):
        if isinstance(obj, list):
            for item in obj:
                rebase(item)
        if isinstance(obj, dict):
            for key, value in obj.items():
                if key == "uid" and not re.fullmatch(r"[ST][0-9]+-(?:[RL][0-9]+|[SW])-[0-9]{2}", value):
                    raise ValueError("Invalid question UID")
                if key in ("id", "page", "module", "length") and type(value) is not int:
                    if key != "id" or not re.fullmatch(r"[ST][0-9]+", str(value)):
                        raise ValueError("Invalid field: " + key)
                if key == "choices" and not set(value).issubset({"A", "B", "C", "D"}):
                    raise ValueError("Use A to D for choice keys")
                if key in ("media", "pdf", "directions"):
                    obj[key] = [relative(v) for v in value] if isinstance(value, list) else relative(value)
                else:
                    rebase(value)

    rebase(data)
    for group in data["sets"]:
        if not re.fullmatch(r"[ST][0-9]+", group["id"]):
            raise ValueError("Use set IDs such as S1 or T1")
    return "const bank = " + json.dumps(data, ensure_ascii=False).replace("<", "\\u003c") + ";"


def build(output, bank=None, lang="zh-CN"):
    page = read("index-ja.html" if lang == "ja" else "index.html")
    page = page.replace("script-src 'self' file:", "script-src 'unsafe-inline'")
    for css in re.findall(r'<link rel="stylesheet" href="([^"]+)">', page):
        page = page.replace(f'<link rel="stylesheet" href="{css}">', "<style>\n" + read(css) + "</style>")
    for js in re.findall(r'<script src="([^"]+)"></script>', page):
        code = prepare_bank(bank, output) if bank and js == "bank.js" else read(js)
        page = page.replace(f'<script src="{js}"></script>', "<script>\n" + code + "\n</script>")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(page, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lang", choices=("zh-CN", "ja"), default="zh-CN")
    parser.add_argument("--bank", type=Path, help="Local JSON bank matching the example in bank.js")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    name = "TOEFL-Practice-ja.html" if args.lang == "ja" else "TOEFL-Practice.html"
    target = (args.out or ROOT / "dist" / name).resolve()
    if target.suffix.lower() != ".html" or target in (ROOT / "index.html", ROOT / "index-ja.html"):
        parser.error("Choose an HTML file other than the source index.html")
    if args.bank and (target.parent == ROOT or ROOT in target.parents):
        parser.error("Store private practice material outside the public source tree")
    build(target, args.bank.resolve() if args.bank else None, args.lang)
    print(target)
