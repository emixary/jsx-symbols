import * as vscode from 'vscode';
const { parseSync } = require('oxc-parser')

interface Location {
  line: number;
  column: number;
}

interface Tag {
  loc: {
    start: Location,
    end: Location
  },
  name: string;
}

class FooDocumentSymbolProvider {
  provideDocumentSymbols(document: any, token: any) {
    let symbols: any[] = [];
    const text = document.getText();
    const tags = getJSXTags(text)
    tags.forEach(tag => {
      const loc = tag.loc
      if (loc) {
        const start = new vscode.Position(loc.start.line - 1, loc.start.column);
        const end = new vscode.Position(
          loc.end.line - 1,
          loc.end.column
        );
        const range = new vscode.Range(start, end);

        const nameEnd = new vscode.Position(loc.start.line - 1, loc.start.column + tag.name.length);
        const selectionRange = new vscode.Range(start, nameEnd);

        symbols.push(
          new vscode.DocumentSymbol(
            tag.name,
            "html tag",
            vscode.SymbolKind.Field,
            range,
            selectionRange
          )
        );
      }
    })

    return symbols;
  }
}

export function activate(context: vscode.ExtensionContext) {

  vscode.languages.registerDocumentSymbolProvider(
    [{ language: 'javascript' }, { language: 'typescript'}, { language: 'typescriptreact'}],
    new FooDocumentSymbolProvider()
  )
}

function getJSXTags(code: string): Tag[] {
  const ast = parseSync('inline.jsx', code, {
    sourceType: "module",
    lang: 'tsx'
  }); 
  function getLoc(index) {
    const lines = code.slice(0, index).split(/\r?\n/);
    const line = lines.length;
    const column = lines[lines.length - 1].length;
    return { line, column };
  }

  let tags: Tag[]= []
  function walk(node) {
    if (!node || typeof node !== "object") return;

    // 检查是否为 JSXOpeningElement
    if (node.type === "JSXOpeningElement") {
      const nameNode = node.name;
      let tagName;
      if (nameNode.type === "JSXIdentifier") tagName = nameNode.name;
      else if (nameNode.type === "JSXMemberExpression")
        tagName = `${nameNode.object.name}.${nameNode.property.name}`;
      else tagName = "<unknown>";
      const { start, end } = node;
      const locStart = getLoc(start);
      const locEnd = getLoc(end);
      tags.push({
        name: tagName,
        loc: {
          start: locStart,
          end: locEnd
        },
      })
    }

    for (const key in node) {
      const val = node[key];
      if (Array.isArray(val)) val.forEach((v) => walk(v));
      else walk(val);
    }
  }
  walk(ast)
  return tags
}


export function deactivate() {}
