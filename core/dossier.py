"""Handoff dossier: conclusions of an inherited report mapped to the material.

One report is split into its conclusions; each conclusion is matched against the
supplied candidate sources through the existing batch matcher. The pack takes
three outputs home: conclusions that rest on a source, an unsupported page for
conclusions no supplied source addresses, and a disagreement page where sources
split. The matcher and its alignment labels stay the background mechanism; the
artifact a handoff reader takes away is the Markdown pack.

Offline rules-only is the default. Live AI is opted in explicitly and cannot
change an alignment label.
"""
import datetime
import hashlib
import json
import os

from . import court_batch

MAX_CONCLUSIONS = 12
# One claim may use AI on at most one source; a whole pack may use AI on at most
# two conclusions. A dossier stays a handoff artefact, not an unbounded model job.
MAX_AI_CONCLUSIONS = 2
FIXTURES = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                        "data", "dossier_cases.json")

ALIGNMENT_LABEL = {
    "supported": "Resting on a source",
    "refuted": "Refuted by a source",
    "unsupported": "No supplied source addresses it",
    "disagreement": "Sources disagree",
}


def _hash(obj):
    return hashlib.sha256(json.dumps(obj, ensure_ascii=False, sort_keys=True,
                                     separators=(",", ":")).encode("utf-8")).hexdigest()


def fixtures(path=None):
    path = path or FIXTURES
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def from_report(report, sources, **kwargs):
    """Split a multiline inherited report into conclusions and build the pack."""
    conclusions = [line.strip() for line in str(report or "").splitlines() if line.strip()]
    return build_dossier(conclusions, sources, **kwargs)


def _alignment(rows):
    supports = [r for r in rows if r["verdict"] == "supported"]
    refutes = [r for r in rows if r["verdict"] == "refuted"]
    if supports and refutes:
        return "disagreement", supports, refutes
    if supports:
        return "supported", supports, refutes
    if refutes:
        return "refuted", supports, refutes
    return "unsupported", supports, refutes


def build_dossier(conclusions, sources, live=False, model=None,
                   ai_limit=court_batch.MAX_AI_SOURCES, ai_conclusion_limit=MAX_AI_CONCLUSIONS):
    """Map every conclusion of an inherited report to the supplied sources.

    Rules always run first. When ``live`` is true the model is spent only on
    conclusions the rules could not settle, at most one source per conclusion
    and at most ``ai_conclusion_limit`` conclusions per pack. The judge still
    owns every alignment. Ordinary input never raises; validation failures come
    back as ``{"error": ...}``.
    """
    raw = [c.strip() for c in (conclusions or [])
           if isinstance(c, str) and c.strip()]
    if not raw:
        return {"error": "empty_conclusions"}
    if len(raw) > MAX_CONCLUSIONS:
        return {"error": "too_many_conclusions", "limit": MAX_CONCLUSIONS}
    if not isinstance(sources, list) or not sources:
        return {"error": "empty_sources"}

    try:
        ai_conclusion_limit = max(0, min(int(ai_conclusion_limit), MAX_AI_CONCLUSIONS))
    except (TypeError, ValueError):
        ai_conclusion_limit = 0
    budget = ai_conclusion_limit if live else 0
    entries = []
    shortlist = {}
    order = []
    ai_used_total = 0
    for i, text in enumerate(raw, 1):
        use_ai = budget > 0
        res = court_batch.run_batch(text, sources, live=use_ai,
                                     ai_limit=1 if use_ai else 0, model=model)
        if res.get("error"):
            return res
        used = int((res.get("summary") or {}).get("ai_used", 0) or 0)
        if used:
            budget -= 1
            ai_used_total += used
        rows = res["rows"]
        for r in rows:
            if r["sha256"] not in shortlist:
                shortlist[r["sha256"]] = {
                    "source_id": "S%d" % (len(order) + 1),
                    "name": r["name"],
                    "sha256": r["sha256"],
                    "chars": r["chars"],
                }
                order.append(r["sha256"])
        align, supports, refutes = _alignment(rows)
        mappings = [{
            "source_id": shortlist[r["sha256"]]["source_id"],
            "name": r["name"],
            "alignment": r["verdict"],
            "quote": r["quote"],
        } for r in rows]
        entries.append({
            "conclusion_id": "C%d" % i,
            "text": text,
            "alignment": align,
            "mappings": mappings,
            "sources_supporting": [r["name"] for r in supports],
            "sources_refuting": [r["name"] for r in refutes],
            "ai_assisted": bool(used),
            "ai_sources": [r["name"] for r in rows if r.get("mode") == "ai"],
        })

    unsupported = [{"conclusion_id": c["conclusion_id"], "text": c["text"]}
                   for c in entries if c["alignment"] == "unsupported"]
    disagreements = [{
        "conclusion_id": c["conclusion_id"],
        "text": c["text"],
        "supporting": c["sources_supporting"],
        "refuting": c["sources_refuting"],
    } for c in entries if c["alignment"] == "disagreement"]

    summary = {
        "conclusions": len(entries),
        "supported": sum(1 for c in entries if c["alignment"] == "supported"),
        "refuted": sum(1 for c in entries if c["alignment"] == "refuted"),
        "unsupported": len(unsupported),
        "disagreements": len(disagreements),
        "sources": len(shortlist),
        "ai_assisted_conclusions": sum(1 for c in entries if c["ai_assisted"]),
        "ai_model_calls": ai_used_total,
    }
    generated_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
    receipt = {
        "run_id": _hash({
            "conclusions": raw,
            "sources": [shortlist[s]["sha256"] for s in order],
            "alignments": [c["alignment"] for c in entries],
            "ai_assisted": [c["ai_assisted"] for c in entries],
        })[:16],
        "generated_at": generated_at,
        "model": (model or court_batch.llm.active_model()) if ai_used_total else None,
        "engine": ("deterministic matcher + rules triage + bounded AI bridge"
                   if ai_used_total else "deterministic matcher + rules triage"),
    }
    return {
        "mode": "handoff dossier",
        "input": {"conclusions": raw},
        "sources": [shortlist[s] for s in order],
        "conclusions": entries,
        "unsupported": unsupported,
        "disagreements": disagreements,
        "summary": summary,
        "receipt": receipt,
        "disclaimer": (
            "Each source is matched on its own. A disagreement means the supplied "
            "sources split; this pack does not pick a winner, and it is not an "
            "authoritative fact-check."
        ),
    }


