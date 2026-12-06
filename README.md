# Smart Lexical Analyzer Using Finite Automata

## 1. Project Introduction
**Smart Lexical Analyzer Using Finite Automata** is a web-based mini project for Theory of Computation (TOC). It analyzes C source code and performs **lexical analysis** (the first phase of a compiler). The application scans the input character by character, recognizes lexemes, classifies tokens, and reports lexical errors.

This project demonstrates how **regular expressions** and **finite automata (DFA/state transitions)** are used in real lexical analyzers.

## 2. Objectives
- To understand the role of lexical analysis in compiler design.
- To implement token recognition using finite automata concepts.
- To classify C tokens such as keywords, identifiers, constants, operators, separators, and comments.
- To detect invalid lexical patterns with meaningful error messages.
- To provide a simple, interactive UI for demonstrating TOC concepts.

## 3. Technologies Used
- **HTML5** – structure of the web application
- **CSS3** – dark-theme UI, layout, responsive design
- **JavaScript (Vanilla)** – lexical analyzer logic, DFA simulation, UI interaction

**No backend, no database, no paid tools, no external APIs/CDN libraries** are used.

## 4. System Requirements
### Hardware (minimum)
- Any basic laptop/desktop (2 GB RAM or more recommended)
- Keyboard and display

### Software
- Any modern web browser (Google Chrome, Microsoft Edge, Mozilla Firefox)
- No installation required
- No internet required after project files are available locally

## 5. Features (Implemented)
- C source code editor (multiline input)
- Sample C programs (Basic, Loops & Conditions, Expressions & Operators, Lexical Errors Demo)
- **Analyze**, **Clear**, **Reset** buttons
- Lexical tokenization from actual user input (not hardcoded output)
- Token classification:
  - Keywords
  - Identifiers
  - Integer constants
  - Floating-point constants
  - String literals
  - Character literals
  - Arithmetic operators
  - Relational operators
  - Logical operators
  - Assignment operators
  - Bitwise operators
  - Separators / punctuation
  - Comments (single-line `//` and multi-line `/* */`)
  - Preprocessor symbol/directive and header literal (basic support for common C demos)
- Token table with: **Token No, Lexeme, Token Type, Line No**
- Statistics dashboard (total and category-wise counts)
- Lexical error detection with line/column and message:
  - Invalid characters
  - Malformed numeric literals
  - Unterminated string literals
  - Unterminated character literals
  - Unterminated block comments
  - Unterminated header literal (`#include <...`)
- **Finite Automata Visualization** section (actual DFA simulation logic):
  - Select Identifier / Integer / Float DFA
  - Enter input string or pick a token from analysis
  - Shows states traversed, transition trace, transition table, and Accept/Reject result
- **Copy Results** (clipboard) and **Download CSV** export
- Responsive dark dashboard UI (desktop/laptop/mobile)

## 6. Project Architecture
### Folder Structure
```text
smart-lexical-analyzer/
├── index.html              # UI structure/layout
├── css/
│   └── style.css           # Styling, dark theme, responsive layout
├── js/
│   ├── constants.js        # Token types, keywords, operators, sample programs
│   ├── lexer.js            # Core lexical analyzer + DFA simulation functions
│   └── app.js              # UI events, rendering, export/copy, visualization wiring
├── README.md               # Project documentation
├── VIVA_QUESTIONS.md       # Viva questions and answers
└── DEMO_SCRIPT.md          # Demonstration script
```

### Module Architecture (Client-side)
```text
+---------------------+      +----------------------+
|     index.html      | ---> |      style.css       |
|  (UI components)    |      | (theme/layout)       |
+----------+----------+      +----------------------+
           |
           v
+---------------------+
|       app.js        |  Reads input, handles buttons, renders output
+----------+----------+
           |
           v
+---------------------+      +----------------------+
|      lexer.js       | <--- |    constants.js      |
| Scanner + DFA logic |      | keywords/operators   |
+---------------------+      +----------------------+
```

