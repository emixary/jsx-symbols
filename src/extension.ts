import * as vscode from 'vscode';
const parser = require("@babel/parser");
const traverse = require("@babel/traverse").default;

class FooDocumentSymbolProvider {
  provideDocumentSymbols(document: any, token: any) {
    let symbols: any[] = [];
    const text = document.getText();
    const tags = getJSXTags(text)
    tags.forEach(tag => {
      const loc = tag.position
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

function getJSXTags(code: string) {
  const ast = parser.parse(code, {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
  });

  const tags: any[] = [];

  traverse(ast, {
    JSXOpeningElement(path) {
      console.log('path: ', path);
      const nameNode = path.node.name;
      const position = path.node.loc?.start
      console.log(position.line -1, position.column)

      let tagName;
      if (nameNode.type === "JSXIdentifier") {
        tagName = nameNode.name;
      } else if (nameNode.type === "JSXMemberExpression") {
        let obj = nameNode.object.name;
        let prop = nameNode.property.name;
        tagName = `${obj}.${prop}`;
      }
      tags.push({ name: tagName, position: path.node.loc })
    },
  });

  return tags;
}


export function deactivate() {}