def to_markdown(pack):
    """Render the dossier pack as the downloadable Markdown handoff artifact."""
    lines = ["# Handoff dossier", ""]
    receipt = pack.get("receipt", {})
    summary = pack.get("summary", {})
    lines.append("- Run: `" + receipt.get("run_id", "") + "`")
    lines.append("- Generated: " + receipt.get("generated_at", ""))
    lines.append("- Conclusions: %d · Sources: %d" % (
        summary.get("conclusions", 0), summary.get("sources", 0)))
    lines.append("- Engine: %s" % receipt.get("engine", ""))
    if summary.get("ai_assisted_conclusions"):
        lines.append("- AI bridge: %d conclusion(s) re-checked by %s after rules lost; "
                     "the judge kept every verdict." % (
                         summary["ai_assisted_conclusions"], receipt.get("model") or "the model"))
    lines.append("")

    lines.append("## Source shortlist")
    lines.append("")
    lines.append("| Source | Name | Characters |")
    lines.append("| --- | --- | --- |")
    for s in pack.get("sources", []):
        lines.append("| %s | %s | %d |" % (
            s["source_id"], s["name"], s["chars"]))
    lines.append("")

    lines.append("## Conclusions mapped to material")
    lines.append("")
    for c in pack.get("conclusions", []):
        lines.append("### %s — %s%s" % (
            c["conclusion_id"], ALIGNMENT_LABEL.get(c["alignment"], c["alignment"]),
            " · AI BRIDGE" if c.get("ai_assisted") else ""))
        lines.append("")
        lines.append("> " + c["text"])
        lines.append("")
        for m in c.get("mappings", []):
            q = m.get("quote")
            if q:
                lines.append("- %s (%s): `%s` · chars %s–%s · %s" % (
                    m["name"], m["alignment"], q["quote"],
                    q["char_start"], q["char_end"], q.get("origin", "rule").upper()))
            else:
                lines.append("- %s (%s): no accepted quotation." % (
                    m["name"], m["alignment"]))
        lines.append("")

    lines.append("## Unsupported conclusions")
    lines.append("")
    if pack.get("unsupported"):
        for u in pack["unsupported"]:
            lines.append("- %s: %s" % (u["conclusion_id"], u["text"]))
    else:
        lines.append("- None.")
    lines.append("")

    lines.append("## Source disagreement")
    lines.append("")
    if pack.get("disagreements"):
        for d in pack["disagreements"]:
            lines.append("- %s: %s" % (d["conclusion_id"], d["text"]))
            lines.append("  - Resting on: %s" % ", ".join(d["supporting"]) or "—")
            lines.append("  - Refuted by: %s" % ", ".join(d["refuting"]) or "—")
    else:
        lines.append("- None.")
    lines.append("")

    lines.append("---")
    lines.append(pack.get("disclaimer", ""))
    return "\n".join(lines)


def run_fixtures(path=None):
    """Run the offline dossier fixtures. Every case is a behavioural assertion."""
    with open(path or FIXTURES, "r", encoding="utf-8") as f:
        cases = json.load(f).get("cases", [])
    out = []
    for case in cases:
        res = build_dossier(case.get("conclusions", []), case.get("sources", []),
                            live=False)
        want = case.get("expected") or {}
        bad = []
        if case.get("expected_error"):
            if res.get("error") != case["expected_error"]:
                bad.append("error:%s" % res.get("error"))
        elif res.get("error"):
            bad.append("unexpected_error:%s" % res.get("error"))
        else:
            got = res["summary"]
            for key in ("supported", "refuted", "unsupported", "disagreements", "sources"):
                if got.get(key) != want.get(key):
                    bad.append("%s:%s!=%s" % (key, got.get(key), want.get(key)))
            want_unsup = want.get("unsupported_ids")
            if want_unsup is not None:
                got_unsup = [u["conclusion_id"] for u in res["unsupported"]]
                if got_unsup != want_unsup:
                    bad.append("unsupported_ids:%s" % got_unsup)
            want_dis = want.get("disagreement_ids")
            if want_dis is not None:
                got_dis = [d["conclusion_id"] for d in res["disagreements"]]
                if got_dis != want_dis:
                    bad.append("disagreement_ids:%s" % got_dis)
        out.append({"id": case["id"], "pass": not bad, "bad": bad})
    passed = sum(1 for c in out if c["pass"])
    return {"passed": passed, "total": len(out),
            "all_pass": passed == len(out), "cases": out}