### Data Flow
1. User enters C code in the editor.
2. `app.js` reads the input and calls `analyzeSource(sourceCode)`.
3. `lexer.js` scans characters and uses DFA/state rules to generate tokens/errors.
4. `lexer.js` returns `{ tokens, errors, summary }`.
5. `app.js` renders token table, error panel, and statistics.
6. For TOC demo, `app.js` calls DFA simulation functions (`runDFASimulation`) to show state transitions.

## 7. Working Methodology
1. **Input**: User provides C source code.
2. **Initialization**: Scanner sets `index`, `line`, `column` and empty token/error lists.
3. **Character-by-character scan**: The scanner reads one character at a time.
4. **State-based recognition**:
   - Identifier/keyword DFA for names
   - Number DFA for integer/float constants
   - Operator matching using longest-match (maximal munch)
   - String/char/comment handling using delimiter states
5. **Token creation**: Valid lexemes are stored with token type and line number.
6. **Error handling**: Invalid patterns are recorded with line/column and reason.
7. **Output generation**: Token table, summary dashboard, and error list are displayed.
8. **Visualization**: User can simulate Identifier/Integer/Float DFA on a chosen input and see traversed states.

## 8. Finite Automata Concepts Used
### 8.1 Regular Expression to DFA (Concept)
- A **regular expression (RE)** describes a pattern (regular language).
- A **finite automaton (DFA/NFA)** recognizes strings of that language.
- In lexical analysis, token patterns (identifiers, numbers, operators) are regular and can be recognized by DFA.

### 8.2 DFAs Implemented (Project Logic)
#### A) Identifier DFA
- **Regular Expression:** `[A-Za-z_][A-Za-z0-9_]*`
- **States:** `q0` (start), `q1` (accepting), `qd` (dead/reject)
- **Transitions:**
  - `q0 × (letter | _) → q1`
  - `q0 × (digit | other) → qd`
  - `q1 × (letter | digit | _) → q1`
  - `q1 × (other) → qd`
- **Keyword rule:** If accepted lexeme is in C keyword list, classify as **Keyword**; otherwise **Identifier**.

#### B) Integer DFA
- **Regular Expression:** `[0-9]+`
- **States:** `q0` (start), `q1` (accepting), `qd` (dead)
- **Transitions:**
  - `q0 × digit → q1`
  - `q1 × digit → q1`
  - otherwise `→ qd`

#### C) Float DFA (scanner float path)
- **Regular Expression:** `[0-9]+\.[0-9]+`
- **States:** `q0` (start), `q1` (integer part), `q2` (dot seen), `q3` (accepting fractional part), `qd` (dead)
- **Transitions:**
  - `q0 × digit → q1`
  - `q1 × digit → q1`
  - `q1 × '.' → q2`
  - `q2 × digit → q3`
  - `q3 × digit → q3`
  - invalid symbol/sequence → `qd`

#### D) Operator Longest Match (Maximal Munch)
The scanner checks multi-character operators before single-character operators.
Examples: `==`, `!=`, `<=`, `>=`, `&&`, `||`, `++`, `--`, `+=`, `<<`, `>>`.

### 8.3 Actual DFA Connection in Code
- `js/lexer.js` contains scanner logic (`analyzeSource`) and DFA simulation functions (`simulateIdentifierDFA`, `simulateIntegerDFA`, `simulateFloatDFA`, `runDFASimulation`).
- The visualization uses these real DFA functions to display traversed states and accept/reject results.

## 9. Lexical Analysis Algorithm (Step-by-Step)
1. Start
2. Read the complete source code input
3. Initialize `index = 0`, `line = 1`, `column = 1`, `tokens = []`, `errors = []`
4. Repeat until end of input:
   1. Read current character `ch`
   2. If `ch` is whitespace, skip it and continue
   3. If `ch` starts a comment (`//` or `/*`), scan comment token (or report unterminated block comment)
   4. If `ch` is `#`, handle preprocessor symbol/directive/header (basic support)
   5. If `ch` is a letter or `_`, run Identifier DFA; classify as Keyword/Identifier
   6. If `ch` is a digit, run Number DFA; classify as Integer/Float or report malformed number
   7. If `ch` is `"`, scan string literal (handle escapes); report unterminated string if needed
   8. If `ch` is `'`, scan character literal; validate and report errors if needed
   9. If `ch` matches operator/separator, apply longest-match and emit token
   10. Otherwise, report invalid character error
