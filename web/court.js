/* Citation court UI. The judge lives in core/court.py; this file only renders
 * its dossier and, when a local server is present, asks for a live AI run. */
(function () {
  "use strict";

  var EXAMPLES = [
    { key: "eiffel", label: "Eiffel Tower · supported" },
    { key: "flu", label: "Flu vaccine · refuted" },
    { key: "population", label: "Population guard · AI struck" },
    { key: "coffee", label: "Coffee & growth · not in source" },
    { key: "struck", label: "Fabricated quote · struck" }
  ];
  var activeKey = "eiffel";
  var currentDossier = null;
  var currentMulti = null;
  var batchMode = false;
  var maxSources = 8;
  var API_BASE = (window.CLAIM_API_BASE || "").replace(/\/+$/, "");
  function apiUrl(path) { return API_BASE + path; }
  var isLocalServer = !!API_BASE || ((location.protocol === "http:" || location.protocol === "https:") &&
    (location.hostname === "127.0.0.1" || location.hostname === "localhost" ||
     location.hostname === "[::1]" || location.port === "8765" ||
     location.hostname.endsWith(".hf.space") ||
     location.hostname.endsWith(".run.app")));
  // Endpoint state. Nothing on the page is called live until /api/status answers
  // with ai_available=true; until then the court is in labelled recorded mode.
  //   static   file:// or a host with no API configured
  //   checking an endpoint is configured and has not answered yet
  //   live     /api/status confirmed ai_available
  //   rules    the server answered but no model is ready (rules-only docket)
  //   offline  the configured endpoint could not be reached
  var hostedState = isLocalServer ? "checking" : "static";
  var OFFLINE_STATUS = "The hosted rules-only court did not answer just now (a cold start can take a " +
    "few seconds); what you see is a labelled recording. Retry in a moment, or run python serve.py " +
    "locally for your own claim (command in the note at the top of the page).";
  function idleStatus() {
    if (hostedState === "static") return "Static demo · recorded dossiers, no model called";
    if (hostedState === "live") {
      return API_BASE ? "Hosted 3B ready · click Open the trial" : "Live judge · local AI advocates";
    }
    if (hostedState === "rules") return "Server reachable · rules-only docket (no model)";
    if (hostedState === "offline") return OFFLINE_STATUS;
    return "Checking the court endpoint…";
  }
  function noteState(state) {
    if (typeof window.setOfflineNote === "function") window.setOfflineNote(state);
  }
  var liveProgress = null;
  var liveTimer = null;
  var liveToken = 0;
  var PROOF_CASES = {
    fake: { key: "struck", label: "Fabricated quote · adversarial fixture" },
    real: { key: "eiffel", label: "Real model mistake · wrong side" }
  };

  /* Recorded causal cases from evidence/ai_uplift.json. Same claim and same
     source in all three columns; only the grounded anchor bridge changes. */
  var FLIP_CASES = [
    {id:"uplift-01-aspirin", claim:"Aspirin reduces the risk of a second heart attack.",
     source:"Daily acetylsalicylic acid lowers the chance of recurrent myocardial infarction.",
     bridged:"acetylsalicylic acid reduces the chance of a recurrent myocardial infarction.",
     anchors:[["Aspirin","acetylsalicylic acid"],["second heart attack","recurrent myocardial infarction"],["risk","chance"]],
     rule:"not_in_source", ai:"supported", control:"not_in_source", ms:25428},
    {id:"uplift-02-antibiotics", claim:"Antibiotics cure bacterial pneumonia.",
     source:"Antibacterial medicines cure bacterial lung infection.",
     bridged:"Antibacterial medicines cure bacterial lung infection.",
     anchors:[["Antibiotics","Antibacterial medicines"],["bacterial pneumonia","bacterial lung infection"]],
     rule:"not_in_source", ai:"supported", control:"not_in_source", ms:20585},
    {id:"uplift-03-vitamin-c", claim:"Vitamin C shortens colds.",
     source:"Ascorbic acid shortens colds.",
     bridged:"Ascorbic acid shortens colds.",
     anchors:[["Vitamin C","Ascorbic acid"]],
     rule:"not_in_source", ai:"supported", control:"not_in_source", ms:15814},
    {id:"uplift-04-paracetamol", claim:"Paracetamol treats fever.",
     source:"Acetaminophen treats fever.",
     bridged:"Acetaminophen treats fever.",
     anchors:[["Paracetamol","Acetaminophen"]],
     rule:"not_in_source", ai:"supported", control:"not_in_source", ms:16076},
    {id:"uplift-05-kidney", claim:"High blood pressure damages kidneys.",
     source:"Hypertension damages the kidneys.",
     bridged:"Hypertension damages kidneys.",
     anchors:[["High blood pressure","Hypertension"],["kidneys","kidneys"]],
     rule:"not_in_source", ai:"supported", control:"not_in_source", ms:19969},
    {id:"uplift-06-heart-attack", claim:"Heart attack risk rises with smoking.",
     source:"Myocardial infarction risk increases with smoking.",
     bridged:"Myocardial infarction risk rises with smoking.",
     anchors:[["Heart attack","Myocardial infarction"],["smoking","smoking"]],
     rule:"not_in_source", ai:"supported", control:"not_in_source", ms:18882},
    {id:"uplift-07-salt", claim:"Salt raises blood pressure.",
     source:"Sodium chloride raises hypertension.",
     bridged:"Sodium chloride raises hypertension.",
     anchors:[["Salt","Sodium chloride"],["blood pressure","hypertension"]],
     rule:"not_in_source", ai:"supported", control:"not_in_source", ms:17824},
    {id:"uplift-08-exercise", claim:"Exercise lowers blood pressure.",
     source:"Physical activity lowers hypertension.",
     bridged:"Physical activity lowers hypertension.",
     anchors:[["Exercise","Physical activity"],["blood pressure","hypertension"]],
     rule:"not_in_source", ai:"supported", control:"not_in_source", ms:19726}
  ];
  var flipIndex = 0;

  function renderBridgeFlip() {
    var panel = document.getElementById("bridgeFlip");
    if (!panel) return null;
    var c = FLIP_CASES[flipIndex];
    var anchors = c.anchors.map(function (p) {
      return '<span class="bf-anchor">' + esc(p[0]) + ' → ' + esc(p[1]) + '</span>';
    }).join(" · ");
    panel.innerHTML =
      '<div class="bf-head"><b>The verdict flip · ' + esc(c.id) + '</b>' +
      '<span>RECORDED LIVE 3B RUN · qwen2.5-3b-instruct-q4_k_m.gguf · ' +
      (c.ms / 1000).toFixed(1) + ' s</span></div>' +
      '<div class="bf-pair">' +
        '<div class="bf-col"><b>1 · Rules only</b><span class="bf-verdict no">' + esc(c.rule) + '</span>' +
          '<p>' + esc(c.claim) + '</p></div>' +
        '<div class="bf-col"><b>2 · Grounded AI bridge</b><span class="bf-verdict yes">' + esc(c.ai) + '</span>' +
          '<p>' + anchors + '</p><p>Bridged: ' + esc(c.bridged) + '</p></div>' +
        '<div class="bf-col"><b>3 · Bridge removed</b><span class="bf-verdict no">' + esc(c.control) + '</span>' +
          '<p>Same claim, same source, anchors dropped.</p></div>' +
      '</div>' +
      '<div class="bf-foot"><span>Source: “' + esc(c.source) + '”<br>' +
        'The model proposes anchors. The judge re-runs every check and keeps the verdict.</span>' +
        '<button type="button" id="bfNext">Next case (' + (flipIndex + 1) + '/' + FLIP_CASES.length + ') →</button></div>';
    panel.hidden = false;
    var next = document.getElementById("bfNext");
    if (next) next.addEventListener("click", function () {
      flipIndex = (flipIndex + 1) % FLIP_CASES.length;
      renderBridgeFlip();
    });
    return panel;
  }

  function showBridgeFlip() {
    var panel = renderBridgeFlip();
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return panel;
  }
  window.showBridgeFlip = showBridgeFlip;

  var JUDGE_STEPS = [
    { label: "Trap", run: function () { showProof("fake"); } },
    { label: "Real model mistake", run: function () { showProof("real"); } },
    { label: "Accepted quote", run: function () { fill(EXAMPLES[1]); scrollToResult(); } },
    { label: "Four-source conflict", run: function () { loadBatchExample(); scrollToResult(); } },
    { label: "Receipt", run: function () {
      showProof("fake");
      scrollToReceipt();
    } }
  ];
  var judgeStepIndex = -1;
  var DEMO_ALIASES = {
    fake: "struck", struck: "struck",
    real: "eiffel", eiffel: "eiffel",
    flu: "flu", coffee: "coffee", population: "population"
  };
  var queryDemo = null;
  var queryJudge = false;
  try {
    var params = new URLSearchParams(location.search);
    queryDemo = params.get("demo");
    queryJudge = params.get("judge") === "1";
  } catch (e) {
    queryDemo = null;
    queryJudge = false;
  }

  function isRecording(d) {
    return d && d.replay_mode === "live-run-recording";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function receiptMarkdown(d) {
    var lines = ["# Claim Autopsy — citation receipt", ""];
    lines.push("- Run: `" + ((d.receipt || {}).run_id || "") + "`");
    lines.push("- Generated: " + ((d.receipt || {}).generated_at || ""));
    lines.push("- Engine: " + ((d.receipt || {}).engine || ""));
    lines.push("- Model: " + ((d.receipt || {}).model || "none"));
    lines.push("- Claim: " + ((d.input || {}).claim || ""));
    lines.push("- Source hash: `" + ((d.input || {}).source_sha256 || "") + "`");
    lines.push("");
    (d.atoms || []).forEach(function (a) {
      lines.push("## " + a.atom_id + " — " + a.verdict.toUpperCase());
      lines.push(a.claim);
      lines.push("");
      lines.push("Judge: " + a.reason);
      (d.arguments || []).filter(function (x) { return x.atom_id === a.atom_id; }).forEach(function (x) {
        lines.push("- " + x.status.toUpperCase() + " · " + (x.origin === "ai" ? "AI" : "RULE") + " · " +
          x.side + " · " + x.evidence_id + " · chars " + x.char_start + "–" + x.char_end);
        lines.push("  > " + x.quote);
        if (x.strike_reason) lines.push("  Strike: " + x.strike_reason);
      });
      lines.push("");
    });
    lines.push("---");
    lines.push(d.disclaimer || "");
    return lines.join("\n");
  }

  function receiptMarkdownMulti(p) {
    var lines = ["# Claim Autopsy — multi-source receipt", ""];
    lines.push("- Claim: " + ((p.input || {}).claim || ""));
    lines.push("- Run: `" + ((p.receipt || {}).run_id || "") + "`");
    lines.push("- Model: " + ((p.receipt || {}).model || "none"));
    lines.push("- Sources: " + ((p.summary || {}).sources || 0));
    lines.push("");
    (p.rows || []).forEach(function (r) {
      lines.push("## " + r.name + " — " + String(r.verdict || "").toUpperCase());
      lines.push("- Source id: `" + r.source_id + "` · SHA-256 `" + r.sha256 + "`");
      if (r.quote) {
        lines.push("- Accepted quote: `" + r.quote.quote + "` · chars " +
          r.quote.char_start + "–" + r.quote.char_end + " · " + String(r.quote.origin || "").toUpperCase());
        if (r.quote.bridge) {
          var pairs = (r.quote.bridge.anchors || []).map(function (x) { return x[0] + " → " + x[1]; }).join(", ");
          lines.push("- AI bridge: " + pairs);
        }
      } else {
        lines.push("- No accepted quotation.");
      }
      lines.push("");
    });
    if ((p.summary || {}).cross_source_conflict) {
      lines.push("**Cross-source conflict:** at least one source supports and one refutes the claim. "
        + "This receipt does not pick a winner.");
      lines.push("");
    }
    lines.push("---");
    lines.push(p.disclaimer || "");
    return lines.join("\n");
  }

  function download(name, text, type) {
    var blob = new Blob([text], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function bindExports(root, d, multi) {
    var jsonBtn = root.querySelector("#courtCopyJson");
    var mdBtn = root.querySelector("#courtDownloadMd");
    if (jsonBtn) jsonBtn.addEventListener("click", function () {
      var text = JSON.stringify(d, null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          jsonBtn.textContent = "Copied";
          setTimeout(function () { jsonBtn.textContent = "Copy JSON receipt"; }, 1200);
        }).catch(function () { download("claim-autopsy-receipt.json", text, "application/json"); });
      } else {
        download("claim-autopsy-receipt.json", text, "application/json");
      }
    });
    if (mdBtn) mdBtn.addEventListener("click", function () {
      download(multi ? "claim-autopsy-multi-receipt.md" : "claim-autopsy-receipt.md",
        multi ? receiptMarkdownMulti(d) : receiptMarkdown(d),
        "text/markdown");
    });
  }

  function bindSourceFile() {
    var input = document.getElementById("courtSourceFile");
    var note = document.getElementById("courtFileName");
    var area = document.getElementById("courtSource");
    if (!input || !note || !area) return;
    function show(name, text) {
      area.value = text;
      note.textContent = name + " · " + text.length.toLocaleString() + " chars" +
        (text.length > 20000 ? " · over the 20,000 limit" : "");
    }
    function read(file) {
      if (!file) return;
      if (file.size > 4 * 1024 * 1024) {
        note.textContent = "File is too large; paste the relevant passage instead.";
        return;
      }
      var reader = new FileReader();
      reader.onload = function () { show(file.name, String(reader.result || "").trim()); };
      reader.onerror = function () { note.textContent = "Could not read that file; paste the passage instead."; };
      reader.readAsText(file);
    }
    input.addEventListener("change", function () { read(input.files && input.files[0]); });
    area.addEventListener("dragover", function (e) { e.preventDefault(); });
    area.addEventListener("drop", function (e) {
      if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
      e.preventDefault();
      read(e.dataTransfer.files[0]);
    });
  }

  window.COURT_RECEIPT = function () {
    if (currentMulti) return receiptMarkdownMulti(currentMulti);
    return currentDossier ? receiptMarkdown(currentDossier) : "";
  };

  function badge(d) {
    var el = document.getElementById("courtModeBadge");
    if (!el) return;
    if (d.ai_mode === "ai" && d.receipt && d.receipt.model === "adversarial fixture") {
      el.className = "court-badge replay";
      el.textContent = "ADVERSARIAL FIXTURE";
    } else if (isRecording(d)) {
      el.className = "court-badge recorded";
      el.textContent = "RECORDED LIVE AI RUN · JUDGE VERIFIED";
    } else if (d.ai_mode === "ai" && d.receipt && d.receipt.model) {
      el.className = "court-badge live";
      el.textContent = "LIVE AI · JUDGE VERIFIED";
    } else {
      el.className = "court-badge replay";
      el.textContent = isLocalServer ? "RULES-ONLY DOCKET" : "RECORDED · RULES-ONLY";
    }
  }

  function argHtml(a) {
    var status = a.status === "accepted" ? "accepted" : "struck";
    var reason = a.strike_reason ? '<div class="strike">STRUCK: ' + esc(a.strike_reason) + "</div>" : "";
    var start = (a.char_start === null || a.char_start === undefined) ? "?" : a.char_start;
    var end = (a.char_end === null || a.char_end === undefined) ? "?" : a.char_end;
    return '<div class="court-arg ' + status + '">' +
      '<div class="ah"><span class="ast ' + status + '">' + status.toUpperCase() + "</span>" +
      '<span class="aid">' + (a.origin === "ai" ? "AI · " : "RULE · ") + esc(a.evidence_id) + " · chars " + start + "–" + end + "</span></div>" +
      "<blockquote>" + esc(a.quote) + "</blockquote>" +
      (a.rationale ? '<div class="ar">' + esc(a.rationale) + "</div>" : "") +
      '<div class="am">' + esc(a.relation || "") + " · " + Math.round((a.coverage || 0) * 100) + "% coverage</div>" +
      reason + "</div>";
  }

  function aiStrip(d) {
    if (d.ai_mode !== "ai") {
      return '<div class="ai-strip rules"><b>RULES-ONLY DOCKET</b><span>No model called. The same deterministic judge decides.</span></div>';
    }
    var meta = (d.trace && d.trace[0] && d.trace[0].meta) || {};
    var p = meta.prosecution || {};
    var f = meta.defense || {};
    var latency = Math.max(p.latency_ms || 0, f.latency_ms || 0);
    var model = (d.receipt && d.receipt.model) || p.model || "local model";
    if (model === "adversarial fixture") {
      return '<div class="ai-strip rules"><b>ADVERSARIAL FIXTURE</b> <span>No model run. One fabricated quotation is checked by the same judge and struck; the accepted quotation is the judge\'s finding.</span></div>';
    }
    var label = isRecording(d) ? "RECORDED LIVE AI RUN" : "LIVE AI ADVOCATES";
    var tail = isRecording(d) ? " Re-run it with <code>python serve.py</code>; this static page is a recording." : "";
    var aiN = (d.summary && d.summary.ai_arguments) || 0;
    var aiOk = (d.summary && d.summary.ai_accepted) || 0;
    var aiStruck = (d.summary && d.summary.ai_struck) || 0;
    var ruleN = (d.summary && d.summary.rule_arguments) || 0;
    var verdict = aiN ? ("AI proposed " + aiN + "; judge accepted " + aiOk + ", struck " + aiStruck +
      (ruleN ? ". Rules added " + ruleN + " more." : ".")) :
      "AI returned no usable argument; the rules-only docket still produced a verdict.";
    return '<div class="ai-strip ' + (isRecording(d) ? "recorded" : "live") + '"><b>' + label + '</b> <span>' +
      esc(model) + " · " + (latency ? (latency / 1000).toFixed(1) + "s · " : "") +
      esc(verdict) + tail + "</span></div>";
  }

  function colHtml(title, side, args) {
    return '<div class="court-col"><h4><span><span class="side-dot ' + side + '"></span> ' +
      title + "</span><span>" + args.length + "</span></h4>" +
      (args.length ? args.map(argHtml).join("") : '<div class="court-empty">No usable argument on this side.</div>') +
      "</div>";
  }

  function trapBanner(d) {
    var struck = (d.arguments || []).filter(function (a) {
      return a.status === "struck" && (a.strike_codes || []).length;
    })[0];
    if (!struck) return "";
    var accepted = (d.arguments || []).filter(function (a) {
      return a.status === "accepted";
    })[0];
    var atom = (d.atoms || [])[0] || {};
    var sourceQuote = accepted ? accepted.quote :
      (atom.nearest && atom.nearest.quote) || "No accepted quotation.";
    var code = (struck.strike_codes || []).join(", ");
    var reason = struck.strike_reason || "quotation cannot be verified";
    var verdict = String(atom.verdict || "undetermined").replace(/_/g, " ");
    var fixture = d.receipt && d.receipt.model === "adversarial fixture";
    return '<div class="court-proof-verdict" id="courtProofVerdict">' +
      '<h4>' + (fixture ? "Adversarial trap · one fabricated quotation" : "Judge strike · what the model got wrong") + '</h4>' +
      '<div class="pv-row bad"><span class="pv-label">AI proposed</span><div><q>' + esc(struck.quote) +
      '</q><span class="pv-code">' + esc(code) + '</span></div></div>' +
      '<div class="pv-row good"><span class="pv-label">Source says</span><div><q>' + esc(sourceQuote) + '</q></div></div>' +
      '<div class="pv-row"><span class="pv-label">Judge</span><div class="pv-verdict"><b>' + esc(verdict) +
      '</b> — ' + esc(reason) + '. The strike does not change the verdict; the source does.</div></div>' +
      '</div>';
  }

  function render(d, key) {
    var root = document.getElementById("courtResult");
    var err = document.getElementById("courtError");
    if (err) { err.style.display = "none"; err.textContent = ""; }
    if (!d || d.error) {
      if (err) {
        err.style.display = "block";
        err.textContent = "The court could not read this input: " + (d && d.error ? d.error : "unknown error");
      }
      return;
    }
    var s = d.summary || {};
    currentDossier = d;
    currentMulti = null;
    var summary = '<div class="court-summary">' +
      '<div class="court-stat"><b>' + (s.claims || 0) + "</b><span>atoms</span></div>" +
      '<div class="court-stat"><b>' + (s.supported || 0) + "</b><span>supported</span></div>" +
      '<div class="court-stat"><b>' + (s.refuted || 0) + "</b><span>refuted</span></div>" +
      '<div class="court-stat"><b>' + (s.not_in_source || 0) + "</b><span>not in source</span></div>" +
      '<div class="court-stat"><b>' + (s.struck_arguments || 0) + "</b><span>struck</span></div>" +
      "</div>";

    var atoms = (d.atoms || []).map(function (atom) {
      var args = (d.arguments || []).filter(function (a) { return a.atom_id === atom.atom_id; });
      var pro = args.filter(function (a) { return a.side === "prosecution"; });
      var def = args.filter(function (a) { return a.side === "defense"; });
      var accepted = args.filter(function (a) { return a.status === "accepted"; });
      var quote = accepted.length ? '<div class="rq">“' + esc(accepted[0].quote) + "”<br><span class=\"am\">" +
        esc(accepted[0].evidence_id) + " · chars " + accepted[0].char_start + "–" + accepted[0].char_end + "</span></div>" : "";
      var near = atom.nearest ? '<div class="near">Nearest sentence: “' + esc(atom.nearest.quote) +
        "” · " + Math.round((atom.nearest.coverage || 0) * 100) + "% coverage</div>" : "";
      return '<div class="court-atom">' +
        '<div class="court-atom-head"><span class="vbadge ' + esc(atom.verdict) + '">' + esc(atom.verdict).replace(/_/g, " ") + "</span>" +
        '<div><p class="ct">' + esc(atom.claim) + '</p><p class="cr">' + esc(atom.reason) + "</p></div></div>" +
        '<div class="court-cols">' +
        colHtml("Prosecution", "prosecution", pro) +
        colHtml("Defence", "defense", def) +
        '<div class="court-col"><h4><span><span class="side-dot judge"></span> Judge’s ruling</span></h4>' +
        '<div class="court-rule">' + esc(atom.reason) + quote +
        '<div class="wc"><b>What would change it:</b> ' + esc(atom.what_would_change_it) + "</div>" + near + "</div></div>" +
        "</div></div>";
    }).join("");

    var accepted = (d.arguments || []).filter(function (a) { return a.status === "accepted"; });
    var src = d.input ? d.input.source_name : "source";
    var sourceText = d.__source || "";
    var marked = sourceText;
    if (accepted.length && sourceText) {
      var q = accepted[0].quote;
      var i = sourceText.indexOf(q);
      if (i >= 0) {
        marked = esc(sourceText.slice(0, i)) + "<mark>" + esc(q) + "</mark>" + esc(sourceText.slice(i + q.length));
      } else {
        marked = esc(sourceText);
      }
    } else {
      marked = esc(sourceText);
    }

    root.innerHTML = trapBanner(d) + summary + aiStrip(d) + atoms +
      '<div class="court-source"><h4>Source · exact span highlighted</h4><p>' + (marked || esc("(source not shown in replay)")) + "</p></div>" +
      '<div class="court-foot"><span>receipt ' + esc((d.receipt || {}).run_id || "") + " · " +
      esc((d.receipt || {}).engine || "") + (d.receipt && d.receipt.model ? " · model " + esc(d.receipt.model) : "") +
      "</span><span>every accepted argument has an exact quotation</span></div>" +
      '<div class="court-actions"><button type="button" id="courtCopyJson">Copy JSON receipt</button>' +
      '<button type="button" id="courtDownloadMd">Download Markdown receipt</button></div>' +
      '<div class="court-disclaimer">' + esc(d.disclaimer || "") + "</div>";
    root.style.display = "block";
    bindExports(root, d, false);
    badge(d);
    var st = document.getElementById("courtStatus");
    if (st) st.textContent = d.demo_label || (d.ai_mode === "ai" ? "Live AI advocates · deterministic judge" : "Rules-only docket · no model called");
  }

  function sourceRow(name, text) {
    var rows = document.getElementById("courtSourceRows");
    if (!rows) return;
    var count = rows.querySelectorAll(".court-source-row").length;
    if (count >= maxSources) return;
    var n = count + 1;
    var row = document.createElement("div");
    row.className = "court-source-row";
    row.innerHTML = '<div class="court-source-row-head"><input class="src-name" maxlength="60" ' +
      'placeholder="Source name" value="' + esc(name || ("Source " + n)) + '">' +
      '<button type="button" class="src-remove">Remove</button></div>' +
      '<textarea class="src-text" placeholder="Paste this candidate source. Up to 20,000 characters."></textarea>';
    row.querySelector(".src-text").value = text || "";
    row.querySelector(".src-remove").addEventListener("click", function () {
      row.remove();
      renumberSources();
    });
    rows.appendChild(row);
    renumberSources();
  }

  function renumberSources() {
    var rows = document.getElementById("courtSourceRows");
    if (!rows) return;
    var list = rows.querySelectorAll(".court-source-row");
    for (var i = 0; i < list.length; i++) {
      var input = list[i].querySelector(".src-name");
      if (input && !input.value.trim()) input.value = "Source " + (i + 1);
    }
    var add = document.getElementById("courtAddSource");
    if (add) add.disabled = list.length >= maxSources;
  }

  function collectSources() {
    var rows = document.getElementById("courtSourceRows");
    var out = [];
    if (!rows) return out;
    var list = rows.querySelectorAll(".court-source-row");
    for (var i = 0; i < list.length; i++) {
      var text = list[i].querySelector(".src-text").value.trim();
      if (!text) continue;
      var name = list[i].querySelector(".src-name").value.trim() || ("Source " + (i + 1));
      out.push({ name: name, text: text });
    }
    return out;
  }

  function loadBatchExample() {
    var claim = "Getting a flu vaccine gives you the flu.";
    var replay = window.COURT_BATCH_REPLAY && window.COURT_BATCH_REPLAY.cases;
    var p = replay && replay[claim];
    setMode(true);
    document.getElementById("courtClaim").value = claim;
    var rows = document.getElementById("courtSourceRows");
    if (rows) rows.innerHTML = "";
    var sources = (p && p.replay_sources) || [];
    sources.forEach(function (s) { sourceRow(s.name, s.text); });
    if (p) renderMulti(p);
  }

  function setMode(multi) {
    batchMode = !!multi;
    if (batchMode) hideProgress();
    var single = document.getElementById("singleSourcePane");
    var pane = document.getElementById("multiSourcePane");
    var singleBtn = document.getElementById("courtModeSingle");
    var multiBtn = document.getElementById("courtModeMulti");
    var run = document.getElementById("courtRun");
    var st = document.getElementById("courtStatus");
    if (single) single.style.display = batchMode ? "none" : "block";
    if (pane) pane.style.display = batchMode ? "block" : "none";
    if (singleBtn) singleBtn.className = batchMode ? "" : "active";
    if (multiBtn) multiBtn.className = batchMode ? "active" : "";
    if (run) run.textContent = batchMode ? "Audit all sources →" : "Open the trial →";
    if (st) st.textContent = batchMode
      ? "One claim against up to 8 sources · rules triage first, AI only on unsettled sources"
      : idleStatus();
    if (batchMode && document.getElementById("courtSourceRows") &&
        !document.getElementById("courtSourceRows").children.length) {
      sourceRow("Source 1", "");
      sourceRow("Source 2", "");
    }
  }

  function renderMulti(p) {
    hideProgress();
    var root = document.getElementById("courtResult");
    var err = document.getElementById("courtError");
    if (err) { err.style.display = "none"; err.textContent = ""; }
    if (!p || p.error) {
      if (err) {
        err.style.display = "block";
        err.textContent = "The batch court could not run: " + (p && p.error ? p.error : "unknown error");
      }
      return;
    }
    currentMulti = p;
    currentDossier = null;
    var s = p.summary || {};
    var summary = '<div class="court-batch-summary">' +
      '<div class="court-stat"><b>' + (s.sources || 0) + "</b><span>sources</span></div>" +
      '<div class="court-stat"><b>' + (s.supported || 0) + "</b><span>supported</span></div>" +
      '<div class="court-stat"><b>' + (s.refuted || 0) + "</b><span>refuted</span></div>" +
      '<div class="court-stat"><b>' + (s.not_in_source || 0) + "</b><span>not in source</span></div>" +
      '<div class="court-stat"><b>' + (s.ai_used || 0) + "</b><span>AI sources</span></div></div>";
    var conflict = s.cross_source_conflict
      ? '<div class="court-conflict"><b>Cross-source conflict.</b> At least one supplied source supports and one refutes the claim. ' +
        'The court reports the split; it does not decide which source is right.</div>' : "";
    var rows = (p.rows || []).map(function (r) {
      var q = r.quote;
      var quote = q ? '<div class="court-batch-quote">“' + esc(q.quote) + "”<br>" +
        '<span class="court-batch-meta">' + esc(q.evidence_id) + " · chars " + q.char_start + "–" + q.char_end +
        " · " + (q.origin === "ai" ? "AI ACCEPTED" : "RULE ACCEPTED") + "</span>" +
        (q.bridge ? '<br><span class="court-batch-meta">AI bridge: ' +
          esc((q.bridge.anchors || []).map(function (x) { return x[0] + " → " + x[1]; }).join(", ")) +
          "</span>" : "") + "</div>" :
        '<div class="court-batch-quote">No accepted quotation in this source.</div>';
      var near = (!q && r.dossier && r.dossier.atoms && r.dossier.atoms[0] && r.dossier.atoms[0].nearest)
        ? '<div class="court-batch-meta">Nearest sentence: “' + esc(r.dossier.atoms[0].nearest.quote) + "” · " +
          Math.round((r.dossier.atoms[0].nearest.coverage || 0) * 100) + "% coverage</div>" : "";
      return '<div class="court-batch-row"><div class="court-batch-head">' +
        '<span class="vbadge ' + esc(r.verdict) + '">' + esc(r.verdict).replace(/_/g, " ") + "</span>" +
        "<h4>" + esc(r.name) + "</h4>" +
        '<span class="court-batch-meta">' + r.source_id + " · " + (r.mode === "ai" ? "AI + JUDGE" : "RULES") +
        " · " + (r.sha256 || "").slice(0, 12) + "…" + "</span></div>" + quote + near + "</div>";
    }).join("");
    var ai = s.ai_used
      ? '<div class="ai-strip live"><b>TARGETED LIVE AI</b> <span>' + s.ai_used + " of " + s.sources +
        " sources received AI advocates · " + Math.round((s.total_ai_ms || 0) / 100) / 10 + "s · " +
        esc((p.receipt || {}).model || "local model") + " · every quote still verified by the judge.</span></div>"
      : '<div class="ai-strip rules"><b>RULES TRIAGE ONLY</b><span>Every source had a rule-side quotation or was left not in source. No model call was needed.</span></div>';
    root.innerHTML = summary + conflict + ai + rows +
      '<div class="court-foot"><span>receipt ' + esc((p.receipt || {}).run_id || "") + " · multi-source · " +
      esc((p.receipt || {}).engine || "") + "</span><span>one claim × " + s.sources + " sources</span></div>" +
      '<div class="court-actions"><button type="button" id="courtCopyJson">Copy JSON receipt</button>' +
      '<button type="button" id="courtDownloadMd">Download Markdown receipt</button></div>' +
      '<div class="court-disclaimer">' + esc(p.disclaimer || "") + "</div>";
    root.style.display = "block";
    bindExports(root, p, true);
    var el = document.getElementById("courtModeBadge");
    if (el) {
      el.className = "court-badge replay";
      el.textContent = "MULTI-SOURCE · " + s.sources + " SOURCES";
    }
    var st = document.getElementById("courtStatus");
    if (st) st.textContent = "Audited " + s.sources + " sources · " + (s.cross_source_conflict ? "cross-source conflict" : "no cross-source conflict");
  }

  function runBatch() {
    var claim = document.getElementById("courtClaim").value.trim();
    var sources = collectSources();
    var st = document.getElementById("courtStatus");
    var err = document.getElementById("courtError");
    if (!claim || !sources.length) {
      if (err) {
        err.style.display = "block";
        err.textContent = "Paste a claim and at least one candidate source.";
      }
      return;
    }
    if (sources.length > maxSources) {
      if (err) { err.style.display = "block"; err.textContent = "The batch court accepts up to 8 sources."; }
      return;
    }
    for (var i = 0; i < sources.length; i++) {
      if (sources[i].text.length > 20000) {
        if (err) {
          err.style.display = "block";
          err.textContent = sources[i].name + " is over the 20,000 character limit.";
        }
        return;
      }
    }
    if (!isLocalServer) {
      var replay = window.COURT_BATCH_REPLAY;
      if (replay && replay.cases && replay.cases[claim]) {
        renderMulti(replay.cases[claim]);
      } else {
        if (err) {
          err.style.display = "block";
          err.textContent = "The static page replays one recorded batch. Run `python serve.py` to audit your own sources.";
        }
      }
      return;
    }
    if (st) st.textContent = "Rules triage on " + sources.length + " sources; AI only on unsettled ones…";
    fetch(apiUrl("/api/trial_multi"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ claim: claim, sources: sources, live: true, ai_limit: 3 })
    }).then(function (r) { return r.json(); }).then(function (p) {
      if (p && p.error) {
        if (err) { err.style.display = "block"; err.textContent = "Batch court error: " + p.error; }
        renderMulti(p);
      } else {
        renderMulti(p);
      }
    }).catch(function () {
      if (st) st.textContent = "Server unreachable; batch auditing needs `python serve.py`.";
    });
  }

  function fill(example, renderNow) {
    hideProgress();
    setMode(false);
    var d = (window.COURT_REPLAY && window.COURT_REPLAY.cases || {})[example.key];
    if (!d) return;
    document.getElementById("courtClaim").value = d.input.claim;
    document.getElementById("courtSource").value = d.__source || "";
    var note = document.getElementById("courtFileName");
    if (note) note.textContent = "or paste the source above · 20,000 character limit";
    if (renderNow !== false) render(d, example.key);
    activeKey = example.key;
  }

  function localExample(claim, source) {
    var cases = (window.COURT_REPLAY && window.COURT_REPLAY.cases) || {};
    for (var k in cases) {
      if (!Object.prototype.hasOwnProperty.call(cases, k)) continue;
      var d = cases[k];
      if (d.input && d.input.claim === claim && d.__source === source) return d;
    }
    return null;
  }

  var PROGRESS_PHASES = [
    { key: "rules", title: "Rules triage", detail: "Splitting the claim and checking negation, scope and numbers.", width: 12 },
    { key: "evidence", title: "Evidence packet", detail: "Hashing the source and indexing candidate sentences.", width: 28 },
    { key: "ai", title: "AI advocates", detail: "The local model drafts grounded arguments for both sides.", width: 58 },
    { key: "judge", title: "Judge verifies", detail: "Every quote is checked character by character; the model never writes the verdict.", width: 88 }
  ];

  function nowMs() {
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }

  function elapsedSeconds() {
    if (!liveProgress) return 0;
    return Math.max(0, (nowMs() - liveProgress.started) / 1000);
  }

  function setRunning(running) {
    var run = document.getElementById("courtRun");
    if (run) run.disabled = !!running;
  }

  function setProgressElapsed(seconds) {
    var el = document.getElementById("cpElapsed");
    if (!el) return;
    var value = typeof seconds === "number" && isFinite(seconds) ? seconds : elapsedSeconds();
    el.textContent = value.toFixed(1) + "s";
  }

  function beginProgress() {
    var box = document.getElementById("courtProgress");
    liveToken += 1;
    liveProgress = { token: liveToken, started: nowMs(), running: true, phase: "rules", skipped: {} };
    if (box) {
      box.style.display = "block";
      box.className = "court-progress";
      box.setAttribute("data-running", "1");
      box.setAttribute("data-phase", "rules");
    }
    ["rules", "evidence", "ai", "judge"].forEach(function (key) {
      var step = document.getElementById("cpStep-" + key);
      if (step) step.className = "cp-step";
    });
    var title = document.getElementById("cpTitle");
    if (title) title.textContent = "Running the court…";
    var note = document.getElementById("cpNote");
    if (note) note.textContent = "Deterministic checks run first. AI is only asked for grounded bridges; the judge still owns the verdict.";
    var fill = document.getElementById("cpFill");
    if (fill) fill.style.width = "8%";
    setProgressElapsed(0);
    setRunning(true);
    setProgressPhase("rules", {});
    if (liveTimer) clearInterval(liveTimer);
    var token = liveToken;
    liveTimer = setInterval(function () {
      if (!liveProgress || liveProgress.token !== token) return;
      setProgressElapsed();
    }, 100);
    return liveProgress;
  }

  function setProgressPhase(phase, event) {
    if (!liveProgress || !event) return;
    var order = PROGRESS_PHASES.map(function (p) { return p.key; }).indexOf(phase);
    if (order < 0) return;
    liveProgress.phase = phase;
    if (event.status === "skipped") liveProgress.skipped[phase] = true;
    var box = document.getElementById("courtProgress");
    if (box) {
      box.className = "court-progress" + (phase === "ai" ? " ai" : "");
      box.setAttribute("data-phase", phase);
    }
    ["rules", "evidence", "ai", "judge"].forEach(function (key, i) {
      var step = document.getElementById("cpStep-" + key);
      if (!step) return;
      if (i < order) {
        step.className = "cp-step " + (liveProgress.skipped[key] ? "skipped" : "done");
      } else if (i === order) {
        step.className = "cp-step " + (event.status === "skipped" ? "skipped" : "active");
      } else if (liveProgress.skipped[key]) {
        step.className = "cp-step skipped";
      } else {
        step.className = "cp-step";
      }
    });
    var meta = PROGRESS_PHASES[order];
    var title = document.getElementById("cpTitle");
    if (title) title.textContent = event.status === "skipped" ? "AI unavailable · rules-only docket" : meta.title;
    var note = document.getElementById("cpNote");
    if (note) note.textContent = event.detail || meta.detail;
    var fill = document.getElementById("cpFill");
    if (fill && typeof meta.width === "number") fill.style.width = meta.width + "%";
    setProgressElapsed(typeof event.elapsed === "number" ? event.elapsed : elapsedSeconds());
  }

  function finishProgress(d) {
    if (!liveProgress) return;
    liveProgress.running = false;
    if (liveTimer) clearInterval(liveTimer);
    liveTimer = null;
    var failed = !!(d && d.error);
    var box = document.getElementById("courtProgress");
    if (box) {
      box.className = "court-progress " + (failed ? "failed" : "done");
      box.setAttribute("data-running", "0");
    }
    ["rules", "evidence", "ai", "judge"].forEach(function (key) {
      var step = document.getElementById("cpStep-" + key);
      if (step) step.className = "cp-step " + (liveProgress.skipped[key] ? "skipped" : "done");
    });
    var title = document.getElementById("cpTitle");
    var note = document.getElementById("cpNote");
    var fill = document.getElementById("cpFill");
    if (failed) {
      if (title) title.textContent = "Court could not finish";
      if (note) note.textContent = "The judge rejected the input before a docket was written. Nothing was guessed.";
    } else {
      var s = (d && d.summary) || {};
      var bridges = s.ai_bridges || 0;
      if (title) title.textContent = "Judge verified";
      if (note) {
        note.textContent = "Accepted " + (s.accepted_arguments || 0) + " · struck " + (s.struck_arguments || 0) +
          (bridges ? " · " + bridges + " semantic bridge" + (bridges === 1 ? "" : "s") : "") +
          ". The model argued; the judge decided.";
      }
      if (fill) fill.style.width = "100%";
    }
    setProgressElapsed(elapsedSeconds());
    setRunning(false);
  }

  function hideProgress() {
    if (liveTimer) clearInterval(liveTimer);
    liveTimer = null;
    liveProgress = null;
    var box = document.getElementById("courtProgress");
    if (box) {
      box.style.display = "none";
      box.setAttribute("data-running", "0");
    }
    setRunning(false);
  }

  function consumeStreamLine(line, state) {
    if (!line || !line.trim()) return;
    var event;
    try {
      event = JSON.parse(line);
    } catch (err) {
      return;
    }
    if (!event || !event.type) return;
    if (event.type === "phase") {
      setProgressPhase(event.phase, event);
    } else if (event.type === "tick") {
      setProgressElapsed(event.elapsed);
    } else if (event.type === "result") {
      state.payload = event.payload;
    } else if (event.type === "error") {
      state.payload = { error: event.error || "trial_failed" };
    }
  }

  function streamTrial(claim, source) {
    if (!window.fetch || !window.TextDecoder) return Promise.reject(new Error("stream_unavailable"));
    return fetch(apiUrl("/api/trial_stream"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ claim: claim, source: source, live: true })
    }).then(function (response) {
      if (!response.ok || !response.body || !response.body.getReader) {
        throw new Error("stream_unavailable");
      }
      var reader = response.body.getReader();
      var decoder = new TextDecoder("utf-8");
      var buffer = "";
      var state = { payload: null };
      function pump() {
        return reader.read().then(function (chunk) {
          if (chunk.done) {
            if (buffer) consumeStreamLine(buffer, state);
            if (state.payload) return state.payload;
            throw new Error("stream_without_result");
          }
          buffer += decoder.decode(chunk.value, { stream: true });
          var parts = buffer.split("\n");
          buffer = parts.pop();
          parts.forEach(function (line) { consumeStreamLine(line, state); });
          return pump();
        });
      }
      return pump();
    });
  }

  function plainTrial(claim, source, force) {
    return fetch(apiUrl("/api/trial"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ claim: claim, source: source, live: !!force })
    }).then(function (r) { return r.json(); });
  }

  window.COURT_PROGRESS = function () {
    if (!liveProgress) return null;
    return {
      phase: liveProgress.phase,
      running: liveProgress.running,
      elapsed: elapsedSeconds(),
      skipped: Object.keys(liveProgress.skipped)
    };
  };

  function runLive(force) {
    if (batchMode) { runBatch(); return; }
    if (liveProgress && liveProgress.running) return;
    var claim = document.getElementById("courtClaim").value.trim();
    var source = document.getElementById("courtSource").value.trim();
    var st = document.getElementById("courtStatus");
    if (!claim || !source) {
      var err = document.getElementById("courtError");
      err.style.display = "block";
      err.textContent = "Paste both a claim and the source you want to check.";
      return;
    }
    if (claim.length > 4000) {
      var errC = document.getElementById("courtError");
      errC.style.display = "block";
      errC.textContent = "Claim is " + claim.length.toLocaleString() + " characters; the court accepts up to 4,000. Shorten it to the single claim you want checked.";
      return;
    }
    if (source.length > 20000) {
      var err2 = document.getElementById("courtError");
      err2.style.display = "block";
      err2.textContent = "Source is " + source.length.toLocaleString() + " characters; the court accepts up to 20,000. Trim to the passage the claim cites.";
      return;
    }
    if (!isLocalServer || hostedState === "offline") {
      var d = localExample(claim, source);
      if (d) { d.demo_label = "RECORDED DOSSIER · no model called"; render(d, activeKey); }
      else {
        var e = document.getElementById("courtError");
        e.style.display = "block";
        e.textContent = (hostedState === "offline"
          ? "Your text was not run: the hosted court is not reachable right now (a cold start can take a few seconds). "
          : "This static page replays recorded dossiers only. ") +
          "Run `python serve.py` locally for any claim; the example chips above replay recorded runs.";
      }
      return;
    }
    if (force) {
      beginProgress();
      var progressToken = liveProgress.token;
      streamTrial(claim, source).then(function (d) {
        if (!liveProgress || liveProgress.token !== progressToken) return;
        if (d && !d.error) d.__source = source;
        render(d, activeKey);
        finishProgress(d);
      }).catch(function () {
        if (!liveProgress || liveProgress.token !== progressToken) return;
        hideProgress();
        if (st) st.textContent = "Stream unavailable · falling back to the one-shot trial…";
        plainTrial(claim, source, force).then(function (d) {
          if (d && !d.error) d.__source = source;
          render(d, activeKey);
        }).catch(function () {
          unreachable(claim, source, st);
        });
      });
      return;
    }
    if (st) st.textContent = "Running the court…";
    plainTrial(claim, source, false).then(function (d) {
      if (d && !d.error) d.__source = source;
      render(d, activeKey);
    }).catch(function () {
      unreachable(claim, source, st);
    });
  }

  // The endpoint did not answer this run. Show the recording only when it is the
  // recording of this exact claim and source; never present another case's dossier
  // as the result of the user's text.
  function unreachable(claim, source, st) {
    var replay = localExample(claim, source);
    if (replay) {
      if (st) st.textContent = "Server unreachable · showing the recorded dossier for this example (no model called now)";
      replay.demo_label = "RECORDED DOSSIER · no model called";
      render(replay, activeKey);
      return;
    }
    if (st) st.textContent = "Server unreachable · your text was not run";
    var e = document.getElementById("courtError");
    if (e) {
      e.style.display = "block";
      e.textContent = "Your text was not run: the AI endpoint did not answer. Run `python serve.py` locally " +
        "for any claim; the example chips above replay recorded runs.";
    }
  }

  function showProof(kind) {
    var ex = PROOF_CASES[kind];
    if (!ex) return;
    fill(ex);
    var root = document.getElementById("courtResult");
    if (root) {
      setTimeout(function () {
        root.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    }
  }

  function scrollToResult() {
    setTimeout(function () {
      var root = document.getElementById("courtResult");
      if (root) root.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  }

  function scrollToReceipt() {
    setTimeout(function () {
      var actions = document.querySelector("#courtResult .court-actions");
      if (!actions) return;
      actions.scrollIntoView({ behavior: "smooth", block: "center" });
      actions.classList.add("receipt-pulse");
      setTimeout(function () { actions.classList.remove("receipt-pulse"); }, 1600);
    }, 140);
  }

  function markJudgeStep(i) {
    var buttons = document.querySelectorAll("[data-judge-step]");
    for (var n = 0; n < buttons.length; n++) {
      var idx = parseInt(buttons[n].getAttribute("data-judge-step"), 10);
      buttons[n].classList.toggle("active", idx === i);
      buttons[n].classList.toggle("done", idx < i);
    }
    var next = document.getElementById("courtJudgeNext");
    if (next) next.textContent = i >= JUDGE_STEPS.length - 1 ? "Restart ↺" : "Next →";
    var status = document.getElementById("courtStatus");
    if (status) {
      status.textContent = "Judge path " + (i + 1) + "/5 · " + JUDGE_STEPS[i].label;
    }
  }

  function judgeStep(i) {
    if (i < 0 || i >= JUDGE_STEPS.length) return;
    JUDGE_STEPS[i].run();
    judgeStepIndex = i;
    markJudgeStep(i);
  }

  function judgeNext() {
    judgeStep(judgeStepIndex >= JUDGE_STEPS.length - 1 ? 0 : judgeStepIndex + 1);
  }

  var statusTimer = null;
  var statusAttempt = 0;

  function setHostedBadge(text, cls) {
    var el = document.getElementById("courtModeBadge");
    if (!el) return;
    el.className = "court-badge " + (cls || "live");
    el.textContent = text;
  }

  function setHostedStatus(text) {
    var el = document.getElementById("courtStatus");
    if (el) el.textContent = text;
  }

  var networkFails = 0;

  function goOffline() {
    hostedState = "offline";
    setHostedBadge("HOSTED API OFFLINE", "replay");
    setHostedStatus(OFFLINE_STATUS);
    noteState("offline");
    var retry = document.getElementById("courtLive");
    if (retry) retry.textContent = API_BASE ? "Retry hosted AI" : "Retry local server";
  }

  function checkHostedStatus() {
    if (!isLocalServer) return;
    if (statusTimer) { clearTimeout(statusTimer); statusTimer = null; }
    statusAttempt += 1;
    if (hostedState !== "live") hostedState = "checking";
    // Not green until /api/status confirms a model: a pending check is recorded mode.
    if (statusAttempt <= 2) {
      setHostedBadge(API_BASE ? "RECORDED · CHECKING HOSTED 3B" : "RECORDED · CHECKING LOCAL SERVER", "recorded");
    } else {
      setHostedBadge(API_BASE ? "HOSTED · WAKING 3B" : "LOCAL · WAITING FOR MODEL", "recorded");
    }
    var ctrl = null;
    var timer = null;
    try {
      if (typeof AbortController !== "undefined") {
        ctrl = new AbortController();
        timer = setTimeout(function () { ctrl.abort(); }, 12000);
      }
    } catch (e) { ctrl = null; }
    fetch(apiUrl("/api/status"), { cache: "no-store", signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok) {
          // An HTTP error means something answered (for example a 503 during a
          // cold start); it is not evidence that nothing is deployed.
          var httpErr = new Error("status_" + r.status);
          httpErr.httpStatus = r.status;
          throw httpErr;
        }
        return r.json();
      })
      .then(function (s) {
        if (timer) clearTimeout(timer);
        networkFails = 0;
        if (s && s.ai_available) {
          statusAttempt = 0;
          hostedState = "live";
          noteState("live");
          var liveBtn = document.getElementById("courtLive");
          if (liveBtn) { liveBtn.style.display = "inline-block"; liveBtn.textContent = "Run live AI"; }
          setHostedBadge(API_BASE ? "HOSTED LIVE · 3B" : "LIVE AI · LOCAL 3B", "live");
          if (queryDemo) {
            setHostedStatus("Recorded proof loaded · click Open the trial for live AI");
          } else if (API_BASE) {
            setHostedStatus("Hosted Qwen2.5-3B ready · paste any claim and source, then Open the trial");
          } else {
            setHostedStatus("Local AI ready · running the first docket…");
            runLive(true);
          }
          return;
        }
        // A hosted rules-only service (e.g. Cloud Run) ships no 3B weights, so
        // the model can never become ready: settle into rules mode immediately
        // instead of retrying 12 times (~60s) on a cold-start wait.
        if (s && s.hosted) {
          statusAttempt = 0;
          hostedState = "rules";
          noteState("rules");
          setHostedBadge("HOSTED · RULES ONLY", "replay");
          setHostedStatus("Hosted deterministic rules-only docket · paste any claim and its source, then Open the trial.");
          return;
        }
        if (statusAttempt < 12) {
          setHostedBadge("HOSTED · MODEL LOADING", "recorded");
          setHostedStatus("Server answered; the Qwen2.5-3B model is still loading (CPU cold start can take up to a minute). Recorded mode until it is ready…");
          statusTimer = setTimeout(checkHostedStatus, 5000);
        } else {
          hostedState = "rules";
          noteState("rules");
          setHostedBadge(API_BASE ? "HOSTED · RULES ONLY" : "LOCAL · RULES ONLY", "replay");
          setHostedStatus("Server is up, but the 3B model did not become ready: dockets run rules-only. Click Run live AI to retry.");
        }
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        // A timeout (AbortError) can be a cold start that is still holding the
        // request; a refused or unresolvable endpoint fails immediately, and two
        // of those in a row mean nothing is deployed there.
        if (!err || (err.name !== "AbortError" && !err.httpStatus)) networkFails += 1;
        if (networkFails >= 2 || statusAttempt >= 12) {
          goOffline();
          return;
        }
        setHostedStatus("Contacting the court endpoint (attempt " + statusAttempt +
          " of 12; a cold start can take a few seconds)…");
        statusTimer = setTimeout(checkHostedStatus, networkFails ? 1500 : 5000);
      });
  }

  function init() {
    var chips = document.getElementById("courtExamples");
    if (chips) {
      EXAMPLES.forEach(function (ex) {
        var b = document.createElement("button");
        b.className = "court-chip";
        b.type = "button";
        b.textContent = ex.label;
        b.addEventListener("click", function () {
          fill(ex);
          if (isLocalServer) runLive(true);
        });
        chips.appendChild(b);
      });
    }
    var initial = EXAMPLES[0];
    if (queryDemo) {
      var wanted = DEMO_ALIASES[queryDemo] || queryDemo;
      var found = EXAMPLES.filter(function (ex) { return ex.key === wanted; })[0];
      if (found) initial = found;
    }
    if (queryJudge) {
      document.body.classList.add("court-judge-mode");
      var judgeShell = document.getElementById("courtShell");
      var judgeLegacy = document.getElementById("legacyAudit");
      if (judgeShell) judgeShell.style.display = "block";
      if (judgeLegacy) judgeLegacy.style.display = "none";
      var enter = document.getElementById("courtJudgeEnter");
      if (enter) {
        enter.textContent = "Test your own claim";
        enter.setAttribute("href", location.pathname);
      }
    } else if (queryDemo) {
      fill(initial, false);
      var proofStatus = document.getElementById("courtStatus");
      if (proofStatus) proofStatus.textContent = "Proof loaded · click Show the fabricated quote";
    } else {
      fill(initial);
    }
    bindSourceFile();
    var proofBtn = document.getElementById("courtProofRun");
    if (proofBtn) proofBtn.addEventListener("click", function () { showProof("fake"); });
    var proofReal = document.getElementById("courtProofReal");
    if (proofReal) proofReal.addEventListener("click", function () { showProof("real"); });
    var proofFlip = document.getElementById("courtProofFlip");
    if (proofFlip) proofFlip.addEventListener("click", showBridgeFlip);
    var judgeButtons = document.querySelectorAll("[data-judge-step]");
    for (var jb = 0; jb < judgeButtons.length; jb++) {
      judgeButtons[jb].addEventListener("click", function () {
        judgeStep(parseInt(this.getAttribute("data-judge-step"), 10));
      });
    }
    var judgeNextBtn = document.getElementById("courtJudgeNext");
    if (judgeNextBtn) judgeNextBtn.addEventListener("click", judgeNext);
    var singleBtn = document.getElementById("courtModeSingle");
    var multiBtn = document.getElementById("courtModeMulti");
    if (singleBtn) singleBtn.addEventListener("click", function () { setMode(false); });
    if (multiBtn) multiBtn.addEventListener("click", function () { setMode(true); });
    var addBtn = document.getElementById("courtAddSource");
    if (addBtn) addBtn.addEventListener("click", function () { sourceRow("", ""); });
    var batchExample = document.getElementById("courtBatchExample");
    if (batchExample) batchExample.addEventListener("click", loadBatchExample);
    document.getElementById("courtRun").addEventListener("click", function () { runLive(true); });
    function toggleLegacy() {
      var legacy = document.getElementById("legacyAudit");
      var shell = document.getElementById("courtShell");
      var showing = legacy.style.display !== "none";
      legacy.style.display = showing ? "none" : "block";
      shell.style.display = showing ? "block" : "none";
      var back = showing ? "Back to dossier" : "Citation audit (legacy)";
      var b1 = document.getElementById("showLegacy");
      var b2 = document.getElementById("openCourt");
      if (b1) b1.textContent = back;
      if (b2) b2.textContent = back;
    }
    document.getElementById("showLegacy").addEventListener("click", toggleLegacy);
    var openCourtBtn = document.getElementById("openCourt");
    if (openCourtBtn) openCourtBtn.addEventListener("click", toggleLegacy);
    if (isLocalServer) {
      // The "Run live AI" button is revealed only after /api/status confirms a
      // real model (ai_available=true); the hosted rules-only demo must not show
      // a fake live-AI entry. checkHostedStatus() reveals it in the live branch.
      checkHostedStatus();
      document.getElementById("courtLive").addEventListener("click", function () {
        if (statusTimer) { clearTimeout(statusTimer); statusTimer = null; }
        if (hostedState === "offline") {
          // Retry the endpoint check instead of sending the user's text into a dead URL.
          statusAttempt = 0;
          networkFails = 0;
          checkHostedStatus();
          return;
        }
        if (batchMode) runBatch();
        else {
          setHostedStatus(API_BASE ? "Starting the hosted trial…"
            : "Starting your trial on the local server…");
          runLive(true);
        }
      });
    }
    if (queryJudge) judgeStep(0);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
