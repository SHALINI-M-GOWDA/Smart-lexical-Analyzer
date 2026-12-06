/**
 * =========================================================
 *  constants.js
 *  ---------------------------------------------------------
 *  Stores token categories, C keywords, operators, symbols,
 *  and sample programs used by the lexical analyzer.
 * =========================================================
 */

// ---------------------------------------------------------
// Token type labels (display names used in the token table)
// ---------------------------------------------------------
const TOKEN_TYPES = {
  KEYWORD: "Keyword",
  IDENTIFIER: "Identifier",
  INTEGER: "Integer Constant",
  FLOAT: "Floating-Point Constant",
  STRING: "String Literal",
  CHAR: "Character Literal",
  ARITHMETIC_OPERATOR: "Arithmetic Operator",
  RELATIONAL_OPERATOR: "Relational Operator",
  LOGICAL_OPERATOR: "Logical Operator",
  ASSIGNMENT_OPERATOR: "Assignment Operator",
  BITWISE_OPERATOR: "Bitwise Operator",
  SEPARATOR: "Separator/Punctuator",
  COMMENT: "Comment",
  PREPROCESSOR_DIRECTIVE: "Preprocessor Directive",
  HEADER: "Header Literal"
};

// ---------------------------------------------------------
// C keywords (ANSI C / common C keywords)
// Keywords are NEVER classified as identifiers.
// ---------------------------------------------------------
const C_KEYWORDS = new Set([
  "auto", "break", "case", "char", "const", "continue", "default", "do",
  "double", "else", "enum", "extern", "float", "for", "goto", "if",
  "int", "long", "register", "return", "short", "signed", "sizeof", "static",
  "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while"
]);

// ---------------------------------------------------------
// Multi-character operators (checked FIRST for longest match)
// Order matters in logic: we check 2-char operators before 1-char.
// ---------------------------------------------------------
const MULTI_CHAR_OPERATORS = {
  "==": TOKEN_TYPES.RELATIONAL_OPERATOR,
  "!=": TOKEN_TYPES.RELATIONAL_OPERATOR,
  "<=": TOKEN_TYPES.RELATIONAL_OPERATOR,
  ">=": TOKEN_TYPES.RELATIONAL_OPERATOR,
  "&&": TOKEN_TYPES.LOGICAL_OPERATOR,
  "||": TOKEN_TYPES.LOGICAL_OPERATOR,
  "++": TOKEN_TYPES.ARITHMETIC_OPERATOR,
  "--": TOKEN_TYPES.ARITHMETIC_OPERATOR,
  "+=": TOKEN_TYPES.ASSIGNMENT_OPERATOR,
  "-=": TOKEN_TYPES.ASSIGNMENT_OPERATOR,
  "*=": TOKEN_TYPES.ASSIGNMENT_OPERATOR,
  "/=": TOKEN_TYPES.ASSIGNMENT_OPERATOR,
  "%=": TOKEN_TYPES.ASSIGNMENT_OPERATOR,
  "&=": TOKEN_TYPES.ASSIGNMENT_OPERATOR,
  "|=": TOKEN_TYPES.ASSIGNMENT_OPERATOR,
  "^=": TOKEN_TYPES.ASSIGNMENT_OPERATOR,
  "<<": TOKEN_TYPES.BITWISE_OPERATOR,
  ">>": TOKEN_TYPES.BITWISE_OPERATOR,
  "->": TOKEN_TYPES.SEPARATOR
};

