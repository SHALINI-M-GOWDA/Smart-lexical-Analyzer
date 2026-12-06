/**
 * =========================================================
 *  app.js
 *  ---------------------------------------------------------
 *  Connects the UI to the lexical analyzer.
 *  - Handles button events
 *  - Loads sample programs
 *  - Calls analyzeSource()
 *  - Renders tokens, errors, and statistics
 *  - Exports/copies results
 * =========================================================
 */

document.addEventListener("DOMContentLoaded", () => {
  // -----------------------------
  // DOM elements
  // -----------------------------
  const sourceCodeInput = document.getElementById("sourceCode");
  const analyzeBtn = document.getElementById("analyzeBtn");
  const clearBtn = document.getElementById("clearBtn");
  const resetBtn = document.getElementById("resetBtn");
  const loadSampleBtn = document.getElementById("loadSampleBtn");
  const sampleSelect = document.getElementById("sampleSelect");
  const downloadCsvBtn = document.getElementById("downloadCsvBtn");
  const copyResultsBtn = document.getElementById("copyResultsBtn");

  const tokenTableBody = document.getElementById("tokenTableBody");
  const errorsList = document.getElementById("errorsList");

  const tokenCountBadge = document.getElementById("tokenCountBadge");
  const errorCountBadge = document.getElementById("errorCountBadge");
  const lineCountBadge = document.getElementById("lineCountBadge");

  const analysisStatus = document.getElementById("analysisStatus");
  const analysisStatusText = document.getElementById("analysisStatusText");

  // Stat elements
  const statElements = {
    total: document.getElementById("statTotal"),
    keywords: document.getElementById("statKeywords"),
    identifiers: document.getElementById("statIdentifiers"),
    integers: document.getElementById("statIntegers"),
    floats: document.getElementById("statFloats"),
    strings: document.getElementById("statStrings"),
    chars: document.getElementById("statChars"),
    operators: document.getElementById("statOperators"),
    separators: document.getElementById("statSeparators"),
    comments: document.getElementById("statComments"),
    errors: document.getElementById("statErrors")
  };

  const editorGutter = document.getElementById("editorGutter");

  // Store last analysis result for export/copy
  let lastResult = {
    tokens: [],
    errors: [],
    summary: null,
    source: ""
  };

  // -----------------------------
  // Helpers
  // -----------------------------
  // Safely escape text before rendering into HTML (prevents markup injection/broken rows).
  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getBadgeClass(tokenType) {
    return TOKEN_BADGE_CLASSES[tokenType] || "badge-separator";
  }

  function updateLineNumbers() {
    const lines = sourceCodeInput.value.split("\n").length || 1;
    let gutterHtml = "";
    for (let i = 1; i <= lines; i += 1) {
      gutterHtml += `<span>${i}</span>`;
    }
    editorGutter.innerHTML = gutterHtml;
    lineCountBadge.textContent = `${lines} line${lines === 1 ? "" : "s"}`;
  }

  function syncGutterScroll() {
    editorGutter.scrollTop = sourceCodeInput.scrollTop;
  }

  function setStatus(type, text) {
    const dot = analysisStatus.querySelector(".status-dot");
    dot.className = "status-dot " + type;
    analysisStatusText.textContent = text;
  }

  function setErrorBadge(count) {
    errorCountBadge.textContent = `${count} error${count === 1 ? "" : "s"}`;
    if (count > 0) {
      errorCountBadge.classList.remove("meta-pill-success");
      errorCountBadge.classList.add("meta-pill-error");
    } else {
      errorCountBadge.classList.remove("meta-pill-error");
      errorCountBadge.classList.add("meta-pill-success");
    }
  }

  function resetStats() {
    Object.keys(statElements).forEach((key) => {
      statElements[key].textContent = "0";
    });
    tokenCountBadge.textContent = "0 tokens";
    setErrorBadge(0);
  }

  function showToast(message) {
    let toast = document.querySelector(".copy-feedback");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "copy-feedback";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.classList.remove("show");
    }, 1800);
  }

  function renderEmptyTokenTable() {
    tokenTableBody.innerHTML = `
      <tr class="empty-row">
        <td colspan="4">
          <div class="empty-state">
            <div class="empty-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M9 14l2 2 4-4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </div>
            <p class="empty-title">No tokens yet</p>
            <p class="empty-text">Enter C code and click <strong>Analyze</strong> to generate the token table.</p>
          </div>
        </td>
      </tr>
    `;
  }

  function renderEmptyErrors() {
    errorsList.innerHTML = `
      <div class="empty-state empty-state-compact">
        <div class="empty-icon empty-icon-success">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <p class="empty-title">No errors detected</p>
        <p class="empty-text">Lexical errors will appear here with line numbers and explanations.</p>
      </div>
    `;
  }

  // -----------------------------
  // Rendering
  // -----------------------------
  function renderTokens(tokens) {
    if (!tokens || tokens.length === 0) {
      renderEmptyTokenTable();
      tokenCountBadge.textContent = "0 tokens";
      return;
    }

    const rowsHtml = tokens.map((token) => {
      const badgeClass = getBadgeClass(token.type);
      return `
        <tr>
          <td class="col-num">${token.number}</td>
          <td class="col-lexeme"><span class="lexeme-chip">${escapeHtml(token.lexeme)}</span></td>
          <td><span class="token-badge ${badgeClass}">${escapeHtml(token.type)}</span></td>
          <td class="col-line">${token.line}</td>
        </tr>
      `;
    }).join("");

    tokenTableBody.innerHTML = rowsHtml;
    tokenCountBadge.textContent = `${tokens.length} token${tokens.length === 1 ? "" : "s"}`;
  }

  function renderErrors(errors) {
    setErrorBadge(errors.length);

    if (!errors || errors.length === 0) {
      errorsList.innerHTML = `
        <div class="success-banner">
          <div class="error-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </div>
          <div class="error-content">
            <p class="error-title">No lexical errors found</p>
            <p class="error-message">The scanner completed successfully. All lexemes in the input were recognized by the defined DFA rules.</p>
          </div>
        </div>
      `;
      return;
    }

    const errorsHtml = errors.map((err, index) => `
      <div class="error-item">
        <div class="error-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
        </div>
        <div class="error-content">
          <div class="error-top">
            <p class="error-title">Error ${index + 1}: Invalid lexical token</p>
            <span class="error-location">Line ${err.line}, Col ${err.column}</span>
          </div>
          <p class="error-message">
            <span class="error-lexeme">${escapeHtml(err.lexeme)}</span>
            &nbsp;— ${escapeHtml(err.message)}
          </p>
        </div>
      </div>
    `).join("");

    errorsList.innerHTML = errorsHtml;
  }

  function renderSummary(summary) {
    statElements.total.textContent = String(summary.totalTokens);
    statElements.keywords.textContent = String(summary.keywords);
    statElements.identifiers.textContent = String(summary.identifiers);
    statElements.integers.textContent = String(summary.integers);
    statElements.floats.textContent = String(summary.floats);
    statElements.strings.textContent = String(summary.strings);
    statElements.chars.textContent = String(summary.chars);
    statElements.operators.textContent = String(summary.operators);
    statElements.separators.textContent = String(summary.separators);
    statElements.comments.textContent = String(summary.comments);
    statElements.errors.textContent = String(summary.errors);
  }

  // -----------------------------
  // Main actions
  // -----------------------------
  function analyzeCode() {
    const sourceCode = sourceCodeInput.value;

    if (!sourceCode.trim()) {
      resetStats();
      renderEmptyTokenTable();
      errorsList.innerHTML = `
        <div class="error-item">
          <div class="error-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
          </div>
          <div class="error-content">
            <div class="error-top">
              <p class="error-title">No source code provided</p>
              <span class="error-location">Input required</span>
            </div>
            <p class="error-message">Please enter some C source code in the editor, or click <strong>Load Sample</strong> to insert an example program.</p>
          </div>
        </div>
      `;
      setErrorBadge(1);
      setStatus("error", "No input");
      lastResult = { tokens: [], errors: [], summary: null, source: "" };
      refreshDfaTokenOptions();
      sourceCodeInput.focus();
      return;
    }

    // Run the actual lexical analyzer (DFA-based scanner)
    const result = analyzeSource(sourceCode);
    const { tokens, errors, summary } = result;

    lastResult = { tokens, errors, summary, source: sourceCode };

    renderTokens(tokens);
    renderErrors(errors);
    renderSummary(summary);
    refreshDfaTokenOptions();

    if (errors.length > 0) {
      setStatus("error", `Completed with ${errors.length} error${errors.length === 1 ? "" : "s"}`);
    } else {
      setStatus("success", `Analysis complete (${tokens.length} token${tokens.length === 1 ? "" : "s"})`);
    }
  }

  function clearAll() {
    sourceCodeInput.value = "";
    resetStats();
    renderEmptyTokenTable();
    renderEmptyErrors();
    setStatus("idle", "Ready");
    updateLineNumbers();
    lastResult = { tokens: [], errors: [], summary: null, source: "" };
    refreshDfaTokenOptions();
    sourceCodeInput.focus();
  }

  function resetAll() {
    // Reset to initial application state (default sample loaded)
    sampleSelect.value = "basic";
    sourceCodeInput.value = SAMPLE_PROGRAMS.basic;
    updateLineNumbers();
    analyzeCode();
    sourceCodeInput.scrollTop = 0;
    syncGutterScroll();
    showToast("Reset to default sample.");
  }

  function loadSample() {
    const selected = sampleSelect.value;
    const sample = SAMPLE_PROGRAMS[selected] || SAMPLE_PROGRAMS.basic;
    sourceCodeInput.value = sample;
    updateLineNumbers();
    analyzeCode();
    // Scroll editor back to top for readability
    sourceCodeInput.scrollTop = 0;
    syncGutterScroll();
  }

  // -----------------------------
  // Export / Copy
  // -----------------------------
  function csvEscape(value) {
    const str = String(value ?? "");
    if (/[",\n\r]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  // Builds a CSV report (tokens + errors + summary) from the latest analysis result.
  function buildCsvContent() {
    const tokens = lastResult.tokens || [];
    const errors = lastResult.errors || [];
    const summary = lastResult.summary;

    const lines = [];
    lines.push("SMART LEXICAL ANALYZER - TOKEN ANALYSIS RESULTS");
    lines.push("");

    lines.push("TOKEN TABLE");
    lines.push(["Token No", "Lexeme", "Token Type", "Line"].map(csvEscape).join(","));
    if (tokens.length === 0) {
      lines.push(["-", "No tokens", "-", "-"].map(csvEscape).join(","));
    } else {
      tokens.forEach((t) => {
        lines.push([t.number, t.lexeme, t.type, t.line].map(csvEscape).join(","));
      });
    }

    lines.push("");
    lines.push("LEXICAL ERRORS");
    lines.push(["Error No", "Line", "Column", "Lexeme", "Message"].map(csvEscape).join(","));
    if (errors.length === 0) {
      lines.push(["-", "-", "-", "-", "No lexical errors found"].map(csvEscape).join(","));
    } else {
      errors.forEach((e, i) => {
        lines.push([i + 1, e.line, e.column, e.lexeme, e.message].map(csvEscape).join(","));
      });
    }

    if (summary) {
      lines.push("");
      lines.push("SUMMARY");
      lines.push(["Metric", "Value"].map(csvEscape).join(","));
      const summaryRows = [
        ["Total Tokens", summary.totalTokens],
        ["Keywords", summary.keywords],
        ["Identifiers", summary.identifiers],
        ["Integer Constants", summary.integers],
        ["Floating-Point Constants", summary.floats],
        ["String Literals", summary.strings],
        ["Character Literals", summary.chars],
        ["Operators (Total)", summary.operators],
        ["Arithmetic Operators", summary.arithmeticOperators],
        ["Relational Operators", summary.relationalOperators],
        ["Logical Operators", summary.logicalOperators],
        ["Assignment Operators", summary.assignmentOperators],
        ["Bitwise Operators", summary.bitwiseOperators],
        ["Separators/Punctuation", summary.separators],
        ["Comments", summary.comments],
        ["Lexical Errors", summary.errors]
      ];
      summaryRows.forEach(([k, v]) => lines.push([k, v].map(csvEscape).join(",")));
    }

    return lines.join("\n");
  }

  function downloadCsv() {
    // Ensure we export current editor content analysis; if none, analyze first if there is code.
    if (!lastResult.summary && sourceCodeInput.value.trim()) {
      analyzeCode();
    }
    if (!lastResult.summary) {
      showToast("No results to download. Analyze code first.");
      return;
    }

    const csv = buildCsvContent();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "lexical-analysis-results.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("CSV downloaded.");
  }

  async function copyResults() {
    if (!lastResult.summary && sourceCodeInput.value.trim()) {
      analyzeCode();
    }
    if (!lastResult.summary) {
      showToast("No results to copy. Analyze code first.");
      return;
    }

    const text = buildCsvContent();

    // Try modern clipboard API first, then fallback
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast("Results copied to clipboard.");
        return;
      }
    } catch (err) {
      // fall through to legacy fallback
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "absolute";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(textarea);

    showToast(ok ? "Results copied to clipboard." : "Copy failed. Please copy manually.");
  }

  // -----------------------------
  // Finite Automata Visualization (uses actual DFA logic from lexer.js)
  // -----------------------------
  const dfaTypeSelect = document.getElementById("dfaTypeSelect");
  const dfaInput = document.getElementById("dfaInput");
  const dfaTokenSelect = document.getElementById("dfaTokenSelect");
  const simulateDfaBtn = document.getElementById("simulateDfaBtn");
  const vizRegex = document.getElementById("vizRegex");
  const vizStartState = document.getElementById("vizStartState");
  const vizAcceptStates = document.getElementById("vizAcceptStates");
  const vizDeadState = document.getElementById("vizDeadState");
  const vizExplanation = document.getElementById("vizExplanation");
  const vizTransitionTableBody = document.getElementById("vizTransitionTableBody");
  const vizStateTrace = document.getElementById("vizStateTrace");
  const vizStepsBody = document.getElementById("vizStepsBody");
  const vizVerdict = document.getElementById("vizVerdict");
  const vizReason = document.getElementById("vizReason");
  const vizResultBadge = document.getElementById("vizResultBadge");

  function getSuggestedInputForDfa(type) {
    if (type === "integer") return "123";
    if (type === "float") return "3.14";
    return "count";
  }

  function refreshDfaTokenOptions() {
    if (!dfaTokenSelect) return;
    const currentValue = dfaTokenSelect.value;
    const tokens = lastResult.tokens || [];
    const seen = new Set();
    const options = [];

    tokens.forEach((t) => {
      // Offer tokens relevant to DFA demos + any identifier/number-like tokens
      const relevant = [TOKEN_TYPES.IDENTIFIER, TOKEN_TYPES.INTEGER, TOKEN_TYPES.FLOAT, TOKEN_TYPES.KEYWORD].includes(t.type);
      if (!relevant) return;
      const key = t.type + "::" + t.lexeme;
      if (seen.has(key)) return;
      seen.add(key);
      options.push({ lexeme: t.lexeme, type: t.type });
    });

    dfaTokenSelect.innerHTML = '<option value="">-- Select analyzed token --</option>' +
      options.map((o) => `<option value="${escapeHtml(o.lexeme)}" data-token-type="${escapeHtml(o.type)}">${escapeHtml(o.lexeme)} (${escapeHtml(o.type)})</option>`).join("");

    // Restore selection if still present
    if (currentValue) {
      dfaTokenSelect.value = currentValue;
    }
  }

  function syncDfaTypeWithTokenType(tokenType) {
    if (tokenType === TOKEN_TYPES.INTEGER) dfaTypeSelect.value = "integer";
    else if (tokenType === TOKEN_TYPES.FLOAT) dfaTypeSelect.value = "float";
    else if (tokenType === TOKEN_TYPES.IDENTIFIER || tokenType === TOKEN_TYPES.KEYWORD) dfaTypeSelect.value = "identifier";
  }

  function renderDfaDefinition() {
    if (!dfaTypeSelect) return;
    const def = getDFADefinition(dfaTypeSelect.value);
    vizRegex.textContent = def.regex;
    vizStartState.textContent = def.startState;
    vizAcceptStates.textContent = def.acceptStates.join(", ");
    vizDeadState.textContent = def.deadState;
    vizExplanation.textContent = def.explanation;

    vizTransitionTableBody.innerHTML = def.transitions.map((row) => `
      <tr>
        <td><span class="state">${escapeHtml(row[0])}</span></td>
        <td>${escapeHtml(row[1])}</td>
        <td><span class="state ${row[2] === 'qd' ? 'state-dead' : ''}">${escapeHtml(row[2])}</span></td>
      </tr>
    `).join("");
  }

  function renderDfaSimulation(result) {
    // Verdict
    vizVerdict.className = "viz-verdict " + (result.accepted ? "accepted" : "rejected");
    vizVerdict.innerHTML = `
      <span class="viz-verdict-label">Result</span>
      <p class="viz-verdict-text">${result.accepted ? "ACCEPTED" : "REJECTED"} <span style="font-size:14px;font-weight:600;color:#9fb1ca;">(${escapeHtml(result.dfaName)})</span></p>
    `;
    vizReason.textContent = result.reason;
    vizResultBadge.textContent = result.accepted ? "Accepted" : "Rejected";
    vizResultBadge.className = "meta-pill " + (result.accepted ? "meta-pill-success" : "meta-pill-error");

    // State trace
    if (result.statesTraversed.length === 0) {
      vizStateTrace.innerHTML = '<span style="color:#8fa2bb;font-size:13px;">No states to display.</span>';
    } else {
      const traceParts = [];
      result.statesTraversed.forEach((state, idx) => {
        let cls = "trace-state";
        if (idx === 0) cls += " start";
        if (idx === result.statesTraversed.length - 1) {
          cls += result.accepted ? " accept" : " dead";
        }
        traceParts.push(`<span class="${cls}">${escapeHtml(state)}</span>`);
        if (idx < result.statesTraversed.length - 1) {
          const symbol = result.steps[idx] ? result.steps[idx].char : "";
          traceParts.push(`<span class="trace-arrow">--${escapeHtml(symbol)}--&gt;</span>`);
        }
      });
      vizStateTrace.innerHTML = traceParts.join("");
    }

    // Steps table
    if (!result.steps || result.steps.length === 0) {
      vizStepsBody.innerHTML = `
        <tr>
          <td colspan="5" style="color:#8fa2bb;">No input symbols. Enter a string to see transitions.</td>
        </tr>
      `;
      return;
    }

    vizStepsBody.innerHTML = result.steps.map((s) => `
      <tr>
        <td>${s.step}</td>
        <td><code>${escapeHtml(s.char)}</code> <span style="color:#7f93ad;">(${escapeHtml(s.symbolType)})</span></td>
        <td><span class="state ${s.from === 'qd' ? 'state-dead' : ''}">${escapeHtml(s.from)}</span></td>
        <td><span class="state ${s.to === 'qd' ? 'state-dead' : ''}">${escapeHtml(s.to)}</span></td>
        <td style="font-family: var(--mono); font-size:12px; color:#bfd0e8;">${escapeHtml(s.rule)}</td>
      </tr>
    `).join("");
  }

  function runDfaVisualization() {
    if (!dfaTypeSelect || !dfaInput) return;
    const type = dfaTypeSelect.value;
    const input = dfaInput.value;
    renderDfaDefinition();
    const result = runDFASimulation(type, input);
    renderDfaSimulation(result);
  }

  function initDfaVisualization() {
    if (!dfaTypeSelect || !dfaInput || !simulateDfaBtn) return;

    renderDfaDefinition();
    runDfaVisualization();

    simulateDfaBtn.addEventListener("click", runDfaVisualization);

    dfaTypeSelect.addEventListener("change", () => {
      // If input is empty, provide a helpful sample for the selected DFA
      if (!dfaInput.value.trim()) {
        dfaInput.value = getSuggestedInputForDfa(dfaTypeSelect.value);
      }
      runDfaVisualization();
    });

    dfaInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        runDfaVisualization();
      }
    });

    dfaTokenSelect.addEventListener("change", () => {
      const value = dfaTokenSelect.value;
      if (!value) return;
      const selectedOption = dfaTokenSelect.options[dfaTokenSelect.selectedIndex];
      const tokenType = selectedOption ? selectedOption.getAttribute("data-token-type") : "";
      syncDfaTypeWithTokenType(tokenType);
      dfaInput.value = value;
      runDfaVisualization();
    });
  }

  // -----------------------------
  // Event listeners
  // -----------------------------
  analyzeBtn.addEventListener("click", analyzeCode);
  clearBtn.addEventListener("click", clearAll);
  resetBtn.addEventListener("click", resetAll);
  loadSampleBtn.addEventListener("click", loadSample);
  downloadCsvBtn.addEventListener("click", downloadCsv);
  copyResultsBtn.addEventListener("click", copyResults);

  sourceCodeInput.addEventListener("input", updateLineNumbers);
  sourceCodeInput.addEventListener("scroll", syncGutterScroll);

  // Keyboard shortcut: Ctrl+Enter to analyze
  sourceCodeInput.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      analyzeCode();
    }

    // Support Tab indentation inside the editor
    if (event.key === "Tab") {
      event.preventDefault();
      const start = sourceCodeInput.selectionStart;
      const end = sourceCodeInput.selectionEnd;
      const value = sourceCodeInput.value;
      sourceCodeInput.value = value.substring(0, start) + "    " + value.substring(end);
      sourceCodeInput.selectionStart = sourceCodeInput.selectionEnd = start + 4;
      updateLineNumbers();
    }
  });

  // -----------------------------
  // Initial state
  // -----------------------------
  function initialize() {
    // Load the default sample so the app is immediately demonstrable
    sourceCodeInput.value = SAMPLE_PROGRAMS.basic;
    updateLineNumbers();
    initDfaVisualization();
    analyzeCode(); // also refreshes DFA token options
  }

  initialize();
});