5. Build summary counts from tokens/errors
6. Return `{ tokens, errors, summary }`
7. Display results in UI (table, dashboard, errors)
8. End

## 10. How to Run the Project
1. Open the project folder `smart-lexical-analyzer`.
2. Double-click `index.html` (or open it in Chrome/Edge/Firefox).
3. The app loads a sample C program automatically.
4. Click **Analyze** to generate tokens, statistics, and errors.
5. Use **Load Sample** to test other cases.
6. Use **Copy Results** / **Download CSV** to export analysis.
7. Scroll to **Finite Automata Visualization** to simulate DFA states.

> No server, Node.js, database, or internet connection is required to run the application.

## 11. Sample Inputs and Outputs (Tested)

### Sample Input 1 (Valid C Program)
```c
int main() {
    int count = 10;
    float price = 99.5;
    char grade = 'A';
    return 0;
}
```

**Observed Output (tested):**
- Tokens are generated with line numbers and types
- Keywords: `int`, `int`, `float`, `char`, `return`
- Identifiers: `main`, `count`, `price`, `grade`
- Constants: `10`, `99.5`, `'A'`
- Operators: `=`, `=`, `=`, `=`
- Separators: `(` `)` `{` `;` ... `}`
- Lexical errors: `0`

### Sample Input 2 (Invalid Lexical Patterns)
```c
int 2count = 10;
float price = 12.34.56;
char letter = 'A;
@invalid = 1;
/* unterminated
```

**Observed Output (tested):**
- Lexical errors detected (multiple): malformed numeric literals, unterminated character literal, invalid symbol, unterminated block comment
- Valid tokens around errors are still recognized and shown

### Sample DFA Visualization Input (Tested)
- Identifier DFA, input `count` → **ACCEPTED** (`q0 → q1 → q1 → q1 → q1 → q1`)
- Identifier DFA, input `2count` → **REJECTED** (dead state)
- Integer DFA, input `123` → **ACCEPTED**
- Float DFA, input `3.14` → **ACCEPTED**
- Float DFA, input `12.` → **REJECTED** (missing fractional digit)

## 12. Testing Summary (Actual)
The following were tested using the real project lexer/DFA functions (Node VM execution of project files) and static checks:
- Valid keywords and identifiers
- Invalid identifiers/malformed numbers
- Integer and float constants
- Arithmetic, relational, logical, assignment, bitwise operators
- Strings and character literals (including escapes)
- Single-line and multi-line comments
- Unterminated string/char/comment cases
- Multiple lines and line-number accuracy
- Empty input
- Multiple errors in one program
- DFA accept/reject behavior for identifier/integer/float
- CSV copy/download logic presence and CSV escaping behavior
- No external API/CDN dependency check (`xmlns` SVG namespace only)
- JavaScript syntax check (`node --check`)

**Note:** The UI was also inspected for responsive layout rules (desktop/mobile breakpoints). A full visual browser rendering test was not automated in this environment.

## 13. Limitations (Honest / Scope)
- Educational lexical analyzer for a **subset of C** (not a full compiler lexer).
- Performs lexical analysis only (no syntax/semantic analysis).
- Context-dependent symbols are tokenized lexically (e.g., `*`, `&`).
- Numeric support is basic (no exponent/suffix forms like `1e3`, `10U`).

## 14. Viva and Demo Materials
- See `VIVA_QUESTIONS.md` for faculty viva questions and answers.
- See `DEMO_SCRIPT.md` for a short project demonstration script.
