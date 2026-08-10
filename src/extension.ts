import * as vscode from "vscode";
import * as fs from "fs/promises";
import * as path from "path";
import { spawn } from "child_process";
import * as toml from "toml";

import { CONFIG } from "./config";

/**
 * Output channel for short diagnostic messages.
 *
 * We intentionally don't print Ruff stdout here because
 * stdout contains the resulting source code.
 */
const output = vscode.window.createOutputChannel(
    "Ruff Fix on Save"
);

interface TomlDocument {
    [key: string]: unknown;
}

/**
 * Extension entry point.
 *
 * The extension is activated by VS Code according to
 * activationEvents in package.json.
 */
export function activate(
    context: vscode.ExtensionContext
) {
    output.appendLine(
        "Ruff Fix on Save activated"
    );

    /**
     * Manual command:
     *
     * Cmd+Shift+P
     * → Ruff Fix on Save: Execute
     *
     * The command uses exactly the same Ruff logic
     * as automatic fixing on save.
     */
    const executeCommand =
        vscode.commands.registerCommand(
            "ruffFixOnSave.execute",
            async () => {
                const editor =
                    vscode.window.activeTextEditor;

                if (!editor) {
                    vscode.window.showInformationMessage(
                        "No active editor."
                    );

                    return;
                }

                /**
                 * Check the actual file extension rather than
                 * relying on VS Code's languageId.
                 *
                 * This allows the supported file types to be
                 * controlled from config.ts.
                 */
                if (
                    !isSupportedDocument(
                        editor.document
                    )
                ) {
                    vscode.window.showInformationMessage(
                        "The active document is not supported by Ruff Fix on Save."
                    );

                    return;
                }

                const edits = await fixWithRuff(
                    editor.document
                );

                if (edits.length === 0) {
                    return;
                }

                /**
                 * Apply Ruff's result through the VS Code API.
                 *
                 * Ruff does not modify the file on disk directly.
                 */
                const workspaceEdit =
                    new vscode.WorkspaceEdit();

                for (const edit of edits) {
                    workspaceEdit.replace(
                        editor.document.uri,
                        edit.range,
                        edit.newText
                    );
                }

                await vscode.workspace.applyEdit(
                    workspaceEdit
                );
            }
        );

    context.subscriptions.push(
        executeCommand
    );

    /**
     * Run Ruff before a manual save.
     *
     * onWillSaveTextDocument is also triggered by Auto Save,
     * therefore we explicitly ignore non-manual saves.
     */
    const saveHandler =
        vscode.workspace.onWillSaveTextDocument(
            (event) => {
                if (
                    !isSupportedDocument(
                        event.document
                    )
                ) {
                    return;
                }

                /**
                 * Ignore Auto Save.
                 *
                 * Ruff should only modify the document when
                 * the user explicitly saves it.
                 */
                if (
                    event.reason !==
                    vscode.TextDocumentSaveReason.Manual
                ) {
                    output.appendLine(
                        `Skip auto save: ${path.basename(
                            event.document.uri.fsPath
                        )}`
                    );

                    return;
                }

                /**
                 * Tell VS Code to wait for Ruff's edits
                 * before completing the save operation.
                 */
                event.waitUntil(
                    fixWithRuff(
                        event.document
                    )
                );
            }
        );

    context.subscriptions.push(
        saveHandler
    );

    // Dispose the Output channel when the extension is unloaded.
    context.subscriptions.push(
        output
    );
}

/**
 * Check whether the document is supported by the extension.
 *
 * We deliberately use the file extension instead of
 * document.languageId. This keeps the list of supported
 * file types in one place: config.ts.
 */
function isSupportedDocument(
    document: vscode.TextDocument
): boolean {
    const extension =
        path.extname(
            document.uri.fsPath
        ).toLowerCase();

    return (
        CONFIG.supportedExtensions
            .includes(
                extension as
                    typeof CONFIG.supportedExtensions[number]
            )
    );
}

/**
 * Run Ruff for the specified document.
 *
 * Ruff receives the current in-memory document contents
 * through stdin.
 *
 * This is important because onWillSaveTextDocument runs
 * before the document has necessarily been written to disk.
 */
