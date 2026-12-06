# Viva Questions and Answers (TOC Mini Project)

## 1. Project and Lexical Analysis

### Q1. What is this project?
**Answer:** This project is a web-based Smart Lexical Analyzer for a subset of C. It reads C source code, scans it character by character, identifies lexemes, classifies tokens, and detects lexical errors.

### Q2. What is lexical analysis?
**Answer:** Lexical analysis is the first phase of a compiler. It converts source code into a sequence of tokens and removes/ignores whitespace and comments (or recognizes them) while detecting invalid lexical patterns.

### Q3. What is the difference between token, lexeme, and pattern?
**Answer:**
- **Token:** Category/name of lexical unit (e.g., Keyword, Identifier, Integer Constant).
- **Lexeme:** Actual string from source code (e.g., `int`, `count`, `100`).
- **Pattern:** Rule that describes valid lexemes (often a regular expression).

### Q4. Why are keywords not classified as identifiers?
**Answer:** Keywords are reserved words in C (like `int`, `if`, `return`). In this project, the scanner first recognizes an identifier pattern using DFA, then checks a keyword table. If it matches a keyword, it is classified as a Keyword, not an Identifier.

## 2. Finite Automata / TOC Concepts

### Q5. What is a DFA?
**Answer:** A DFA (Deterministic Finite Automaton) is a finite state machine where for each state and input symbol there is exactly one transition. It is used to recognize regular languages.

### Q6. How is DFA used in your project?
**Answer:** DFA/state-transition logic is used to recognize tokens. For example, identifier DFA accepts `[A-Za-z_][A-Za-z0-9_]*`, integer DFA accepts `[0-9]+`, and float DFA accepts `[0-9]+\.[0-9]+`. The scanner changes states based on each character.

### Q7. What are the DFA components in your implementation?
**Answer:**
- **States:** e.g., `q0`, `q1`, `q2`, `q3`, `qd` (dead/reject)
- **Input symbols:** characters (letters, digits, dot, underscore, etc.)
- **Start state:** `q0`
- **Accepting states:** `q1` for identifier/integer, `q3` for float
- **Transitions:** rules like `q0 × digit → q1`

### Q8. What is a dead state?
**Answer:** A dead (reject) state is a state from which the automaton cannot reach an accepting state for the current invalid input. In the project, invalid symbols/transitions lead to rejection (e.g., `2count`).

### Q9. How are regular expressions related to finite automata?
**Answer:** Regular expressions describe token patterns. For each regular expression, an equivalent finite automaton can be built. The project uses REs to define token patterns and DFA-style transitions to recognize them.

### Q10. What is maximal munch (longest match)?
**Answer:** Maximal munch means the lexical analyzer selects the longest valid token. Example: `==` is recognized as one relational operator, not two `=` tokens; `<=` is one token, not `<` and `=`.

## 3. Implementation Questions

### Q11. Which language is being analyzed?
**Answer:** A subset of the C programming language.

### Q12. How do you detect malformed numbers?
**Answer:** The number DFA/scanner reads digits and optional decimal part. If it encounters invalid trailing characters like letters/underscore or extra decimal points (e.g., `123abc`, `12.34.56`), it reports a malformed numeric literal error.

### Q13. How do you detect unterminated strings/comments?
**Answer:**
- String/char: if closing quote is not found before newline/EOF, an unterminated literal error is reported.
- Block comment: if `*/` is not found before EOF, an unterminated block comment error is reported.

### Q14. Does the project use any backend or database?
**Answer:** No. It runs completely in the browser using HTML, CSS, and JavaScript.

### Q15. How are line numbers handled?
**Answer:** The scanner maintains `line` and `column` counters. Every time a newline is read, line is incremented and column reset. Tokens and errors store the line/column where they started.

### Q16. Is the output hardcoded?
**Answer:** No. The analyzer scans the user’s actual input and generates tokens, counts, and errors dynamically.

### Q17. What does the Finite Automata Visualization show?
**Answer:** It shows the DFA definition (regex, start/final/dead states, transition table), the states traversed for an input string, and whether the input is accepted or rejected. It uses DFA simulation functions from `lexer.js` (same rule set used by the scanner).

## 4. Limitations / Scope

### Q18. Is this a full C compiler?
**Answer:** No. It is an educational lexical analyzer for a subset of C. It performs lexical analysis only, not syntax or semantic analysis.

### Q19. Why is `*` shown as Arithmetic Operator?
**Answer:** Lexically, `*` is the same symbol. In full parsing, context decides multiplication vs pointer dereference. This project performs lexical analysis only, so it classifies by token symbol.

### Q20. What improvements can be done in future?
**Answer:** Add more C token forms (exponents/suffixes), syntax analysis (parser), better preprocessor handling, token highlighting in editor, and export options.
