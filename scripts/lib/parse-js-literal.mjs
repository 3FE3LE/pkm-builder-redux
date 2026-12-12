// Parser de literales JS/TS para leer los archivos de data de Pokémon Showdown
// SIN ejecutarlos. Soporta objetos, arrays, strings, números, true/false/null y
// comentarios. Los métodos y funciones se saltan (su valor queda omitido).

export function parseExportedLiteral(source) {
  const assignment = source.search(/=\s*\{/);
  if (assignment < 0) {
    throw new Error("No exported object literal found");
  }
  const parser = createParser(source, source.indexOf("{", assignment));
  return parser.parseValue();
}

function createParser(text, start) {
  let pos = start;

  const fail = (message) => {
    const context = text.slice(Math.max(0, pos - 60), pos + 60).replace(/\s+/g, " ");
    throw new Error(`${message} at ${pos}: …${context}…`);
  };

  function skipTrivia() {
    for (;;) {
      const ch = text[pos];
      if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
        pos += 1;
      } else if (ch === "/" && text[pos + 1] === "/") {
        while (pos < text.length && text[pos] !== "\n") pos += 1;
      } else if (ch === "/" && text[pos + 1] === "*") {
        const end = text.indexOf("*/", pos + 2);
        pos = end < 0 ? text.length : end + 2;
      } else {
        return;
      }
    }
  }

  function readString() {
    const quote = text[pos];
    pos += 1;
    let out = "";
    while (pos < text.length) {
      const ch = text[pos];
      if (ch === "\\") {
        const next = text[pos + 1];
        const escapes = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", v: "\v", 0: "\0" };
        if (next === "u") {
          if (text[pos + 2] === "{") {
            const end = text.indexOf("}", pos + 3);
            out += String.fromCodePoint(parseInt(text.slice(pos + 3, end), 16));
            pos = end + 1;
          } else {
            out += String.fromCharCode(parseInt(text.slice(pos + 2, pos + 6), 16));
            pos += 6;
          }
          continue;
        }
        if (next === "x") {
          out += String.fromCharCode(parseInt(text.slice(pos + 2, pos + 4), 16));
          pos += 4;
          continue;
        }
        if (next === "\n") {
          pos += 2;
          continue;
        }
        out += escapes[next] ?? next;
        pos += 2;
        continue;
      }
      if (ch === quote) {
        pos += 1;
        return out;
      }
      if (quote === "`" && ch === "$" && text[pos + 1] === "{") {
        fail("Template interpolation is not supported in data values");
      }
      out += ch;
      pos += 1;
    }
    fail("Unterminated string");
  }

  function readIdentifier() {
    const match = /^[A-Za-z_$][\w$]*/.exec(text.slice(pos, pos + 200));
    if (!match) fail("Expected identifier");
    pos += match[0].length;
    return match[0];
  }

  /** Salta un bloque balanceado (paréntesis/llaves/corchetes) respetando strings y comentarios. */
  function skipBalanced() {
    const open = text[pos];
    const close = { "(": ")", "{": "}", "[": "]" }[open];
    if (!close) fail("Expected bracket");
    const stack = [close];
    pos += 1;
    while (pos < text.length && stack.length) {
      const ch = text[pos];
      if (ch === '"' || ch === "'") {
        readString();
        continue;
      }
      if (ch === "`") {
        skipTemplate();
        continue;
      }
      if (ch === "/" && (text[pos + 1] === "/" || text[pos + 1] === "*")) {
        skipTrivia();
        continue;
      }
      if (ch === "/" && isRegexStart()) {
        skipRegex();
        continue;
      }
      if (ch === "(" || ch === "{" || ch === "[") {
        stack.push({ "(": ")", "{": "}", "[": "]" }[ch]);
      } else if (ch === ")" || ch === "}" || ch === "]") {
        if (stack.pop() !== ch) fail("Mismatched bracket");
      }
      pos += 1;
    }
  }

  function skipTemplate() {
    pos += 1;
    while (pos < text.length) {
      const ch = text[pos];
      if (ch === "\\") {
        pos += 2;
      } else if (ch === "`") {
        pos += 1;
        return;
      } else if (ch === "$" && text[pos + 1] === "{") {
        pos += 1;
        skipBalanced();
      } else {
        pos += 1;
      }
    }
  }

  function isRegexStart() {
    let back = pos - 1;
    while (back >= 0 && /\s/.test(text[back])) back -= 1;
    const prev = text[back];
    return !prev || "(,=:[!&|?{};+-*%<>~^".includes(prev) || /\breturn$/.test(text.slice(Math.max(0, back - 6), back + 1));
  }

  function skipRegex() {
    pos += 1;
    let inClass = false;
    while (pos < text.length) {
      const ch = text[pos];
      if (ch === "\\") {
        pos += 2;
        continue;
      }
      if (ch === "[") inClass = true;
      else if (ch === "]") inClass = false;
      else if (ch === "/" && !inClass) {
        pos += 1;
        while (/[a-z]/i.test(text[pos])) pos += 1;
        return;
      }
      pos += 1;
    }
  }

  /** Salta una expresión de código (función/arrow) hasta la siguiente coma o cierre de nivel. */
  function skipExpression() {
    while (pos < text.length) {
      skipTrivia();
      const ch = text[pos];
      if (ch === "," || ch === "}" || ch === "]") return;
      if (ch === "(" || ch === "{" || ch === "[") {
        skipBalanced();
      } else if (ch === '"' || ch === "'") {
        readString();
      } else if (ch === "`") {
        skipTemplate();
      } else {
        pos += 1;
      }
    }
  }

  const SKIPPED = Symbol("skipped");

  function parseValue() {
    skipTrivia();
    const ch = text[pos];
    if (ch === "{") return parseObject();
    if (ch === "[") return parseArray();
    if (ch === '"' || ch === "'" || ch === "`") return readString();
    if (ch === "-" || ch === "." || (ch >= "0" && ch <= "9")) {
      const match = /^-?(?:0x[0-9a-f]+|\d*\.?\d+(?:e[+-]?\d+)?)/i.exec(text.slice(pos, pos + 40));
      if (!match) fail("Bad number");
      pos += match[0].length;
      return Number(match[0]);
    }
    if (ch === "(") {
      skipExpression();
      return SKIPPED;
    }
    const ident = readIdentifier();
    if (ident === "true") return true;
    if (ident === "false") return false;
    if (ident === "null") return null;
    if (ident === "undefined") return undefined;
    // function / async / referencias a código: se omiten.
    skipExpression();
    return SKIPPED;
  }

  function parseArray() {
    pos += 1;
    const out = [];
    for (;;) {
      skipTrivia();
      if (text[pos] === "]") {
        pos += 1;
        return out;
      }
      const value = parseValue();
      if (value !== SKIPPED) out.push(value);
      skipTrivia();
      if (text[pos] === ",") pos += 1;
      else if (text[pos] !== "]") fail("Expected , or ]");
    }
  }

  function parseObject() {
    pos += 1;
    const out = {};
    for (;;) {
      skipTrivia();
      if (text[pos] === "}") {
        pos += 1;
        return out;
      }
      if (text.startsWith("...", pos)) {
        pos += 3;
        skipExpression();
      } else {
        let key;
        const ch = text[pos];
        if (ch === '"' || ch === "'") key = readString();
        else if (ch === "[") {
          skipBalanced();
          key = null;
        } else if (ch >= "0" && ch <= "9") {
          key = String(parseValue());
        } else key = readIdentifier();

        skipTrivia();
        // Modificadores de métodos: async foo() {}, get foo() {}
        if ((key === "async" || key === "get" || key === "set") && /[A-Za-z_$]/.test(text[pos])) {
          key = readIdentifier();
          skipTrivia();
        }
        if (text[pos] === "(") {
          // método: name(args) { ... }
          skipBalanced();
          skipTrivia();
          if (text[pos] === "{") skipBalanced();
        } else if (text[pos] === ":") {
          pos += 1;
          const value = parseValue();
          if (key !== null && value !== SKIPPED && value !== undefined) out[key] = value;
        } else if (text[pos] === "," || text[pos] === "}") {
          // shorthand: se ignora (referencia a variable)
        } else {
          fail("Expected : after key");
        }
      }
      skipTrivia();
      if (text[pos] === ",") pos += 1;
      else if (text[pos] !== "}") fail("Expected , or }");
    }
  }

  return { parseValue };
}