async function fixWithRuff(
    document: vscode.TextDocument
): Promise<vscode.TextEdit[]> {
    const fileName = path.basename(
        document.uri.fsPath
    );

    output.appendLine(
        `Save: ${fileName}`
    );

    /**
     * Find the project's pyproject.toml.
     */
    const pyprojectPath =
        await findPyproject(
            path.dirname(
                document.uri.fsPath
            )
        );

    if (!pyprojectPath) {
        output.appendLine(
            "Ruff: pyproject.toml not found"
        );

        return [];
    }

    /**
     * Read the list of rules configured for automatic fixing.
     */
    const rules =
        await readFixOnSaveRules(
            pyprojectPath
        );

    if (rules.length === 0) {
        output.appendLine(
            "Ruff: no fix-on-save rules"
        );

        return [];
    }

    output.appendLine(
        `Rules: ${rules.join(", ")}`
    );

    /**
     * Keep the current in-memory document contents.
     */
    const originalText =
        document.getText();

    let fixedText: string | undefined;

    try {
        /**
         * Run Ruff using stdin.
         *
         * Ruff returns the resulting source code through stdout.
         */
        fixedText = await runRuff(
            document.uri.fsPath,
            originalText,
            rules,
            path.dirname(
                pyprojectPath
            )
        );
    } catch {
        return [];
    }

    /**
     * Ruff did not change the document.
     */
    if (
        fixedText === undefined ||
        fixedText === originalText
    ) {
        output.appendLine(
            "Ruff: no changes"
        );

        return [];
    }

    output.appendLine(
        "Ruff: document changed"
    );

    /**
     * Replace the entire document with Ruff's result.
     *
     * Using one TextEdit keeps the implementation simple
     * and lets VS Code handle the actual document update.
     */
    const fullRange =
        new vscode.Range(
            document.positionAt(0),
            document.positionAt(
                originalText.length
            )
        );

    return [
        vscode.TextEdit.replace(
            fullRange,
            fixedText
        )
    ];
}

/**
 * Find pyproject.toml by walking up the directory tree.
 *
 * Example:
 *
 * /project/src/package/file.py
 *                       ↓
 * /project/src/package/pyproject.toml
 * /project/src/pyproject.toml
 * /project/pyproject.toml  ← found
 */
async function findPyproject(
    startDirectory: string
): Promise<string | undefined> {
    let directory = startDirectory;

    while (true) {
        const candidate =
            path.join(
                directory,
                CONFIG.pyprojectFileName
            );

        try {
            await fs.access(
                candidate
            );

            return candidate;
        } catch {
            // Continue searching in the parent directory.
        }

        const parent =
            path.dirname(directory);

        /**
         * We reached the filesystem root.
         */
        if (parent === directory) {
            return undefined;
        }

        directory = parent;
    }
}

/**
 * Read the fix-on-save rules from pyproject.toml.
 *
 * The TOML section and key are configured in config.ts.
 */
async function readFixOnSaveRules(
    pyprojectPath: string
): Promise<string[]> {
    const content =
        await fs.readFile(
            pyprojectPath,
            "utf8"
        );

    let parsed: TomlDocument;

    try {
        /**
         * Use a real TOML parser instead of manually
         * parsing the configuration file.
         */
        parsed =
            toml.parse(
                content
            ) as TomlDocument;
    } catch (error) {
        const message =
            String(error);

        output.appendLine(
            "TOML: parse error"
        );

        vscode.window.showErrorMessage(
            `Cannot parse ${pyprojectPath}: ${message}`
        );

        return [];
    }

    /**
     * Resolve the configured TOML section.
     *
     * Example:
     *
     * tool.ruff_fix_on_save
     *
     * becomes:
     *
     * parsed.tool.ruff_fix_on_save
     */
    const section =
        getTomlSection(
            parsed,
            CONFIG.tomlSection
        );

    if (!section) {
        output.appendLine(
            `TOML: section "${CONFIG.tomlSection}" not found`
        );

        return [];
    }

    /**
     * Read the configured rules array.
     */
    const value =
        section[
            CONFIG.rulesKey
        ];

    if (!Array.isArray(value)) {
        output.appendLine(
            `TOML: "${CONFIG.rulesKey}" is not an array`
        );

        return [];
    }

    /**
     * Keep only non-empty strings.
     */
    return value.filter(
        (
            rule
        ): rule is string =>
            typeof rule === "string" &&
            rule.trim().length > 0
    );
}

