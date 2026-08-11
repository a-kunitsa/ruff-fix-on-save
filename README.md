# Ruff Fix on Save

Automatically apply selected Ruff fixes when manually saving Python files in Visual Studio Code.

This extension allows you to choose which Ruff rules should be fixed automatically on save, while keeping all other Ruff fixes available through normal Ruff commands and Quick Fix actions. Ruff itself supports safe and unsafe fixes; this extension only runs the rules you explicitly list in the configuration.

## Features

* Automaticalle apply selected Ruff fixes on file save.
* Configure rules in `pyproject.toml`.
* Manual command: **Ruff Fix on Save: Execute**.
* Automaticalle executes on manual file save (Cmd + S).
* Supports:
  * `.py`
  * `.pyi`
  * `.pyw`

## Requirements

You need Ruff installed and available in your terminal:
```bash
ruff --version
```
Ruff documentation:

[Ruff Documentation](https://docs.astral.sh/ruff/?utm_source=chatgpt.com)

## Configuration

Add the following section to your `pyproject.toml`:
```toml
[tool.ruff_fix_on_save]

fixable = [
    "F401",            # unused import 
    "F541",            # f-string without any placeholders
    "F841",            # variable is assigned to but never used
]
```
Only rules listed in `fixable` are automatically applied during save.

### Unsafe fixes

Ruff distinguishes between **safe** and **unsafe** fixes.

If a rule is not included in Ruff's safe fixes, adding it to `fixable` alone is not enough. Ruff will detect the issue, but will not apply the fix automatically.

In this case, add the rule to Ruff's `extend-safe-fixes` configuration:
```toml
[tool.ruff.lint]

extend-safe-fixes = [
    "SIM401",
]
```
This tells Ruff that `SIM401` should be treated as a safe fix and allows Ruff Fix on Save to apply it automatically.

**Important:** only add a rule to `extend-safe-fixes` if you understand the behavior change that the fix may introduce. Ruff marks some fixes as unsafe because they can potentially change program behavior.

The complete list of Ruff rules and their fix safety can be found in the [Ruff documentation](https://docs.astral.sh/ruff/rules/).

Example:
```text
Cmd+S
    ↓
Ruff Fix on Save
    ↓
ruff check --fix --select F401,I001,C408,F541
```
The extension searches for `pyproject.toml` starting from the current file's directory and moving upward through parent directories until it finds a matching configuration file. Ruff supports configuration through `pyproject.toml`, `ruff.toml`, and `.ruff.toml`; this extension uses `pyproject.toml` for its own settings.

## Manual execution

Open the Command Palette:
```text
F1
```
Run:
```text
Ruff Fix on Save: Execute
```
This command uses the same configuration as automatic fixing on save.

## Example

Before save:
```python
data = dict(name="Alex")
```
After save:
```python
data = {"name": "Alex"}
```

## Notes

* The extension only runs on manual save.
* VS Code Auto Save is ignored.
* Ruff remains fully available for manual fixes and Quick Fix actions.
* This extension does not replace the official Ruff extension; it complements it. The official Ruff extension provides diagnostics, formatting, Quick Fixes, and notebook support.

## Source Code

GitHub:

[ruff-fix-on-save repository](https://github.com/a-kunitsa/ruff-fix-on-save?utm_source=chatgpt.com)

Issues and suggestions:

[GitHub Issues](https://github.com/a-kunitsa/ruff-fix-on-save/issues?utm_source=chatgpt.com)

## Author

Alexey Kunitsa

## License

MIT