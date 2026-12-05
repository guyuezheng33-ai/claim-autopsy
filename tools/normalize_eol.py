"""Rewrite working-tree files to the line endings a fresh clone will check out.

`.gitattributes` forces CRLF on checkout (and LF for `*.sh`), and the run receipt and
FINAL_MANIFEST.md hash the working-tree bytes. A file saved with the other line ending
hashes differently here than in a fresh clone, so the clone fails A37 and the manifest.
Run this before re-minting the receipt and the manifest. It only changes line endings
of tracked text files; `git diff` stays empty for them.

Usage: python tools/normalize_eol.py [--check]
--check lists the files that would change and exits 1 if there are any.
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def targets():
    raw = subprocess.check_output(["git", "ls-files", "--eol", "-z"], cwd=ROOT)
    for entry in raw.decode("utf-8").split("\0"):
        if not entry.strip():
            continue
        meta, _, path = entry.partition("\t")
        fields = meta.split()
        index_eol = fields[0] if fields else ""
        attr = " ".join(fields[2:])
        if index_eol in ("i/-text", "i/none") or "-text" in attr:
            continue
        if "eol=crlf" in attr:
            yield path, b"\r\n"
        elif "eol=lf" in attr:
            yield path, b"\n"


def convert(data, eol):
    lf = data.replace(b"\r\n", b"\n")
    return lf if eol == b"\n" else lf.replace(b"\n", b"\r\n")


def main():
    check = "--check" in sys.argv
    changed = []
    for rel, eol in targets():
        path = os.path.join(ROOT, rel)
        if not os.path.isfile(path):
            continue
        with open(path, "rb") as fh:
            data = fh.read()
        if b"\0" in data:
            continue
        new = convert(data, eol)
        if new != data:
            changed.append(rel)
            if not check:
                with open(path, "wb") as fh:
                    fh.write(new)
    for rel in changed:
        print(("would fix " if check else "fixed ") + rel)
    print("%d file(s) %s" % (len(changed), "need normalising" if check else "normalised"))
    return 1 if (check and changed) else 0


if __name__ == "__main__":
    sys.exit(main())
