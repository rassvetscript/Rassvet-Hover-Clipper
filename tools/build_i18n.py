"""Generate extension/_locales from tools/source.yaml.

    python tools/build_i18n.py          write the locale files
    python tools/build_i18n.py --check  only verify that they are up to date
"""
import json
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "tools" / "source.yaml"
LOCALES = ROOT / "extension" / "_locales"


def render():
    """Return {locale: messages.json text}; every key must exist in every locale."""
    data = yaml.safe_load(SOURCE.read_text(encoding="utf-8"))
    languages = set().union(*data.values())
    problems = [f"{key}: {lang}" for key, texts in data.items() for lang in sorted(languages) if not texts.get(lang)]
    if problems:
        sys.exit("Missing translations:\n  " + "\n  ".join(problems))
    return {
        lang: json.dumps({key: {"message": texts[lang]} for key, texts in data.items()}, ensure_ascii=False, indent=2) + "\n"
        for lang in sorted(languages)
    }


def outdated(rendered):
    existing = {path.name for path in LOCALES.iterdir()} if LOCALES.exists() else set()
    changed = [
        lang
        for lang, text in rendered.items()
        if lang not in existing or (LOCALES / lang / "messages.json").read_text(encoding="utf-8") != text
    ]
    return sorted(changed + list(existing - rendered.keys()))


def main():
    rendered = render()
    if "--check" in sys.argv[1:]:
        if stale := outdated(rendered):
            sys.exit(f"Locales out of date: {', '.join(stale)}. Run: python tools/build_i18n.py")
        print(f"{len(rendered)} locales are up to date.")
        return
    for lang, text in rendered.items():
        folder = LOCALES / lang
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "messages.json").write_text(text, encoding="utf-8", newline="\n")
    print(f"Wrote {len(rendered)} locales: {', '.join(rendered)}")


if __name__ == "__main__":
    main()
