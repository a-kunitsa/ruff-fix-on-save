# Ruff Fix on Save

VS Code extension that automatically applies selected [Ruff](https://docs.astral.sh/ruff/) fixes before saving Python files.

## How it works

The extension reads a list of Ruff rules from `pyproject.toml` and applies only those rules automatically when a Python file is saved.

Example:

```toml
[tool.ruff_fix_on_save]

fixable = [
    "F401",  # unused import
    "I001",  # import sorting
    "C408",  # unnecessary dict() call
    "F541",  # f-string without placeholders
]
```

The section name and configuration keys are configurable in the extension source.

## Important

The extension does not change the file directly on disk while saving.

Instead, it passes the current document contents to Ruff through `stdin`, receives the fixed source code, and applies the changes through the VS Code editor API.

This avoids conflicts between Ruff and VS Code's save operation.

## Automatic fixes

When a Python file is saved:

```text
Cmd+S
   ↓
Ruff Fix on Save
   ↓
Ruff applies selected fixes
   ↓
VS Code saves the resulting document
```

Only rules listed in `fixable` are automatically applied.

Other Ruff rules remain available for manual fixing through the normal Ruff tooling.

## Manual execution

The same fixes can be executed manually from the Command Palette:

```text
Cmd+Shift+P
→ Ruff Fix on Save: Execute
```

The command operates on the currently active Python document.

## Requirements

* VS Code 1.90 or newer
* Python
* Ruff available as a command:

```bash
ruff --version
```

Ruff must be available in the environment used by VS Code.

## Configuration

The extension looks for `pyproject.toml` starting from the directory containing the current Python file and searches parent directories until it finds the file.

The configured TOML section contains the rules that should be automatically fixed.

## Development

Install dependencies:

```bash
npm install
```

Compile:

```bash
npm run compile
```

Package the extension:

```bash
npm run package
```

This creates a `.vsix` package that can be installed in VS Code using:

```text
Extensions: Install from VSIX...
```

## Author

Alexey Kunitsa

## License

MIT
