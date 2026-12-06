/**
 * =========================================================
 *  lexer.js
 *  ---------------------------------------------------------
 *  Core lexical analyzer for a subset of the C language.
 *  Uses finite-automata (DFA/state-machine) logic to scan
 *  source code character by character and produce tokens.
 *
 *  Main API:
 *    analyzeSource(sourceCode)
 *      -> { tokens, errors, summary }
 * =========================================================
 */

function analyzeSource(sourceCode) {
  const source = typeof sourceCode === "string" ? sourceCode : "";
  const tokens = [];
  const errors = [];

  let index = 0;   // current character index
  let line = 1;    // current line number (1-based)
  let column = 1;  // current column number (1-based)

  // -----------------------------
  // Utility helpers
  // -----------------------------
  function isAtEnd() {
    return index >= source.length;
  }

  function peek(offset = 0) {
    const pos = index + offset;
    return pos < source.length ? source[pos] : "\0";
  }

  function advance() {
    const ch = source[index];
    index += 1;
    if (ch === "\n") {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
    return ch;
  }

  function makeToken(lexeme, type, tokenLine, tokenColumn) {
    return {
      number: tokens.length + 1,
      lexeme,
      type,
      line: tokenLine,
      column: tokenColumn
    };
  }

  function addToken(lexeme, type, tokenLine, tokenColumn) {
    tokens.push(makeToken(lexeme, type, tokenLine, tokenColumn));
  }

  function addError(errorLine, errorColumn, lexeme, message) {
    errors.push({
      line: errorLine,
      column: errorColumn,
      lexeme,
      message
    });
  }

  function isLetter(ch) {
    return /[A-Za-z]/.test(ch);
  }

  function isDigit(ch) {
    return ch >= "0" && ch <= "9";
  }

  function isIdentifierStart(ch) {
    return isLetter(ch) || ch === "_";
  }

  function isIdentifierPart(ch) {
    return isLetter(ch) || isDigit(ch) || ch === "_";
  }

  function isWhitespace(ch) {
    return ch === " " || ch === "\t" || ch === "\n" || ch === "\r";
  }

  function isOperatorStart(ch) {
    return Object.prototype.hasOwnProperty.call(SINGLE_CHAR_OPERATORS, ch) ||
      ch === "=" || ch === "!" || ch === "&" || ch === "|" || ch === "<" || ch === ">";
  }

  function skipWhitespace() {
    while (!isAtEnd() && isWhitespace(peek())) {
      advance();
    }
  }

  function skipSpacesAndTabs() {
    while (!isAtEnd() && (peek() === " " || peek() === "\t")) {
      advance();
    }
  }

  // -----------------------------
  // DFA: Identifier / Keyword
  // RE: [A-Za-z_][A-Za-z0-9_]*
  //
  // q0 --(letter/_ )--> q1 (accepting)
  // q1 --(letter/digit/_ )--> q1
  // q1 --(other)--> accept token (retract by not consuming other)
  // After accept: keyword table lookup
  // -----------------------------
  function readIdentifierOrKeyword() {
    const startLine = line;
    const startColumn = column;
    let lexeme = "";

    // q0 -> q1
    if (isIdentifierStart(peek())) {
      lexeme += advance();
    }

    // q1 loop
    while (!isAtEnd() && isIdentifierPart(peek())) {
      lexeme += advance();
    }

    // Accepting state: classify as keyword or identifier
    if (C_KEYWORDS.has(lexeme)) {
      addToken(lexeme, TOKEN_TYPES.KEYWORD, startLine, startColumn);
    } else {
      addToken(lexeme, TOKEN_TYPES.IDENTIFIER, startLine, startColumn);
    }
  }

  // -----------------------------
  // DFA: Number (Integer / Float)
  // RE: [0-9]+(\.[0-9]+)?
  //
  // q0 --digit--> INT
  // INT --digit--> INT
  // INT --'.' and next is digit--> FLOAT
  // FLOAT --digit--> FLOAT
  // INT/FLOAT --letter/_/. (invalid tail)--> ERROR (malformed number)
  // INT/FLOAT --other--> ACCEPT
  // -----------------------------
  function readNumber() {
    const startLine = line;
    const startColumn = column;
    let lexeme = "";
    let isFloat = false;

    // Integer part
    while (!isAtEnd() && isDigit(peek())) {
      lexeme += advance();
    }

    // Float part: only treat '.' as decimal point when followed by a digit
    if (peek() === "." && isDigit(peek(1))) {
      isFloat = true;
      lexeme += advance(); // consume '.'
      while (!isAtEnd() && isDigit(peek())) {
        lexeme += advance();
      }
    }

    // Malformed numeric literal detection:
    // e.g. 123abc, 12.34.56, 9foo, 3.14abc
    if (!isAtEnd() && (isIdentifierPart(peek()) || peek() === ".")) {
      while (!isAtEnd() && (isIdentifierPart(peek()) || peek() === ".")) {
        lexeme += advance();
      }
      addError(
        startLine,
        startColumn,
        lexeme,
        `Malformed numeric literal '${lexeme}'. A number cannot contain letters/underscores or extra decimal points.`
      );
      return;
    }

    addToken(
      lexeme,
      isFloat ? TOKEN_TYPES.FLOAT : TOKEN_TYPES.INTEGER,
      startLine,
      startColumn
    );
  }

  // -----------------------------
  // String literal: "..."
  // Supports basic escapes like \" and \\.
  // Unterminated string -> lexical error.
  // -----------------------------
  function readString() {
    const startLine = line;
    const startColumn = column;
    let lexeme = "";

    // opening quote
    lexeme += advance();

    let terminated = false;
    while (!isAtEnd()) {
      const ch = peek();

      if (ch === "\n" || ch === "\r") {
        // C does not allow raw newline inside a normal string literal
        break;
      }

      if (ch === "\\") {
        // escape sequence: consume '\' and next char (if any)
        lexeme += advance();
        if (!isAtEnd() && peek() !== "\n" && peek() !== "\r") {
          lexeme += advance();
        }
        continue;
      }

      if (ch === '"') {
        lexeme += advance(); // closing quote
        terminated = true;
        break;
      }

      lexeme += advance();
    }

    if (!terminated) {
      addError(
        startLine,
        startColumn,
        lexeme,
        `Unterminated string literal starting at line ${startLine}, column ${startColumn}. Add a closing double quote (").`
      );
      return;
    }

    addToken(lexeme, TOKEN_TYPES.STRING, startLine, startColumn);
  }

  // -----------------------------
  // Character literal: 'a' or '\n'
  // Unterminated/invalid char -> lexical error.
  // -----------------------------
  function readCharLiteral() {
    const startLine = line;
    const startColumn = column;
    let lexeme = "";

    // opening quote
    lexeme += advance();

    let terminated = false;
    let contentLength = 0;

    while (!isAtEnd()) {
      const ch = peek();

      if (ch === "\n" || ch === "\r") {
        break;
      }

      if (ch === "\\") {
        // escape sequence counts as one char content
        lexeme += advance(); // backslash
        if (!isAtEnd() && peek() !== "\n" && peek() !== "\r") {
          lexeme += advance(); // escaped char
          contentLength += 1;
        }
        continue;
      }

      if (ch === "'") {
        lexeme += advance(); // closing quote
        terminated = true;
        break;
      }

      lexeme += advance();
      contentLength += 1;
    }

    if (!terminated) {
      addError(
        startLine,
        startColumn,
        lexeme,
        `Unterminated character literal starting at line ${startLine}, column ${startColumn}. Add a closing single quote (').`
      );
      return;
    }

    // Basic validation for character literal content
    if (contentLength === 0) {
      addError(
        startLine,
        startColumn,
        lexeme,
        `Empty character literal ${lexeme} is not valid.`
      );
      return;
    }

    if (contentLength > 1) {
      addError(
        startLine,
        startColumn,
        lexeme,
        `Invalid character literal ${lexeme}. A character literal must contain exactly one character or escape sequence.`
      );
      return;
    }

    addToken(lexeme, TOKEN_TYPES.CHAR, startLine, startColumn);
  }

  // -----------------------------
  // Comments: // line comment and /* block comment */
  // Block comment must be closed; otherwise lexical error.
  // -----------------------------
  function readLineComment() {
    const startLine = line;
    const startColumn = column;
    let lexeme = "";

    // consume '//'
    lexeme += advance();
    lexeme += advance();

    while (!isAtEnd() && peek() !== "\n") {
      lexeme += advance();
    }

    addToken(lexeme, TOKEN_TYPES.COMMENT, startLine, startColumn);
  }

  function readBlockComment() {
    const startLine = line;
    const startColumn = column;
    let lexeme = "";

    // consume '/*'
    lexeme += advance();
    lexeme += advance();

    let terminated = false;
    while (!isAtEnd()) {
      if (peek() === "*" && peek(1) === "/") {
        lexeme += advance(); // *
        lexeme += advance(); // /
        terminated = true;
        break;
      }
      lexeme += advance();
    }

    if (!terminated) {
      addError(
        startLine,
        startColumn,
        "/*",
        `Unterminated block comment starting at line ${startLine}, column ${startColumn}. Add closing */.`
      );
      return;
    }

    addToken(lexeme, TOKEN_TYPES.COMMENT, startLine, startColumn);
  }

  // -----------------------------
  // Preprocessor handling (#...)
  // - Emits '#' as a separator/punctuator
  // - If followed by a directive name (include/define/...), emits it
  // - For #include <...>, emits the header as a Header Literal token
  // This keeps output friendly for common C programs.
  // -----------------------------
  function readPreprocessor() {
    const startLine = line;
    const startColumn = column;

    // Emit '#'
    addToken(advance(), TOKEN_TYPES.SEPARATOR, startLine, startColumn);

    skipSpacesAndTabs();

    // Read directive name if present (e.g., include, define)
    if (!isAtEnd() && isIdentifierStart(peek())) {
      const directiveLine = line;
      const directiveColumn = column;
      let directive = "";
      while (!isAtEnd() && isIdentifierPart(peek())) {
        directive += advance();
      }

      // Classify directive name as a preprocessor directive token
      addToken(directive, TOKEN_TYPES.PREPROCESSOR_DIRECTIVE, directiveLine, directiveColumn);

      // Special case: #include <header.h>
      if (directive === "include") {
        skipSpacesAndTabs();
        if (peek() === "<") {
          const headerLine = line;
          const headerColumn = column;
          let header = "";
          header += advance(); // '<'
          let closed = false;
          while (!isAtEnd() && peek() !== "\n") {
            const ch = advance();
            header += ch;
            if (ch === ">") {
              closed = true;
              break;
            }
          }
          if (!closed) {
            addError(
              headerLine,
              headerColumn,
              header,
              `Unterminated header literal starting at line ${headerLine}, column ${headerColumn}. Add closing '>'.`
            );
          } else {
            addToken(header, TOKEN_TYPES.HEADER, headerLine, headerColumn);
          }
        }
        // If it's #include "file.h", the normal string scanner will handle it.
      }
    }
  }

  // -----------------------------
  // DFA: Operators (longest match / maximal munch)
  //
  // Check 2-character operators first, then 1-character.
  // Example transitions:
  //   '=' -> '='  => '==' (Relational)
  //   '=' -> other => '='  (Assignment)
  //   '+' -> '+'  => '++'
  //   '+' -> '='  => '+='
  //   '+' -> other => '+'
  // -----------------------------
  function readOperatorOrSeparator() {
    const startLine = line;
    const startColumn = column;
    const ch = peek();
    const twoChar = ch + peek(1);

    // Longest match first (2-char operators)
    if (Object.prototype.hasOwnProperty.call(MULTI_CHAR_OPERATORS, twoChar)) {
      advance();
      advance();
      addToken(twoChar, MULTI_CHAR_OPERATORS[twoChar], startLine, startColumn);
      return true;
    }

    // Single-char operators
    if (Object.prototype.hasOwnProperty.call(SINGLE_CHAR_OPERATORS, ch)) {
      advance();
      addToken(ch, SINGLE_CHAR_OPERATORS[ch], startLine, startColumn);
      return true;
    }

    // Separators / punctuation
    if (SEPARATORS.has(ch)) {
      // '#' is handled separately for preprocessor friendliness,
      // but keep this as fallback.
      if (ch === "#") {
        readPreprocessor();
        return true;
      }
      advance();
      addToken(ch, TOKEN_TYPES.SEPARATOR, startLine, startColumn);
      return true;
    }

    return false;
  }

  // -----------------------------
  // Main scanner loop (character-by-character DFA driver)
  // -----------------------------
  while (!isAtEnd()) {
    const ch = peek();

    // Skip whitespace (space, tab, newline, carriage return)
    if (isWhitespace(ch)) {
      skipWhitespace();
      continue;
    }

    const startLine = line;
    const startColumn = column;

    // Comments: '//' or '/*'
    if (ch === "/" && peek(1) === "/") {
      readLineComment();
      continue;
    }
    if (ch === "/" && peek(1) === "*") {
      readBlockComment();
      continue;
    }

    // Preprocessor symbol/directive
    if (ch === "#") {
      readPreprocessor();
      continue;
    }

    // Identifier or keyword (DFA)
    if (isIdentifierStart(ch)) {
      readIdentifierOrKeyword();
      continue;
    }

    // Number constant (DFA)
    if (isDigit(ch)) {
      readNumber();
      continue;
    }

    // String literal
    if (ch === '"') {
      readString();
      continue;
    }

    // Character literal
    if (ch === "'") {
      readCharLiteral();
      continue;
    }

    // Operators and separators/punctuation
    if (readOperatorOrSeparator()) {
      continue;
    }

    // Invalid / unrecognized character -> lexical error
    const invalidChar = advance();
    addError(
      startLine,
      startColumn,
      invalidChar,
      `Invalid character '${invalidChar}' at line ${startLine}, column ${startColumn}. This symbol is not allowed in the supported C lexical rules.`
    );
  }

  // -----------------------------
  // Build summary statistics
  // -----------------------------
  const summary = buildSummary(tokens, errors);
  return { tokens, errors, summary };
}

/**
 * Build token statistics for the dashboard.
 */
function buildSummary(tokens, errors) {
  const byType = {
    [TOKEN_TYPES.KEYWORD]: 0,
    [TOKEN_TYPES.IDENTIFIER]: 0,
    [TOKEN_TYPES.INTEGER]: 0,
    [TOKEN_TYPES.FLOAT]: 0,
    [TOKEN_TYPES.STRING]: 0,
    [TOKEN_TYPES.CHAR]: 0,
    [TOKEN_TYPES.ARITHMETIC_OPERATOR]: 0,
    [TOKEN_TYPES.RELATIONAL_OPERATOR]: 0,
    [TOKEN_TYPES.LOGICAL_OPERATOR]: 0,
    [TOKEN_TYPES.ASSIGNMENT_OPERATOR]: 0,
    [TOKEN_TYPES.BITWISE_OPERATOR]: 0,
    [TOKEN_TYPES.SEPARATOR]: 0,
    [TOKEN_TYPES.COMMENT]: 0,
    [TOKEN_TYPES.PREPROCESSOR_DIRECTIVE]: 0,
    [TOKEN_TYPES.HEADER]: 0
  };

  for (const token of tokens) {
    if (Object.prototype.hasOwnProperty.call(byType, token.type)) {
      byType[token.type] += 1;
    } else {
      byType[token.type] = 1;
    }
  }

  const operatorCount =
    byType[TOKEN_TYPES.ARITHMETIC_OPERATOR] +
    byType[TOKEN_TYPES.RELATIONAL_OPERATOR] +
    byType[TOKEN_TYPES.LOGICAL_OPERATOR] +
    byType[TOKEN_TYPES.ASSIGNMENT_OPERATOR] +
    byType[TOKEN_TYPES.BITWISE_OPERATOR];

  // Count separators + preprocessor symbol '#' is already separator.
  // Preprocessor directive names and headers are shown separately but still tokens.
  const separatorCount = byType[TOKEN_TYPES.SEPARATOR];

  return {
    totalTokens: tokens.length,
    keywords: byType[TOKEN_TYPES.KEYWORD],
    identifiers: byType[TOKEN_TYPES.IDENTIFIER],
    integers: byType[TOKEN_TYPES.INTEGER],
    floats: byType[TOKEN_TYPES.FLOAT],
    strings: byType[TOKEN_TYPES.STRING],
    chars: byType[TOKEN_TYPES.CHAR],
    operators: operatorCount,
    arithmeticOperators: byType[TOKEN_TYPES.ARITHMETIC_OPERATOR],
    relationalOperators: byType[TOKEN_TYPES.RELATIONAL_OPERATOR],
    logicalOperators: byType[TOKEN_TYPES.LOGICAL_OPERATOR],
    assignmentOperators: byType[TOKEN_TYPES.ASSIGNMENT_OPERATOR],
    bitwiseOperators: byType[TOKEN_TYPES.BITWISE_OPERATOR],
    separators: separatorCount,
    comments: byType[TOKEN_TYPES.COMMENT],
    preprocessorDirectives: byType[TOKEN_TYPES.PREPROCESSOR_DIRECTIVE],
    headers: byType[TOKEN_TYPES.HEADER],
    errors: errors.length,
    byType
  };
}

/* =========================================================
 * DFA SIMULATION / VISUALIZATION (connected to scanner rules)
 * ---------------------------------------------------------
 * These functions use the SAME character rules as the lexer:
 * - Identifier: [A-Za-z_][A-Za-z0-9_]*
 * - Integer:    [0-9]+
 * - Float:      [0-9]+\.[0-9]+  (basic C-style float form used by scanner)
 * They return step-by-step state transitions for the UI.
 * ========================================================= */

function simulateIdentifierDFA(input) {
  const str = String(input ?? "");
  const startState = "q0";
  const acceptStates = ["q1"];
  let currentState = startState;
  const steps = [];
  const statesTraversed = [startState];

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    let nextState = "qd"; // dead state
    let symbolType = "other";
    let rule = "";

    if (/[A-Za-z]/.test(ch)) symbolType = "letter";
    else if (ch === "_") symbolType = "underscore";
    else if (/[0-9]/.test(ch)) symbolType = "digit";

    if (currentState === "q0") {
      if (symbolType === "letter" || symbolType === "underscore") {
        nextState = "q1";
        rule = "q0 × (letter | _) → q1";
      } else {
        nextState = "qd";
        rule = "q0 × (digit | other) → qd (invalid start)";
      }
    } else if (currentState === "q1") {
      if (symbolType === "letter" || symbolType === "underscore" || symbolType === "digit") {
        nextState = "q1";
        rule = "q1 × (letter | digit | _) → q1";
      } else {
        nextState = "qd";
        rule = "q1 × (other) → qd (invalid character)";
      }
    } else {
      nextState = "qd";
      rule = "qd × (any) → qd";
    }

    steps.push({
      step: i + 1,
      char: ch,
      symbolType,
      from: currentState,
      to: nextState,
      rule
    });

    currentState = nextState;
    statesTraversed.push(currentState);
  }

  const accepted = str.length > 0 && acceptStates.includes(currentState);
  let reason = "";
  if (str.length === 0) {
    reason = "Rejected: empty string. An identifier must start with a letter or underscore.";
  } else if (accepted) {
    reason = "Accepted: the string ended in accepting state q1, so it matches [A-Za-z_][A-Za-z0-9_]*.";
  } else {
    const last = steps[steps.length - 1];
    reason = `Rejected: transition ended in ${currentState}. ${last ? "Last symbol '" + last.char + "' caused an invalid transition." : ""}`.trim();
  }

  return {
    dfaName: "Identifier DFA",
    regex: "[A-Za-z_][A-Za-z0-9_]*",
    input: str,
    startState,
    acceptStates,
    statesTraversed,
    steps,
    finalState: currentState,
    accepted,
    reason
  };
}