// ---------------------------------------------------------
// Single-character operators
// ---------------------------------------------------------
const SINGLE_CHAR_OPERATORS = {
  "+": TOKEN_TYPES.ARITHMETIC_OPERATOR,
  "-": TOKEN_TYPES.ARITHMETIC_OPERATOR,
  "*": TOKEN_TYPES.ARITHMETIC_OPERATOR,
  "/": TOKEN_TYPES.ARITHMETIC_OPERATOR,
  "%": TOKEN_TYPES.ARITHMETIC_OPERATOR,
  "=": TOKEN_TYPES.ASSIGNMENT_OPERATOR,
  "<": TOKEN_TYPES.RELATIONAL_OPERATOR,
  ">": TOKEN_TYPES.RELATIONAL_OPERATOR,
  "!": TOKEN_TYPES.LOGICAL_OPERATOR,
  "&": TOKEN_TYPES.BITWISE_OPERATOR,
  "|": TOKEN_TYPES.BITWISE_OPERATOR,
  "^": TOKEN_TYPES.BITWISE_OPERATOR,
  "~": TOKEN_TYPES.BITWISE_OPERATOR
};

// ---------------------------------------------------------
// Separators / punctuation characters
// (# is also treated as a separator/preprocessor symbol in lexical scanning)
// ---------------------------------------------------------
const SEPARATORS = new Set([
  "(", ")", "{", "}", "[", "]", ";", ",", ".", ":", "#", "?"
]);

// ---------------------------------------------------------
// Badge CSS class mapping (for UI rendering)
// ---------------------------------------------------------
const TOKEN_BADGE_CLASSES = {
  [TOKEN_TYPES.KEYWORD]: "badge-keyword",
  [TOKEN_TYPES.IDENTIFIER]: "badge-identifier",
  [TOKEN_TYPES.INTEGER]: "badge-integer",
  [TOKEN_TYPES.FLOAT]: "badge-float",
  [TOKEN_TYPES.STRING]: "badge-string",
  [TOKEN_TYPES.CHAR]: "badge-char",
  [TOKEN_TYPES.ARITHMETIC_OPERATOR]: "badge-operator",
  [TOKEN_TYPES.RELATIONAL_OPERATOR]: "badge-operator",
  [TOKEN_TYPES.LOGICAL_OPERATOR]: "badge-operator",
  [TOKEN_TYPES.ASSIGNMENT_OPERATOR]: "badge-operator",
  [TOKEN_TYPES.BITWISE_OPERATOR]: "badge-operator",
  [TOKEN_TYPES.SEPARATOR]: "badge-separator",
  [TOKEN_TYPES.COMMENT]: "badge-comment",
  [TOKEN_TYPES.PREPROCESSOR_DIRECTIVE]: "badge-preprocessor",
  [TOKEN_TYPES.HEADER]: "badge-header"
};

// ---------------------------------------------------------
// Sample C programs for the "Load Sample" feature
// ---------------------------------------------------------
const SAMPLE_PROGRAMS = {
  basic: `#include <stdio.h>

int main() {
    int count = 10;
    float price = 99.5;
    char grade = 'A';
    char message[] = "Hello, World!";

    // Print values
    printf("Count: %d\\n", count);
    printf("Price: %.2f\\n", price);
    printf("Grade: %c\\n", grade);

    return 0;
}`,

  loops: `#include <stdio.h>

int main() {
    int i;
    int sum = 0;

    /* Calculate sum from 1 to 10 */
    for (i = 1; i <= 10; i++) {
        sum += i;
    }

    if (sum >= 50 && sum != 0) {
        printf("Sum is: %d\\n", sum);
    } else {
        printf("Sum is small\\n");
    }

    while (i > 0) {
        i--;
    }

    return 0;
}`,

  expressions: `#include <stdio.h>

int main() {
    int a = 15;
    int b = 4;
    float result = 0.0;

    result = (a + b) * 2 - 10 / 2;
    a++;
    b--;
    a += 5;
    b *= 2;

    if (a == b || a != 0) {
        result = a % b;
    }

    if (!(a < b) && (a >= 10)) {
        printf("Result = %f\\n", result);
    }

    return 0;
}`,

  errors: `#include <stdio.h>

int main() {
    int 2count = 10;
    float price = 12.34.56;
    char letter = 'A;
    char name[] = "Hello World;

    int total$ = 5;
    @invalid = 1;

    /* Unterminated comment
    return 0;
}`
};
