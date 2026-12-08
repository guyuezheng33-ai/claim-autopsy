# External review protocol: three claims, three answers, record what they did

**Current count: 0 external sessions.** All 6 records in `evidence/sessions/` are `operator=self`.
Gate A40 prints the external-operator count on every audit run, so this number cannot be raised
by editing a document. This file is the method for the first outside sessions; it is not a claim
that any took place.

## Who and how long

- 2–3 people who did not build the tool and have not been briefed on how it works.
- 12–15 minutes each, in person or over a screen share. No install on their side.
- The builder types; the reviewer talks. The builder does not explain verdicts in advance.

## The three claims (fixed per scenario, so sessions are comparable)

`tools/run_external_session.py` shows each claim with its real verdict, the atom, the cited
sources and the reason. Each scenario has one refuted, one supported and one refused claim; the
refusal is included on purpose, because a reviewer who only sees agreements never tests the part
this product is built around.

| Scenario (`--scenario`) | Refuted | Supported | Refused (`undetermined`) |
|---|---|---|---|
| `paper` (default) | Getting a flu vaccine gives you the flu. | A common cold can resolve on its own. | Coffee causes cancer in children. |
| `news` | Cold weather kills the coronavirus. | The Earth is round. | Vitamin C cures the flu. |
| `script` | Antibiotics can treat a common cold. | Antibiotics cause side effects. | Coffee stunts growth in teenagers. |

## The three recorded answers

After the three claims the tool asks, and stores verbatim:

1. **Outcome** — did they keep, drop or rephrase anything the tool said? One of four:
   `used`, `discarded`, `re_prompted`, `no_opinion`.
2. **Why** — one sentence in their words (at least 10 characters; silence is not a data point).
3. **Would you pay for this as it stands?** — `no`, `unsure` or `yes`.

## Record what they actually did

- Type their words. Do not tidy them, translate them into product language, or answer for them.
- Keep `discarded` and `re_prompted` outcomes. A session that went badly is still evidence;
  deleting it would make the remaining ones meaningless.
- Write down what they did, not what they said they would do: where they hesitated, which
  verdict they questioned, whether they opened the source.
- Never edit a session file afterwards. Each file carries a content hash and kernel/corpus
  fingerprints; `tools/verify_sessions.py` and gate A40 fail on an edited or unreplayable record.

## Commands

The commands below use `python` for portability (stdlib-only, Python 3.11+). On the
builder's Windows machine a fresh PowerShell's bare `python` is a 0-byte Microsoft Store
stub, so use the interpreter that matches `evidence/run_receipt.json` and has **no**
Playwright installed — Python 3.13.16 at
`C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe`
(discover a moved base with
`Get-ChildItem "$env:LOCALAPPDATA\Doubao\User Data\sandbox_runtime\bases\*\python\python.exe"`).
Do **not** re-mint with any virtualenv that has Playwright installed (a separate local dev
venv is Python 3.13.18 + Playwright): gate A38 must stay the honest `playwright_not_installed`
skip that the stdlib-only CI reproduces.
Recording and `verify_sessions.py` also run under the no-Playwright interpreter; the session
fingerprint records the Python version, but replay compares only the kernel/corpus hashes.

```bash
# dry run: walks the three claims with canned answers and writes nothing
python tools/run_external_session.py --rehearse

# a real session: writes evidence/sessions/<UTC time>_external-reviewer.json
python tools/run_external_session.py --operator external-reviewer --channel screen-share --scenario paper

# replay every record and print the external-operator count
python tools/verify_sessions.py
```

On that Windows machine, prefix each call with the absolute interpreter, for example:

```powershell
& 'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe' tools/run_external_session.py --rehearse
```

After recording, re-mint in the fixed six-step order so the receipt and manifest include the
new file; the last command must print `0 problems`:

```bash
python tools/make_receipt.py final --bootstrap
python -m core.audit final
python tools/make_receipt.py final
python -m core.audit final
python tools/check_manifest.py --write
python tools/check_manifest.py
```

## What to claim afterwards

Quote the count A40 prints and the outcomes as recorded, for example "2 external sessions:
1 used, 1 discarded". Do not describe a rehearsal or a builder session as external testing.