function simulateIntegerDFA(input) {
  const str = String(input ?? "");
  const startState = "q0";
  const acceptStates = ["q1"];
  let currentState = startState;
  const steps = [];
  const statesTraversed = [startState];

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    let nextState = "qd";
    let symbolType = /[0-9]/.test(ch) ? "digit" : "other";
    let rule = "";

    if (currentState === "q0") {
      if (symbolType === "digit") {
        nextState = "q1";
        rule = "q0 × digit → q1";
      } else {
        nextState = "qd";
        rule = "q0 × other → qd (must start with digit)";
      }
    } else if (currentState === "q1") {
      if (symbolType === "digit") {
        nextState = "q1";
        rule = "q1 × digit → q1";
      } else {
        nextState = "qd";
        rule = "q1 × other → qd (only digits allowed)";
      }
    } else {
      nextState = "qd";
      rule = "qd × any → qd";
    }

    steps.push({ step: i + 1, char: ch, symbolType, from: currentState, to: nextState, rule });
    currentState = nextState;
    statesTraversed.push(currentState);
  }

  const accepted = str.length > 0 && acceptStates.includes(currentState);
  let reason = "";
  if (str.length === 0) {
    reason = "Rejected: empty string. An integer constant must contain at least one digit.";
  } else if (accepted) {
    reason = "Accepted: all characters were digits and the DFA ended in accepting state q1.";
  } else {
    const last = steps[steps.length - 1];
    reason = `Rejected: ended in ${currentState}. ${last ? "Invalid symbol '" + last.char + "' for this DFA." : ""}`.trim();
  }

  return {
    dfaName: "Integer DFA",
    regex: "[0-9]+",
    input: str,
    startState,
    acceptStates,
    statesTraversed,
    steps,
    finalState: currentState,
    accepted,
    reason
  };
}

