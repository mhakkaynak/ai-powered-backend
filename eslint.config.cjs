module.exports = [
  ...require("typescript-eslint").configs.recommended,
  {
    files: ["src/**/*.ts", "test/**/*.mjs"],
    rules: {
      "lines-between-class-members": ["error", "always"],
      "padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "import", next: "*" },
        { blankLine: "any", prev: "import", next: "import" },
        { blankLine: "always", prev: "*", next: "function" },
      ],
    },
  },
];
