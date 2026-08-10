"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
var vscode = require("vscode");
var fs = require("fs/promises");
var path = require("path");
var child_process_1 = require("child_process");
var toml = require("toml");
var config_1 = require("./config");
var output = vscode.window.createOutputChannel("Ruff Fix on Save");
function activate(context) {
    output.appendLine("=== Ruff Fix on Save activated ===");
    // Test command
    var testCommand = vscode.commands.registerCommand("ruffFixOnSave.test", function () {
        output.show();
        output.appendLine("=== TEST COMMAND WORKS ===");
        vscode.window.showInformationMessage("Ruff Fix on Save is active");
    });
    context.subscriptions.push(testCommand);
    // Fix on save
    var saveHandler = vscode.workspace.onWillSaveTextDocument(function (event) {
        output.appendLine("onWillSaveTextDocument: ".concat(event.document.uri.fsPath));
        if (event.document.languageId !== "python") {
            output.appendLine("Skip: language is \"".concat(event.document.languageId, "\""));
            return;
        }
        event.waitUntil(fixWithRuff(event.document));
    });
    context.subscriptions.push(saveHandler);
    context.subscriptions.push(output);
}
function fixWithRuff(document) {
    return __awaiter(this, void 0, void 0, function () {
        var pyprojectPath, rules;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    output.appendLine("Processing: ".concat(document.uri.fsPath));
                    return [4 /*yield*/, findPyproject(path.dirname(document.uri.fsPath))];
                case 1:
                    pyprojectPath = _a.sent();
                    if (!pyprojectPath) {
                        output.appendLine("No pyproject.toml found");
                        return [2 /*return*/];
                    }
                    output.appendLine("pyproject.toml: ".concat(pyprojectPath));
                    return [4 /*yield*/, readFixOnSaveRules(pyprojectPath)];
                case 2:
                    rules = _a.sent();
                    output.appendLine("Rules: ".concat(JSON.stringify(rules)));
                    if (rules.length === 0) {
                        output.appendLine("No fix-on-save rules configured");
                        return [2 /*return*/];
                    }
                    return [4 /*yield*/, runRuff(document.uri.fsPath, rules, path.dirname(pyprojectPath))];
                case 3:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    });
}
function findPyproject(startDirectory) {
    return __awaiter(this, void 0, void 0, function () {
        var directory, candidate, _a, parent_1;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    directory = startDirectory;
                    output.appendLine("Searching pyproject.toml from: ".concat(directory));
                    _b.label = 1;
                case 1:
                    if (!true) return [3 /*break*/, 6];
                    candidate = path.join(directory, config_1.CONFIG.pyprojectFileName);
                    output.appendLine("Checking: ".concat(candidate));
                    _b.label = 2;
                case 2:
                    _b.trys.push([2, 4, , 5]);
                    return [4 /*yield*/, fs.access(candidate)];
                case 3:
                    _b.sent();
                    output.appendLine("Found: ".concat(candidate));
                    return [2 /*return*/, candidate];
                case 4:
                    _a = _b.sent();
                    return [3 /*break*/, 5];
                case 5:
                    parent_1 = path.dirname(directory);
                    if (parent_1 === directory) {
                        return [2 /*return*/, undefined];
                    }
                    directory = parent_1;
                    return [3 /*break*/, 1];
                case 6: return [2 /*return*/];
            }
        });
    });
}
function readFixOnSaveRules(pyprojectPath) {
    return __awaiter(this, void 0, void 0, function () {
        var content, parsed, section, value, rules;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    output.appendLine("Reading TOML: ".concat(pyprojectPath));
                    return [4 /*yield*/, fs.readFile(pyprojectPath, "utf8")];
                case 1:
                    content = _a.sent();
                    try {
                        parsed = toml.parse(content);
                        output.appendLine("TOML parsed successfully");
                    }
                    catch (error) {
                        output.appendLine("TOML parse error: ".concat(String(error)));
                        vscode.window.showErrorMessage("Cannot parse ".concat(pyprojectPath, ": ").concat(String(error)));
                        return [2 /*return*/, []];
                    }
                    output.appendLine("Looking for TOML section: ".concat(config_1.CONFIG.tomlSection));
                    section = getTomlSection(parsed, config_1.CONFIG.tomlSection);
                    if (!section) {
                        output.appendLine("Section not found: ".concat(config_1.CONFIG.tomlSection));
                        return [2 /*return*/, []];
                    }
                    output.appendLine("Section found: ".concat(JSON.stringify(section)));
                    value = section[config_1.CONFIG.rulesKey];
                    output.appendLine("Rules value: ".concat(JSON.stringify(value)));
                    if (!Array.isArray(value)) {
                        output.appendLine("\"".concat(config_1.CONFIG.rulesKey, "\" is not an array"));
                        return [2 /*return*/, []];
                    }
                    rules = value.filter(function (rule) {
                        return typeof rule === "string" &&
                            rule.trim().length > 0;
                    });
                    output.appendLine("Parsed rules: ".concat(JSON.stringify(rules)));
                    return [2 /*return*/, rules];
            }
        });
    });
}
function getTomlSection(document, sectionPath) {
    var parts = sectionPath.split(".");
    var current = document;
    for (var _i = 0, parts_1 = parts; _i < parts_1.length; _i++) {
        var part = parts_1[_i];
        if (typeof current !== "object" ||
            current === null ||
            Array.isArray(current) ||
            !(part in current)) {
            return undefined;
        }
        current = current[part];
    }
    if (typeof current !== "object" ||
        current === null ||
        Array.isArray(current)) {
        return undefined;
    }
    return current;
}
function runRuff(filePath, rules, cwd) {
    return new Promise(function (resolve, reject) {
        var args = [
            "check",
            filePath,
            "--fix",
            "--select",
            rules.join(",")
        ];
        output.appendLine("Working directory: ".concat(cwd));
        output.appendLine("Command: ruff ".concat(args.join(" ")));
        (0, child_process_1.execFile)("ruff", args, { cwd: cwd }, function (error, stdout, stderr) {
            output.appendLine("Ruff stdout: ".concat(stdout || "<empty>"));
            output.appendLine("Ruff stderr: ".concat(stderr || "<empty>"));
            if (error) {
                output.appendLine("Ruff exit code: ".concat(error.code));
            }
            else {
                output.appendLine("Ruff finished successfully");
            }
            // Exit code 1 means Ruff found
            // violations. This is not a
            // process failure for us.
            if (error &&
                error.code !== 1) {
                vscode.window.showErrorMessage("Ruff failed: ".concat(stderr ||
                    error.message));
                reject(error);
                return;
            }
            resolve();
        });
    });
}
function deactivate() {
    output.appendLine("=== Ruff Fix on Save deactivated ===");
}