function simulateFloatDFA(input) {
  const str = String(input ?? "");
  const startState = "q0";
  const acceptStates = ["q3"]; // float form used by scanner: digits '.' digits
  let currentState = startState;
  const steps = [];
  const statesTraversed = [startState];

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    let nextState = "qd";
    let symbolType = "other";
    if (/[0-9]/.test(ch)) symbolType = "digit";
    else if (ch === ".") symbolType = "dot";
    let rule = "";

    if (currentState === "q0") {
      if (symbolType === "digit") { nextState = "q1"; rule = "q0 × digit → q1 (integer part)"; }
      else { nextState = "qd"; rule = "q0 × other → qd (must start with digit)"; }
    } else if (currentState === "q1") {
      if (symbolType === "digit") { nextState = "q1"; rule = "q1 × digit → q1 (integer part continues)"; }
      else if (symbolType === "dot") { nextState = "q2"; rule = "q1 × '.' → q2 (decimal point seen)"; }
      else { nextState = "qd"; rule = "q1 × other → qd (expected digit or '.')"; }
    } else if (currentState === "q2") {
      if (symbolType === "digit") { nextState = "q3"; rule = "q2 × digit → q3 (fractional part)"; }
      else { nextState = "qd"; rule = "q2 × other → qd (digit required after '.')"; }
    } else if (currentState === "q3") {
      if (symbolType === "digit") { nextState = "q3"; rule = "q3 × digit → q3 (fractional part continues)"; }
      else { nextState = "qd"; rule = "q3 × other → qd (invalid float character)"; }
    } else {
      nextState = "qd";
      rule = "qd × any → qd";
    }

    steps.push({ step: i + 1, char: ch, symbolType, from: currentState, to: nextState, rule });
    currentState = nextState;
    statesTraversed.push(currentState);
  }

  const accepted = str.length > 0 && acceptStates.includes(currentState);
  let reason = "";
  if (str.length === 0) {
    reason = "Rejected: empty string. A float constant needs digits, a decimal point, and fractional digits.";
  } else if (accepted) {
    reason = "Accepted: the string matches [0-9]+\\.[0-9]+ and ended in accepting state q3.";
  } else {
    const last = steps[steps.length - 1];
    if (currentState === "q1") {
      reason = "Rejected: ended in q1 (integer part only). A decimal point and fractional digits are required for this float DFA.";
    } else if (currentState === "q2") {
      reason = "Rejected: ended in q2 after '.'. At least one digit is required after the decimal point.";
    } else {
      reason = `Rejected: ended in ${currentState}. ${last ? "Invalid symbol '" + last.char + "'." : ""}`.trim();
    }
  }

  return {
    dfaName: "Float DFA",
    regex: "[0-9]+\\.[0-9]+",
    input: str,
    startState,
    acceptStates,
    statesTraversed,
    steps,
    finalState: currentState,
    accepted,
    reason
  };
}

