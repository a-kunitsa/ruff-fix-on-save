"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONFIG = void 0;
/**
 * Configuration for Ruff Fix on Save.
 *
 * Keep project-specific configuration here instead of
 * hard-coding values throughout extension.ts.
 */
exports.CONFIG = {
    /**
     * Name of the Ruff project configuration file.
     *
     * Ruff itself supports pyproject.toml, ruff.toml
     * and .ruff.toml. We currently use pyproject.toml
     * because our custom fix-on-save section lives there.
     */
    pyprojectFileName: "pyproject.toml",
    /**
     * TOML section containing our extension configuration.
     *
     * Example:
     *
     * [tool.ruff_fix_on_save]
     * fixable = [
     *     "F401",
     *     "I001",
     *     "C408",
     * ]
     */
    tomlSection: "tool.ruff_fix_on_save",
    /**
     * Name of the array containing rules that should be
     * automatically fixed before saving.
     */
    rulesKey: "fixable",
    /**
     * File extensions handled by this extension.
     *
     * These are normal text-based Python files that can be
     * passed to Ruff through stdin.
     *
     * .py   - regular Python source files
     * .pyi  - Python stub files
     * .pyw  - Python files for Windows
     *
     * Jupyter notebooks (.ipynb) are intentionally not listed
     * here yet. They require separate Notebook API handling.
     */
    supportedExtensions: [
        ".py",
        ".pyi",
        ".pyw",
    ],
};
