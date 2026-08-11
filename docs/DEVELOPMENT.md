# Ruff Fix on Save

VS Code extension that automatically applies selected [Ruff](https://docs.astral.sh/ruff/) fixes before manually saving supported files.

The extension is intentionally simple: Ruff remains responsible for fixing the code, while the extension controls **which Ruff rules are applied automatically on save**.

## Features

* Automatically runs selected Ruff fixes before a manual save.
* Does **not** run on VS Code Auto Save.
* Supports manual execution through the Command Palette.
* Reads the list of rules from `pyproject.toml`.
* Uses a real TOML parser.
* Does not modify files directly on disk.
* Applies Ruff changes through the VS Code editor API.
* Keeps other Ruff rules available for manual fixing.
* Supports Python source and stub files.

## Supported files

Currently supported:

* `.py` — Python source files
* `.pyi` — Python stub files
* `.pyw` — Python files

Jupyter notebooks (`.ipynb`) are not currently supported by the extension. Ruff supports notebooks, but VS Code notebooks require separate integration with the Notebook API.

The list of supported extensions is configured in `src/config.ts`:

```typescript
supportedExtensions: [
    ".py",
    ".pyi",
    ".pyw",
],
```

This makes it possible to add another supported file type without changing the main extension logic.

## How it works

When a supported file is saved manually:

```text
Cmd+S
   ↓
VS Code onWillSaveTextDocument
   ↓
Ruff Fix on Save
   ↓
Read rules from pyproject.toml
   ↓
Run Ruff with --fix
   ↓
Apply changes to the VS Code document
   ↓
VS Code saves the document
```

The extension only handles manual saves.

VS Code Auto Save is intentionally ignored:

```text
File change
   ↓
Auto Save
   ↓
Ruff Fix on Save
   ↓
Skipped
```

This prevents the extension from unexpectedly modifying code while the user is simply editing a file.

## Configuration

The extension looks for `pyproject.toml` starting from the directory containing the current file.

It checks the current directory and then walks up through parent directories until it finds `pyproject.toml`.

Example:

```text
/project/src/corp_bot/file.py
/project/src/corp_bot/pyproject.toml
```

The configuration section is:

```toml
[tool.ruff_fix_on_save]

fixable = [
    "F401",  # unused import
    "I001",  # import sorting
    "C408",  # unnecessary dict() call
    "F541",  # f-string without placeholders
]
```

Only rules listed in `fixable` are automatically passed to Ruff with `--select`.

For example:

```text
ruff check --fix --select F401,I001,C408,F541
```

Other Ruff rules are **not disabled**.

They remain available for normal/manual Ruff checks and fixes.

### Why use a separate section?

Ruff does not know about `tool.ruff_fix_on_save`.

This section belongs to the VS Code extension and is deliberately separate from Ruff's own configuration:

```toml
[tool.ruff]

...

[tool.ruff_fix_on_save]

fixable = [
    "F401",
    "I001",
    "C408",
]
```

This prevents Ruff from reporting the extension's configuration as an unknown Ruff option.

The section name and key are configured in `src/config.ts`:

```typescript
tomlSection: "tool.ruff_fix_on_save",
rulesKey: "fixable",
```

## Manual execution

The same Ruff fixes can be executed manually.

Open the Command Palette:

```text
Cmd+Shift+P
```

Then select:

```text
Ruff Fix on Save: Execute
```

The command operates on the currently active supported file.

Manual execution uses exactly the same configuration and Ruff logic as automatic fixing on save.

## Ruff execution

The extension does not ask Ruff to modify the file directly.

Instead, it sends the current in-memory document to Ruff through `stdin`:

```text
VS Code document
      ↓
document.getText()
      ↓
Ruff stdin
      ↓
Ruff stdout
      ↓
VS Code TextEdit
      ↓
Updated document
```

Ruff is invoked approximately as:

```bash
ruff check \
    --fix \
    --select F401,I001,C408,F541 \
    --stdin-filename /path/to/file.py \
    -
```

The final `-` tells Ruff to read the source code from standard input.

`--stdin-filename` tells Ruff which file is being processed, so Ruff can determine the appropriate file type and configuration.

This approach is important during `onWillSaveTextDocument`, because the document can contain changes that have not yet been written to disk.

## Output

The extension provides an Output channel:

```text
Ruff Fix on Save
```

The output is intentionally concise.

Example:

```text
Ruff Fix on Save activated
Save: bitrix_sender.py
Rules: F401, I001, C408, F541
Ruff: document changed
```

If no changes are required:

```text
Save: bitrix_sender.py
Rules: F401, I001, C408, F541
Ruff: no changes
```

The actual source code returned by Ruff is never written to the Output channel.

## Requirements

* VS Code 1.90 or newer
* Ruff installed and available to VS Code
* Node.js / npm for development

Check that Ruff is available:

```bash
ruff --version
```

If Ruff works in your terminal but not from the extension, make sure VS Code has access to the same executable through its environment.

## Project structure

```text
ruff-fix-on-save/
├── src/
│   ├── config.ts
│   └── extension.ts
├── images/
│   └── icon.png
├── out/
├── README.md
├── LICENSE
├── CHANGELOG.md
├── package.json
├── package-lock.json
└── tsconfig.json
```

## Development

Install dependencies:

```bash
npm install
```

Compile the extension:

```bash
npm run compile
```

Package the extension:

```bash
npm run package
```

This creates a `.vsix` package.

The package can be installed in VS Code using:

```text
Extensions: Install from VSIX...
```

## Debugging

Open the project in VS Code:

```bash
code ~/Projects/ruff-fix-on-save
```

Then press:

```text
F5
```

VS Code will open a new Extension Development Host window with the extension loaded.

Changes to the TypeScript source require recompilation:

```bash
npm run compile
```

## Publishing

The extension can be published to the Visual Studio Marketplace using `vsce`.

Authenticate with the Marketplace publisher:

```bash
npx @vscode/vsce login <publisher-id>
```

Then publish:

```bash
npx @vscode/vsce publish
```

Before publishing, make sure the `publisher`, `repository`, `icon`, `README.md`, and `LICENSE` fields are correctly configured in `package.json`.

## License

MIT

## Author

Alexey Kunitsa