// Returns DFA metadata (states, alphabet, transitions) for the visualization UI.
// These definitions match the same recognition rules used by the scanner.
function getDFADefinition(type) {
  const defs = {
    identifier: {
      name: "Identifier DFA",
      regex: "[A-Za-z_][A-Za-z0-9_]*",
      startState: "q0",
      acceptStates: ["q1"],
      deadState: "qd",
      states: ["q0 (Start)", "q1 (Accepting)", "qd (Dead/Reject)"],
      alphabet: ["letter (A-Z,a-z)", "digit (0-9)", "underscore (_)", "other"],
      transitions: [
        ["q0", "letter / _", "q1"],
        ["q0", "digit / other", "qd"],
        ["q1", "letter / digit / _", "q1"],
        ["q1", "other", "qd"],
        ["qd", "any", "qd"]
      ],
      explanation: "Starts at q0. A letter or underscore moves to accepting state q1. While in q1, letters/digits/underscores keep it in q1. Any invalid symbol goes to dead state qd."
    },
    integer: {
      name: "Integer DFA",
      regex: "[0-9]+",
      startState: "q0",
      acceptStates: ["q1"],
      deadState: "qd",
      states: ["q0 (Start)", "q1 (Accepting)", "qd (Dead/Reject)"],
      alphabet: ["digit (0-9)", "other"],
      transitions: [
        ["q0", "digit", "q1"],
        ["q0", "other", "qd"],
        ["q1", "digit", "q1"],
        ["q1", "other", "qd"],
        ["qd", "any", "qd"]
      ],
      explanation: "Starts at q0. The first digit moves to accepting state q1. More digits loop in q1. Any non-digit leads to qd."
    },
    float: {
      name: "Float DFA",
      regex: "[0-9]+\\.[0-9]+",
      startState: "q0",
      acceptStates: ["q3"],
      deadState: "qd",
      states: ["q0 (Start)", "q1 (Integer part)", "q2 (Decimal point seen)", "q3 (Accepting fractional part)", "qd (Dead/Reject)"],
      alphabet: ["digit (0-9)", "dot (.)", "other"],
      transitions: [
        ["q0", "digit", "q1"],
        ["q0", "dot / other", "qd"],
        ["q1", "digit", "q1"],
        ["q1", "dot (.)", "q2"],
        ["q1", "other", "qd"],
        ["q2", "digit", "q3"],
        ["q2", "dot / other", "qd"],
        ["q3", "digit", "q3"],
        ["q3", "dot / other", "qd"],
        ["qd", "any", "qd"]
      ],
      explanation: "Starts at q0. Digits build the integer part (q1). A dot moves to q2. A digit after dot moves to accepting state q3. More digits stay in q3. Missing fractional digits or invalid symbols lead to qd."
    }
  };
  return defs[type] || defs.identifier;
}

// Runs the selected DFA simulation and returns the full trace (states traversed, accepted/rejected).
function runDFASimulation(type, input) {
  if (type === "integer") return simulateIntegerDFA(input);
  if (type === "float") return simulateFloatDFA(input);
  return simulateIdentifierDFA(input);
}
