# python apply.py patch.txt [--root .] [-x NAME_OR_GLOB ...] [--ls] [--dry]
import re, sys, os, argparse, fnmatch
from pathlib import Path

# Matched against each file/folder name and its relative path (fnmatch globs).
EXCLUDE = [
    ".git", "node_modules", ".wrangler", ".venv", "__pycache__", "dist", "build",
    "apply.py", "instructions.txt", "patch.txt", "package-lock.json",
    "*.png", "*.jpg", "*.jpeg", "*.webp", "*.gif", "*.ico", "*.glb", "*.woff", "*.woff2", "upload",
]

PAT = re.compile(
    r"@@@@ FILE ([^\n]+)\n@@@@ SEARCH\n(.*?)\n@@@@ SPLIT\n(.*?)\n?@@@@ END"
    r"|@@@@ WRITE ([^\n]+)\n(.*?)\n?@@@@ END",
    re.S,
)


def excluded(rel, name, pats):
    return any(fnmatch.fnmatch(name, p) or fnmatch.fnmatch(rel, p) for p in pats)


def walk(root, pats):
    out = []
    for dp, dns, fns in os.walk(root):
        rd = Path(dp).relative_to(root)
        dns[:] = [d for d in dns if not excluded((rd / d).as_posix(), d, pats)]
        out += [(rd / f).as_posix() for f in fns if not excluded((rd / f).as_posix(), f, pats)]
    return sorted(out)


def norm(name):
    n = name.strip().strip("`'\"").replace("\\", "/")
    return n[2:] if n.startswith("./") else n


def resolve(name, files):
    n = norm(name)
    if n in files:
        return n, None
    hits = [f for f in files if f.endswith("/" + n)]
    if len(hits) == 1:
        return hits[0], None
    return None, f"'{n}': " + ("ambiguous -> " + ", ".join(hits) if hits else "file not found")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("patch", nargs="?", default="patch.txt")
    ap.add_argument("--root", default=".")
    ap.add_argument("-x", "--exclude", action="append", default=[])
    ap.add_argument("--ls", action="store_true", help="list project files and exit")
    ap.add_argument("--dry", action="store_true", help="validate only, write nothing")
    a = ap.parse_args()

    root = Path(a.root).resolve()
    files = walk(root, EXCLUDE + a.exclude)
    if a.ls:
        print("\n".join(files))
        return

    text = Path(a.patch).read_text(encoding="utf-8").replace("\r\n", "\n").strip()
    if text.startswith("ERROR:"):
        sys.exit(text)
    text = re.sub(r"^```\w*\n|\n```\s*$", "", text)

    matches = list(PAT.finditer(text))
    errs, edits, writes = [], {}, {}
    if not matches or text.count("@@@@ END") != len(matches):
        errs.append(f"malformed patch: found {len(matches)} parsable blocks, {text.count('@@@@ END')} END markers")

    for m in matches:
        if m.group(1):
            p, err = resolve(m.group(1), files)
            if err:
                errs.append(err)
            else:
                edits.setdefault(p, []).append((m.group(2), m.group(3)))
        else:
            n = norm(m.group(4))
            if not (root / n).resolve().is_relative_to(root):
                errs.append(f"'{n}': path escapes project root")
            else:
                writes[n] = m.group(5)

    out = {}  # path -> (content, crlf)
    skipped = []
    for p, blocks in edits.items():
        raw = open(root / p, encoding="utf-8", newline="").read()
        crlf = "\r\n" in raw
        src = raw.replace("\r\n", "\n")
        todo, ok = [], True
        for i, (old, new) in enumerate(blocks, 1):
            c = src.count(old)
            done = bool(new.strip()) and new in src  # replacement already present
            if c == 1 and not (done and old in new):
                todo.append((old, new))
            elif done and (c == 0 or old in new):
                skipped.append(f"{p} block {i}: already applied")
            else:
                errs.append(f"{p} block {i}: {c} matches" + (", replacement not found either" if c == 0 else ""))
                ok = False
        if ok and todo:
            for old, new in todo:
                src = src.replace(old, new, 1)
            out[p] = (src, crlf)
            edits[p] = todo

    if errs:
        sys.exit("Nothing written:\n  " + "\n  ".join(errs))
    for s in skipped:
        print(f"{'[dry] ' if a.dry else ''}skip      {s}")

    for n, content in writes.items():
        out[n] = (content, False)

    for p in out:
        kind = "write" if p in writes else f"edit x{len(edits[p])}"
        print(f"{'[dry] ' if a.dry else ''}{kind:9} {p}")
    if a.dry:
        return

    for p, (content, crlf) in out.items():
        path = root / p
        path.parent.mkdir(parents=True, exist_ok=True)
        if crlf:
            content = content.replace("\n", "\r\n")
        open(path, "w", encoding="utf-8", newline="").write(content)
    print(f"Done: {len(out) - len(writes)} files edited, {len(writes)} written, {len(skipped)} blocks skipped")


main()