/**
 * Resolve a nested TOML section by a dot-separated path.
 *
 * Example:
 *
 * "tool.ruff_fix_on_save"
 *
 * becomes:
 *
 * document["tool"]["ruff_fix_on_save"]
 */
function getTomlSection(
    document: TomlDocument,
    sectionPath: string
): TomlDocument | undefined {
    const parts =
        sectionPath.split(".");

    let current: unknown =
        document;

    for (const part of parts) {
        if (
            typeof current !==
                "object" ||
            current === null ||
            Array.isArray(current) ||
            !(part in current)
        ) {
            return undefined;
        }

        current =
            (
                current as TomlDocument
            )[part];
    }

    if (
        typeof current !==
            "object" ||
        current === null ||
        Array.isArray(current)
    ) {
        return undefined;
    }

    return current as TomlDocument;
}

/**
 * Run Ruff using the current document contents.
 *
 * Command:
 *
 * ruff check
 *   --fix
 *   --select RULE1,RULE2,...
 *   --stdin-filename /path/to/file.py
 *   -
 *
 * The final "-" tells Ruff to read the source from stdin.
 *
 * --stdin-filename tells Ruff what kind of file it is
 * processing and allows it to apply the appropriate
 * configuration.
 */
function runRuff(
    filePath: string,
    input: string,
    rules: string[],
    cwd: string
): Promise<string> {
    return new Promise(
        (resolve, reject) => {
            const args = [
                "check",
                "--fix",
                "--select",
                rules.join(","),
                "--stdin-filename",
                filePath,
                "-"
            ];

            const process =
                spawn(
                    "ruff",
                    args,
                    {
                        cwd,
                        stdio: [
                            "pipe",
                            "pipe",
                            "pipe"
                        ]
                    }
                );

            let stdout = "";
            let stderr = "";

            /**
             * stdout contains the resulting source code.
             *
             * Do not write it to the Output channel.
             */
            process.stdout.on(
                "data",
                (data: Buffer) => {
                    stdout +=
                        data.toString();
                }
            );

            /**
             * stderr contains Ruff diagnostics.
             *
             * We only display it when Ruff itself fails.
             */
            process.stderr.on(
                "data",
                (data: Buffer) => {
                    stderr +=
                        data.toString();
                }
            );

            /**
             * Ruff executable could not be started.
             *
             * Usually this means Ruff isn't available
             * in the PATH visible to VS Code.
             */
            process.on(
                "error",
                (error) => {
                    output.appendLine(
                        "Ruff: failed to start"
                    );

                    output.appendLine(
                        `Error: ${error.message}`
                    );

                    vscode.window.showErrorMessage(
                        `Failed to start Ruff: ${error.message}`
                    );

                    reject(error);
                }
            );

            process.on(
                "close",
                (code) => {
                    /**
                     * Ruff exit codes:
                     *
                     * 0 = no violations / all fixed
                     * 1 = violations remain
                     * 2 = actual error
                     *
                     * Both 0 and 1 are valid results for us.
                     */
                    if (
                        code !== 0 &&
                        code !== 1
                    ) {
                        const errorMessage =
                            stderr.trim() ||
                            `exit code ${code}`;

                        output.appendLine(
                            `Ruff: failed (exit code ${code})`
                        );

                        output.appendLine(
                            `Error: ${errorMessage}`
                        );

                        vscode.window.showErrorMessage(
                            `Ruff failed: ${errorMessage}`
                        );

                        reject(
                            new Error(
                                errorMessage
                            )
                        );

                        return;
                    }

                    /**
                     * stdout is the fixed source code.
                     *
                     * It is returned to fixWithRuff(), where it
                     * is converted into a VS Code TextEdit.
                     */
                    resolve(
                        stdout
                    );
                }
            );

            // Send the current in-memory document to Ruff.
            process.stdin.write(
                input
            );

            process.stdin.end();
        }
    );
}

/**
 * Called by VS Code when the extension is unloaded.
 */
export function deactivate() {
    output.appendLine(
        "Ruff Fix on Save deactivated"
    );
}
