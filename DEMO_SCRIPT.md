# Project Demonstration Script (Short)

## Demo Goal
Show that the Smart Lexical Analyzer accepts C code, generates tokens using DFA-based logic, and detects lexical errors.

## 1. Introduction (20-30 seconds)
"Good morning/afternoon. This is my Theory of Computation mini project titled **Smart Lexical Analyzer Using Finite Automata**. It is a web-based tool built using HTML, CSS, and JavaScript that performs lexical analysis on C source code."

## 2. Explain the Problem (20 seconds)
"Lexical analysis is the first phase of a compiler. It scans source code character by character and converts it into tokens like keywords, identifiers, constants, operators, and separators. It also detects invalid lexical patterns."

## 3. Show the UI (20 seconds)
- Point to the **Source Code Editor** (left)
- Point to **Token Analysis Results** (right)
- Point to **Statistics Dashboard** (top)
- Point to **Lexical Errors** section
- Point to **Finite Automata Visualization** section

## 4. Run a Valid Sample (45-60 seconds)
1. Click **Load Sample** (Basic Program).
2. Click **Analyze**.
3. Explain the output:
   - "The token table shows token number, lexeme, token type, and line number."
   - "Keywords like `int`, `float`, `return` are recognized correctly."
   - "Identifiers like `count` and `price` are recognized."
   - "Constants like `10`, `99.5`, and `'A'` are classified."
   - "The dashboard shows total and category-wise counts."

## 5. Show Error Detection (45-60 seconds)
1. Select **Lexical Errors Demo** from sample dropdown.
2. Click **Load Sample** (or Analyze).
3. Explain:
   - "`2count` is detected as a malformed/invalid lexical pattern."
   - "`12.34.56` is detected as a malformed numeric literal."
   - Unterminated string/character and unterminated comment are reported with line/column and message."

## 6. Show TOC / DFA Concept (60-90 seconds)
1. Scroll to **Finite Automata Visualization**.
2. Select **Identifier DFA** and enter `count` -> click **Simulate DFA**.
   - Show states traversed and `ACCEPTED`.
3. Enter `2count` -> simulate.
   - Show dead/reject state and `REJECTED`.
4. Select **Integer DFA** and test `123`.
5. Select **Float DFA** and test `3.14` and `12.`.
6. Explain:
   - "These DFAs use the same recognition rules used by the scanner."
   - "Regular expressions define token patterns, and DFA transitions recognize them."

## 7. Show Extra Features (15-20 seconds)
- Click **Copy Results** (copies analysis report).
- Click **Download CSV** (exports token/error/summary report).
- Mention **Clear** and **Reset** buttons.

## 8. Closing (10-15 seconds)
"This project demonstrates how lexical analysis is implemented using finite automata concepts. It runs locally in a browser with no backend and no external APIs. Thank you."
