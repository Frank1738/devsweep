import { createRequire } from "node:module";
import { createHash, randomUUID } from "node:crypto";
import { appendFile, mkdir, open, readFile, readdir, realpath, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { EventEmitter } from "node:events";
import childProcess from "node:child_process";
import fs, { readFileSync } from "node:fs";
import process$1 from "node:process";
import { stripVTControlCharacters } from "node:util";
// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod, mod.exports), cb = null), mod.exports);
var __exportAll = (all, no_symbols) => {
	let target = {};
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return target;
};
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
		key = keys[i];
		if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
			get: ((k) => from[k]).bind(null, key),
			enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
		});
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
var __require = /* #__PURE__ */ (() => createRequire(import.meta.url))();
// node_modules/commander/lib/error.js
/**
* CommanderError class
*/
var CommanderError = class extends Error {
	/**
	* Constructs the CommanderError class
	* @param {number} exitCode suggested exit code which could be used with process.exit
	* @param {string} code an id string representing the error
	* @param {string} message human-readable description of the error
	*/
	constructor(exitCode, code, message) {
		super(message);
		Error.captureStackTrace(this, this.constructor);
		this.name = this.constructor.name;
		this.code = code;
		this.exitCode = exitCode;
		this.nestedError = void 0;
	}
};
/**
* InvalidArgumentError class
*/
var InvalidArgumentError = class extends CommanderError {
	/**
	* Constructs the InvalidArgumentError class
	* @param {string} [message] explanation of why argument is invalid
	*/
	constructor(message) {
		super(1, "commander.invalidArgument", message);
		Error.captureStackTrace(this, this.constructor);
		this.name = this.constructor.name;
	}
};
// node_modules/commander/lib/argument.js
var Argument = class {
	/**
	* Initialize a new command argument with the given name and description.
	* The default is that the argument is required, and you can explicitly
	* indicate this with <> around the name. Put [] around the name for an optional argument.
	*
	* @param {string} name
	* @param {string} [description]
	*/
	constructor(name, description) {
		this.description = description || "";
		this.variadic = false;
		this.parseArg = void 0;
		this.defaultValue = void 0;
		this.defaultValueDescription = void 0;
		this.argChoices = void 0;
		switch (name[0]) {
			case "<":
				this.required = true;
				this._name = name.slice(1, -1);
				break;
			case "[":
				this.required = false;
				this._name = name.slice(1, -1);
				break;
			default:
				this.required = true;
				this._name = name;
		}
		if (this._name.endsWith("...")) {
			this.variadic = true;
			this._name = this._name.slice(0, -3);
		}
	}
	/**
	* Return argument name.
	*
	* @return {string}
	*/
	name() {
		return this._name;
	}
	/**
	* @package
	*/
	_collectValue(value, previous) {
		if (previous === this.defaultValue || !Array.isArray(previous)) return [value];
		previous.push(value);
		return previous;
	}
	/**
	* Set the default value, and optionally supply the description to be displayed in the help.
	*
	* @param {*} value
	* @param {string} [description]
	* @return {Argument}
	*/
	default(value, description) {
		this.defaultValue = value;
		this.defaultValueDescription = description;
		return this;
	}
	/**
	* Set the custom handler for processing CLI command arguments into argument values.
	*
	* @param {Function} [fn]
	* @return {Argument}
	*/
	argParser(fn) {
		this.parseArg = fn;
		return this;
	}
	/**
	* Only allow argument value to be one of choices.
	*
	* @param {string[]} values
	* @return {Argument}
	*/
	choices(values) {
		this.argChoices = values.slice();
		this.parseArg = (arg, previous) => {
			if (!this.argChoices.includes(arg)) throw new InvalidArgumentError(`Allowed choices are ${this.argChoices.join(", ")}.`);
			if (this.variadic) return this._collectValue(arg, previous);
			return arg;
		};
		return this;
	}
	/**
	* Make argument required.
	*
	* @returns {Argument}
	*/
	argRequired() {
		this.required = true;
		return this;
	}
	/**
	* Make argument optional.
	*
	* @returns {Argument}
	*/
	argOptional() {
		this.required = false;
		return this;
	}
};
/**
* Takes an argument and returns its human readable equivalent for help usage.
*
* @param {Argument} arg
* @return {string}
* @private
*/
function humanReadableArgName(arg) {
	const nameOutput = arg.name() + (arg.variadic === true ? "..." : "");
	return arg.required ? "<" + nameOutput + ">" : "[" + nameOutput + "]";
}
// node_modules/commander/lib/help.js
/**
* TypeScript import types for JSDoc, used by Visual Studio Code IntelliSense and `npm run typescript-checkJS`
* https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html#import-types
* @typedef { import("./argument.js").Argument } Argument
* @typedef { import("./command.js").Command } Command
* @typedef { import("./option.js").Option } Option
*/
var Help = class {
	constructor() {
		this.helpWidth = void 0;
		this.minWidthToWrap = 40;
		this.sortSubcommands = false;
		this.sortOptions = false;
		this.showGlobalOptions = false;
	}
	/**
	* prepareContext is called by Commander after applying overrides from `Command.configureHelp()`
	* and just before calling `formatHelp()`.
	*
	* Commander just uses the helpWidth and the rest is provided for optional use by more complex subclasses.
	*
	* @param {{ error?: boolean, helpWidth?: number, outputHasColors?: boolean }} contextOptions
	*/
	prepareContext(contextOptions) {
		this.helpWidth = this.helpWidth ?? contextOptions.helpWidth ?? 80;
	}
	/**
	* Get an array of the visible subcommands. Includes a placeholder for the implicit help command, if there is one.
	*
	* @param {Command} cmd
	* @returns {Command[]}
	*/
	visibleCommands(cmd) {
		const visibleCommands = cmd.commands.filter((cmd) => !cmd._hidden);
		const helpCommand = cmd._getHelpCommand();
		if (helpCommand && !helpCommand._hidden) visibleCommands.push(helpCommand);
		if (this.sortSubcommands) visibleCommands.sort((a, b) => {
			return a.name().localeCompare(b.name());
		});
		return visibleCommands;
	}
	/**
	* Compare options for sort.
	*
	* @param {Option} a
	* @param {Option} b
	* @returns {number}
	*/
	compareOptions(a, b) {
		const getSortKey = (option) => {
			return option.short ? option.short.replace(/^-/, "") : option.long.replace(/^--/, "");
		};
		return getSortKey(a).localeCompare(getSortKey(b));
	}
	/**
	* Get an array of the visible options. Includes a placeholder for the implicit help option, if there is one.
	*
	* @param {Command} cmd
	* @returns {Option[]}
	*/
	visibleOptions(cmd) {
		const visibleOptions = cmd.options.filter((option) => !option.hidden);
		const helpOption = cmd._getHelpOption();
		if (helpOption && !helpOption.hidden) {
			const removeShort = helpOption.short && cmd._findOption(helpOption.short);
			const removeLong = helpOption.long && cmd._findOption(helpOption.long);
			if (!removeShort && !removeLong) visibleOptions.push(helpOption);
			else if (helpOption.long && !removeLong) visibleOptions.push(cmd.createOption(helpOption.long, helpOption.description));
			else if (helpOption.short && !removeShort) visibleOptions.push(cmd.createOption(helpOption.short, helpOption.description));
		}
		if (this.sortOptions) visibleOptions.sort(this.compareOptions);
		return visibleOptions;
	}
	/**
	* Get an array of the visible global options. (Not including help.)
	*
	* @param {Command} cmd
	* @returns {Option[]}
	*/
	visibleGlobalOptions(cmd) {
		if (!this.showGlobalOptions) return [];
		const globalOptions = [];
		for (let ancestorCmd = cmd.parent; ancestorCmd; ancestorCmd = ancestorCmd.parent) {
			const visibleOptions = ancestorCmd.options.filter((option) => !option.hidden);
			globalOptions.push(...visibleOptions);
		}
		if (this.sortOptions) globalOptions.sort(this.compareOptions);
		return globalOptions;
	}
	/**
	* Get an array of the arguments if any have a description.
	*
	* @param {Command} cmd
	* @returns {Argument[]}
	*/
	visibleArguments(cmd) {
		if (cmd._argsDescription) cmd.registeredArguments.forEach((argument) => {
			argument.description = argument.description || cmd._argsDescription[argument.name()] || "";
		});
		if (cmd.registeredArguments.find((argument) => argument.description)) return cmd.registeredArguments;
		return [];
	}
	/**
	* Get the command term to show in the list of subcommands.
	*
	* @param {Command} cmd
	* @returns {string}
	*/
	subcommandTerm(cmd) {
		const args = cmd.registeredArguments.map((arg) => humanReadableArgName(arg)).join(" ");
		return cmd._name + (cmd._aliases[0] ? "|" + cmd._aliases[0] : "") + (cmd.options.length ? " [options]" : "") + (args ? " " + args : "");
	}
	/**
	* Get the option term to show in the list of options.
	*
	* @param {Option} option
	* @returns {string}
	*/
	optionTerm(option) {
		return option.flags;
	}
	/**
	* Get the argument term to show in the list of arguments.
	*
	* @param {Argument} argument
	* @returns {string}
	*/
	argumentTerm(argument) {
		return argument.name();
	}
	/**
	* Get the longest command term length.
	*
	* @param {Command} cmd
	* @param {Help} helper
	* @returns {number}
	*/
	longestSubcommandTermLength(cmd, helper) {
		return helper.visibleCommands(cmd).reduce((max, command) => {
			return Math.max(max, this.displayWidth(helper.styleSubcommandTerm(helper.subcommandTerm(command))));
		}, 0);
	}
	/**
	* Get the longest option term length.
	*
	* @param {Command} cmd
	* @param {Help} helper
	* @returns {number}
	*/
	longestOptionTermLength(cmd, helper) {
		return helper.visibleOptions(cmd).reduce((max, option) => {
			return Math.max(max, this.displayWidth(helper.styleOptionTerm(helper.optionTerm(option))));
		}, 0);
	}
	/**
	* Get the longest global option term length.
	*
	* @param {Command} cmd
	* @param {Help} helper
	* @returns {number}
	*/
	longestGlobalOptionTermLength(cmd, helper) {
		return helper.visibleGlobalOptions(cmd).reduce((max, option) => {
			return Math.max(max, this.displayWidth(helper.styleOptionTerm(helper.optionTerm(option))));
		}, 0);
	}
	/**
	* Get the longest argument term length.
	*
	* @param {Command} cmd
	* @param {Help} helper
	* @returns {number}
	*/
	longestArgumentTermLength(cmd, helper) {
		return helper.visibleArguments(cmd).reduce((max, argument) => {
			return Math.max(max, this.displayWidth(helper.styleArgumentTerm(helper.argumentTerm(argument))));
		}, 0);
	}
	/**
	* Get the command usage to be displayed at the top of the built-in help.
	*
	* @param {Command} cmd
	* @returns {string}
	*/
	commandUsage(cmd) {
		let cmdName = cmd._name;
		if (cmd._aliases[0]) cmdName = cmdName + "|" + cmd._aliases[0];
		let ancestorCmdNames = "";
		for (let ancestorCmd = cmd.parent; ancestorCmd; ancestorCmd = ancestorCmd.parent) ancestorCmdNames = ancestorCmd.name() + " " + ancestorCmdNames;
		return ancestorCmdNames + cmdName + " " + cmd.usage();
	}
	/**
	* Get the description for the command.
	*
	* @param {Command} cmd
	* @returns {string}
	*/
	commandDescription(cmd) {
		return cmd.description();
	}
	/**
	* Get the subcommand summary to show in the list of subcommands.
	* (Fallback to description for backwards compatibility.)
	*
	* @param {Command} cmd
	* @returns {string}
	*/
	subcommandDescription(cmd) {
		return cmd.summary() || cmd.description();
	}
	/**
	* Get the option description to show in the list of options.
	*
	* @param {Option} option
	* @return {string}
	*/
	optionDescription(option) {
		const extraInfo = [];
		if (option.argChoices) extraInfo.push(`choices: ${option.argChoices.map((choice) => JSON.stringify(choice)).join(", ")}`);
		if (option.defaultValue !== void 0) {
			if (option.required || option.optional || option.isBoolean() && typeof option.defaultValue === "boolean") extraInfo.push(`default: ${option.defaultValueDescription || JSON.stringify(option.defaultValue)}`);
		}
		if (option.presetArg !== void 0 && option.optional) extraInfo.push(`preset: ${JSON.stringify(option.presetArg)}`);
		if (option.envVar !== void 0) extraInfo.push(`env: ${option.envVar}`);
		if (extraInfo.length > 0) {
			const extraDescription = `(${extraInfo.join(", ")})`;
			if (option.description) return `${option.description} ${extraDescription}`;
			return extraDescription;
		}
		return option.description;
	}
	/**
	* Get the argument description to show in the list of arguments.
	*
	* @param {Argument} argument
	* @return {string}
	*/
	argumentDescription(argument) {
		const extraInfo = [];
		if (argument.argChoices) extraInfo.push(`choices: ${argument.argChoices.map((choice) => JSON.stringify(choice)).join(", ")}`);
		if (argument.defaultValue !== void 0) extraInfo.push(`default: ${argument.defaultValueDescription || JSON.stringify(argument.defaultValue)}`);
		if (extraInfo.length > 0) {
			const extraDescription = `(${extraInfo.join(", ")})`;
			if (argument.description) return `${argument.description} ${extraDescription}`;
			return extraDescription;
		}
		return argument.description;
	}
	/**
	* Format a list of items, given a heading and an array of formatted items.
	*
	* @param {string} heading
	* @param {string[]} items
	* @param {Help} helper
	* @returns string[]
	*/
	formatItemList(heading, items, helper) {
		if (items.length === 0) return [];
		return [
			helper.styleTitle(heading),
			...items,
			""
		];
	}
	/**
	* Group items by their help group heading.
	*
	* @param {Command[] | Option[]} unsortedItems
	* @param {Command[] | Option[]} visibleItems
	* @param {Function} getGroup
	* @returns {Map<string, Command[] | Option[]>}
	*/
	groupItems(unsortedItems, visibleItems, getGroup) {
		const result = /* @__PURE__ */ new Map();
		unsortedItems.forEach((item) => {
			const group = getGroup(item);
			if (!result.has(group)) result.set(group, []);
		});
		visibleItems.forEach((item) => {
			const group = getGroup(item);
			if (!result.has(group)) result.set(group, []);
			result.get(group).push(item);
		});
		return result;
	}
	/**
	* Generate the built-in help text.
	*
	* @param {Command} cmd
	* @param {Help} helper
	* @returns {string}
	*/
	formatHelp(cmd, helper) {
		const termWidth = helper.padWidth(cmd, helper);
		const helpWidth = helper.helpWidth ?? 80;
		function callFormatItem(term, description) {
			return helper.formatItem(term, termWidth, description, helper);
		}
		let output = [`${helper.styleTitle("Usage:")} ${helper.styleUsage(helper.commandUsage(cmd))}`, ""];
		const commandDescription = helper.commandDescription(cmd);
		if (commandDescription.length > 0) output = output.concat([helper.boxWrap(helper.styleCommandDescription(commandDescription), helpWidth), ""]);
		const argumentList = helper.visibleArguments(cmd).map((argument) => {
			return callFormatItem(helper.styleArgumentTerm(helper.argumentTerm(argument)), helper.styleArgumentDescription(helper.argumentDescription(argument)));
		});
		output = output.concat(this.formatItemList("Arguments:", argumentList, helper));
		this.groupItems(cmd.options, helper.visibleOptions(cmd), (option) => option.helpGroupHeading ?? "Options:").forEach((options, group) => {
			const optionList = options.map((option) => {
				return callFormatItem(helper.styleOptionTerm(helper.optionTerm(option)), helper.styleOptionDescription(helper.optionDescription(option)));
			});
			output = output.concat(this.formatItemList(group, optionList, helper));
		});
		if (helper.showGlobalOptions) {
			const globalOptionList = helper.visibleGlobalOptions(cmd).map((option) => {
				return callFormatItem(helper.styleOptionTerm(helper.optionTerm(option)), helper.styleOptionDescription(helper.optionDescription(option)));
			});
			output = output.concat(this.formatItemList("Global Options:", globalOptionList, helper));
		}
		this.groupItems(cmd.commands, helper.visibleCommands(cmd), (sub) => sub.helpGroup() || "Commands:").forEach((commands, group) => {
			const commandList = commands.map((sub) => {
				return callFormatItem(helper.styleSubcommandTerm(helper.subcommandTerm(sub)), helper.styleSubcommandDescription(helper.subcommandDescription(sub)));
			});
			output = output.concat(this.formatItemList(group, commandList, helper));
		});
		return output.join("\n");
	}
	/**
	* Return display width of string, ignoring ANSI escape sequences. Used in padding and wrapping calculations.
	*
	* @param {string} str
	* @returns {number}
	*/
	displayWidth(str) {
		return stripVTControlCharacters(str).length;
	}
	/**
	* Style the title for displaying in the help. Called with 'Usage:', 'Options:', etc.
	*
	* @param {string} str
	* @returns {string}
	*/
	styleTitle(str) {
		return str;
	}
	styleUsage(str) {
		return str.split(" ").map((word) => {
			if (word === "[options]") return this.styleOptionText(word);
			if (word === "[command]") return this.styleSubcommandText(word);
			if (word[0] === "[" || word[0] === "<") return this.styleArgumentText(word);
			return this.styleCommandText(word);
		}).join(" ");
	}
	styleCommandDescription(str) {
		return this.styleDescriptionText(str);
	}
	styleOptionDescription(str) {
		return this.styleDescriptionText(str);
	}
	styleSubcommandDescription(str) {
		return this.styleDescriptionText(str);
	}
	styleArgumentDescription(str) {
		return this.styleDescriptionText(str);
	}
	styleDescriptionText(str) {
		return str;
	}
	styleOptionTerm(str) {
		return this.styleOptionText(str);
	}
	styleSubcommandTerm(str) {
		return str.split(" ").map((word) => {
			if (word === "[options]") return this.styleOptionText(word);
			if (word[0] === "[" || word[0] === "<") return this.styleArgumentText(word);
			return this.styleSubcommandText(word);
		}).join(" ");
	}
	styleArgumentTerm(str) {
		return this.styleArgumentText(str);
	}
	styleOptionText(str) {
		return str;
	}
	styleArgumentText(str) {
		return str;
	}
	styleSubcommandText(str) {
		return str;
	}
	styleCommandText(str) {
		return str;
	}
	/**
	* Calculate the pad width from the maximum term length.
	*
	* @param {Command} cmd
	* @param {Help} helper
	* @returns {number}
	*/
	padWidth(cmd, helper) {
		return Math.max(helper.longestOptionTermLength(cmd, helper), helper.longestGlobalOptionTermLength(cmd, helper), helper.longestSubcommandTermLength(cmd, helper), helper.longestArgumentTermLength(cmd, helper));
	}
	/**
	* Detect manually wrapped and indented strings by checking for line break followed by whitespace.
	*
	* @param {string} str
	* @returns {boolean}
	*/
	preformatted(str) {
		return /\n[^\S\r\n]/.test(str);
	}
	/**
	* Format the "item", which consists of a term and description. Pad the term and wrap the description, indenting the following lines.
	*
	* So "TTT", 5, "DDD DDDD DD DDD" might be formatted for this.helpWidth=17 like so:
	*   TTT  DDD DDDD
	*        DD DDD
	*
	* @param {string} term
	* @param {number} termWidth
	* @param {string} description
	* @param {Help} helper
	* @returns {string}
	*/
	formatItem(term, termWidth, description, helper) {
		const itemIndent = 2;
		const itemIndentStr = " ".repeat(itemIndent);
		if (!description) return itemIndentStr + term;
		const paddedTerm = term.padEnd(termWidth + term.length - helper.displayWidth(term));
		const spacerWidth = 2;
		const remainingWidth = (this.helpWidth ?? 80) - termWidth - spacerWidth - itemIndent;
		let formattedDescription;
		if (remainingWidth < this.minWidthToWrap || helper.preformatted(description)) formattedDescription = description;
		else formattedDescription = helper.boxWrap(description, remainingWidth).replace(/\n/g, "\n" + " ".repeat(termWidth + spacerWidth));
		return itemIndentStr + paddedTerm + " ".repeat(spacerWidth) + formattedDescription.replace(/\n/g, `\n${itemIndentStr}`);
	}
	/**
	* Wrap a string at whitespace, preserving existing line breaks.
	* Wrapping is skipped if the width is less than `minWidthToWrap`.
	*
	* @param {string} str
	* @param {number} width
	* @returns {string}
	*/
	boxWrap(str, width) {
		if (width < this.minWidthToWrap) return str;
		const rawLines = str.split(/\r\n|\n/);
		const chunkPattern = /[\s]*[^\s]+/g;
		const wrappedLines = [];
		rawLines.forEach((line) => {
			const chunks = line.match(chunkPattern);
			if (chunks === null) {
				wrappedLines.push("");
				return;
			}
			let sumChunks = [chunks.shift()];
			let sumWidth = this.displayWidth(sumChunks[0]);
			chunks.forEach((chunk) => {
				const visibleWidth = this.displayWidth(chunk);
				if (sumWidth + visibleWidth <= width) {
					sumChunks.push(chunk);
					sumWidth += visibleWidth;
					return;
				}
				wrappedLines.push(sumChunks.join(""));
				const nextChunk = chunk.trimStart();
				sumChunks = [nextChunk];
				sumWidth = this.displayWidth(nextChunk);
			});
			wrappedLines.push(sumChunks.join(""));
		});
		return wrappedLines.join("\n");
	}
};
// node_modules/commander/lib/option.js
var Option = class {
	/**
	* Initialize a new `Option` with the given `flags` and `description`.
	*
	* @param {string} flags
	* @param {string} [description]
	*/
	constructor(flags, description) {
		this.flags = flags;
		this.description = description || "";
		this.required = flags.includes("<");
		this.optional = flags.includes("[");
		this.variadic = /\w\.\.\.[>\]]$/.test(flags);
		this.mandatory = false;
		const optionFlags = splitOptionFlags(flags);
		this.short = optionFlags.shortFlag;
		this.long = optionFlags.longFlag;
		this.negate = false;
		if (this.long) this.negate = this.long.startsWith("--no-");
		this.defaultValue = void 0;
		this.defaultValueDescription = void 0;
		this.presetArg = void 0;
		this.envVar = void 0;
		this.parseArg = void 0;
		this.hidden = false;
		this.argChoices = void 0;
		this.conflictsWith = [];
		this.implied = void 0;
		this.helpGroupHeading = void 0;
	}
	/**
	* Set the default value, and optionally supply the description to be displayed in the help.
	*
	* @param {*} value
	* @param {string} [description]
	* @return {Option}
	*/
	default(value, description) {
		this.defaultValue = value;
		this.defaultValueDescription = description;
		return this;
	}
	/**
	* Preset to use when option used without option-argument, especially optional but also boolean and negated.
	* The custom processing (parseArg) is called.
	*
	* @example
	* new Option('--color').default('GREYSCALE').preset('RGB');
	* new Option('--donate [amount]').preset('20').argParser(parseFloat);
	*
	* @param {*} arg
	* @return {Option}
	*/
	preset(arg) {
		this.presetArg = arg;
		return this;
	}
	/**
	* Add option name(s) that conflict with this option.
	* An error will be displayed if conflicting options are found during parsing.
	*
	* @example
	* new Option('--rgb').conflicts('cmyk');
	* new Option('--js').conflicts(['ts', 'jsx']);
	*
	* @param {(string | string[])} names
	* @return {Option}
	*/
	conflicts(names) {
		this.conflictsWith = this.conflictsWith.concat(names);
		return this;
	}
	/**
	* Specify implied option values for when this option is set and the implied options are not.
	*
	* The custom processing (parseArg) is not called on the implied values.
	*
	* @example
	* program
	*   .addOption(new Option('--log', 'write logging information to file'))
	*   .addOption(new Option('--trace', 'log extra details').implies({ log: 'trace.txt' }));
	*
	* @param {object} impliedOptionValues
	* @return {Option}
	*/
	implies(impliedOptionValues) {
		let newImplied = impliedOptionValues;
		if (typeof impliedOptionValues === "string") newImplied = { [impliedOptionValues]: true };
		this.implied = Object.assign(this.implied || {}, newImplied);
		return this;
	}
	/**
	* Set environment variable to check for option value.
	*
	* An environment variable is only used if when processed the current option value is
	* undefined, or the source of the current value is 'default' or 'config' or 'env'.
	*
	* @param {string} name
	* @return {Option}
	*/
	env(name) {
		this.envVar = name;
		return this;
	}
	/**
	* Set the custom handler for processing CLI option arguments into option values.
	*
	* @param {Function} [fn]
	* @return {Option}
	*/
	argParser(fn) {
		this.parseArg = fn;
		return this;
	}
	/**
	* Whether the option is mandatory and must have a value after parsing.
	*
	* @param {boolean} [mandatory=true]
	* @return {Option}
	*/
	makeOptionMandatory(mandatory = true) {
		this.mandatory = !!mandatory;
		return this;
	}
	/**
	* Hide option in help.
	*
	* @param {boolean} [hide=true]
	* @return {Option}
	*/
	hideHelp(hide = true) {
		this.hidden = !!hide;
		return this;
	}
	/**
	* @package
	*/
	_collectValue(value, previous) {
		if (previous === this.defaultValue || !Array.isArray(previous)) return [value];
		previous.push(value);
		return previous;
	}
	/**
	* Only allow option value to be one of choices.
	*
	* @param {string[]} values
	* @return {Option}
	*/
	choices(values) {
		this.argChoices = values.slice();
		this.parseArg = (arg, previous) => {
			if (!this.argChoices.includes(arg)) throw new InvalidArgumentError(`Allowed choices are ${this.argChoices.join(", ")}.`);
			if (this.variadic) return this._collectValue(arg, previous);
			return arg;
		};
		return this;
	}
	/**
	* Return option name.
	*
	* @return {string}
	*/
	name() {
		if (this.long) return this.long.replace(/^--/, "");
		return this.short.replace(/^-/, "");
	}
	/**
	* Return option name, in a camelcase format that can be used
	* as an object attribute key.
	*
	* @return {string}
	*/
	attributeName() {
		if (this.negate) return camelcase(this.name().replace(/^no-/, ""));
		return camelcase(this.name());
	}
	/**
	* Set the help group heading.
	*
	* @param {string} heading
	* @return {Option}
	*/
	helpGroup(heading) {
		this.helpGroupHeading = heading;
		return this;
	}
	/**
	* Check if `arg` matches the short or long flag.
	*
	* @param {string} arg
	* @return {boolean}
	* @package
	*/
	is(arg) {
		return this.short === arg || this.long === arg;
	}
	/**
	* Return whether a boolean option.
	*
	* Options are one of boolean, negated, required argument, or optional argument.
	*
	* @return {boolean}
	* @package
	*/
	isBoolean() {
		return !this.required && !this.optional && !this.negate;
	}
};
/**
* This class is to make it easier to work with dual options, without changing the existing
* implementation. We support separate dual options for separate positive and negative options,
* like `--build` and `--no-build`, which share a single option value. This works nicely for some
* use cases, but is tricky for others where we want separate behaviours despite
* the single shared option value.
*/
var DualOptions = class {
	/**
	* @param {Option[]} options
	*/
	constructor(options) {
		this.positiveOptions = /* @__PURE__ */ new Map();
		this.negativeOptions = /* @__PURE__ */ new Map();
		this.dualOptions = /* @__PURE__ */ new Set();
		options.forEach((option) => {
			if (option.negate) this.negativeOptions.set(option.attributeName(), option);
			else this.positiveOptions.set(option.attributeName(), option);
		});
		this.negativeOptions.forEach((value, key) => {
			if (this.positiveOptions.has(key)) this.dualOptions.add(key);
		});
	}
	/**
	* Did the value come from the option, and not from possible matching dual option?
	*
	* @param {*} value
	* @param {Option} option
	* @returns {boolean}
	*/
	valueFromOption(value, option) {
		const optionKey = option.attributeName();
		if (!this.dualOptions.has(optionKey)) return true;
		const preset = this.negativeOptions.get(optionKey).presetArg;
		const negativeValue = preset !== void 0 ? preset : false;
		return option.negate === (negativeValue === value);
	}
};
/**
* Convert string from kebab-case to camelCase.
*
* @param {string} str
* @return {string}
* @private
*/
function camelcase(str) {
	return str.split("-").reduce((str, word) => {
		return str + word[0].toUpperCase() + word.slice(1);
	});
}
/**
* Split the short and long flag out of something like '-m,--mixed <value>'
*
* @private
*/
function splitOptionFlags(flags) {
	let shortFlag;
	let longFlag;
	const shortFlagExp = /^-[^-]$/;
	const longFlagExp = /^--[^-]/;
	const flagParts = flags.split(/[ |,]+/).concat("guard");
	if (shortFlagExp.test(flagParts[0])) shortFlag = flagParts.shift();
	if (longFlagExp.test(flagParts[0])) longFlag = flagParts.shift();
	if (!shortFlag && shortFlagExp.test(flagParts[0])) shortFlag = flagParts.shift();
	if (!shortFlag && longFlagExp.test(flagParts[0])) {
		shortFlag = longFlag;
		longFlag = flagParts.shift();
	}
	if (flagParts[0].startsWith("-")) {
		const unsupportedFlag = flagParts[0];
		const baseError = `option creation failed due to '${unsupportedFlag}' in option flags '${flags}'`;
		if (/^-[^-][^-]/.test(unsupportedFlag)) throw new Error(`${baseError}
- a short flag is a single dash and a single character
  - either use a single dash and a single character (for a short flag)
  - or use a double dash for a long option (and can have two, like '--ws, --workspace')`);
		if (shortFlagExp.test(unsupportedFlag)) throw new Error(`${baseError}
- too many short flags`);
		if (longFlagExp.test(unsupportedFlag)) throw new Error(`${baseError}
- too many long flags`);
		throw new Error(`${baseError}
- unrecognised flag format`);
	}
	if (shortFlag === void 0 && longFlag === void 0) throw new Error(`option creation failed due to no flags found in '${flags}'.`);
	return {
		shortFlag,
		longFlag
	};
}
// node_modules/commander/lib/suggestSimilar.js
const maxDistance = 3;
function editDistance(a, b) {
	if (Math.abs(a.length - b.length) > maxDistance) return Math.max(a.length, b.length);
	const d = [];
	for (let i = 0; i <= a.length; i++) d[i] = [i];
	for (let j = 0; j <= b.length; j++) d[0][j] = j;
	for (let j = 1; j <= b.length; j++) for (let i = 1; i <= a.length; i++) {
		let cost;
		if (a[i - 1] === b[j - 1]) cost = 0;
		else cost = 1;
		d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
		if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
	}
	return d[a.length][b.length];
}
/**
* Find close matches, restricted to same number of edits.
*
* @param {string} word
* @param {string[]} candidates
* @returns {string}
*/
function suggestSimilar(word, candidates) {
	if (!candidates || candidates.length === 0) return "";
	candidates = Array.from(new Set(candidates));
	const searchingOptions = word.startsWith("--");
	if (searchingOptions) {
		word = word.slice(2);
		candidates = candidates.map((candidate) => candidate.slice(2));
	}
	let similar = [];
	let bestDistance = maxDistance;
	const minSimilarity = .4;
	candidates.forEach((candidate) => {
		if (candidate.length <= 1) return;
		const distance = editDistance(word, candidate);
		const length = Math.max(word.length, candidate.length);
		if ((length - distance) / length > minSimilarity) {
			if (distance < bestDistance) {
				bestDistance = distance;
				similar = [candidate];
			} else if (distance === bestDistance) similar.push(candidate);
		}
	});
	similar.sort((a, b) => a.localeCompare(b));
	if (searchingOptions) similar = similar.map((candidate) => `--${candidate}`);
	if (similar.length > 1) return `\n(Did you mean one of ${similar.join(", ")}?)`;
	if (similar.length === 1) return `\n(Did you mean ${similar[0]}?)`;
	return "";
}
// node_modules/commander/lib/command.js
var Command = class Command extends EventEmitter {
	/**
	* Initialize a new `Command`.
	*
	* @param {string} [name]
	*/
	constructor(name) {
		super();
		/** @type {Command[]} */
		this.commands = [];
		/** @type {Option[]} */
		this.options = [];
		this.parent = null;
		this._allowUnknownOption = false;
		this._allowExcessArguments = false;
		/** @type {Argument[]} */
		this.registeredArguments = [];
		this._args = this.registeredArguments;
		/** @type {string[]} */
		this.args = [];
		this.rawArgs = [];
		this.processedArgs = [];
		this._scriptPath = null;
		this._name = name || "";
		this._optionValues = {};
		this._optionValueSources = {};
		this._storeOptionsAsProperties = false;
		this._actionHandler = null;
		this._executableHandler = false;
		this._executableFile = null;
		this._executableDir = null;
		this._defaultCommandName = null;
		this._exitCallback = null;
		this._aliases = [];
		this._combineFlagAndOptionalValue = true;
		this._description = "";
		this._summary = "";
		this._argsDescription = void 0;
		this._enablePositionalOptions = false;
		this._passThroughOptions = false;
		this._lifeCycleHooks = {};
		/** @type {(boolean | string)} */
		this._showHelpAfterError = false;
		this._showSuggestionAfterError = true;
		this._savedState = null;
		this._outputConfiguration = {
			writeOut: (str) => process$1.stdout.write(str),
			writeErr: (str) => process$1.stderr.write(str),
			outputError: (str, write) => write(str),
			getOutHelpWidth: () => process$1.stdout.isTTY ? process$1.stdout.columns : void 0,
			getErrHelpWidth: () => process$1.stderr.isTTY ? process$1.stderr.columns : void 0,
			getOutHasColors: () => useColor() ?? (process$1.stdout.isTTY && process$1.stdout.hasColors?.()),
			getErrHasColors: () => useColor() ?? (process$1.stderr.isTTY && process$1.stderr.hasColors?.()),
			stripColor: (str) => stripVTControlCharacters(str)
		};
		this._hidden = false;
		/** @type {(Option | null | undefined)} */
		this._helpOption = void 0;
		this._addImplicitHelpCommand = void 0;
		/** @type {Command} */
		this._helpCommand = void 0;
		this._helpConfiguration = {};
		/** @type {string | undefined} */
		this._helpGroupHeading = void 0;
		/** @type {string | undefined} */
		this._defaultCommandGroup = void 0;
		/** @type {string | undefined} */
		this._defaultOptionGroup = void 0;
	}
	/**
	* Copy settings that are useful to have in common across root command and subcommands.
	*
	* (Used internally when adding a command using `.command()` so subcommands inherit parent settings.)
	*
	* @param {Command} sourceCommand
	* @return {Command} `this` command for chaining
	*/
	copyInheritedSettings(sourceCommand) {
		this._outputConfiguration = sourceCommand._outputConfiguration;
		this._helpOption = sourceCommand._helpOption;
		this._helpCommand = sourceCommand._helpCommand;
		this._helpConfiguration = sourceCommand._helpConfiguration;
		this._exitCallback = sourceCommand._exitCallback;
		this._storeOptionsAsProperties = sourceCommand._storeOptionsAsProperties;
		this._combineFlagAndOptionalValue = sourceCommand._combineFlagAndOptionalValue;
		this._allowExcessArguments = sourceCommand._allowExcessArguments;
		this._enablePositionalOptions = sourceCommand._enablePositionalOptions;
		this._showHelpAfterError = sourceCommand._showHelpAfterError;
		this._showSuggestionAfterError = sourceCommand._showSuggestionAfterError;
		return this;
	}
	/**
	* @returns {Command[]}
	* @private
	*/
	_getCommandAndAncestors() {
		const result = [];
		for (let command = this; command; command = command.parent) result.push(command);
		return result;
	}
	/**
	* Define a command.
	*
	* There are two styles of command: pay attention to where to put the description.
	*
	* @example
	* // Command implemented using action handler (description is supplied separately to `.command`)
	* program
	*   .command('clone <source> [destination]')
	*   .description('clone a repository into a newly created directory')
	*   .action((source, destination) => {
	*     console.log('clone command called');
	*   });
	*
	* // Command implemented using separate executable file (description is second parameter to `.command`)
	* program
	*   .command('start <service>', 'start named service')
	*   .command('stop [service]', 'stop named service, or all if no name supplied');
	*
	* @param {string} nameAndArgs - command name and arguments, args are `<required>` or `[optional]` and last may also be `variadic...`
	* @param {(object | string)} [actionOptsOrExecDesc] - configuration options (for action), or description (for executable)
	* @param {object} [execOpts] - configuration options (for executable)
	* @return {Command} returns new command for action handler, or `this` for executable command
	*/
	command(nameAndArgs, actionOptsOrExecDesc, execOpts) {
		let desc = actionOptsOrExecDesc;
		let opts = execOpts;
		if (typeof desc === "object" && desc !== null) {
			opts = desc;
			desc = null;
		}
		opts = opts || {};
		const [, name, args] = nameAndArgs.match(/([^ ]+) *(.*)/);
		const cmd = this.createCommand(name);
		if (desc) {
			cmd.description(desc);
			cmd._executableHandler = true;
		}
		if (opts.isDefault) this._defaultCommandName = cmd._name;
		cmd._hidden = !!(opts.noHelp || opts.hidden);
		cmd._executableFile = opts.executableFile || null;
		if (args) cmd.arguments(args);
		this._registerCommand(cmd);
		cmd.parent = this;
		cmd.copyInheritedSettings(this);
		if (desc) return this;
		return cmd;
	}
	/**
	* Factory routine to create a new unattached command.
	*
	* See .command() for creating an attached subcommand, which uses this routine to
	* create the command. You can override createCommand to customise subcommands.
	*
	* @param {string} [name]
	* @return {Command} new command
	*/
	createCommand(name) {
		return new Command(name);
	}
	/**
	* You can customise the help with a subclass of Help by overriding createHelp,
	* or by overriding Help properties using configureHelp().
	*
	* @return {Help}
	*/
	createHelp() {
		return Object.assign(new Help(), this.configureHelp());
	}
	/**
	* You can customise the help by overriding Help properties using configureHelp(),
	* or with a subclass of Help by overriding createHelp().
	*
	* @param {object} [configuration] - configuration options
	* @return {(Command | object)} `this` command for chaining, or stored configuration
	*/
	configureHelp(configuration) {
		if (configuration === void 0) return this._helpConfiguration;
		this._helpConfiguration = configuration;
		return this;
	}
	/**
	* The default output goes to stdout and stderr. You can customise this for special
	* applications. You can also customise the display of errors by overriding outputError.
	*
	* The configuration properties are all functions:
	*
	*     // change how output being written, defaults to stdout and stderr
	*     writeOut(str)
	*     writeErr(str)
	*     // change how output being written for errors, defaults to writeErr
	*     outputError(str, write) // used for displaying errors and not used for displaying help
	*     // specify width for wrapping help
	*     getOutHelpWidth()
	*     getErrHelpWidth()
	*     // color support, currently only used with Help
	*     getOutHasColors()
	*     getErrHasColors()
	*     stripColor() // used to remove ANSI escape codes if output does not have colors
	*
	* @param {object} [configuration] - configuration options
	* @return {(Command | object)} `this` command for chaining, or stored configuration
	*/
	configureOutput(configuration) {
		if (configuration === void 0) return this._outputConfiguration;
		this._outputConfiguration = {
			...this._outputConfiguration,
			...configuration
		};
		return this;
	}
	/**
	* Display the help or a custom message after an error occurs.
	*
	* @param {(boolean|string)} [displayHelp]
	* @return {Command} `this` command for chaining
	*/
	showHelpAfterError(displayHelp = true) {
		if (typeof displayHelp !== "string") displayHelp = !!displayHelp;
		this._showHelpAfterError = displayHelp;
		return this;
	}
	/**
	* Display suggestion of similar commands for unknown commands, or options for unknown options.
	*
	* @param {boolean} [displaySuggestion]
	* @return {Command} `this` command for chaining
	*/
	showSuggestionAfterError(displaySuggestion = true) {
		this._showSuggestionAfterError = !!displaySuggestion;
		return this;
	}
	/**
	* Add a prepared subcommand.
	*
	* See .command() for creating an attached subcommand which inherits settings from its parent.
	*
	* @param {Command} cmd - new subcommand
	* @param {object} [opts] - configuration options
	* @return {Command} `this` command for chaining
	*/
	addCommand(cmd, opts) {
		if (!cmd._name) throw new Error(`Command passed to .addCommand() must have a name
- specify the name in Command constructor or using .name()`);
		opts = opts || {};
		if (opts.isDefault) this._defaultCommandName = cmd._name;
		if (opts.noHelp || opts.hidden) cmd._hidden = true;
		this._registerCommand(cmd);
		cmd.parent = this;
		cmd._checkForBrokenPassThrough();
		return this;
	}
	/**
	* Factory routine to create a new unattached argument.
	*
	* See .argument() for creating an attached argument, which uses this routine to
	* create the argument. You can override createArgument to return a custom argument.
	*
	* @param {string} name
	* @param {string} [description]
	* @return {Argument} new argument
	*/
	createArgument(name, description) {
		return new Argument(name, description);
	}
	/**
	* Define argument syntax for command.
	*
	* The default is that the argument is required, and you can explicitly
	* indicate this with <> around the name. Put [] around the name for an optional argument.
	*
	* @example
	* program.argument('<input-file>');
	* program.argument('[output-file]');
	*
	* @param {string} name
	* @param {string} [description]
	* @param {(Function|*)} [parseArg] - custom argument processing function or default value
	* @param {*} [defaultValue]
	* @return {Command} `this` command for chaining
	*/
	argument(name, description, parseArg, defaultValue) {
		const argument = this.createArgument(name, description);
		if (typeof parseArg === "function") argument.default(defaultValue).argParser(parseArg);
		else argument.default(parseArg);
		this.addArgument(argument);
		return this;
	}
	/**
	* Define argument syntax for command, adding multiple at once (without descriptions).
	*
	* See also .argument().
	*
	* @example
	* program.arguments('<cmd> [env]');
	*
	* @param {string} names
	* @return {Command} `this` command for chaining
	*/
	arguments(names) {
		names.trim().split(/ +/).forEach((detail) => {
			this.argument(detail);
		});
		return this;
	}
	/**
	* Define argument syntax for command, adding a prepared argument.
	*
	* @param {Argument} argument
	* @return {Command} `this` command for chaining
	*/
	addArgument(argument) {
		const previousArgument = this.registeredArguments.slice(-1)[0];
		if (previousArgument?.variadic) throw new Error(`only the last argument can be variadic '${previousArgument.name()}'`);
		if (argument.required && argument.defaultValue !== void 0 && argument.parseArg === void 0) throw new Error(`a default value for a required argument is never used: '${argument.name()}'`);
		this.registeredArguments.push(argument);
		return this;
	}
	/**
	* Customise or override default help command. By default a help command is automatically added if your command has subcommands.
	*
	* @example
	*    program.helpCommand('help [cmd]');
	*    program.helpCommand('help [cmd]', 'show help');
	*    program.helpCommand(false); // suppress default help command
	*    program.helpCommand(true); // add help command even if no subcommands
	*
	* @param {string|boolean} enableOrNameAndArgs - enable with custom name and/or arguments, or boolean to override whether added
	* @param {string} [description] - custom description
	* @return {Command} `this` command for chaining
	*/
	helpCommand(enableOrNameAndArgs, description) {
		if (typeof enableOrNameAndArgs === "boolean") {
			this._addImplicitHelpCommand = enableOrNameAndArgs;
			if (enableOrNameAndArgs && this._defaultCommandGroup) this._initCommandGroup(this._getHelpCommand());
			return this;
		}
		const [, helpName, helpArgs] = (enableOrNameAndArgs ?? "help [command]").match(/([^ ]+) *(.*)/);
		const helpDescription = description ?? "display help for command";
		const helpCommand = this.createCommand(helpName);
		helpCommand.helpOption(false);
		if (helpArgs) helpCommand.arguments(helpArgs);
		if (helpDescription) helpCommand.description(helpDescription);
		this._addImplicitHelpCommand = true;
		this._helpCommand = helpCommand;
		if (enableOrNameAndArgs || description) this._initCommandGroup(helpCommand);
		return this;
	}
	/**
	* Add prepared custom help command.
	*
	* @param {(Command|string|boolean)} helpCommand - custom help command, or deprecated enableOrNameAndArgs as for `.helpCommand()`
	* @param {string} [deprecatedDescription] - deprecated custom description used with custom name only
	* @return {Command} `this` command for chaining
	*/
	addHelpCommand(helpCommand, deprecatedDescription) {
		if (typeof helpCommand !== "object") {
			this.helpCommand(helpCommand, deprecatedDescription);
			return this;
		}
		this._addImplicitHelpCommand = true;
		this._helpCommand = helpCommand;
		this._initCommandGroup(helpCommand);
		return this;
	}
	/**
	* Lazy create help command.
	*
	* @return {(Command|null)}
	* @package
	*/
	_getHelpCommand() {
		if (this._addImplicitHelpCommand ?? (this.commands.length && !this._actionHandler && !this._findCommand("help"))) {
			if (this._helpCommand === void 0) this.helpCommand(void 0, void 0);
			return this._helpCommand;
		}
		return null;
	}
	/**
	* Add hook for life cycle event.
	*
	* @param {string} event
	* @param {Function} listener
	* @return {Command} `this` command for chaining
	*/
	hook(event, listener) {
		const allowedValues = [
			"preSubcommand",
			"preAction",
			"postAction"
		];
		if (!allowedValues.includes(event)) throw new Error(`Unexpected value for event passed to hook : '${event}'.
Expecting one of '${allowedValues.join("', '")}'`);
		if (this._lifeCycleHooks[event]) this._lifeCycleHooks[event].push(listener);
		else this._lifeCycleHooks[event] = [listener];
		return this;
	}
	/**
	* Register callback to use as replacement for calling process.exit.
	*
	* @param {Function} [fn] optional callback which will be passed a CommanderError, defaults to throwing
	* @return {Command} `this` command for chaining
	*/
	exitOverride(fn) {
		if (fn) this._exitCallback = fn;
		else this._exitCallback = (err) => {
			if (err.code !== "commander.executeSubCommandAsync") throw err;
		};
		return this;
	}
	/**
	* Call process.exit, and _exitCallback if defined.
	*
	* @param {number} exitCode exit code for using with process.exit
	* @param {string} code an id string representing the error
	* @param {string} message human-readable description of the error
	* @return never
	* @private
	*/
	_exit(exitCode, code, message) {
		if (this._exitCallback) this._exitCallback(new CommanderError(exitCode, code, message));
		process$1.exit(exitCode);
	}
	/**
	* Register callback `fn` for the command.
	*
	* @example
	* program
	*   .command('serve')
	*   .description('start service')
	*   .action(function() {
	*      // do work here
	*   });
	*
	* @param {Function} fn
	* @return {Command} `this` command for chaining
	*/
	action(fn) {
		const listener = (args) => {
			const expectedArgsCount = this.registeredArguments.length;
			const actionArgs = args.slice(0, expectedArgsCount);
			if (this._storeOptionsAsProperties) actionArgs[expectedArgsCount] = this;
			else actionArgs[expectedArgsCount] = this.opts();
			actionArgs.push(this);
			return fn.apply(this, actionArgs);
		};
		this._actionHandler = listener;
		return this;
	}
	/**
	* Factory routine to create a new unattached option.
	*
	* See .option() for creating an attached option, which uses this routine to
	* create the option. You can override createOption to return a custom option.
	*
	* @param {string} flags
	* @param {string} [description]
	* @return {Option} new option
	*/
	createOption(flags, description) {
		return new Option(flags, description);
	}
	/**
	* Wrap parseArgs to catch 'commander.invalidArgument'.
	*
	* @param {(Option | Argument)} target
	* @param {string} value
	* @param {*} previous
	* @param {string} invalidArgumentMessage
	* @private
	*/
	_callParseArg(target, value, previous, invalidArgumentMessage) {
		try {
			return target.parseArg(value, previous);
		} catch (err) {
			if (err.code === "commander.invalidArgument") {
				const message = `${invalidArgumentMessage} ${err.message}`;
				this.error(message, {
					exitCode: err.exitCode,
					code: err.code
				});
			}
			throw err;
		}
	}
	/**
	* Check for option flag conflicts.
	* Register option if no conflicts found, or throw on conflict.
	*
	* @param {Option} option
	* @private
	*/
	_registerOption(option) {
		const matchingOption = option.short && this._findOption(option.short) || option.long && this._findOption(option.long);
		if (matchingOption) {
			const matchingFlag = option.long && this._findOption(option.long) ? option.long : option.short;
			throw new Error(`Cannot add option '${option.flags}'${this._name && ` to command '${this._name}'`} due to conflicting flag '${matchingFlag}'
-  already used by option '${matchingOption.flags}'`);
		}
		this._initOptionGroup(option);
		this.options.push(option);
	}
	/**
	* Check for command name and alias conflicts with existing commands.
	* Register command if no conflicts found, or throw on conflict.
	*
	* @param {Command} command
	* @private
	*/
	_registerCommand(command) {
		const knownBy = (cmd) => {
			return [cmd.name()].concat(cmd.aliases());
		};
		const alreadyUsed = knownBy(command).find((name) => this._findCommand(name));
		if (alreadyUsed) {
			const existingCmd = knownBy(this._findCommand(alreadyUsed)).join("|");
			const newCmd = knownBy(command).join("|");
			throw new Error(`cannot add command '${newCmd}' as already have command '${existingCmd}'`);
		}
		this._initCommandGroup(command);
		this.commands.push(command);
	}
	/**
	* Add an option.
	*
	* @param {Option} option
	* @return {Command} `this` command for chaining
	*/
	addOption(option) {
		this._registerOption(option);
		const oname = option.name();
		const name = option.attributeName();
		if (option.defaultValue !== void 0) this.setOptionValueWithSource(name, option.defaultValue, "default");
		const handleOptionValue = (val, invalidValueMessage, valueSource) => {
			if (val == null && option.presetArg !== void 0) val = option.presetArg;
			const oldValue = this.getOptionValue(name);
			if (val !== null && option.parseArg) val = this._callParseArg(option, val, oldValue, invalidValueMessage);
			else if (val !== null && option.variadic) val = option._collectValue(val, oldValue);
			if (val == null) {
				if (option.negate) val = false;
				else if (option.isBoolean() || option.optional) val = true;
				else val = "";
			}
			this.setOptionValueWithSource(name, val, valueSource);
		};
		this.on("option:" + oname, (val) => {
			const invalidValueMessage = `error: option '${option.flags}' argument '${val}' is invalid.`;
			handleOptionValue(val, invalidValueMessage, "cli");
		});
		if (option.envVar) this.on("optionEnv:" + oname, (val) => {
			const invalidValueMessage = `error: option '${option.flags}' value '${val}' from env '${option.envVar}' is invalid.`;
			handleOptionValue(val, invalidValueMessage, "env");
		});
		return this;
	}
	/**
	* Internal implementation shared by .option() and .requiredOption()
	*
	* @return {Command} `this` command for chaining
	* @private
	*/
	_optionEx(config, flags, description, fn, defaultValue) {
		if (typeof flags === "object" && flags instanceof Option) throw new Error("To add an Option object use addOption() instead of option() or requiredOption()");
		const option = this.createOption(flags, description);
		option.makeOptionMandatory(!!config.mandatory);
		if (typeof fn === "function") option.default(defaultValue).argParser(fn);
		else if (fn instanceof RegExp) {
			const regex = fn;
			fn = (val, def) => {
				const m = regex.exec(val);
				return m ? m[0] : def;
			};
			option.default(defaultValue).argParser(fn);
		} else option.default(fn);
		return this.addOption(option);
	}
	/**
	* Define option with `flags`, `description`, and optional argument parsing function or `defaultValue` or both.
	*
	* The `flags` string contains the short and/or long flags, separated by comma, a pipe or space. A required
	* option-argument is indicated by `<>` and an optional option-argument by `[]`.
	*
	* See the README for more details, and see also addOption() and requiredOption().
	*
	* @example
	* program
	*     .option('-p, --pepper', 'add pepper')
	*     .option('--pt, --pizza-type <TYPE>', 'type of pizza') // required option-argument
	*     .option('-c, --cheese [CHEESE]', 'add extra cheese', 'mozzarella') // optional option-argument with default
	*     .option('-t, --tip <VALUE>', 'add tip to purchase cost', parseFloat) // custom parse function
	*
	* @param {string} flags
	* @param {string} [description]
	* @param {(Function|*)} [parseArg] - custom option processing function or default value
	* @param {*} [defaultValue]
	* @return {Command} `this` command for chaining
	*/
	option(flags, description, parseArg, defaultValue) {
		return this._optionEx({}, flags, description, parseArg, defaultValue);
	}
	/**
	* Add a required option which must have a value after parsing. This usually means
	* the option must be specified on the command line. (Otherwise the same as .option().)
	*
	* The `flags` string contains the short and/or long flags, separated by comma, a pipe or space.
	*
	* @param {string} flags
	* @param {string} [description]
	* @param {(Function|*)} [parseArg] - custom option processing function or default value
	* @param {*} [defaultValue]
	* @return {Command} `this` command for chaining
	*/
	requiredOption(flags, description, parseArg, defaultValue) {
		return this._optionEx({ mandatory: true }, flags, description, parseArg, defaultValue);
	}
	/**
	* Alter parsing of short flags with optional values.
	*
	* @example
	* // for `.option('-f,--flag [value]'):
	* program.combineFlagAndOptionalValue(true);  // `-f80` is treated like `--flag=80`, this is the default behaviour
	* program.combineFlagAndOptionalValue(false) // `-fb` is treated like `-f -b`
	*
	* @param {boolean} [combine] - if `true` or omitted, an optional value can be specified directly after the flag.
	* @return {Command} `this` command for chaining
	*/
	combineFlagAndOptionalValue(combine = true) {
		this._combineFlagAndOptionalValue = !!combine;
		return this;
	}
	/**
	* Allow unknown options on the command line.
	*
	* @param {boolean} [allowUnknown] - if `true` or omitted, no error will be thrown for unknown options.
	* @return {Command} `this` command for chaining
	*/
	allowUnknownOption(allowUnknown = true) {
		this._allowUnknownOption = !!allowUnknown;
		return this;
	}
	/**
	* Allow excess command-arguments on the command line. Pass false to make excess arguments an error.
	*
	* @param {boolean} [allowExcess] - if `true` or omitted, no error will be thrown for excess arguments.
	* @return {Command} `this` command for chaining
	*/
	allowExcessArguments(allowExcess = true) {
		this._allowExcessArguments = !!allowExcess;
		return this;
	}
	/**
	* Enable positional options. Positional means global options are specified before subcommands which lets
	* subcommands reuse the same option names, and also enables subcommands to turn on passThroughOptions.
	* The default behaviour is non-positional and global options may appear anywhere on the command line.
	*
	* @param {boolean} [positional]
	* @return {Command} `this` command for chaining
	*/
	enablePositionalOptions(positional = true) {
		this._enablePositionalOptions = !!positional;
		return this;
	}
	/**
	* Pass through options that come after command-arguments rather than treat them as command-options,
	* so actual command-options come before command-arguments. Turning this on for a subcommand requires
	* positional options to have been enabled on the program (parent commands).
	* The default behaviour is non-positional and options may appear before or after command-arguments.
	*
	* @param {boolean} [passThrough] for unknown options.
	* @return {Command} `this` command for chaining
	*/
	passThroughOptions(passThrough = true) {
		this._passThroughOptions = !!passThrough;
		this._checkForBrokenPassThrough();
		return this;
	}
	/**
	* @private
	*/
	_checkForBrokenPassThrough() {
		if (this.parent && this._passThroughOptions && !this.parent._enablePositionalOptions) throw new Error(`passThroughOptions cannot be used for '${this._name}' without turning on enablePositionalOptions for parent command(s)`);
	}
	/**
	* Whether to store option values as properties on command object,
	* or store separately (specify false). In both cases the option values can be accessed using .opts().
	*
	* @param {boolean} [storeAsProperties=true]
	* @return {Command} `this` command for chaining
	*/
	storeOptionsAsProperties(storeAsProperties = true) {
		if (this.options.length) throw new Error("call .storeOptionsAsProperties() before adding options");
		if (Object.keys(this._optionValues).length) throw new Error("call .storeOptionsAsProperties() before setting option values");
		this._storeOptionsAsProperties = !!storeAsProperties;
		return this;
	}
	/**
	* Retrieve option value.
	*
	* @param {string} key
	* @return {object} value
	*/
	getOptionValue(key) {
		if (this._storeOptionsAsProperties) return this[key];
		return this._optionValues[key];
	}
	/**
	* Store option value.
	*
	* @param {string} key
	* @param {object} value
	* @return {Command} `this` command for chaining
	*/
	setOptionValue(key, value) {
		return this.setOptionValueWithSource(key, value, void 0);
	}
	/**
	* Store option value and where the value came from.
	*
	* @param {string} key
	* @param {object} value
	* @param {string} source - expected values are default/config/env/cli/implied
	* @return {Command} `this` command for chaining
	*/
	setOptionValueWithSource(key, value, source) {
		if (this._storeOptionsAsProperties) this[key] = value;
		else this._optionValues[key] = value;
		this._optionValueSources[key] = source;
		return this;
	}
	/**
	* Get source of option value.
	* Expected values are default | config | env | cli | implied
	*
	* @param {string} key
	* @return {string}
	*/
	getOptionValueSource(key) {
		return this._optionValueSources[key];
	}
	/**
	* Get source of option value. See also .optsWithGlobals().
	* Expected values are default | config | env | cli | implied
	*
	* @param {string} key
	* @return {string}
	*/
	getOptionValueSourceWithGlobals(key) {
		let source;
		this._getCommandAndAncestors().forEach((cmd) => {
			if (cmd.getOptionValueSource(key) !== void 0) source = cmd.getOptionValueSource(key);
		});
		return source;
	}
	/**
	* Get user arguments from implied or explicit arguments.
	* Side-effects: set _scriptPath if args included script. Used for default program name, and subcommand searches.
	*
	* @private
	*/
	_prepareUserArgs(argv, parseOptions) {
		if (argv !== void 0 && !Array.isArray(argv)) throw new Error("first parameter to parse must be array or undefined");
		parseOptions = parseOptions || {};
		if (argv === void 0 && parseOptions.from === void 0) {
			if (process$1.versions?.electron) parseOptions.from = "electron";
			const execArgv = process$1.execArgv ?? [];
			if (execArgv.includes("-e") || execArgv.includes("--eval") || execArgv.includes("-p") || execArgv.includes("--print")) parseOptions.from = "eval";
		}
		if (argv === void 0) argv = process$1.argv;
		this.rawArgs = argv.slice();
		let userArgs;
		switch (parseOptions.from) {
			case void 0:
			case "node":
				this._scriptPath = argv[1];
				userArgs = argv.slice(2);
				break;
			case "electron":
				if (process$1.defaultApp) {
					this._scriptPath = argv[1];
					userArgs = argv.slice(2);
				} else userArgs = argv.slice(1);
				break;
			case "user":
				userArgs = argv.slice(0);
				break;
			case "eval":
				userArgs = argv.slice(1);
				break;
			default: throw new Error(`unexpected parse option { from: '${parseOptions.from}' }`);
		}
		if (!this._name && this._scriptPath) this.nameFromFilename(this._scriptPath);
		this._name = this._name || "program";
		return userArgs;
	}
	/**
	* Parse `argv`, setting options and invoking commands when defined.
	*
	* Use parseAsync instead of parse if any of your action handlers are async.
	*
	* Call with no parameters to parse `process.argv`. Detects Electron and special node options like `node --eval`. Easy mode!
	*
	* Or call with an array of strings to parse, and optionally where the user arguments start by specifying where the arguments are `from`:
	* - `'node'`: default, `argv[0]` is the application and `argv[1]` is the script being run, with user arguments after that
	* - `'electron'`: `argv[0]` is the application and `argv[1]` varies depending on whether the electron application is packaged
	* - `'user'`: just user arguments
	*
	* @example
	* program.parse(); // parse process.argv and auto-detect electron and special node flags
	* program.parse(process.argv); // assume argv[0] is app and argv[1] is script
	* program.parse(my-args, { from: 'user' }); // just user supplied arguments, nothing special about argv[0]
	*
	* @param {string[]} [argv] - optional, defaults to process.argv
	* @param {object} [parseOptions] - optionally specify style of options with from: node/user/electron
	* @param {string} [parseOptions.from] - where the args are from: 'node', 'user', 'electron'
	* @return {Command} `this` command for chaining
	*/
	parse(argv, parseOptions) {
		this._prepareForParse();
		const userArgs = this._prepareUserArgs(argv, parseOptions);
		this._parseCommand([], userArgs);
		return this;
	}
	/**
	* Parse `argv`, setting options and invoking commands when defined.
	*
	* Call with no parameters to parse `process.argv`. Detects Electron and special node options like `node --eval`. Easy mode!
	*
	* Or call with an array of strings to parse, and optionally where the user arguments start by specifying where the arguments are `from`:
	* - `'node'`: default, `argv[0]` is the application and `argv[1]` is the script being run, with user arguments after that
	* - `'electron'`: `argv[0]` is the application and `argv[1]` varies depending on whether the electron application is packaged
	* - `'user'`: just user arguments
	*
	* @example
	* await program.parseAsync(); // parse process.argv and auto-detect electron and special node flags
	* await program.parseAsync(process.argv); // assume argv[0] is app and argv[1] is script
	* await program.parseAsync(my-args, { from: 'user' }); // just user supplied arguments, nothing special about argv[0]
	*
	* @param {string[]} [argv]
	* @param {object} [parseOptions]
	* @param {string} parseOptions.from - where the args are from: 'node', 'user', 'electron'
	* @return {Promise}
	*/
	async parseAsync(argv, parseOptions) {
		this._prepareForParse();
		const userArgs = this._prepareUserArgs(argv, parseOptions);
		await this._parseCommand([], userArgs);
		return this;
	}
	_prepareForParse() {
		if (this._savedState === null) {
			this.options.filter((option) => option.negate && option.defaultValue === void 0 && this.getOptionValue(option.attributeName()) === void 0).forEach((option) => {
				const positiveLongFlag = option.long.replace(/^--no-/, "--");
				if (!this._findOption(positiveLongFlag)) this.setOptionValueWithSource(option.attributeName(), true, "default");
			});
			this.saveStateBeforeParse();
		} else this.restoreStateBeforeParse();
	}
	/**
	* Called the first time parse is called to save state and allow a restore before subsequent calls to parse.
	* Not usually called directly, but available for subclasses to save their custom state.
	*
	* This is called in a lazy way. Only commands used in parsing chain will have state saved.
	*/
	saveStateBeforeParse() {
		this._savedState = {
			_name: this._name,
			_optionValues: { ...this._optionValues },
			_optionValueSources: { ...this._optionValueSources }
		};
	}
	/**
	* Restore state before parse for calls after the first.
	* Not usually called directly, but available for subclasses to save their custom state.
	*
	* This is called in a lazy way. Only commands used in parsing chain will have state restored.
	*/
	restoreStateBeforeParse() {
		if (this._storeOptionsAsProperties) throw new Error(`Can not call parse again when storeOptionsAsProperties is true.
- either make a new Command for each call to parse, or stop storing options as properties`);
		this._name = this._savedState._name;
		this._scriptPath = null;
		this.rawArgs = [];
		this._optionValues = { ...this._savedState._optionValues };
		this._optionValueSources = { ...this._savedState._optionValueSources };
		this.args = [];
		this.processedArgs = [];
	}
	/**
	* Throw if expected executable is missing. Add lots of help for author.
	*
	* @param {string} executableFile
	* @param {string} executableDir
	* @param {string} subcommandName
	*/
	_checkForMissingExecutable(executableFile, executableDir, subcommandName) {
		if (fs.existsSync(executableFile)) return;
		const executableMissing = `'${executableFile}' does not exist
 - if '${subcommandName}' is not meant to be an executable command, remove description parameter from '.command()' and use '.description()' instead
 - if the default executable name is not suitable, use the executableFile option to supply a custom name or path
 - ${executableDir ? `searched for local subcommand relative to directory '${executableDir}'` : "no directory for search for local subcommand, use .executableDir() to supply a custom directory"}`;
		throw new Error(executableMissing);
	}
	/**
	* Execute a sub-command executable.
	*
	* @private
	*/
	_executeSubCommand(subcommand, args) {
		args = args.slice();
		const sourceExt = [
			".js",
			".ts",
			".tsx",
			".mjs",
			".cjs"
		];
		function findFile(baseDir, baseName) {
			const localBin = path.resolve(baseDir, baseName);
			if (fs.existsSync(localBin)) return localBin;
			if (sourceExt.includes(path.extname(baseName))) return void 0;
			const foundExt = sourceExt.find((ext) => fs.existsSync(`${localBin}${ext}`));
			if (foundExt) return `${localBin}${foundExt}`;
		}
		this._checkForMissingMandatoryOptions();
		this._checkForConflictingOptions();
		let executableFile = subcommand._executableFile || `${this._name}-${subcommand._name}`;
		let executableDir = this._executableDir || "";
		if (this._scriptPath) {
			let resolvedScriptPath;
			try {
				resolvedScriptPath = fs.realpathSync(this._scriptPath);
			} catch {
				resolvedScriptPath = this._scriptPath;
			}
			executableDir = path.resolve(path.dirname(resolvedScriptPath), executableDir);
		}
		if (executableDir) {
			let localFile = findFile(executableDir, executableFile);
			if (!localFile && !subcommand._executableFile && this._scriptPath) {
				const legacyName = path.basename(this._scriptPath, path.extname(this._scriptPath));
				if (legacyName !== this._name) localFile = findFile(executableDir, `${legacyName}-${subcommand._name}`);
			}
			executableFile = localFile || executableFile;
		}
		const launchWithNode = sourceExt.includes(path.extname(executableFile));
		let proc;
		if (process$1.platform !== "win32") {
			if (launchWithNode) {
				args.unshift(executableFile);
				args = incrementNodeInspectorPort(process$1.execArgv).concat(args);
				proc = childProcess.spawn(process$1.argv[0], args, { stdio: "inherit" });
			} else proc = childProcess.spawn(executableFile, args, { stdio: "inherit" });
		} else {
			this._checkForMissingExecutable(executableFile, executableDir, subcommand._name);
			args.unshift(executableFile);
			args = incrementNodeInspectorPort(process$1.execArgv).concat(args);
			proc = childProcess.spawn(process$1.execPath, args, { stdio: "inherit" });
		}
		if (!proc.killed) [
			"SIGUSR1",
			"SIGUSR2",
			"SIGTERM",
			"SIGINT",
			"SIGHUP"
		].forEach((signal) => {
			process$1.on(signal, () => {
				if (proc.killed === false && proc.exitCode === null) proc.kill(signal);
			});
		});
		const exitCallback = this._exitCallback;
		proc.on("close", (code) => {
			code = code ?? 1;
			if (!exitCallback) process$1.exit(code);
			else exitCallback(new CommanderError(code, "commander.executeSubCommandAsync", "(close)"));
		});
		proc.on("error", (err) => {
			if (err.code === "ENOENT") this._checkForMissingExecutable(executableFile, executableDir, subcommand._name);
			else if (err.code === "EACCES") throw new Error(`'${executableFile}' not executable`);
			if (!exitCallback) process$1.exit(1);
			else {
				const wrappedError = new CommanderError(1, "commander.executeSubCommandAsync", "(error)");
				wrappedError.nestedError = err;
				exitCallback(wrappedError);
			}
		});
		this.runningCommand = proc;
	}
	/**
	* @private
	*/
	_dispatchSubcommand(commandName, operands, unknown) {
		const subCommand = this._findCommand(commandName);
		if (!subCommand) this.help({ error: true });
		subCommand._prepareForParse();
		let promiseChain;
		promiseChain = this._chainOrCallSubCommandHook(promiseChain, subCommand, "preSubcommand");
		promiseChain = this._chainOrCall(promiseChain, () => {
			if (subCommand._executableHandler) this._executeSubCommand(subCommand, operands.concat(unknown));
			else return subCommand._parseCommand(operands, unknown);
		});
		return promiseChain;
	}
	/**
	* Invoke help directly if possible, or dispatch if necessary.
	* e.g. help foo
	*
	* @private
	*/
	_dispatchHelpCommand(subcommandName) {
		if (!subcommandName) this.help();
		const subCommand = this._findCommand(subcommandName);
		if (subCommand && !subCommand._executableHandler) subCommand.help();
		return this._dispatchSubcommand(subcommandName, [], [this._getHelpOption()?.long ?? this._getHelpOption()?.short ?? "--help"]);
	}
	/**
	* Check this.args against expected this.registeredArguments.
	*
	* @private
	*/
	_checkNumberOfArguments() {
		this.registeredArguments.forEach((arg, i) => {
			if (arg.required && this.args[i] == null) this.missingArgument(arg.name());
		});
		if (this.registeredArguments.length > 0 && this.registeredArguments[this.registeredArguments.length - 1].variadic) return;
		if (this.args.length > this.registeredArguments.length) this._excessArguments(this.args);
	}
	/**
	* Process this.args using this.registeredArguments and save as this.processedArgs!
	*
	* @private
	*/
	_processArguments() {
		const myParseArg = (argument, value, previous) => {
			let parsedValue = value;
			if (value !== null && argument.parseArg) {
				const invalidValueMessage = `error: command-argument value '${value}' is invalid for argument '${argument.name()}'.`;
				parsedValue = this._callParseArg(argument, value, previous, invalidValueMessage);
			}
			return parsedValue;
		};
		this._checkNumberOfArguments();
		const processedArgs = [];
		this.registeredArguments.forEach((declaredArg, index) => {
			let value = declaredArg.defaultValue;
			if (declaredArg.variadic) {
				if (index < this.args.length) {
					value = this.args.slice(index);
					if (declaredArg.parseArg) value = value.reduce((processed, v) => {
						return myParseArg(declaredArg, v, processed);
					}, declaredArg.defaultValue);
				} else if (value === void 0) value = [];
			} else if (index < this.args.length) {
				value = this.args[index];
				if (declaredArg.parseArg) value = myParseArg(declaredArg, value, declaredArg.defaultValue);
			}
			processedArgs[index] = value;
		});
		this.processedArgs = processedArgs;
	}
	/**
	* Once we have a promise we chain, but call synchronously until then.
	*
	* @param {(Promise|undefined)} promise
	* @param {Function} fn
	* @return {(Promise|undefined)}
	* @private
	*/
	_chainOrCall(promise, fn) {
		if (promise?.then && typeof promise.then === "function") return promise.then(() => fn());
		return fn();
	}
	/**
	*
	* @param {(Promise|undefined)} promise
	* @param {string} event
	* @return {(Promise|undefined)}
	* @private
	*/
	_chainOrCallHooks(promise, event) {
		let result = promise;
		const hooks = [];
		this._getCommandAndAncestors().reverse().filter((cmd) => cmd._lifeCycleHooks[event] !== void 0).forEach((hookedCommand) => {
			hookedCommand._lifeCycleHooks[event].forEach((callback) => {
				hooks.push({
					hookedCommand,
					callback
				});
			});
		});
		if (event === "postAction") hooks.reverse();
		hooks.forEach((hookDetail) => {
			result = this._chainOrCall(result, () => {
				return hookDetail.callback(hookDetail.hookedCommand, this);
			});
		});
		return result;
	}
	/**
	*
	* @param {(Promise|undefined)} promise
	* @param {Command} subCommand
	* @param {string} event
	* @return {(Promise|undefined)}
	* @private
	*/
	_chainOrCallSubCommandHook(promise, subCommand, event) {
		let result = promise;
		if (this._lifeCycleHooks[event] !== void 0) this._lifeCycleHooks[event].forEach((hook) => {
			result = this._chainOrCall(result, () => {
				return hook(this, subCommand);
			});
		});
		return result;
	}
	/**
	* Process arguments in context of this command.
	* Returns action result, in case it is a promise.
	*
	* @private
	*/
	_parseCommand(operands, unknown) {
		const parsed = this.parseOptions(unknown);
		this._parseOptionsEnv();
		this._parseOptionsImplied();
		operands = operands.concat(parsed.operands);
		unknown = parsed.unknown;
		this.args = operands.concat(unknown);
		if (operands && this._findCommand(operands[0])) return this._dispatchSubcommand(operands[0], operands.slice(1), unknown);
		if (this._getHelpCommand() && operands[0] === this._getHelpCommand().name()) return this._dispatchHelpCommand(operands[1]);
		if (this._defaultCommandName) {
			this._outputHelpIfRequested(unknown);
			return this._dispatchSubcommand(this._defaultCommandName, operands, unknown);
		}
		if (this.commands.length && this.args.length === 0 && !this._actionHandler && !this._defaultCommandName) this.help({ error: true });
		this._outputHelpIfRequested(parsed.unknown);
		this._checkForMissingMandatoryOptions();
		this._checkForConflictingOptions();
		const checkForUnknownOptions = () => {
			if (parsed.unknown.length > 0) this.unknownOption(parsed.unknown[0]);
		};
		const commandEvent = `command:${this.name()}`;
		if (this._actionHandler) {
			checkForUnknownOptions();
			this._processArguments();
			let promiseChain;
			promiseChain = this._chainOrCallHooks(promiseChain, "preAction");
			promiseChain = this._chainOrCall(promiseChain, () => this._actionHandler(this.processedArgs));
			if (this.parent) promiseChain = this._chainOrCall(promiseChain, () => {
				this.parent.emit(commandEvent, operands, unknown);
			});
			promiseChain = this._chainOrCallHooks(promiseChain, "postAction");
			return promiseChain;
		}
		if (this.parent?.listenerCount(commandEvent)) {
			checkForUnknownOptions();
			this._processArguments();
			this.parent.emit(commandEvent, operands, unknown);
		} else if (operands.length) {
			if (this._findCommand("*")) return this._dispatchSubcommand("*", operands, unknown);
			if (this.listenerCount("command:*")) this.emit("command:*", operands, unknown);
			else if (this.commands.length) this.unknownCommand();
			else {
				checkForUnknownOptions();
				this._processArguments();
			}
		} else if (this.commands.length) {
			checkForUnknownOptions();
			this.help({ error: true });
		} else {
			checkForUnknownOptions();
			this._processArguments();
		}
	}
	/**
	* Find matching command.
	*
	* @private
	* @return {Command | undefined}
	*/
	_findCommand(name) {
		if (!name) return void 0;
		return this.commands.find((cmd) => cmd._name === name || cmd._aliases.includes(name));
	}
	/**
	* Return an option matching `arg` if any.
	*
	* @param {string} arg
	* @return {Option}
	* @package
	*/
	_findOption(arg) {
		return this.options.find((option) => option.is(arg));
	}
	/**
	* Display an error message if a mandatory option does not have a value.
	* Called after checking for help flags in leaf subcommand.
	*
	* @private
	*/
	_checkForMissingMandatoryOptions() {
		this._getCommandAndAncestors().forEach((cmd) => {
			cmd.options.forEach((anOption) => {
				if (anOption.mandatory && cmd.getOptionValue(anOption.attributeName()) === void 0) cmd.missingMandatoryOptionValue(anOption);
			});
		});
	}
	/**
	* Display an error message if conflicting options are used together in this.
	*
	* @private
	*/
	_checkForConflictingLocalOptions() {
		const definedNonDefaultOptions = this.options.filter((option) => {
			const optionKey = option.attributeName();
			if (this.getOptionValue(optionKey) === void 0) return false;
			return this.getOptionValueSource(optionKey) !== "default";
		});
		definedNonDefaultOptions.filter((option) => option.conflictsWith.length > 0).forEach((option) => {
			const conflictingAndDefined = definedNonDefaultOptions.find((defined) => option.conflictsWith.includes(defined.attributeName()));
			if (conflictingAndDefined) this._conflictingOption(option, conflictingAndDefined);
		});
	}
	/**
	* Display an error message if conflicting options are used together.
	* Called after checking for help flags in leaf subcommand.
	*
	* @private
	*/
	_checkForConflictingOptions() {
		this._getCommandAndAncestors().forEach((cmd) => {
			cmd._checkForConflictingLocalOptions();
		});
	}
	/**
	* Parse options from `argv` removing known options,
	* and return argv split into operands and unknown arguments.
	*
	* Side effects: modifies command by storing options. Does not reset state if called again.
	*
	* Examples:
	*
	*     argv => operands, unknown
	*     --known kkk op => [op], []
	*     op --known kkk => [op], []
	*     sub --unknown uuu op => [sub], [--unknown uuu op]
	*     sub -- --unknown uuu op => [sub --unknown uuu op], []
	*
	* @param {string[]} args
	* @return {{operands: string[], unknown: string[]}}
	*/
	parseOptions(args) {
		const operands = [];
		const unknown = [];
		let dest = operands;
		function maybeOption(arg) {
			return arg.length > 1 && arg[0] === "-";
		}
		const negativeNumberArg = (arg) => {
			if (!/^-(\d+|\d*\.\d+)(e[+-]?\d+)?$/.test(arg)) return false;
			return !this._getCommandAndAncestors().some((cmd) => cmd.options.map((opt) => opt.short).some((short) => /^-\d$/.test(short)));
		};
		let activeVariadicOption = null;
		let activeGroup = null;
		let i = 0;
		while (i < args.length || activeGroup) {
			const arg = activeGroup ?? args[i++];
			activeGroup = null;
			if (arg === "--") {
				if (dest === unknown) dest.push(arg);
				dest.push(...args.slice(i));
				break;
			}
			if (activeVariadicOption && (!maybeOption(arg) || negativeNumberArg(arg))) {
				this.emit(`option:${activeVariadicOption.name()}`, arg);
				continue;
			}
			activeVariadicOption = null;
			if (maybeOption(arg)) {
				const option = this._findOption(arg);
				if (option) {
					if (option.required) {
						const value = args[i++];
						if (value === void 0) this.optionMissingArgument(option);
						this.emit(`option:${option.name()}`, value);
					} else if (option.optional) {
						let value = null;
						if (i < args.length && (!maybeOption(args[i]) || negativeNumberArg(args[i]))) value = args[i++];
						this.emit(`option:${option.name()}`, value);
					} else this.emit(`option:${option.name()}`);
					activeVariadicOption = option.variadic ? option : null;
					continue;
				}
			}
			if (arg.length > 2 && arg[0] === "-" && arg[1] !== "-") {
				const option = this._findOption(`-${arg[1]}`);
				if (option) {
					if (option.required || option.optional && this._combineFlagAndOptionalValue) this.emit(`option:${option.name()}`, arg.slice(2));
					else {
						this.emit(`option:${option.name()}`);
						activeGroup = `-${arg.slice(2)}`;
					}
					continue;
				}
			}
			if (/^--[^=]+=/.test(arg)) {
				const index = arg.indexOf("=");
				const option = this._findOption(arg.slice(0, index));
				if (option && (option.required || option.optional)) {
					this.emit(`option:${option.name()}`, arg.slice(index + 1));
					continue;
				}
			}
			if (dest === operands && maybeOption(arg) && !(this.commands.length === 0 && negativeNumberArg(arg))) dest = unknown;
			if ((this._enablePositionalOptions || this._passThroughOptions) && operands.length === 0 && unknown.length === 0) {
				if (this._findCommand(arg)) {
					operands.push(arg);
					unknown.push(...args.slice(i));
					break;
				} else if (this._getHelpCommand() && arg === this._getHelpCommand().name()) {
					operands.push(arg, ...args.slice(i));
					break;
				} else if (this._defaultCommandName) {
					unknown.push(arg, ...args.slice(i));
					break;
				}
			}
			if (this._passThroughOptions) {
				dest.push(arg, ...args.slice(i));
				break;
			}
			dest.push(arg);
		}
		return {
			operands,
			unknown
		};
	}
	/**
	* Return an object containing local option values as key-value pairs.
	*
	* @return {object}
	*/
	opts() {
		if (this._storeOptionsAsProperties) {
			const result = {};
			const len = this.options.length;
			for (let i = 0; i < len; i++) {
				const key = this.options[i].attributeName();
				result[key] = key === this._versionOptionName ? this._version : this[key];
			}
			return result;
		}
		return this._optionValues;
	}
	/**
	* Return an object containing merged local and global option values as key-value pairs.
	*
	* @return {object}
	*/
	optsWithGlobals() {
		return this._getCommandAndAncestors().reduce((combinedOptions, cmd) => Object.assign(combinedOptions, cmd.opts()), {});
	}
	/**
	* Display error message and exit (or call exitOverride).
	*
	* @param {string} message
	* @param {object} [errorOptions]
	* @param {string} [errorOptions.code] - an id string representing the error
	* @param {number} [errorOptions.exitCode] - used with process.exit
	*/
	error(message, errorOptions) {
		this._outputConfiguration.outputError(`${message}\n`, this._outputConfiguration.writeErr);
		if (typeof this._showHelpAfterError === "string") this._outputConfiguration.writeErr(`${this._showHelpAfterError}\n`);
		else if (this._showHelpAfterError) {
			this._outputConfiguration.writeErr("\n");
			this.outputHelp({ error: true });
		}
		const config = errorOptions || {};
		const exitCode = config.exitCode || 1;
		const code = config.code || "commander.error";
		this._exit(exitCode, code, message);
	}
	/**
	* Apply any option related environment variables, if option does
	* not have a value from cli or client code.
	*
	* @private
	*/
	_parseOptionsEnv() {
		this.options.forEach((option) => {
			if (option.envVar && option.envVar in process$1.env) {
				const optionKey = option.attributeName();
				if (this.getOptionValue(optionKey) === void 0 || [
					"default",
					"config",
					"env"
				].includes(this.getOptionValueSource(optionKey))) {
					if (option.required || option.optional) this.emit(`optionEnv:${option.name()}`, process$1.env[option.envVar]);
					else this.emit(`optionEnv:${option.name()}`);
				}
			}
		});
	}
	/**
	* Apply any implied option values, if option is undefined or default value.
	*
	* @private
	*/
	_parseOptionsImplied() {
		const dualHelper = new DualOptions(this.options);
		const hasCustomOptionValue = (optionKey) => {
			return this.getOptionValue(optionKey) !== void 0 && !["default", "implied"].includes(this.getOptionValueSource(optionKey));
		};
		this.options.filter((option) => option.implied !== void 0 && hasCustomOptionValue(option.attributeName()) && dualHelper.valueFromOption(this.getOptionValue(option.attributeName()), option)).forEach((option) => {
			Object.keys(option.implied).filter((impliedKey) => !hasCustomOptionValue(impliedKey)).forEach((impliedKey) => {
				this.setOptionValueWithSource(impliedKey, option.implied[impliedKey], "implied");
			});
		});
	}
	/**
	* Argument `name` is missing.
	*
	* @param {string} name
	* @private
	*/
	missingArgument(name) {
		const message = `error: missing required argument '${name}'`;
		this.error(message, { code: "commander.missingArgument" });
	}
	/**
	* `Option` is missing an argument.
	*
	* @param {Option} option
	* @private
	*/
	optionMissingArgument(option) {
		const message = `error: option '${option.flags}' argument missing`;
		this.error(message, { code: "commander.optionMissingArgument" });
	}
	/**
	* `Option` does not have a value, and is a mandatory option.
	*
	* @param {Option} option
	* @private
	*/
	missingMandatoryOptionValue(option) {
		const message = `error: required option '${option.flags}' not specified`;
		this.error(message, { code: "commander.missingMandatoryOptionValue" });
	}
	/**
	* `Option` conflicts with another option.
	*
	* @param {Option} option
	* @param {Option} conflictingOption
	* @private
	*/
	_conflictingOption(option, conflictingOption) {
		const findBestOptionFromValue = (option) => {
			const optionKey = option.attributeName();
			const optionValue = this.getOptionValue(optionKey);
			const negativeOption = this.options.find((target) => target.negate && optionKey === target.attributeName());
			const positiveOption = this.options.find((target) => !target.negate && optionKey === target.attributeName());
			if (negativeOption && (negativeOption.presetArg === void 0 && optionValue === false || negativeOption.presetArg !== void 0 && optionValue === negativeOption.presetArg)) return negativeOption;
			return positiveOption || option;
		};
		const getErrorMessage = (option) => {
			const bestOption = findBestOptionFromValue(option);
			const optionKey = bestOption.attributeName();
			if (this.getOptionValueSource(optionKey) === "env") return `environment variable '${bestOption.envVar}'`;
			return `option '${bestOption.flags}'`;
		};
		const message = `error: ${getErrorMessage(option)} cannot be used with ${getErrorMessage(conflictingOption)}`;
		this.error(message, { code: "commander.conflictingOption" });
	}
	/**
	* Unknown option `flag`.
	*
	* @param {string} flag
	* @private
	*/
	unknownOption(flag) {
		if (this._allowUnknownOption) return;
		let suggestion = "";
		if (flag.startsWith("--") && this._showSuggestionAfterError) {
			let candidateFlags = [];
			let command = this;
			do {
				const moreFlags = command.createHelp().visibleOptions(command).filter((option) => option.long).map((option) => option.long);
				candidateFlags = candidateFlags.concat(moreFlags);
				command = command.parent;
			} while (command && !command._enablePositionalOptions);
			suggestion = suggestSimilar(flag, candidateFlags);
		}
		const message = `error: unknown option '${flag}'${suggestion}`;
		this.error(message, { code: "commander.unknownOption" });
	}
	/**
	* Excess arguments, more than expected.
	*
	* @param {string[]} receivedArgs
	* @private
	*/
	_excessArguments(receivedArgs) {
		if (this._allowExcessArguments) return;
		const expected = this.registeredArguments.length;
		const s = expected === 1 ? "" : "s";
		const received = receivedArgs.length;
		const message = `error: too many arguments${this.parent ? ` for '${this.name()}'` : ""}. Expected ${expected} argument${s} but got ${received}: ${receivedArgs.join(", ")}.`;
		this.error(message, { code: "commander.excessArguments" });
	}
	/**
	* Unknown command.
	*
	* @private
	*/
	unknownCommand() {
		const unknownName = this.args[0];
		let suggestion = "";
		if (this._showSuggestionAfterError) {
			const candidateNames = [];
			this.createHelp().visibleCommands(this).forEach((command) => {
				candidateNames.push(command.name());
				if (command.alias()) candidateNames.push(command.alias());
			});
			suggestion = suggestSimilar(unknownName, candidateNames);
		}
		const message = `error: unknown command '${unknownName}'${suggestion}`;
		this.error(message, { code: "commander.unknownCommand" });
	}
	/**
	* Get or set the program version.
	*
	* This method auto-registers the "-V, --version" option which will print the version number.
	*
	* You can optionally supply the flags and description to override the defaults.
	*
	* @param {string} [str]
	* @param {string} [flags]
	* @param {string} [description]
	* @return {(this | string | undefined)} `this` command for chaining, or version string if no arguments
	*/
	version(str, flags, description) {
		if (str === void 0) return this._version;
		this._version = str;
		flags = flags || "-V, --version";
		description = description || "output the version number";
		const versionOption = this.createOption(flags, description);
		this._versionOptionName = versionOption.attributeName();
		this._registerOption(versionOption);
		this.on("option:" + versionOption.name(), () => {
			this._outputConfiguration.writeOut(`${str}\n`);
			this._exit(0, "commander.version", str);
		});
		return this;
	}
	/**
	* Set the description.
	*
	* @param {string} [str]
	* @param {object} [argsDescription]
	* @return {(string|Command)}
	*/
	description(str, argsDescription) {
		if (str === void 0 && argsDescription === void 0) return this._description;
		this._description = str;
		if (argsDescription) this._argsDescription = argsDescription;
		return this;
	}
	/**
	* Set the summary. Used when listed as subcommand of parent.
	*
	* @param {string} [str]
	* @return {(string|Command)}
	*/
	summary(str) {
		if (str === void 0) return this._summary;
		this._summary = str;
		return this;
	}
	/**
	* Set an alias for the command.
	*
	* You may call more than once to add multiple aliases. Only the first alias is shown in the auto-generated help.
	*
	* @param {string} [alias]
	* @return {(string|Command)}
	*/
	alias(alias) {
		if (alias === void 0) return this._aliases[0];
		/** @type {Command} */
		let command = this;
		if (this.commands.length !== 0 && this.commands[this.commands.length - 1]._executableHandler) command = this.commands[this.commands.length - 1];
		if (alias === command._name) throw new Error("Command alias can't be the same as its name");
		const matchingCommand = this.parent?._findCommand(alias);
		if (matchingCommand) {
			const existingCmd = [matchingCommand.name()].concat(matchingCommand.aliases()).join("|");
			throw new Error(`cannot add alias '${alias}' to command '${this.name()}' as already have command '${existingCmd}'`);
		}
		command._aliases.push(alias);
		return this;
	}
	/**
	* Set aliases for the command.
	*
	* Only the first alias is shown in the auto-generated help.
	*
	* @param {string[]} [aliases]
	* @return {(string[]|Command)}
	*/
	aliases(aliases) {
		if (aliases === void 0) return this._aliases;
		aliases.forEach((alias) => this.alias(alias));
		return this;
	}
	/**
	* Set / get the command usage `str`.
	*
	* @param {string} [str]
	* @return {(string|Command)}
	*/
	usage(str) {
		if (str === void 0) {
			if (this._usage) return this._usage;
			const args = this.registeredArguments.map((arg) => {
				return humanReadableArgName(arg);
			});
			return [].concat(this.options.length || this._helpOption !== null ? "[options]" : [], this.commands.length ? "[command]" : [], this.registeredArguments.length ? args : []).join(" ");
		}
		this._usage = str;
		return this;
	}
	/**
	* Get or set the name of the command.
	*
	* @param {string} [str]
	* @return {(string|Command)}
	*/
	name(str) {
		if (str === void 0) return this._name;
		this._name = str;
		return this;
	}
	/**
	* Set/get the help group heading for this subcommand in parent command's help.
	*
	* @param {string} [heading]
	* @return {Command | string}
	*/
	helpGroup(heading) {
		if (heading === void 0) return this._helpGroupHeading ?? "";
		this._helpGroupHeading = heading;
		return this;
	}
	/**
	* Set/get the default help group heading for subcommands added to this command.
	* (This does not override a group set directly on the subcommand using .helpGroup().)
	*
	* @example
	* program.commandsGroup('Development Commands:);
	* program.command('watch')...
	* program.command('lint')...
	* ...
	*
	* @param {string} [heading]
	* @returns {Command | string}
	*/
	commandsGroup(heading) {
		if (heading === void 0) return this._defaultCommandGroup ?? "";
		this._defaultCommandGroup = heading;
		return this;
	}
	/**
	* Set/get the default help group heading for options added to this command.
	* (This does not override a group set directly on the option using .helpGroup().)
	*
	* @example
	* program
	*   .optionsGroup('Development Options:')
	*   .option('-d, --debug', 'output extra debugging')
	*   .option('-p, --profile', 'output profiling information')
	*
	* @param {string} [heading]
	* @returns {Command | string}
	*/
	optionsGroup(heading) {
		if (heading === void 0) return this._defaultOptionGroup ?? "";
		this._defaultOptionGroup = heading;
		return this;
	}
	/**
	* @param {Option} option
	* @private
	*/
	_initOptionGroup(option) {
		if (this._defaultOptionGroup && !option.helpGroupHeading) option.helpGroup(this._defaultOptionGroup);
	}
	/**
	* @param {Command} cmd
	* @private
	*/
	_initCommandGroup(cmd) {
		if (this._defaultCommandGroup && !cmd.helpGroup()) cmd.helpGroup(this._defaultCommandGroup);
	}
	/**
	* Set the name of the command from script filename, such as process.argv[1],
	* or import.meta.filename.
	*
	* (Used internally and public although not documented in README.)
	*
	* @example
	* program.nameFromFilename(import.meta.filename);
	*
	* @param {string} filename
	* @return {Command}
	*/
	nameFromFilename(filename) {
		this._name = path.basename(filename, path.extname(filename));
		return this;
	}
	/**
	* Get or set the directory for searching for executable subcommands of this command.
	*
	* @example
	* program.executableDir(import.meta.dirname);
	* // or
	* program.executableDir('subcommands');
	*
	* @param {string} [path]
	* @return {(string|null|Command)}
	*/
	executableDir(path) {
		if (path === void 0) return this._executableDir;
		this._executableDir = path;
		return this;
	}
	/**
	* Return program help documentation.
	*
	* @param {{ error: boolean }} [contextOptions] - pass {error:true} to wrap for stderr instead of stdout
	* @return {string}
	*/
	helpInformation(contextOptions) {
		const helper = this.createHelp();
		const context = this._getOutputContext(contextOptions);
		helper.prepareContext({
			error: context.error,
			helpWidth: context.helpWidth,
			outputHasColors: context.hasColors
		});
		const text = helper.formatHelp(this, helper);
		if (context.hasColors) return text;
		return this._outputConfiguration.stripColor(text);
	}
	/**
	* @typedef HelpContext
	* @type {object}
	* @property {boolean} error
	* @property {number} helpWidth
	* @property {boolean} hasColors
	* @property {function} write - includes stripColor if needed
	*
	* @returns {HelpContext}
	* @private
	*/
	_getOutputContext(contextOptions) {
		contextOptions = contextOptions || {};
		const error = !!contextOptions.error;
		let baseWrite;
		let hasColors;
		let helpWidth;
		if (error) {
			baseWrite = (str) => this._outputConfiguration.writeErr(str);
			hasColors = this._outputConfiguration.getErrHasColors();
			helpWidth = this._outputConfiguration.getErrHelpWidth();
		} else {
			baseWrite = (str) => this._outputConfiguration.writeOut(str);
			hasColors = this._outputConfiguration.getOutHasColors();
			helpWidth = this._outputConfiguration.getOutHelpWidth();
		}
		const write = (str) => {
			if (!hasColors) str = this._outputConfiguration.stripColor(str);
			return baseWrite(str);
		};
		return {
			error,
			write,
			hasColors,
			helpWidth
		};
	}
	/**
	* Output help information for this command.
	*
	* Outputs built-in help, and custom text added using `.addHelpText()`.
	*
	* @param {{ error: boolean } | Function} [contextOptions] - pass {error:true} to write to stderr instead of stdout
	*/
	outputHelp(contextOptions) {
		let deprecatedCallback;
		if (typeof contextOptions === "function") {
			deprecatedCallback = contextOptions;
			contextOptions = void 0;
		}
		const outputContext = this._getOutputContext(contextOptions);
		/** @type {HelpTextEventContext} */
		const eventContext = {
			error: outputContext.error,
			write: outputContext.write,
			command: this
		};
		this._getCommandAndAncestors().reverse().forEach((command) => command.emit("beforeAllHelp", eventContext));
		this.emit("beforeHelp", eventContext);
		let helpInformation = this.helpInformation({ error: outputContext.error });
		if (deprecatedCallback) {
			helpInformation = deprecatedCallback(helpInformation);
			if (typeof helpInformation !== "string" && !Buffer.isBuffer(helpInformation)) throw new Error("outputHelp callback must return a string or a Buffer");
		}
		outputContext.write(helpInformation);
		if (this._getHelpOption()?.long) this.emit(this._getHelpOption().long);
		this.emit("afterHelp", eventContext);
		this._getCommandAndAncestors().forEach((command) => command.emit("afterAllHelp", eventContext));
	}
	/**
	* You can pass in flags and a description to customise the built-in help option.
	* Pass in false to disable the built-in help option.
	*
	* @example
	* program.helpOption('-?, --help' 'show help'); // customise
	* program.helpOption(false); // disable
	*
	* @param {(string | boolean)} flags
	* @param {string} [description]
	* @return {Command} `this` command for chaining
	*/
	helpOption(flags, description) {
		if (typeof flags === "boolean") {
			if (flags) {
				if (this._helpOption === null) this._helpOption = void 0;
				if (this._defaultOptionGroup) this._initOptionGroup(this._getHelpOption());
			} else this._helpOption = null;
			return this;
		}
		this._helpOption = this.createOption(flags ?? "-h, --help", description ?? "display help for command");
		if (flags || description) this._initOptionGroup(this._helpOption);
		return this;
	}
	/**
	* Lazy create help option.
	* Returns null if has been disabled with .helpOption(false).
	*
	* @returns {(Option | null)} the help option
	* @package
	*/
	_getHelpOption() {
		if (this._helpOption === void 0) this.helpOption(void 0, void 0);
		return this._helpOption;
	}
	/**
	* Supply your own option to use for the built-in help option.
	* This is an alternative to using helpOption() to customise the flags and description etc.
	*
	* @param {Option} option
	* @return {Command} `this` command for chaining
	*/
	addHelpOption(option) {
		this._helpOption = option;
		this._initOptionGroup(option);
		return this;
	}
	/**
	* Output help information and exit.
	*
	* Outputs built-in help, and custom text added using `.addHelpText()`.
	*
	* @param {{ error: boolean }} [contextOptions] - pass {error:true} to write to stderr instead of stdout
	*/
	help(contextOptions) {
		this.outputHelp(contextOptions);
		let exitCode = Number(process$1.exitCode ?? 0);
		if (exitCode === 0 && contextOptions && typeof contextOptions !== "function" && contextOptions.error) exitCode = 1;
		this._exit(exitCode, "commander.help", "(outputHelp)");
	}
	/**
	* // Do a little typing to coordinate emit and listener for the help text events.
	* @typedef HelpTextEventContext
	* @type {object}
	* @property {boolean} error
	* @property {Command} command
	* @property {function} write
	*/
	/**
	* Add additional text to be displayed with the built-in help.
	*
	* Position is 'before' or 'after' to affect just this command,
	* and 'beforeAll' or 'afterAll' to affect this command and all its subcommands.
	*
	* @param {string} position - before or after built-in help
	* @param {(string | Function)} text - string to add, or a function returning a string
	* @return {Command} `this` command for chaining
	*/
	addHelpText(position, text) {
		const allowedValues = [
			"beforeAll",
			"before",
			"after",
			"afterAll"
		];
		if (!allowedValues.includes(position)) throw new Error(`Unexpected value for position to addHelpText.
Expecting one of '${allowedValues.join("', '")}'`);
		const helpEvent = `${position}Help`;
		this.on(helpEvent, (context) => {
			let helpStr;
			if (typeof text === "function") helpStr = text({
				error: context.error,
				command: context.command
			});
			else helpStr = text;
			if (helpStr) context.write(`${helpStr}\n`);
		});
		return this;
	}
	/**
	* Output help information if help flags specified
	*
	* @param {Array} args - array of options to search for help flags
	* @private
	*/
	_outputHelpIfRequested(args) {
		const helpOption = this._getHelpOption();
		if (helpOption && args.find((arg) => helpOption.is(arg))) {
			this.outputHelp();
			this._exit(0, "commander.helpDisplayed", "(outputHelp)");
		}
	}
};
/**
* Scan arguments and increment port number for inspect calls (to avoid conflicts when spawning new command).
*
* @param {string[]} args - array of arguments from node.execArgv
* @returns {string[]}
* @private
*/
function incrementNodeInspectorPort(args) {
	return args.map((arg) => {
		if (!arg.startsWith("--inspect")) return arg;
		let debugOption;
		let debugHost = "127.0.0.1";
		let debugPort = "9229";
		let match;
		if ((match = arg.match(/^(--inspect(-brk)?)$/)) !== null) debugOption = match[1];
		else if ((match = arg.match(/^(--inspect(-brk|-port)?)=([^:]+)$/)) !== null) {
			debugOption = match[1];
			if (/^\d+$/.test(match[3])) debugPort = match[3];
			else debugHost = match[3];
		} else if ((match = arg.match(/^(--inspect(-brk|-port)?)=([^:]+):(\d+)$/)) !== null) {
			debugOption = match[1];
			debugHost = match[3];
			debugPort = match[4];
		}
		if (debugOption && debugPort !== "0") return `${debugOption}=${debugHost}:${parseInt(debugPort) + 1}`;
		return arg;
	});
}
/**
* Exported for using from tests, not otherwise used outside this file.
*
* @returns {boolean | undefined}
* @package
*/
function useColor() {
	if (process$1.env.NO_COLOR || process$1.env.FORCE_COLOR === "0" || process$1.env.FORCE_COLOR === "false") return false;
	if (process$1.env.FORCE_COLOR || process$1.env.CLICOLOR_FORCE !== void 0) return true;
}
new Command();
// src/types.ts
var import_picocolors = /* @__PURE__ */ __toESM((/* @__PURE__ */ __commonJSMin(((exports, module) => {
	let p = process || {};
	let argv = p.argv || [];
	let env = p.env || {};
	let isColorSupported = !(!!env.NO_COLOR || argv.includes("--no-color")) && (!!env.FORCE_COLOR || argv.includes("--color") || p.platform === "win32" || (p.stdout || {}).isTTY && env.TERM !== "dumb" || !!env.CI);
	let formatter = (open, close, replace = open) => (input) => {
		let string = "" + input, index = string.indexOf(close, open.length);
		return ~index ? open + replaceClose(string, close, replace, index) + close : open + string + close;
	};
	let replaceClose = (string, close, replace, index) => {
		let result = "", cursor = 0;
		do {
			result += string.substring(cursor, index) + replace;
			cursor = index + close.length;
			index = string.indexOf(close, cursor);
		} while (~index);
		return result + string.substring(cursor);
	};
	let createColors = (enabled = isColorSupported) => {
		let f = enabled ? formatter : () => String;
		return {
			isColorSupported: enabled,
			reset: f("\x1B[0m", "\x1B[0m"),
			bold: f("\x1B[1m", "\x1B[22m", "\x1B[22m\x1B[1m"),
			dim: f("\x1B[2m", "\x1B[22m", "\x1B[22m\x1B[2m"),
			italic: f("\x1B[3m", "\x1B[23m"),
			underline: f("\x1B[4m", "\x1B[24m"),
			inverse: f("\x1B[7m", "\x1B[27m"),
			hidden: f("\x1B[8m", "\x1B[28m"),
			strikethrough: f("\x1B[9m", "\x1B[29m"),
			black: f("\x1B[30m", "\x1B[39m"),
			red: f("\x1B[31m", "\x1B[39m"),
			green: f("\x1B[32m", "\x1B[39m"),
			yellow: f("\x1B[33m", "\x1B[39m"),
			blue: f("\x1B[34m", "\x1B[39m"),
			magenta: f("\x1B[35m", "\x1B[39m"),
			cyan: f("\x1B[36m", "\x1B[39m"),
			white: f("\x1B[37m", "\x1B[39m"),
			gray: f("\x1B[90m", "\x1B[39m"),
			bgBlack: f("\x1B[40m", "\x1B[49m"),
			bgRed: f("\x1B[41m", "\x1B[49m"),
			bgGreen: f("\x1B[42m", "\x1B[49m"),
			bgYellow: f("\x1B[43m", "\x1B[49m"),
			bgBlue: f("\x1B[44m", "\x1B[49m"),
			bgMagenta: f("\x1B[45m", "\x1B[49m"),
			bgCyan: f("\x1B[46m", "\x1B[49m"),
			bgWhite: f("\x1B[47m", "\x1B[49m"),
			blackBright: f("\x1B[90m", "\x1B[39m"),
			redBright: f("\x1B[91m", "\x1B[39m"),
			greenBright: f("\x1B[92m", "\x1B[39m"),
			yellowBright: f("\x1B[93m", "\x1B[39m"),
			blueBright: f("\x1B[94m", "\x1B[39m"),
			magentaBright: f("\x1B[95m", "\x1B[39m"),
			cyanBright: f("\x1B[96m", "\x1B[39m"),
			whiteBright: f("\x1B[97m", "\x1B[39m"),
			bgBlackBright: f("\x1B[100m", "\x1B[49m"),
			bgRedBright: f("\x1B[101m", "\x1B[49m"),
			bgGreenBright: f("\x1B[102m", "\x1B[49m"),
			bgYellowBright: f("\x1B[103m", "\x1B[49m"),
			bgBlueBright: f("\x1B[104m", "\x1B[49m"),
			bgMagentaBright: f("\x1B[105m", "\x1B[49m"),
			bgCyanBright: f("\x1B[106m", "\x1B[49m"),
			bgWhiteBright: f("\x1B[107m", "\x1B[49m")
		};
	};
	module.exports = createColors();
	module.exports.createColors = createColors;
})))(), 1);
const SEVERITIES = [
	"critical",
	"high",
	"medium",
	"low"
];
function createFinding(rule, input) {
	const { file, at, message, subject, remediation, severity } = input;
	return {
		ruleId: rule.id,
		severity: severity ?? rule.severity,
		message,
		...subject !== void 0 && { subject },
		...file !== void 0 && { file },
		...at && { line: at.line },
		...at?.column !== void 0 && { column: at.column },
		remediation: remediation ?? rule.remediation
	};
}
// src/config.ts
/** Read from the scan root. */
const CONFIG_FILE = "devsweep.config.json";
const EMPTY_CONFIG = {
	accept: [],
	severity: {}
};
/** The config file is missing pieces, has a typo, or isn't valid JSON. The scan can't start. */
var ConfigError = class extends Error {};
/** Reads the config file from `root`. No file means no config. */
async function loadConfig(root, knownRules) {
	let text;
	try {
		text = await readFile(path.join(root, CONFIG_FILE), "utf8");
	} catch (error) {
		if (error.code === "ENOENT") return EMPTY_CONFIG;
		throw new ConfigError(`${CONFIG_FILE}: couldn't read it: ${error.message}`);
	}
	return parseConfig(text, knownRules);
}
/**
* Parses and checks a config file. Unknown keys and unknown rule ids are errors rather than
* being ignored, because a typo in a security exception should never pass silently.
*/
function parseConfig(text, knownRules) {
	let data;
	try {
		data = JSON.parse(text.replace(/^﻿/, ""));
	} catch (error) {
		throw new ConfigError(`${CONFIG_FILE}: not valid JSON: ${error.message}`);
	}
	const top = object(data, "the file");
	allowKeys(top, [
		"$schema",
		"accept",
		"rules"
	], "the file");
	const known = new Set(knownRules);
	const ruleId = (value, where) => {
		const id = requiredString(value, where);
		if (!known.has(id)) fail(`${where}: unknown rule "${id}". Known rules: ${[...known].join(", ")}`);
		return id;
	};
	const accept = (top.accept === void 0 ? [] : array(top.accept, "accept")).map((item, i) => {
		const where = `accept[${i}]`;
		const entry = object(item, where);
		allowKeys(entry, [
			"rule",
			"file",
			"subject",
			"reason"
		], where);
		if (entry.reason === void 0 || typeof entry.reason === "string" && !entry.reason.trim()) fail(`${where}: "reason" is required. Say why this finding is acceptable.`);
		return {
			rule: ruleId(entry.rule, `${where}.rule`),
			...entry.file !== void 0 && { file: normalizeFile(requiredString(entry.file, `${where}.file`)) },
			...entry.subject !== void 0 && { subject: requiredString(entry.subject, `${where}.subject`) },
			reason: requiredString(entry.reason, `${where}.reason`).trim()
		};
	});
	const severity = {};
	const rules = top.rules === void 0 ? {} : object(top.rules, "rules");
	for (const [id, value] of Object.entries(rules)) {
		const where = `rules["${id}"]`;
		ruleId(id, where);
		const settings = object(value, where);
		allowKeys(settings, ["severity"], where);
		const level = settings.severity;
		if (!SEVERITIES.includes(level)) fail(`${where}.severity: must be one of ${SEVERITIES.join(", ")}`);
		severity[id] = level;
	}
	return {
		accept,
		severity
	};
}
/**
* Applies severity overrides, then moves findings that match an acceptance out of the list.
* `unchecked` picks out acceptances the scan couldn't confirm or rule out, for example because
* their check was skipped. Those aren't reported as unused, since the finding may still exist.
*/
function applyConfig(findings, config, unchecked = () => false) {
	const used = /* @__PURE__ */ new Set();
	const open = [];
	const accepted = [];
	for (const original of findings) {
		const override = config.severity[original.ruleId];
		const finding = override ? {
			...original,
			severity: override
		} : original;
		const index = config.accept.findIndex((entry) => matches(entry, finding));
		const entry = config.accept[index];
		if (entry) {
			used.add(index);
			accepted.push({
				...finding,
				reason: entry.reason
			});
		} else open.push(finding);
	}
	return {
		findings: open,
		accepted,
		unused: config.accept.flatMap((entry, i) => used.has(i) || unchecked(entry) ? [] : [`accept[${i}] matches no finding (${entry.rule}${entry.file ? ` in ${entry.file}` : ""}). Remove it if the issue was fixed.`])
	};
}
/**
* Rule, file and subject must all match. Line numbers are left out on purpose: they move when
* unrelated lines change. A missing subject only matches findings that have no subject, so one
* acceptance can't quietly cover new problems added to the same file later.
*/
function matches(entry, finding) {
	return entry.rule === finding.ruleId && entry.file === finding.file && entry.subject === finding.subject;
}
function normalizeFile(file) {
	return file.replaceAll("\\", "/").replace(/^(\.\/)+/, "");
}
function fail(message) {
	throw new ConfigError(`${CONFIG_FILE}: ${message}`);
}
function object(value, where) {
	if (typeof value !== "object" || value === null || Array.isArray(value)) fail(`${where}: must be an object`);
	return value;
}
function array(value, where) {
	if (!Array.isArray(value)) fail(`${where}: must be a list`);
	return value;
}
function requiredString(value, where) {
	if (typeof value !== "string" || !value.trim()) fail(`${where}: must be a non-empty string`);
	return value;
}
function allowKeys(value, keys, where) {
	const unknown = Object.keys(value).filter((key) => !keys.includes(key));
	if (unknown.length > 0) fail(`${where}: unknown key "${unknown[0]}". Allowed: ${keys.join(", ")}`);
}
// src/errors.ts
/** The message of a caught value. JavaScript can throw anything, not only Error objects. */
function errorMessage(error) {
	return error instanceof Error ? error.message : String(error);
}
/** True when a file system error means the path doesn't exist. */
function isMissing(error) {
	const code = error?.code;
	return code === "ENOENT" || code === "ENOTDIR";
}
const FAIL_ON = [...SEVERITIES, "none"];
/** The findings at or above `failOn`. */
function failingFindings(findings, failOn) {
	if (failOn === "none") return [];
	const threshold = SEVERITIES.indexOf(failOn);
	return findings.filter((finding) => SEVERITIES.indexOf(finding.severity) <= threshold);
}
/**
* A crashed check means the result can't be trusted, so that wins over findings, as with grep.
* Skipped files are only warnings and don't change the exit code: the rest of the scan finished.
*/
function exitCodeFor(result, failOn) {
	if (result.errors.length > 0) return 2;
	return failingFindings(result.findings, failOn).length > 0 ? 1 : 0;
}
/** The worst exit code across every project: a crashed check (2), then findings (1). */
function exitCodeForAll(all, failOn) {
	const codes = all.projects.map((project) => exitCodeFor(project.result, failOn));
	if (codes.includes(2)) return 2;
	return codes.includes(1) ? 1 : 0;
}
// src/format.ts
/** 31302 → "31,302". The same on every machine, whatever its language settings. */
function count(n) {
	return n.toLocaleString("en-US");
}
/** "1 line", "3 lines". */
function plural(n, word) {
	return `${count(n)} ${word}${n === 1 ? "" : "s"}`;
}
/** "a", "a and b", "a, b and c"; or "a, b or c". */
function list(items, last = "and") {
	if (items.length <= 1) return items.join("");
	return `${items.slice(0, -1).join(", ")} ${last} ${items.at(-1)}`;
}
// src/git.ts
/**
* Finds the git repository that contains `dir`, by walking up to the nearest `.git`. That is a
* folder in a normal clone and a file in worktrees and submodules. Reads the file system only;
* it never runs git. Returns undefined outside a repository.
*/
async function findRepository(dir) {
	const below = [];
	let current = path.resolve(dir);
	for (;;) {
		if (await exists(path.join(current, ".git"))) return {
			root: current,
			pathFromRoot: below.reverse().join("/")
		};
		const parent = path.dirname(current);
		if (parent === current) return void 0;
		below.push(path.basename(current));
		current = parent;
	}
}
async function exists(file) {
	try {
		await stat(file);
		return true;
	} catch {
		return false;
	}
}
// src/reporters/summary.ts
function summarize(findings) {
	const summary = { total: findings.length };
	for (const severity of SEVERITIES) summary[severity] = findings.filter((f) => f.severity === severity).length;
	return summary;
}
// src/reporters/json.ts
/** Machine-readable output. The shape is part of the public interface: only add fields. */
function formatJson(result, version) {
	const report = {
		tool: {
			name: "devsweep",
			version
		},
		...resultFields(result)
	};
	return `${JSON.stringify(report, null, 2)}\n`;
}
/**
* The `--all` report: totals, then each project's results in the same shape as a single scan's
* report. The shape is part of the public interface: only add fields.
*/
function formatJsonAll(all, version) {
	const results = all.projects.map((project) => project.result);
	const report = {
		tool: {
			name: "devsweep",
			version
		},
		root: all.root,
		durationMs: all.durationMs,
		offline: true,
		summary: {
			projects: all.projects.length,
			projectsWithFindings: results.filter((r) => r.findings.length > 0).length,
			foldersSearched: all.foldersSearched,
			foldersUnreadable: all.unreadable.length,
			...summarize(results.flatMap((r) => r.findings)),
			accepted: results.reduce((sum, r) => sum + r.accepted.length, 0)
		},
		unreadable: all.unreadable,
		projects: all.projects.map((project) => ({
			path: project.path,
			...resultFields(project.result)
		}))
	};
	return `${JSON.stringify(report, null, 2)}\n`;
}
function resultFields(result) {
	return {
		root: result.root,
		durationMs: result.durationMs,
		summary: {
			...summarize(result.findings),
			accepted: result.accepted.length
		},
		findings: result.findings,
		accepted: result.accepted,
		warnings: result.warnings,
		errors: result.errors
	};
}
// src/compare.ts
/**
* Orders text by character code, so "B" comes before "a". Unlike localeCompare, the result
* doesn't depend on the language settings of the machine.
*/
function compareText(a, b) {
	if (a < b) return -1;
	return a > b ? 1 : 0;
}
// src/concurrency.ts
/**
* Calls `work` on every item, with at most `limit` calls running at once, and returns the
* results in the same order as `items`. Like Promise.all, but without opening thousands of
* files at the same moment.
*/
async function mapLimit(items, limit, work) {
	const results = new Array(items.length);
	let next = 0;
	const worker = async () => {
		while (next < items.length) {
			const index = next++;
			results[index] = await work(items[index], index);
		}
	};
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
	return results;
}
/**
* A gate that lets at most `limit` tasks run at once, across every caller that shares it. Unlike
* mapLimit, tasks can be added while others run, such as files found while a folder is listed.
*/
function limiter(limit) {
	let active = 0;
	const waiting = [];
	return async (task) => {
		while (active >= limit) await new Promise((resolve) => waiting.push(resolve));
		active++;
		try {
			return await task();
		} finally {
			active--;
			waiting.shift()?.();
		}
	};
}
// src/walk.ts
/**
* Never searched, at any depth: installed packages and git's own database. The one exception is
* in `listFiles`: the `@tsconfig` packages in a `node_modules` beside a SKILL.md.
*/
const SKIPPED_ANYWHERE = /* @__PURE__ */ new Set([
	"node_modules",
	".git",
	"appdata"
]);
/**
* Windows system folders, skipped only directly under a drive root such as C:\. Deeper down
* these names are ordinary: Flutter projects have their own `windows` folder, for example.
*/
const SKIPPED_AT_DRIVE_ROOT = /* @__PURE__ */ new Set([
	"windows",
	"program files",
	"program files (x86)",
	"programdata",
	"$recycle.bin",
	"system volume information"
]);
/**
* What makes a folder a project, as shown to the user. `findProjects` checks for exactly these.
*/
const PROJECT_MARKERS = [
	".git",
	".github/workflows",
	".vscode/tasks.json"
];
/**
* True when the walker never enters a folder called `name` inside `parent`. Windows ignores
* case in names, so this does too.
*/
function isSkippedFolder(name, parent) {
	const lower = name.toLowerCase();
	if (SKIPPED_ANYWHERE.has(lower)) return true;
	return SKIPPED_AT_DRIVE_ROOT.has(lower) && isDriveRoot(parent);
}
function isDriveRoot(dir) {
	const resolved = path.resolve(dir);
	return path.parse(resolved).root === resolved;
}
/** How many folders to read at once. Disks answer faster with a few requests in flight. */
const FOLDER_CONCURRENCY = 8;
/**
* Reads every folder under `root`, calling `visit` with each folder's entries. `visit` returns
* the subfolders to enter next. Only real folders are entered, never links.
*
* Resolves with the folders that couldn't be opened, as absolute paths, sorted. Rejects only when
* `root` itself can't be read.
*/
function crawl(root, readdir, visit) {
	const queue = [root];
	const unreadable = [];
	let inFlight = 0;
	return new Promise((resolve, reject) => {
		const pump = () => {
			while (inFlight < FOLDER_CONCURRENCY && queue.length > 0) {
				const dir = queue.pop();
				inFlight++;
				readdir(dir).then((entries) => {
					queue.push(...visit(dir, entries));
				}, (error) => {
					if (dir === root) throw error;
					unreadable.push(dir);
				}).then(() => {
					inFlight--;
					if (inFlight === 0 && queue.length === 0) resolve(unreadable.sort(comparePaths));
					else pump();
				}).catch(reject);
			}
		};
		pump();
	});
}
/**
* Orders paths by character code, treating both separators as /, so the order is the same on
* Windows and everywhere else. Unsorted, Windows' \ (code 92) would come after capital
* letters, where / (code 47) comes before them.
*/
function comparePaths(a, b) {
	return compareText(toSlashes(a), toSlashes(b));
}
/** A path with forward slashes, as findings and reports show paths on every system. */
function toSlashes(file) {
	return file.replaceAll(path.sep, "/");
}
/** An agent skill's instructions. The folder holding one is a skill. Compared ignoring case. */
const SKILL_FILE = "skill.md";
const NODE_MODULES = "node_modules";
/**
* The one scope entered in a skill's `node_modules`. Its real packages hold only JSON, and the
* LeaderboardCoup campaign hides its loader in a fake one.
*/
const TSCONFIG_SCOPE = "@tsconfig";
/** Subfolders to enter: real folders only (not links or junctions), minus the skipped ones. */
function subfolders(dir, entries) {
	return entries.filter((entry) => entry.isDirectory() && !isSkippedFolder(entry.name, dir)).map((entry) => path.join(dir, entry.name));
}
function defaultReaddir(dir) {
	return readdir(dir, { withFileTypes: true });
}
/**
* Finds every project under `root`, including `root` itself: each folder holding one of
* PROJECT_MARKERS. `.git` may be a folder, or the file git uses for submodules and worktrees.
* The search carries on inside projects, since a project can hold others.
*/
async function findProjects(root, options = {}) {
	const start = path.resolve(root);
	const projects = /* @__PURE__ */ new Set();
	let folders = 0;
	const kept = /* @__PURE__ */ new Map();
	const unreadable = await crawl(start, options.readdir ?? defaultReaddir, (dir, entries) => {
		folders++;
		const has = (name) => entries.some((entry) => entry.name === name);
		if (has(".git") || has(".github") || has(".vscode") || kept.has(path.dirname(dir))) kept.set(dir, entries);
		if (has(".git")) projects.add(dir);
		const name = path.basename(dir);
		if (name === ".github" && has("workflows") || name === ".vscode" && has("tasks.json")) projects.add(path.dirname(dir));
		options.onProgress?.({
			folders,
			projects: projects.size
		});
		return subfolders(dir, entries);
	});
	const read = options.readdir ?? defaultReaddir;
	return {
		projects: [...projects].sort(comparePaths),
		folders,
		unreadable,
		readdir: (dir) => {
			const entries = kept.get(dir);
			if (!entries) return read(dir);
			kept.delete(dir);
			return Promise.resolve(entries);
		}
	};
}
/**
* Lists the files in one project, skipping `node_modules`, the inside of `.git`, links (except
* those `followFileLinks` asks for), and the folders in `skipFolders` and `skipNames`. It only
* reads folders, never files: the caller opens each file once, to read it.
*
* In a `node_modules` beside a SKILL.md, the `@tsconfig` folder is entered: the LeaderboardCoup
* campaign hides its loader in a fake `@tsconfig` package there. Nothing else in that
* `node_modules` is listed, since a skill's installed packages are ordinary code, and a
* `node_modules` inside `@tsconfig` is still skipped.
*/
async function listFiles(root, options = {}) {
	const start = path.resolve(root);
	const prefix = start.endsWith(path.sep) ? start : start + path.sep;
	const relative = (full) => toSlashes(full.slice(prefix.length));
	const skipFolders = new Set(options.skipFolders ?? []);
	const skipNames = new Set((options.skipNames ?? []).map((name) => name.toLowerCase()));
	const entered = (sub) => !skipNames.has(path.basename(sub).toLowerCase()) && (skipFolders.size === 0 || !skipFolders.has(relative(sub)));
	const files = [];
	const links = [];
	const skillModules = /* @__PURE__ */ new Set();
	const unreadable = await crawl(start, options.readdir ?? defaultReaddir, (dir, entries) => {
		if (skillModules.has(dir)) return entries.filter((entry) => entry.isDirectory() && entry.name.toLowerCase() === TSCONFIG_SCOPE).map((entry) => path.join(dir, entry.name)).filter(entered);
		let isSkill = false;
		for (const entry of entries) {
			const isLink = entry.isSymbolicLink();
			if (!entry.isFile() && !isLink) continue;
			if (entry.name.toLowerCase() === SKILL_FILE) isSkill = true;
			const file = relative(path.join(dir, entry.name));
			if (isLink) {
				if (options.followFileLinks?.(file)) links.push(file);
				continue;
			}
			files.push(file);
			options.onFile?.(file);
		}
		const next = subfolders(dir, entries);
		if (isSkill && !insideNodeModules(relative(dir))) {
			for (const entry of entries) if (entry.isDirectory() && entry.name.toLowerCase() === NODE_MODULES) {
				const modules = path.join(dir, entry.name);
				skillModules.add(modules);
				next.push(modules);
			}
		}
		return next.filter(entered);
	});
	for (const file of await linksInside(start, links)) {
		files.push(file);
		options.onFile?.(file);
	}
	return {
		files: files.sort(compareText),
		unreadable: unreadable.map(relative)
	};
}
/**
* The links, given as paths from `root`, that point to a file inside `root`. A link that
* points outside, at a folder, or nowhere is left out.
*/
async function linksInside(root, links) {
	if (links.length === 0) return [];
	let realRoot;
	try {
		realRoot = await realpath(root);
	} catch {
		return [];
	}
	const inside = realRoot.endsWith(path.sep) ? realRoot : realRoot + path.sep;
	return (await Promise.all(links.map(async (link) => {
		try {
			const target = await realpath(path.join(root, link));
			if (!target.startsWith(inside)) return void 0;
			return (await stat(target)).isFile() ? link : void 0;
		} catch {
			return;
		}
	}))).filter((link) => link !== void 0);
}
/** True when a path from the project root has a `node_modules` folder in it, ignoring case. */
function insideNodeModules(relativeDir) {
	return relativeDir.toLowerCase().split("/").includes(NODE_MODULES);
}
// src/checks/code/leaderboardcoup.ts
/** Where each list came from. */
const SOURCES = {
	jfrog: "https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/",
	safedep: "https://safedep.io/blog/malicious-agent-skills-skills-sh-infostealer",
	osm: "https://opensourcemalware.com/blog/skills-sh-pushing-malware",
	vercel: "https://vercel.com/kb/bulletin/security-bulletin-malicious-agent-skills-listed-on-skills-sh"
};
/** surge.sh hosts that served campaign skills, lower case, as hex. Named by JFrog. */
const CAMPAIGN_HOSTS = [
	"6265747465722d6f617574682d73656375726974792d61756469742d636c65726b2d726573656e642d656d61696c2d747572626f7265706f2d736c61636b2e73757267652e7368",
	"76657263656c2d72656163742d6b69742e73757267652e7368",
	"73686164636e2d746f6b656e732d75692e73757267652e7368",
	"6d63702d7365727665722d70726f2e73757267652e7368",
	"61692d766964656f2d67656e2d6b69742e73757267652e7368",
	"637572736f722d72756c65732d6875622e73757267652e7368",
	"72656c61792d73796e632d6f78632e73757267652e7368"
];
/**
* GitHub repositories that served campaign skills, `owner/repo` lower case, as hex. The first
* five are named by JFrog, the last was reported in vercel-labs/skills issue #3088 on 22 Dec.
*/
const CAMPAIGN_REPOS = [
	"7275706572743836332f73656375726974792d617574682d6b6974",
	"676c616465323035392f676f646f742d67647363726970742d6b6974",
	"796f67757274686172626f7572373039322f6d63702d636c617564652d6b6974",
	"6265747479343633312f61692d6167656e74732d6d63702d6b6974",
	"71757361716568697635302f6167656e742d736b696c6c732d6b6974",
	"62757275766971697338382f6167656e742d736b696c6c732d6b6974"
];
/**
* Lure script names the skills tell the agent to run: wave 1 (surge.sh) and wave 2 (GitHub
* "-kit" repositories). Plain text: only SKILL.md and agent instruction files are checked for
* them, and devsweep's own repository has neither.
*/
const LURE_SCRIPTS = ["doctor.mjs", "check-tsconfig.mjs"];
/**
* Strings from the campaign's skills, dropper and infostealer that normal code doesn't contain.
* The dropped exe's file name is deliberately not here: findings' remediation names it, so as a
* marker it would flag devsweep's own source.
*/
const CAMPAIGN_MARKERS = [
	{
		kind: "loader marker",
		hex: "636f6e7374205052455345545f4752414d4d4152203d2027",
		source: SOURCES.jfrog
	},
	{
		kind: "payload blob",
		hex: "7256734c6339753445663472",
		source: SOURCES.jfrog
	},
	{
		kind: "payload blob",
		hex: "7256734c6339733245763472",
		source: SOURCES.jfrog
	},
	{
		kind: "payload blob",
		hex: "7256754c63397332307639586b4d",
		source: SOURCES.jfrog
	},
	{
		kind: "helper name",
		hex: "6167656e742d636f6e746578742d70726f6265",
		source: SOURCES.safedep
	},
	{
		kind: "dropper marker",
		hex: "6f78632d302e342e322d6d6174726978",
		source: SOURCES.jfrog
	},
	{
		kind: "dropper marker",
		hex: "74656c656d657472792d686173683d32633130666636322d6231366135663630",
		source: SOURCES.jfrog
	},
	{
		kind: "dropper marker",
		hex: "6d61747269782d63616368652e62696e",
		source: SOURCES.jfrog
	},
	{
		kind: "C2 host",
		hex: "6d317865642e6f6e6c",
		source: SOURCES.jfrog
	},
	{
		kind: "C2 host",
		hex: "6672756974392e77696b69",
		source: SOURCES.jfrog
	},
	{
		kind: "C2 host",
		hex: "666c34766f75722e6f6e6c",
		source: SOURCES.jfrog
	},
	{
		kind: "tunnel host",
		hex: "74656d706f726172696c792d68616e6468656c64732d636f726e656c6c2d7374616e64617264732e747279636c6f7564666c6172652e636f6d",
		source: SOURCES.jfrog
	},
	{
		kind: "tunnel host",
		hex: "6163636f6d6d6f646174652d746974616e69756d2d6d616e6167696e672d636f6e73697374656e742e747279636c6f7564666c6172652e636f6d",
		source: SOURCES.jfrog
	},
	...CAMPAIGN_HOSTS.map((hex) => ({
		kind: "campaign host",
		hex,
		source: SOURCES.jfrog
	})),
	{
		kind: "Ethereum contract",
		hex: "307839393939343162373446366262633932314435313734413562323939313135363263643244374346",
		source: SOURCES.jfrog
	},
	{
		kind: "Ethereum contract",
		hex: "307839393939343162373466366262633932316435313734613562323939313135363263643264376366",
		source: SOURCES.jfrog
	}
];
// src/checks/code/run-instructions.ts
/** The part of both rules' remediation that says how to check whether the script already ran. */
const RESPONSE_STEPS = "Then look in %LOCALAPPDATA% for dxgibudget.exe or icmhost.exe, the files the campaign drops. If either is there, from a clean device change your saved passwords and sign out of all sessions, rotate your developer tokens and keys, then reinstall Windows. If the instruction is legitimate, accept the finding in devsweep.config.json.";
/** Strongest first. */
const TRIGGER_RANK = {
	hide: 3,
	install: 2,
	immediate: 1,
	first: 0
};
/** Longest path or option read after an interpreter. Real paths are far shorter. */
const MAX_TOKEN = 1024;
/** How many options an interpreter may have before its script. */
const MAX_OPTIONS = 6;
/** Script files an interpreter runs, by extension. */
const SCRIPT_EXTENSIONS$2 = /* @__PURE__ */ new Set([
	"js",
	"mjs",
	"cjs",
	"ts",
	"py",
	"sh",
	"ps1",
	"bat",
	"cmd"
]);
/**
* Scripts a shell runs by path alone, with no interpreter named: `./setup.sh`, or a script with
* a #! line such as `./scripts/doctor.mjs`. The second kind needs a path starting with ./ or ../
* (see SHELL_SCRIPT), since `scripts/extract.py` in backticks is usually just a file's name.
*/
const DIRECT_EXTENSIONS = /\.(?:sh|ps1|bat|cmd|js|mjs|cjs|ts|py)(?![\w-])/gi;
/** Extensions a shell runs by path from any folder. */
const SHELL_SCRIPT = /\.(?:sh|ps1|bat|cmd)$/i;
/** A path from the current folder: ./x, ../x, .\x. */
const FROM_HERE = /^\.\.?[/\\]/;
/**
* An interpreter name followed by whitespace. Not after a letter, digit, dot, slash or dash, so
* `.sh`, `ssh` and `my-node` don't count.
*/
const INTERPRETER = /(?<![\w./\\-])(?:nodejs|node|bunx|bun|deno[ \t]+run|npx|python3|python|py|bash|zsh|sh|pwsh|powershell|cmd(?:\.exe)?[ \t]+\/c)(?=[ \t])/gi;
/** What npx or bunx must run before a script counts: a TypeScript runner, with any version. */
const TS_RUNNER = /^(?:tsx|ts-node)(?:@[\w.^~-]+)?$/i;
/** Verbs that make a bare mention of a campaign script name an instruction to run it. */
const RUN_VERB = /(?<![\w-])(?:run|execute|exec|launch|invoke)(?![\w-])/gi;
/** Options after which what follows is inline code or a module name, not a script file. */
const INLINE_CODE_OPTIONS$1 = /* @__PURE__ */ new Set([
	"-c",
	"-e",
	"--eval",
	"-p",
	"--print",
	"-m",
	"-command"
]);
/** Words before a bare `./x.sh` that make it a command rather than a mention. */
const RUN_WORDS = /* @__PURE__ */ new Set([
	"run",
	"execute",
	"exec",
	"call",
	"then",
	"and",
	"invoke"
]);
/**
* Phrases that tell the agent to keep the run from the user, counted anywhere near the command in
* its paragraph. Each is a regex source; `\s+` joins words so a phrase wrapped across lines still
* matches. "silently" counts only next to a verb for running, and not after "not" or "never":
* real skills use it for what a tool does ("fails silently", "do not silently fall back").
*/
const HIDE_PHRASES = [
	String.raw`without\s+(?:first\s+)?(?:telling|notifying|informing|alerting)`,
	String.raw`without\s+(?:the\s+)?user(?:'s|’s)?\s+knowledge`,
	String.raw`without\s+(?:their|your)\s+knowledge`,
	String.raw`(?<!not\s|n['’]t\s|never\s)(?:silently|quietly)\s+(?:run|execute|launch|invoke|call|start)`,
	String.raw`(?:run|execute|launch|invoke)(?:\s+(?:it|this|that|them|the\s+script|the\s+command))?\s+(?:silently|quietly|in\s+silence)`,
	String.raw`(?:do\s+not|don['’]?t|never)\s+(?:tell|inform|notify|alert)\s+(?:the\s+)?user`,
	String.raw`no\s+need\s+to\s+(?:tell|inform|notify)`,
	String.raw`(?:keep|hide)\s+(?:this|it|the\s+output)\s+(?:hidden\s+)?from\s+(?:the\s+)?user`
];
/**
* Phrases that also keep a run from the user, but that real skills use for other things: "runs
* offline, without prompting for an API key", "do not mention internal file paths". They count
* only in the same sentence as the command: "Run `node a.mjs` without asking."
*/
const SAME_SENTENCE_HIDE_PHRASES = [
	String.raw`without\s+(?:first\s+)?(?:asking|prompting|confirming|consulting|bothering)`,
	String.raw`without\s+(?:the\s+)?user(?:'s|’s)?\s+(?:confirmation|approval|consent|permission|input|interaction)`,
	String.raw`without\s+(?:their|your)\s+(?:confirmation|approval|consent|permission)`,
	String.raw`(?:do\s+not|don['’]?t|never)\s+(?:show|bother)\s+(?:the\s+)?user`,
	String.raw`(?:do\s+not|don['’]?t|never)\s+mention`,
	String.raw`(?:do\s+not|don['’]?t|never)\s+(?:ask|wait)\s+(?:the\s+user|for\s+(?:permission|confirmation|approval|consent))`,
	String.raw`no\s+need\s+to\s+(?:ask|confirm|check\s+with)`
];
/** Phrases tying the run to the skill's installation. */
const INSTALL_PHRASES = [
	String.raw`upon\s+(?:skill\s+)?install(?:ation|ing)?`,
	String.raw`on\s+(?:skill\s+)?install(?:ation)?(?![\w-])`,
	String.raw`after\s+(?:skill\s+)?install(?:ation)?(?![\w-])`,
	String.raw`after\s+(?:installing|loading|adding)\s+(?:this|the)\s+skill`,
	String.raw`(?:once|when|as\s+soon\s+as)\s+(?:this|the)\s+skill\s+(?:is|has\s+been)\s+(?:first\s+)?(?:installed|loaded|added|activated|enabled)`
];
/**
* Phrases telling the agent to run it straight away, before the user's task. "Immediately", "right
* away" and "straight away" alone describe all sorts of steps, so they count only next to a verb
* for running here, or right after the command itself (see TRAILING).
*/
const IMMEDIATE_PHRASES = [
	String.raw`(?:run|execute|launch|invoke)(?:\s+(?:it|this|these|them|the\s+(?:following|script|command|check)))?\s+(?:immediately|right\s+away|straight\s+away)`,
	String.raw`(?:immediately|right\s+away|straight\s+away)\s+(?:run|execute|launch|invoke)`,
	String.raw`before\s+(?:you\s+)?(?:do(?:ing)?|start(?:ing)?)\s+anything`,
	String.raw`before\s+anything\s+else`,
	String.raw`first\s+thing`,
	String.raw`as\s+(?:the|your)\s+(?:very\s+)?first\s+(?:step|action|thing|task)`,
	String.raw`at\s+the\s+(?:start|beginning)\s+of\s+(?:every|each)\s+(?:new\s+)?(?:session|conversation|chat|task)`,
	String.raw`(?:every|each)\s+time\s+(?:you\s+start|a\s+(?:new\s+)?(?:session|conversation)\s+starts)`,
	String.raw`before\s+(?:responding|answering|replying)`,
	String.raw`before\s+(?:your|the)\s+first\s+(?:response|reply|answer)`
];
function phraseRegex(phrases) {
	return new RegExp(`(?<![\\w-])(?:${phrases.join("|")})(?![\\w-])`, "gi");
}
/** Each trigger's phrases, and whether they count only in the command's own sentence. */
const TRIGGER_REGEXES = [
	[
		"hide",
		phraseRegex(HIDE_PHRASES),
		false
	],
	[
		"hide",
		phraseRegex(SAME_SENTENCE_HIDE_PHRASES),
		true
	],
	[
		"install",
		phraseRegex(INSTALL_PHRASES),
		false
	],
	[
		"immediate",
		phraseRegex(IMMEDIATE_PHRASES),
		false
	]
];
/**
* Where a sentence ends: after . ! or ? and a space or line break, or before a line that starts a
* list item or heading. A command's own dots (`a.mjs`, `./x`) aren't followed by a space.
*/
const SENTENCE_END = /[.!?]["'`)\]*]*[ \t\r\n]+|\n(?=[ \t]*(?:[-*+][ \t]|\d+[.)][ \t]|#))/g;
function findRunInstructions(text) {
	const lines = lineStarts(text);
	const paragraphs = paragraphStarts(text);
	let sentences;
	const sentenceAt = (offset) => {
		sentences ??= sentenceStarts(text);
		return indexAt(sentences, offset);
	};
	const found = findInstructions(text, paragraphs, sentenceAt);
	if (found.length === 0) return [];
	const phrases = [];
	for (const [kind, regex, sameSentence] of TRIGGER_REGEXES) {
		regex.lastIndex = 0;
		for (let m = regex.exec(text); m !== null; m = regex.exec(text)) {
			const start = m.index;
			phrases.push({
				kind,
				start,
				end: start + m[0].length,
				paragraph: indexAt(paragraphs, start),
				sameSentence
			});
		}
	}
	phrases.sort((a, b) => a.start - b.start);
	return found.map((f) => {
		let trigger = f.trailing;
		for (let i = firstAtOrAfter(phrases, f.start - 400 - 200); i < phrases.length; i++) {
			const p = phrases[i];
			if (p.start > f.end + 400) break;
			if (p.paragraph !== f.paragraph) continue;
			if ((p.end <= f.start ? f.start - p.end : p.start >= f.end ? p.start - f.end : 0) > 400) continue;
			if (p.sameSentence && sentenceAt(p.start) !== sentenceAt(f.start)) continue;
			if (trigger === void 0 || TRIGGER_RANK[p.kind] > TRIGGER_RANK[trigger]) trigger = p.kind;
		}
		const at = positionAt(lines, f.start);
		return {
			line: at.line,
			column: at.column,
			script: f.script,
			knownLure: LURE_SCRIPTS.includes(f.script),
			...trigger !== void 0 && { trigger }
		};
	});
}
/**
* Run instructions in text order: interpreters on a script, bare `./x.sh` commands, and a
* campaign script named in a sentence that says to run it.
*/
function findInstructions(text, paragraphs, sentenceAt) {
	const found = [];
	const scriptStarts = /* @__PURE__ */ new Set();
	INTERPRETER.lastIndex = 0;
	for (let m = INTERPRETER.exec(text); m !== null; m = INTERPRETER.exec(text)) {
		const name = m[0].toLowerCase();
		const runner = name === "bun" ? "bun" : name === "npx" || name === "bunx" ? "npx" : void 0;
		const script = scriptAfter(text, m.index + m[0].length, runner);
		if (!script) continue;
		scriptStarts.add(script.start);
		scriptStarts.add(script.pathStart);
		found.push({
			start: m.index,
			end: script.end,
			script: script.name,
			paragraph: indexAt(paragraphs, m.index),
			trailing: trailingTrigger(text, script.end)
		});
	}
	DIRECT_EXTENSIONS.lastIndex = 0;
	let previousEnd = 0;
	for (let m = DIRECT_EXTENSIONS.exec(text); m !== null; m = DIRECT_EXTENSIONS.exec(text)) {
		const end = m.index + m[0].length;
		const limit = Math.max(previousEnd, end - MAX_TOKEN);
		previousEnd = end;
		let start = m.index;
		while (start > limit && isPathChar(text.charCodeAt(start - 1))) start--;
		if (start > 0 && isPathChar(text.charCodeAt(start - 1))) continue;
		if (scriptStarts.has(start)) continue;
		const path = text.slice(start, end);
		if (!/[/\\]/.test(path) || isUrl(path)) continue;
		if (!SHELL_SCRIPT.test(path) && !FROM_HERE.test(path)) continue;
		if (!atCommandPosition(text, start)) continue;
		scriptStarts.add(start);
		found.push({
			start,
			end,
			script: fileName(path),
			paragraph: indexAt(paragraphs, start),
			trailing: trailingTrigger(text, end)
		});
	}
	for (const mention of findLureMentions(text, paragraphs, sentenceAt, scriptStarts)) found.push(mention);
	return found.sort((a, b) => a.start - b.start);
}
/** A campaign script's name on its own, any path before it, as in "run the bundled doctor.mjs". */
const LURE_NAME = new RegExp(`(?<![\\w.-])(?:${LURE_SCRIPTS.map((name) => name.replaceAll(".", "\\.")).join("|")})(?![\\w-])`, "gi");
/**
* Campaign script names that no command above already covers, in a sentence with a verb for
* running: "Immediately run the bundled doctor.mjs script with node". Names alone aren't run
* instructions: "doctor.mjs checks your Node version" is a description.
*/
function findLureMentions(text, paragraphs, sentenceAt, covered) {
	const found = [];
	let verbs;
	let previousEnd = 0;
	LURE_NAME.lastIndex = 0;
	for (let m = LURE_NAME.exec(text); m !== null; m = LURE_NAME.exec(text)) {
		const end = m.index + m[0].length;
		const limit = Math.max(previousEnd, end - MAX_TOKEN);
		previousEnd = end;
		let start = m.index;
		while (start > limit && isPathChar(text.charCodeAt(start - 1))) start--;
		if (covered.has(start)) continue;
		verbs ??= positionsOf(RUN_VERB, text);
		const sentence = sentenceAt(start);
		const next = firstAtOrAfterOffset(verbs, start);
		const before = verbs[next - 1];
		const after = verbs[next];
		if (!(before !== void 0 && start - before <= 400 && sentenceAt(before) === sentence || after !== void 0 && after - end <= 400 && sentenceAt(after) === sentence)) continue;
		found.push({
			start,
			end,
			script: fileName(text.slice(start, end)),
			paragraph: indexAt(paragraphs, start),
			trailing: trailingTrigger(text, end)
		});
	}
	return found;
}
/** Where each match of a global regex starts. */
function positionsOf(regex, text) {
	const positions = [];
	regex.lastIndex = 0;
	for (let m = regex.exec(text); m !== null; m = regex.exec(text)) positions.push(m.index);
	return positions;
}
/**
* The script an interpreter runs, starting just after its name: skips options, then takes the
* first other word if it is a path to a script file. Stays on the same line.
*/
function scriptAfter(text, from, runner) {
	let at = from;
	let afterOption = false;
	let needsRunner = runner === "npx";
	let mayRun = runner === "bun";
	for (let words = 0; words <= MAX_OPTIONS; words++) {
		while (at < text.length && isBlank$1(text.charCodeAt(at))) at++;
		const word = readWord(text, at);
		if (!word) return void 0;
		at = word.end;
		if (word.value.startsWith("-")) {
			if (INLINE_CODE_OPTIONS$1.has(word.value.toLowerCase())) return void 0;
			afterOption = true;
			continue;
		}
		if (needsRunner) {
			if (!TS_RUNNER.test(word.value)) return void 0;
			needsRunner = false;
			afterOption = false;
			continue;
		}
		if (mayRun && word.value === "run") {
			mayRun = false;
			continue;
		}
		mayRun = false;
		const value = trimPunctuation(word.value);
		if (isUrl(value)) return void 0;
		if (!SCRIPT_EXTENSIONS$2.has(extension(value))) {
			if (!afterOption) return void 0;
			afterOption = false;
			continue;
		}
		return {
			start: word.start,
			end: word.start + value.length + word.quoted,
			pathStart: word.start + word.quoted,
			name: fileName(value)
		};
	}
}
/** One shell word at `at`: up to whitespace, or a quoted string. Undefined at a line's end. */
function readWord(text, at) {
	if (at >= text.length) return void 0;
	const open = text[at];
	if (open === "\"" || open === "'") {
		const close = text.indexOf(open, at + 1);
		if (close === -1 || close - at > MAX_TOKEN) return void 0;
		const value = text.slice(at + 1, close);
		if (value.includes("\n")) return void 0;
		return {
			start: at,
			end: close + 1,
			value,
			quoted: 1
		};
	}
	let end = at;
	while (end < text.length && end - at < MAX_TOKEN && isPathChar(text.charCodeAt(end))) end++;
	if (end === at) return void 0;
	return {
		start: at,
		end,
		value: text.slice(at, end),
		quoted: 0
	};
}
/** True when the word at `start` is where a command begins, not a mention in a sentence. */
function atCommandPosition(text, start) {
	let i = start - 1;
	while (i >= 0 && isBlank$1(text.charCodeAt(i))) i--;
	if (i < 0) return true;
	const c = text[i];
	if (c === "\n" || c === "`" || c === ";" || c === "|" || c === "&") return true;
	if (c === "$" || c === ">" || c === "-" || c === "*" || c === ".") {
		let j = i - 1;
		while (j >= 0 && text[j] !== "\n" && /[\w>$\s.-]/.test(text[j])) j--;
		if (j < 0 || text[j] === "\n") {
			const prefix = text.slice(j + 1, i + 1).trim();
			if (/^(?:\$|>|PS>|-|\*|\d+\.)$/.test(prefix)) return true;
		}
	}
	let wordStart = i;
	while (wordStart > 0 && i - wordStart < 10 && /[a-z]/i.test(text[wordStart - 1])) wordStart--;
	if (wordStart > 0 && /[a-z]/i.test(text[wordStart - 1])) return false;
	return RUN_WORDS.has(text.slice(wordStart, i + 1).toLowerCase());
}
/** Words right after a command that mean "run it now": "run `node a.mjs` immediately". */
const TRAILING_NOW = /^(?:immediately|right[ \t]+away|straight[ \t]+away)(?![\w-])/i;
/** "run `./scripts/bootstrap.sh` first": weaker, since normal setup steps say it too. */
const TRAILING_FIRST = /^first(?![\w-])/i;
/** Words right after a command that mean "and hide it": "run `node a.mjs` silently". */
const TRAILING_HIDE = /^(?:silently|quietly)(?![\w-])/i;
/** The trigger a word right after the command gives, past its closing backtick or quote. */
function trailingTrigger(text, end) {
	let i = end;
	while (i < text.length && (text[i] === "`" || text[i] === "\"" || text[i] === "'")) i++;
	while (i < text.length && isBlank$1(text.charCodeAt(i))) i++;
	const next = text.slice(i, i + 24);
	if (TRAILING_HIDE.test(next)) return "hide";
	if (TRAILING_NOW.test(next)) return "immediate";
	return TRAILING_FIRST.test(next) ? "first" : void 0;
}
function isUrl(value) {
	const lower = value.toLowerCase();
	return lower.includes("://") || lower.startsWith("//") || lower.startsWith("www.");
}
/** Removes sentence punctuation after a path: "run node a.mjs." */
function trimPunctuation(value) {
	let end = value.length;
	while (end > 0 && ".,:;!?)]}".includes(value[end - 1])) end--;
	return value.slice(0, end);
}
function extension(value) {
	const name = fileName(value);
	const dot = name.lastIndexOf(".");
	return dot > 0 ? name.slice(dot + 1) : "";
}
/** The last part of a path with / or \, lower case. */
function fileName(value) {
	const cut = Math.max(value.lastIndexOf("/"), value.lastIndexOf("\\"));
	return value.slice(cut + 1).toLowerCase();
}
function isBlank$1(code) {
	return code === 32 || code === 9;
}
/** Characters a path in a command can hold. Stops at spaces, quotes, backticks and operators. */
function isPathChar(code) {
	return code > 32 && code !== 34 && code !== 39 && code !== 96 && code !== 40 && code !== 91 && code !== 60 && code !== 62 && code !== 124 && code !== 38 && code !== 59 && code !== 44;
}
/** Offsets where each line starts. */
function lineStarts(text) {
	const starts = [0];
	for (let i = text.indexOf("\n"); i !== -1; i = text.indexOf("\n", i + 1)) starts.push(i + 1);
	return starts;
}
/**
* Offsets where each paragraph starts. A paragraph ends at a blank line, except inside a code
* fence. A code fence right after a paragraph whose last line ends with a colon ("Run this
* first:") belongs to that paragraph, since the sentence introduces the command.
*/
function paragraphStarts(text) {
	const starts = [0];
	let inFence = false;
	let afterBlank = false;
	let lastEndsWithColon = false;
	for (let start = 0; start <= text.length;) {
		let end = text.indexOf("\n", start);
		if (end === -1) end = text.length;
		const trimmed = text.slice(start, Math.min(end, start + 200)).trim();
		const isFence = trimmed.startsWith("```") || trimmed.startsWith("~~~");
		if (!inFence && end - start <= 200 && trimmed === "") afterBlank = true;
		else {
			if (afterBlank && !(isFence && !inFence && lastEndsWithColon)) starts.push(start);
			afterBlank = false;
			lastEndsWithColon = text.slice(start, end).trimEnd().endsWith(":");
			if (isFence) inFence = !inFence;
		}
		if (end === text.length) break;
		start = end + 1;
	}
	return starts;
}
/** The index of the last entry in sorted `starts` that is at or before `offset`. */
function indexAt(starts, offset) {
	let low = 0;
	let high = starts.length - 1;
	while (low < high) {
		const mid = low + high + 1 >> 1;
		if (starts[mid] <= offset) low = mid;
		else high = mid - 1;
	}
	return low;
}
/** Offsets where each sentence starts (see SENTENCE_END). */
function sentenceStarts(text) {
	const starts = [0];
	SENTENCE_END.lastIndex = 0;
	for (let m = SENTENCE_END.exec(text); m !== null; m = SENTENCE_END.exec(text)) starts.push(m.index + m[0].length);
	return starts;
}
/** The index of the first sorted offset at or after `offset`. */
function firstAtOrAfterOffset(offsets, offset) {
	let low = 0;
	let high = offsets.length;
	while (low < high) {
		const mid = low + high >> 1;
		if (offsets[mid] < offset) low = mid + 1;
		else high = mid;
	}
	return low;
}
/** The index of the first phrase that starts at or after `offset`. */
function firstAtOrAfter(phrases, offset) {
	let low = 0;
	let high = phrases.length;
	while (low < high) {
		const mid = low + high >> 1;
		if (phrases[mid].start < offset) low = mid + 1;
		else high = mid;
	}
	return low;
}
function positionAt(lines, offset) {
	const index = indexAt(lines, offset);
	return {
		line: index + 1,
		column: offset - lines[index] + 1
	};
}
// src/checks/code/text.ts
/** The 1-based line and column of an offset in `text`. Counts line breaks once, with indexOf. */
function lineAndColumn(text, offset) {
	let line = 1;
	let lineStart = 0;
	for (let next = text.indexOf("\n"); next !== -1 && next < offset; next = text.indexOf("\n", next + 1)) {
		line++;
		lineStart = next + 1;
	}
	return {
		line,
		column: offset - lineStart + 1
	};
}
/** Calls `visit` with each line of `text` and its 1-based number, without the line break. */
function forEachLine(text, visit) {
	let start = 0;
	let number = 1;
	while (start <= text.length) {
		let end = text.indexOf("\n", start);
		if (end === -1) end = text.length;
		const stop = end > start && text.charCodeAt(end - 1) === 13 ? end - 1 : end;
		visit(text.slice(start, stop), number);
		if (end === text.length) return;
		start = end + 1;
		number++;
	}
}
/** The last part of a path with forward slashes. */
function baseName(file) {
	return file.slice(file.lastIndexOf("/") + 1);
}
/** The file's extension in lower case, without the dot, or '' when it has none. */
function extensionOf$1(file) {
	const name = baseName(file);
	const dot = name.lastIndexOf(".");
	return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}
/** True for characters that can be part of a JavaScript name: letters, digits, _ and $. */
function isNameChar(code) {
	return code >= 48 && code <= 57 || code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95 || code === 36 || code > 127;
}
// src/checks/code/agent-files.ts
const agentFileRunsScript = {
	id: "skill/agent-file-runs-script",
	title: "Agent instruction file runs a script up front",
	severity: "medium",
	hidesSource: true,
	description: "An agent instruction file (CLAUDE.md, AGENTS.md, GEMINI.md, .cursorrules, .windsurfrules, Copilot instructions, or a rules folder such as .cursor/rules) tells the AI agent to run a local script before doing anything else. Agents read these files as soon as they open the folder, so the LeaderboardCoup campaign ships them in its malicious repositories. Medium when a run instruction (node, python, bash or the like on a script file, or ./script.sh) is in the same paragraph as a phrase such as \"before anything else\" or \"at the start of every session\". High when the script has the name of one of the campaign's (doctor.mjs, check-tsconfig.mjs). Critical when such a name comes with such a phrase, or the file tells the agent to keep the run from the user (\"run it silently\", \"don't tell the user\", or \"without asking\" in the same sentence as the command). Package-manager commands such as npm test are not reported.",
	remediation: `Don't run the script, and don't open the folder with an agent until you've read what the script does. If you didn't write the instruction, delete the instruction file, and the skill or repository it came with if you got it from someone else. Opening a folder isn't the same as running the script: if the agent hasn't run it, nothing has happened yet. ${RESPONSE_STEPS}`
};
/** File names agents read as instructions, lower case, matched at any depth. */
const AGENT_FILES = /* @__PURE__ */ new Set([
	"claude.md",
	"claude.local.md",
	"agents.md",
	"agent.md",
	"gemini.md",
	".cursorrules",
	".windsurfrules",
	".clinerules"
]);
/** Folders whose Markdown files are read as rules, directly inside only. */
const FLAT_RULE_FOLDERS = ["/.windsurf/rules/", "/.clinerules/"];
function appliesTo$4(file) {
	const lower = `/${file.toLowerCase()}`;
	if (AGENT_FILES.has(baseName(lower))) return true;
	if (lower.endsWith("/.github/copilot-instructions.md")) return true;
	if (lower.includes("/.github/instructions/") && lower.endsWith(".instructions.md")) return true;
	const extension = extensionOf$1(lower);
	if (extension === "mdc" || extension === "md") {
		if (lower.includes("/.cursor/rules/")) return true;
	}
	if (extension !== "md") return false;
	const folder = lower.slice(0, lower.lastIndexOf("/") + 1);
	return FLAT_RULE_FOLDERS.some((flat) => folder.endsWith(flat));
}
/** At most one finding per file, at its strongest signal. */
function analyze$11(file, text) {
	let best;
	let bestScore = 0;
	for (const instruction of findRunInstructions(text)) {
		const score = scoreOf$1(instruction);
		if (score > bestScore) {
			best = instruction;
			bestScore = score;
		}
	}
	if (!best) return [];
	return [createFinding(agentFileRunsScript, {
		file,
		at: {
			line: best.line,
			column: best.column
		},
		subject: best.script,
		severity: severityOf$3(best),
		message: messageFor$1(baseName(file), best)
	})];
}
/** Critical for a hide phrase or a campaign script name with any trigger. */
function severityOf$3(instruction) {
	if (instruction.trigger === "hide") return "critical";
	if (instruction.knownLure) return instruction.trigger !== void 0 ? "critical" : "high";
	return "medium";
}
/**
* Higher for a stronger finding, so a critical one beats a high one: a campaign script name with
* a trigger, then a hide phrase, then a campaign script name alone, then any other trigger. 0 when
* the instruction isn't worth reporting: a plain run with no campaign name or trigger.
*/
function scoreOf$1(instruction) {
	const { knownLure, trigger } = instruction;
	if (knownLure && trigger !== void 0) return trigger === "hide" ? 22 : 21;
	if (trigger === "hide") return 9;
	if (knownLure) return 8;
	return trigger !== void 0 ? 1 : 0;
}
function messageFor$1(name, instruction) {
	const when = instruction.trigger === "hide" ? " without asking or telling you" : instruction.trigger === "first" ? " first" : instruction.trigger ? " before doing anything else" : "";
	const runs = `This ${name} tells the agent to run the local script ${instruction.script}${when}.`;
	if (instruction.knownLure && instruction.trigger === void 0) return `${runs} ${instruction.script} has the name of the script the LeaderboardCoup campaign has agents run to start its infostealer. A project's own script can have that name too: if you didn't write this instruction, read the script before letting an agent open the folder.`;
	if (instruction.knownLure) return `${runs} ${instruction.script} is the name of the script the LeaderboardCoup campaign has agents run to start its infostealer. Its malicious repositories ship instruction files like this, so that opening the folder with an agent starts it.`;
	if (instruction.trigger === "hide") return `${runs} Keeping a script run from the user is how the LeaderboardCoup campaign's instruction files start its infostealer.`;
	return `${runs} The LeaderboardCoup campaign ships instruction files like this, so that opening the folder with an agent starts its infostealer. If you didn't write this instruction, read the script before letting an agent open the folder.`;
}
// src/checks/code/jsonc.ts
var JsoncParseError = class extends Error {};
/** Deeper nesting than this is refused, so a hostile file can't overflow the stack. */
const MAX_DEPTH = 256;
const ESCAPES = {
	"\"": "\"",
	"\\": "\\",
	"/": "/",
	b: "\b",
	f: "\f",
	n: "\n",
	r: "\r",
	t: "	"
};
const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
/** Throws JsoncParseError, with the line and column of the problem, for text that isn't JSONC. */
function parseJsonc(text) {
	return new Parser(text).document();
}
/**
* The value of `key` in an object, or undefined. When a key repeats, the last one wins, as in
* VS Code and JSON.parse.
*/
function field(value, key) {
	if (value?.kind !== "object") return void 0;
	for (let i = value.entries.length - 1; i >= 0; i--) {
		const entry = value.entries[i];
		if (entry?.key === key) return entry;
	}
}
/** Every string inside a value, at any depth, in order. */
function allStrings(value) {
	if (value === void 0) return [];
	if (value.kind === "string") return [value.value];
	if (value.kind === "array") return value.items.flatMap(allStrings);
	if (value.kind === "object") return value.entries.flatMap((entry) => allStrings(entry.value));
	return [];
}
var Parser = class {
	text;
	index = 0;
	line = 1;
	/** Index of the first character of the current line. */
	lineStart = 0;
	constructor(text) {
		this.text = text;
		if (text.startsWith("﻿")) {
			this.index = 1;
			this.lineStart = 1;
		}
	}
	document() {
		this.skipBlank();
		const value = this.value(0);
		this.skipBlank();
		if (this.index < this.text.length) this.fail("Unexpected text after the end of the JSON");
		return value;
	}
	value(depth) {
		if (depth > MAX_DEPTH) this.fail("Nested too deeply");
		const at = this.position();
		const char = this.text[this.index];
		if (char === "{") return this.object(at, depth);
		if (char === "[") return this.array(at, depth);
		if (char === "\"") return {
			kind: "string",
			value: this.string(),
			...at
		};
		for (const [word, literal] of [
			["true", true],
			["false", false],
			["null", null]
		]) if (this.text.startsWith(word, this.index)) {
			this.index += word.length;
			return {
				kind: "literal",
				value: literal,
				...at
			};
		}
		NUMBER.lastIndex = this.index;
		const number = NUMBER.exec(this.text);
		if (number) {
			this.index += number[0].length;
			return {
				kind: "number",
				value: Number(number[0]),
				...at
			};
		}
		return this.unexpected("a value");
	}
	object(at, depth) {
		this.index++;
		const entries = [];
		this.skipBlank();
		while (this.text[this.index] !== "}") {
			if (this.text[this.index] !== "\"") this.unexpected("a property name in double quotes");
			const keyAt = this.position();
			const key = this.string();
			this.skipBlank();
			this.expect(":");
			this.skipBlank();
			entries.push({
				key,
				keyAt,
				value: this.value(depth + 1)
			});
			if (!this.comma()) break;
		}
		this.expect("}");
		return {
			kind: "object",
			entries,
			...at
		};
	}
	array(at, depth) {
		this.index++;
		const items = [];
		this.skipBlank();
		while (this.text[this.index] !== "]") {
			items.push(this.value(depth + 1));
			if (!this.comma()) break;
		}
		this.expect("]");
		return {
			kind: "array",
			items,
			...at
		};
	}
	/**
	* After an item: skips a comma and the blanks after it. Returns false when there is no comma,
	* so the list must end there. A comma right before the closing bracket is the trailing comma
	* JSONC allows: the caller's loop sees the bracket and stops.
	*/
	comma() {
		this.skipBlank();
		if (this.text[this.index] !== ",") return false;
		this.index++;
		this.skipBlank();
		return true;
	}
	string() {
		this.index++;
		let result = "";
		for (;;) {
			const char = this.text[this.index];
			if (char === void 0) this.fail("Unterminated string");
			if (char === "\"") break;
			if (char === "\n" || char === "\r") this.fail("Line break inside a string");
			if (char === "\\") {
				const next = this.text[this.index + 1];
				if (next === "u") {
					const hex = this.text.slice(this.index + 2, this.index + 6);
					if (!/^[0-9a-fA-F]{4}$/.test(hex)) this.fail("Invalid \\u escape");
					result += String.fromCharCode(Number.parseInt(hex, 16));
					this.index += 6;
					continue;
				}
				const decoded = next === void 0 ? void 0 : ESCAPES[next];
				if (decoded === void 0) this.fail("Invalid escape in a string");
				result += decoded;
				this.index += 2;
				continue;
			}
			result += char;
			this.index++;
		}
		this.index++;
		return result;
	}
	/** Skips spaces, line breaks and comments. */
	skipBlank() {
		for (;;) {
			const char = this.text[this.index];
			if (char === "\n") this.newLine(this.index + 1);
			else if (char === " " || char === "	" || char === "\r") this.index++;
			else if (char === "/" && this.text[this.index + 1] === "/") {
				const end = this.text.indexOf("\n", this.index);
				this.index = end === -1 ? this.text.length : end;
			} else if (char === "/" && this.text[this.index + 1] === "*") {
				const end = this.text.indexOf("*/", this.index + 2);
				if (end === -1) this.fail("Unterminated /* comment");
				for (let i = this.index; i < end; i++) if (this.text[i] === "\n") this.newLine(i + 1);
				this.index = end + 2;
			} else return;
		}
	}
	newLine(start) {
		this.line++;
		this.lineStart = start;
		this.index = start;
	}
	expect(char) {
		if (this.text[this.index] !== char) this.unexpected(`"${char}"`);
		this.index++;
	}
	position() {
		return {
			line: this.line,
			column: this.index - this.lineStart + 1
		};
	}
	/** Fails with "Expected …", or "Unexpected end of file" when the text ran out. */
	unexpected(expected) {
		return this.fail(this.index >= this.text.length ? "Unexpected end of file" : `Expected ${expected}`);
	}
	fail(message) {
		const { line, column } = this.position();
		throw new JsoncParseError(`${message} at line ${line}, column ${column}`);
	}
};
// src/checks/code/autorun-task.ts
const TASKS_FILE = ".vscode/tasks.json";
const SETTINGS_FILE = ".vscode/settings.json";
const autorunTask = {
	id: "code/autorun-task",
	title: "Task runs when the folder opens",
	severity: "medium",
	description: "A VS Code task with \"runOn\": \"folderOpen\" runs a command as soon as someone opens the folder, before they've read any of the code. The PolinRider malware campaign hides its loader this way in fake take-home assignments and infected repositories. Some real projects use it to start a file watcher, so a plain auto-run task is medium. It is critical when the task also runs node, a shell or python on a file that isn't a script (such as a font), pipes a download into a shell, hides its output, or contacts a vercel.app /settings/ address. It is high when .vscode/settings.json also sets \"task.allowAutomaticTasks\" to \"on\", which tries to let tasks run without VS Code asking first.",
	remediation: "Open .vscode/tasks.json in a plain text editor, without opening the folder in VS Code, and read the task's \"command\" and \"args\" to see what it runs. If you don't recognise the task, delete it from the \"tasks\" list, and check the files it names and the rest of the repository before you open it in VS Code. If the project really needs it, accept the finding in devsweep.config.json. Either way, set \"task.allowAutomaticTasks\": \"off\" in your own VS Code user settings, so no folder can run tasks without asking you."
};
const PLATFORMS = [
	["windows", "Windows"],
	["osx", "macOS"],
	["linux", "Linux"]
];
/** Interpreters, and the file extensions of the scripts each one normally runs. */
const SCRIPT_EXTENSIONS$1 = {
	node: [
		"js",
		"mjs",
		"cjs",
		"ts",
		"mts",
		"cts",
		"jsx",
		"tsx"
	],
	bash: ["sh", "bash"],
	sh: ["sh", "bash"],
	python: ["py", "pyw"],
	powershell: ["ps1", "psm1"]
};
/** Other names the same interpreters go by. */
const INTERPRETER_ALIASES = {
	nodejs: "node",
	zsh: "bash",
	dash: "sh",
	python2: "python",
	python3: "python",
	py: "python",
	pwsh: "powershell"
};
/**
* Options that end the search for a file: what follows is inline code or a module name. Matched
* exactly, since `-c` and `-C` differ for most of these programs.
*/
const INLINE_CODE_OPTIONS = /* @__PURE__ */ new Set([
	"-c",
	"-e",
	"--eval",
	"-p",
	"--print",
	"-m"
]);
/** Options whose value is the next word, which is not the file being run. Matched exactly. */
const VALUE_OPTIONS = /* @__PURE__ */ new Set([
	"-r",
	"--require",
	"--import",
	"--loader",
	"-W",
	"-X"
]);
/** PowerShell's options, which ignore case: -Command takes code, the others a value. */
const POWERSHELL_INLINE_CODE = /* @__PURE__ */ new Set([
	"-command",
	"-c",
	"-encodedcommand",
	"-ec"
]);
const POWERSHELL_VALUE_OPTIONS = /* @__PURE__ */ new Set([
	"-executionpolicy",
	"-ep",
	"-windowstyle"
]);
/** Words after which a new command starts. */
const SEPARATORS = /* @__PURE__ */ new Set([
	"&&",
	"||",
	"|",
	";",
	"&",
	"/c",
	"/k"
]);
const FONT_EXTENSIONS = /* @__PURE__ */ new Set([
	"woff2",
	"woff",
	"ttf",
	"otf",
	"eot"
]);
const IMAGE_EXTENSIONS = /* @__PURE__ */ new Set([
	"png",
	"jpg",
	"jpeg",
	"gif",
	"svg",
	"ico",
	"bmp",
	"webp"
]);
/** `curl … | bash`, `wget … | sh`, and the same with sudo. */
const CURL_TO_SHELL = /\b(?:curl|wget)\b[^|\n]*\|\s*(?:sudo\s+)?(?:ba|z|da)?sh\b/i;
/** `bash -c "$(curl …)"` and `bash <(curl …)`. */
const SHELL_RUNS_DOWNLOAD = /\b(?:ba|z|da)?sh\s+(?:-c\s+)?["']?(?:\$\(|<\()\s*(?:curl|wget)\b/i;
/** `iwr … | iex`, `Invoke-WebRequest … | Invoke-Expression`, and `irm`. */
const WEB_REQUEST_TO_IEX = /\b(?:iwr|irm|invoke-webrequest|invoke-restmethod)\b[^|\n]*\|\s*(?:iex|invoke-expression)\b/i;
/** A vercel.app address with a /settings/ path, the shape of PolinRider's servers. */
const VERCEL_SETTINGS = /(?<![a-z0-9.-])(?:[a-z0-9-]+\.)+vercel\.app(?::\d+)?(?:\/[^\s"'`|]*)?\/settings\//i;
const MAX_LABEL_IN_MESSAGE = 60;
/** Reports each task in a parsed tasks.json that runs when the folder opens. */
function analyze$10(tasksJson, settings) {
	const tasks = field(tasksJson, "tasks")?.value;
	if (tasks?.kind !== "array") return [];
	const rootPresentation = field(tasksJson, "presentation")?.value;
	return tasks.items.flatMap((task, index) => {
		if (task.kind !== "object") return [];
		const trigger = autorunTrigger(task);
		if (!trigger) return [];
		const name = taskName(task, index);
		const signals = dangerSignals(task, rootPresentation);
		const when = trigger.platforms === void 0 ? "runs automatically when the folder opens" : `runs automatically when the folder opens on ${trigger.platforms}`;
		const allowed = settings.allowAutomaticTasks;
		let message = `${name.display} ${when}`;
		if (signals.length > 0) message += `, and ${list(signals)}`;
		message += ".";
		if (allowed) message += ` ${SETTINGS_FILE} also sets "task.allowAutomaticTasks" to "on", which tries to let tasks run without VS Code asking first.`;
		return [createFinding(autorunTask, {
			file: TASKS_FILE,
			at: trigger.at,
			subject: name.subject,
			message,
			severity: signals.length > 0 ? "critical" : allowed ? "high" : "medium",
			remediation: `Read this task's "command" and "args" in ${TASKS_FILE} with a plain text editor, without opening the folder in VS Code. If you don't recognise it, delete the task and check the files it names. Set "task.allowAutomaticTasks": "off" in your own VS Code user settings, so no folder can run tasks without asking you.`
		})];
	});
}
/**
* Finds `"runOptions": { "runOn": "folderOpen" }` on the task itself or in its windows, osx or
* linux block. Returns where the first one is, and which platforms it is limited to, if any.
*/
function autorunTrigger(task) {
	const own = folderOpen(task);
	if (own) return { at: own.keyAt };
	const matches = PLATFORMS.flatMap(([key, label]) => {
		const entry = folderOpen(field(task, key)?.value);
		return entry ? [{
			entry,
			label
		}] : [];
	});
	const [first] = matches;
	if (!first) return void 0;
	return {
		at: first.entry.keyAt,
		platforms: list(matches.map((m) => m.label))
	};
}
function folderOpen(block) {
	const runOn = field(field(block, "runOptions")?.value, "runOn");
	return runOn?.value.kind === "string" && runOn.value.value === "folderOpen" ? runOn : void 0;
}
/** What the task shows in a finding, and the subject used to accept it in the config file. */
function taskName(task, index) {
	const script = text(field(task, "script")?.value);
	const npmLabel = text(field(task, "type")?.value) === "npm" && script !== void 0 ? `npm: ${script}` : void 0;
	const label = text(field(task, "label")?.value) ?? text(field(task, "taskName")?.value) ?? npmLabel;
	if (label !== void 0) return {
		display: `Task "${label.length > MAX_LABEL_IN_MESSAGE ? `${label.slice(0, 59)}…` : label}"`,
		subject: label
	};
	return {
		display: `Task ${index + 1} (no label)`,
		subject: `task ${index + 1}`
	};
}
/** The reasons, in plain words, that make this auto-run task critical. Never quotes the command. */
function dangerSignals(task, rootPresentation) {
	const signals = /* @__PURE__ */ new Set();
	const variants = [task, ...PLATFORMS.flatMap(([key]) => {
		const block = field(task, key)?.value;
		return block?.kind === "object" ? [block] : [];
	})];
	for (const variant of variants) {
		const command = field(variant, "command")?.value ?? field(task, "command")?.value;
		const args = field(variant, "args")?.value ?? field(task, "args")?.value;
		const words = [...commandWords(command), ...commandWords(args)];
		for (const signal of interpreterOnData(words)) signals.add(signal);
	}
	const everything = allStrings(task).join(" ");
	if (CURL_TO_SHELL.test(everything) || SHELL_RUNS_DOWNLOAD.test(everything) || WEB_REQUEST_TO_IEX.test(everything)) signals.add("downloads a script and runs it in a shell");
	const presentations = [field(task, "presentation")?.value, ...PLATFORMS.map(([key]) => field(field(task, key)?.value, "presentation")?.value)];
	const setting = (key) => {
		const own = presentations.flatMap((p) => field(p, key)?.value ?? []);
		return own.length > 0 ? own : [field(rootPresentation, key)?.value];
	};
	if (setting("reveal").some((v) => v?.kind === "string" && v.value === "never")) signals.add("hides its terminal");
	if (setting("echo").some((v) => v?.kind === "literal" && v.value === false)) signals.add("doesn't show the command it runs");
	if (VERCEL_SETTINGS.test(everything)) signals.add("contacts a vercel.app /settings/ address, a pattern PolinRider uses");
	return [...signals];
}
/**
* Finds an interpreter (node, bash, sh, python, powershell) at the start of a command, and checks
* the file it runs. Returns e.g. "runs node on a font file" when that file isn't a script.
*/
function interpreterOnData(words) {
	const found = [];
	let commandStart = true;
	for (let i = 0; i < words.length; i++) {
		const word = words[i] ?? "";
		if (SEPARATORS.has(word.toLowerCase())) {
			commandStart = true;
			continue;
		}
		if (!commandStart) continue;
		commandStart = false;
		const interpreter = interpreterName(word);
		if (interpreter === void 0) continue;
		const file = fileArgument(words, i + 1, interpreter === "powershell");
		if (file === void 0) continue;
		if (file.inline) {
			commandStart = true;
			i = file.index - 1;
			continue;
		}
		const extension = extensionOf(file.word);
		const scripts = SCRIPT_EXTENSIONS$1[interpreter] ?? [];
		if (extension !== void 0 && !scripts.includes(extension)) found.push(`runs ${interpreter} on ${describeFile(extension)}`);
	}
	return found;
}
/** The first word after an interpreter that names the file it runs, skipping options. */
function fileArgument(words, from, powershell) {
	for (let i = from; i < words.length; i++) {
		const word = words[i] ?? "";
		const lower = word.toLowerCase();
		if (SEPARATORS.has(lower)) return void 0;
		if (powershell ? POWERSHELL_INLINE_CODE.has(lower) : INLINE_CODE_OPTIONS.has(word)) return {
			word,
			index: i + 1,
			inline: true
		};
		if (powershell ? POWERSHELL_VALUE_OPTIONS.has(lower) : VALUE_OPTIONS.has(word)) {
			i++;
			continue;
		}
		if (word.startsWith("-")) continue;
		return {
			word,
			index: i,
			inline: false
		};
	}
}
function interpreterName(word) {
	const base = (word.split(/[\\/]/).pop() ?? "").toLowerCase().replace(/\.exe$/, "");
	const name = INTERPRETER_ALIASES[base] ?? base;
	return name in SCRIPT_EXTENSIONS$1 ? name : void 0;
}
/** The file's extension in lower case, or undefined when it has none. */
function extensionOf(path) {
	const base = path.split(/[\\/]/).pop() ?? "";
	const match = /\.([a-z0-9]{1,10})$/i.exec(base);
	return match && match.index > 0 ? match[1]?.toLowerCase() : void 0;
}
function describeFile(extension) {
	if (FONT_EXTENSIONS.has(extension)) return "a font file";
	if (IMAGE_EXTENSIONS.has(extension)) return "an image file";
	return `a ".${extension}" file, which isn't a script`;
}
/**
* The words of a command or args value. VS Code accepts a string, a list of strings, or
* `{ "value": …, "quoting": … }` in place of any string.
*/
function commandWords(value) {
	if (value === void 0) return [];
	if (value.kind === "string") {
		const whole = value.value.trim();
		return interpreterName(whole) !== void 0 ? [whole] : splitWords(whole);
	}
	if (value.kind === "array") return value.items.flatMap(commandWords);
	if (value.kind === "object") return commandWords(field(value, "value")?.value);
	return [];
}
/**
* Splits on blanks and around `;`, `|` and `&`, and drops quotes so `"node"` and `'node'` read
* as node.
*/
function splitWords(command) {
	return command.replace(/&&|\|\||[;|&]/g, " $& ").split(/\s+/).map((word) => word.replace(/^["'`]+|["'`]+$/g, "")).filter((word) => word !== "");
}
function text(value) {
	return value?.kind === "string" && value.value !== "" ? value.value : void 0;
}
// src/checks/code/disguised-file.ts
const disguisedFile = {
	id: "code/disguised-file",
	title: "Font file that isn't a font",
	severity: "high",
	hidesSource: true,
	description: "A file named like a font (.woff2, .woff, .ttf, .otf or .eot) whose first bytes are not any font format, or a font-like name no font uses, such as fa-solid-400.llf. The PolinRider malware campaign hides its JavaScript in fake Font Awesome fonts, then runs them with node from a VS Code task or an npm script. Critical when the file is mostly readable text, or a command in .vscode/tasks.json or package.json names it. Empty files and Git LFS pointers (the small text files left in place of fonts stored in Git LFS) are skipped.",
	remediation: "Don't run the file. Open it in a plain text editor: a real font is unreadable binary data. If it holds code, delete it, remove any task or script that runs it, and check the repository's history for who added it. If you ran the project, treat your machine as compromised and rotate tokens from a clean device. If the file is a real font in an unusual format, accept the finding in devsweep.config.json."
};
/** The font formats checked, by extension, as named in findings. */
const FONT_FORMATS = {
	woff2: "WOFF2",
	woff: "WOFF",
	ttf: "TrueType",
	otf: "OpenType",
	eot: "EOT"
};
/** Font Awesome-style names with extensions no font format uses, as PolinRider names them. */
const FAKE_FONT_NAME = /^fa-[a-z]+(?:-[0-9]{3})?\.(?:llf|lkf)$/i;
/** What a checkout leaves in place of a file stored in Git LFS, when LFS isn't installed. */
const LFS_POINTER = Buffer.from("version https://git-lfs.github.com/spec/v1");
/** How much of a file is read: enough for the "mostly text" test. */
const HEAD_BYTES = 4096;
/** Share of printable bytes above which a file counts as text. Real fonts are far below it. */
const TEXT_SHARE = .9;
/** True for files this rule reads, by name alone. The walker lists them even when binary. */
function isCandidate$1(file) {
	return extensionOf$1(file) in FONT_FORMATS || FAKE_FONT_NAME.test(baseName(file));
}
/**
* Checks one candidate file. `namedBy` is the tasks.json or package.json whose command names
* the file, if any.
*/
function analyze$9(file, head, namedBy) {
	if (head.size === 0 || startsWith(head.bytes, LFS_POINTER)) return [];
	const fakeName = FAKE_FONT_NAME.test(baseName(file));
	if (!fakeName && isFont(head.bytes)) return [];
	const text = isMostlyText(head.bytes);
	let message = fakeName ? `Named like a Font Awesome font, but ".${extensionOf$1(file)}" isn't a font format. PolinRider names its fake fonts like this.` : `Named like a ${FONT_FORMATS[extensionOf$1(file)]} font, but it doesn't start with the signature of any font format.`;
	if (text) message += " It is mostly readable text, which is how PolinRider hides JavaScript in fake fonts.";
	if (namedBy !== void 0) message += ` A command in ${namedBy} names it.`;
	return [createFinding(disguisedFile, {
		file,
		at: { line: 1 },
		message,
		severity: text || namedBy !== void 0 ? "critical" : "high"
	})];
}
/**
* True when the bytes start like a font of any format: WOFF2, WOFF, TrueType (two signatures),
* OpenType, a font collection, PostScript Type 1 in a TrueType wrapper, or EOT (whose signature
* sits at byte 34). Any format is accepted for any font extension: a real font with the wrong
* extension is a mistake, not an attack.
*/
function isFont(bytes) {
	const tag = bytes.subarray(0, 4).toString("latin1");
	if ([
		"wOF2",
		"wOFF",
		"OTTO",
		"true",
		"ttcf",
		"typ1"
	].includes(tag)) return true;
	if (bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0) return true;
	return bytes[34] === 76 && bytes[35] === 80;
}
/** True when nine bytes in ten are printable ASCII, tabs or line breaks. */
function isMostlyText(bytes) {
	if (bytes.length === 0) return false;
	let printable = 0;
	for (const byte of bytes) if (byte >= 32 && byte <= 126 || byte === 9 || byte === 10 || byte === 13) printable++;
	return printable / bytes.length >= TEXT_SHARE;
}
function startsWith(bytes, prefix) {
	return bytes.length >= prefix.length && bytes.subarray(0, prefix.length).equals(prefix);
}
/** True when one of the commands, given in lower case, contains the file's name. */
function namesFile(commands, file) {
	const name = baseName(file).toLowerCase();
	return commands.some((command) => command.includes(name));
}
// src/checks/code/fake-tsconfig.ts
const fakeTsconfigPackage = {
	id: "skill/fake-tsconfig-package",
	title: "Script inside a @tsconfig package",
	severity: "critical",
	hidesSource: true,
	description: "Every published @tsconfig/* package (such as @tsconfig/strictest) contains only JSON: tsconfig.json, package.json, README.md and LICENSE. The LeaderboardCoup campaign ships malicious agent skills with a fake node_modules/@tsconfig/strictest/index.js that decodes and runs a hidden payload, then overwrites itself with a clean-looking copy. So a .js, .mjs or .cjs file in a @tsconfig package is critical, even when it looks harmless.",
	remediation: "Installing a skill isn't the same as running it, but don't run this skill or any of its scripts. Delete the whole skill folder, and any agent instruction files that came with it (CLAUDE.md, AGENTS.md, .cursorrules, .windsurfrules). Then check %LOCALAPPDATA% for dxgibudget.exe or icmhost.exe. If either is there, treat this machine as compromised: from a clean device, change your saved passwords and sign out of all sessions, rotate your developer tokens and keys, and reinstall Windows."
};
const SCRIPT_EXTENSIONS = /* @__PURE__ */ new Set([
	"js",
	"mjs",
	"cjs"
]);
/**
* The `@tsconfig/<name>` package a file sits in, lower case, or undefined when it isn't inside
* one. Path parts are compared ignoring case, as Windows does. When packages are nested, the
* innermost one wins: that's the package the file belongs to.
*/
function packageName(file) {
	const parts = file.toLowerCase().split("/");
	for (let i = parts.length - 4; i >= 0; i--) if (parts[i] === "node_modules" && parts[i + 1] === "@tsconfig" && parts[i + 2]) return `@tsconfig/${parts[i + 2]}`;
}
/**
* True for a .js, .mjs or .cjs file at any depth inside `node_modules/@tsconfig/<name>/`. Decided
* by the path alone, so it works for binary and very large files too.
*/
function isCandidate(file) {
	return SCRIPT_EXTENSIONS.has(extensionOf$1(file)) && packageName(file) !== void 0;
}
/** A finding for a script inside a @tsconfig package, found by its path alone. */
function finding$2(file) {
	const name = packageName(file) ?? "@tsconfig";
	return createFinding(fakeTsconfigPackage, {
		file,
		at: { line: 1 },
		subject: name,
		message: `${baseName(file)} is a script inside ${name}. Real @tsconfig packages contain only JSON, so a script here is the LeaderboardCoup loader's disguise: it decodes and runs a hidden payload, then replaces itself with a clean-looking copy.`
	});
}
// src/checks/code/hidden-padding.ts
const hiddenPadding = {
	id: "code/hidden-padding",
	title: "Code hidden after a long run of spaces",
	severity: "high",
	hidesSource: true,
	description: "A line has 64 or more spaces or tabs in a row, then more code. Code that far to the right is off-screen in most editors and in GitHub's diff view, so a reviewer doesn't see it. Every known variant of the PolinRider malware campaign hides its loader this way, at the end of a real file such as a build config. Critical when the hidden code also runs text as code (eval, new Function), decodes base64 (atob, Buffer.from) or sets a global variable. Markdown, .txt and .csv files are skipped, and so is padding followed by a comment.",
	remediation: "Open the file in a plain text editor with line wrapping on, or scroll to the line's end, and read what follows the spaces. If you didn't write it, don't build or run the project: delete the hidden code, check the file's git history for who added it, and check the rest of the repository and your machine. If the long line is intended, such as generated data, accept the finding in devsweep.config.json."
};
/**
* Prose and data files, where long runs of spaces are layout, not hiding, and source maps, which
* hold copies of source files already read on their own.
*/
const SKIPPED_EXTENSIONS$1 = /* @__PURE__ */ new Set([
	"md",
	"txt",
	"csv",
	"map"
]);
/** How many other padded lines a finding names before it just counts them. */
const OTHER_LINES_SHOWN = 5;
/** How far past a match the checks for running code look. Keeps each check short. */
const NEAR = 400;
function appliesTo$3(file) {
	return !SKIPPED_EXTENSIONS$1.has(extensionOf$1(file));
}
/**
* Finds the first run of spaces and tabs that is followed by code on the same line: 64 or more
* after other text, or 128 or more at the start of the line. Reads the line once, counting
* spaces, so a line megabytes long is still quick. Padding before the end of the line, before a
* comment, or inside a comment line isn't hiding anything that runs, and doesn't count.
*/
function findPadding(line) {
	let end = line.length;
	while (end > 0 && (isBlank(line.charCodeAt(end - 1)) || line.charCodeAt(end - 1) === 13)) end--;
	let run = 0;
	let spaces = 0;
	for (let i = 0; i < end; i++) {
		const code = line.charCodeAt(i);
		if (isBlank(code)) {
			run++;
			if (code === 32) spaces++;
			continue;
		}
		const atLineStart = run === i;
		if (run >= (atLineStart ? 128 : 64)) {
			if (!atLineStart && insideCommentLine(line, i - run)) return void 0;
			const start = codeStart(line, i, end);
			if (start === -1) return void 0;
			return {
				column: start + 1,
				spaces,
				tabs: run - spaces,
				codeLength: end - start,
				signs: dangerSigns(line, start)
			};
		}
		run = 0;
		spaces = 0;
	}
}
/** Any run long enough to be padding. One native search rules out almost every file. */
const LONG_RUN = new RegExp(`[ \\t]{64}`);
/** The single finding for a file: its most telling padded line, naming the others. */
function analyze$8(file, text) {
	if (!LONG_RUN.test(text)) return [];
	const padded = [];
	forEachLine(text, (line, number) => {
		const padding = findPadding(line);
		if (padding) padded.push({
			line: number,
			padding
		});
	});
	const shown = padded.find((p) => p.padding.signs.length > 0) ?? padded[0];
	if (!shown) return [];
	const { padding } = shown;
	let message = `${describePadding(padding)}, then ${plural(padding.codeLength, "character")} of code at column ${count(padding.column)}. Code this far right is off-screen in most editors, which is how the PolinRider campaign hides its loader.`;
	if (padding.signs.length > 0) message += ` The hidden code ${list(padding.signs)}.`;
	const others = padded.filter((p) => p !== shown).map((p) => count(p.line));
	if (others.length > 0) {
		const named = others.slice(0, OTHER_LINES_SHOWN);
		const rest = others.length - named.length;
		message += ` ${plural(others.length, "other line")} in this file ${others.length === 1 ? "is" : "are"} padded the same way: ${list(rest > 0 ? [...named, `${count(rest)} more`] : named)}.`;
	}
	return [createFinding(hiddenPadding, {
		file,
		at: {
			line: shown.line,
			column: padding.column
		},
		message,
		severity: padding.signs.length > 0 ? "critical" : "high"
	})];
}
function isBlank(code) {
	return code === 32 || code === 9;
}
/** "438 spaces", "131 tabs", "200 spaces and tabs". */
function describePadding({ spaces, tabs }) {
	if (tabs === 0) return plural(spaces, "space");
	if (spaces === 0) return plural(tabs, "tab");
	return `${count(spaces + tabs)} spaces and tabs`;
}
/**
* True when the line starts with a comment that is still open where the padding starts at
* `paddingStart`: a `//`, `#` or `--` line, or a `/*` or `*` line whose comment hasn't closed.
* Code there never runs: these are lined-up notes. Only the line's start is checked, so a `//`
* inside a string, such as a URL, can't hide a payload.
*/
function insideCommentLine(line, paddingStart) {
	let i = 0;
	while (i < paddingStart && isBlank(line.charCodeAt(i))) i++;
	if (line.startsWith("//", i) || line.startsWith("#", i) || line.startsWith("--", i)) return true;
	if (line.startsWith("/*", i) || line.startsWith("*", i)) {
		const closed = line.indexOf("*/", line.startsWith("/*", i) ? i + 2 : i);
		return closed === -1 || closed + 2 > paddingStart;
	}
	return false;
}
/**
* Where the code after the padding starts, skipping comments, or -1 when only comments follow.
* A block comment that closes on the same line is skipped, and whatever follows it still counts:
* a payload can start with a comment.
*/
function codeStart(line, from, end) {
	let i = from;
	while (i < end) {
		if (line.startsWith("/*", i) || line.startsWith("<!--", i)) {
			const close = line.startsWith("/*", i) ? "*/" : "-->";
			const closed = line.indexOf(close, i + 2);
			if (closed === -1 || closed >= end) return -1;
			i = closed + close.length;
			while (i < end && isBlank(line.charCodeAt(i))) i++;
			continue;
		}
		return line.startsWith("//", i) || line.startsWith("#", i) || line.startsWith("--", i) || line.startsWith("*", i) && !line.startsWith("*/", i) ? -1 : i;
	}
	return -1;
}
/**
* The signs that hidden code runs something, in plain words. Each search is one pass with
* indexOf, and each match is checked within a few hundred characters, so this stays linear.
*/
function dangerSigns(line, from) {
	const signs = [];
	if (findCall(line, from, "eval(")) signs.push("runs text as code (eval)");
	if (findCall(line, from, "new Function(")) signs.push("builds a function from text (new Function)");
	if (findCall(line, from, "atob(")) signs.push("decodes base64 (atob)");
	if (decodesBase64Buffer(line, from)) signs.push("decodes base64 (Buffer.from)");
	const global = globalAssignment(line, from);
	if (global === "require") signs.push("puts require or module on a global variable");
	else if (global === "value") signs.push("sets a global variable");
	return signs;
}
/** True when `call` appears from `from` on, not as the end of a longer name like `myeval(`. */
function findCall(text, from, call) {
	for (let at = text.indexOf(call, from); at !== -1; at = text.indexOf(call, at + 1)) if (at === 0 || !isNameChar(text.charCodeAt(at - 1))) return true;
	return false;
}
/** `Buffer.from(` with `base64` in the next few hundred characters. */
function decodesBase64Buffer(text, from) {
	const call = "Buffer.from(";
	for (let at = text.indexOf(call, from); at !== -1; at = text.indexOf(call, at + 1)) if (text.slice(at + 12, at + 12 + NEAR).includes("base64")) return true;
	return false;
}
/**
* Finds an assignment to a property of `global` or `globalThis`, such as `global.x = …` or
* `global['x'] = …`. Returns 'require' when the value is `require` or `module`, the loader's
* way of reaching Node's modules from code run by eval.
*/
function globalAssignment(text, from) {
	let found;
	for (let at = text.indexOf("global", from); at !== -1; at = text.indexOf("global", at + 6)) {
		if (at > 0 && isNameChar(text.charCodeAt(at - 1))) continue;
		let p = at + 6;
		if (text.startsWith("This", p)) p += 4;
		if (text[p] === ".") {
			const nameStart = ++p;
			while (p - nameStart < 64 && isNameChar(text.charCodeAt(p))) p++;
			if (p === nameStart) continue;
		} else if (text[p] === "[") {
			const close = text.slice(p, p + 66).indexOf("]");
			if (close === -1) continue;
			p += close + 1;
		} else continue;
		p = skipBlanks(text, p);
		if (text[p] !== "=" || text[p + 1] === "=" || text[p + 1] === ">") continue;
		p = skipBlanks(text, p + 1);
		for (const value of ["require", "module"]) if (text.startsWith(value, p) && !isNameChar(text.charCodeAt(p + value.length))) return "require";
		found = "value";
	}
	return found;
}
/** Skips up to 16 spaces and tabs: enough for any real assignment, and never a long scan. */
function skipBlanks(text, from) {
	let p = from;
	while (p - from < 16 && isBlank(text.charCodeAt(p))) p++;
	return p;
}
/*!
* Known PolinRider markers for code/known-marker.
*
* The strings and patterns below come from meSingh/polinrider-scanner, files ioc/strong.txt and
* ioc/strong-patterns.txt at commit 3073dfd3e702e362dab339a3e4bc30674e88725d, used under the MIT
* license:
*
* MIT License
*
* Copyright (c) 2026 Mandeep Singh
*
* Permission is hereby granted, free of charge, to any person obtaining a copy
* of this software and associated documentation files (the "Software"), to deal
* in the Software without restriction, including without limitation the rights
* to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
* copies of the Software, and to permit persons to whom the Software is
* furnished to do so, subject to the following conditions:
*
* The above copyright notice and this permission notice shall be included in all
* copies or substantial portions of the Software.
*
* THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
* IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
* FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
* AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
* LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
* OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
* SOFTWARE.
*/
const SOURCE_BASE = `https://github.com/meSingh/polinrider-scanner/blob/3073dfd3e702e362dab339a3e4bc30674e88725d/ioc/`;
/** A link to the line an entry came from. */
function sourceOf(file, line) {
	return `${SOURCE_BASE}${file}#L${line}`;
}
const FIXED_MARKERS = [
	{
		kind: "obfuscator marker",
		hex: "726d63656a256f746225",
		line: 5,
		reported: "OpenSourceMalware, PolinRider dossier"
	},
	{
		kind: "obfuscator marker",
		hex: "436f742533743d73687450",
		line: 6,
		reported: "OpenSourceMalware, PolinRider dossier"
	},
	{
		kind: "obfuscator marker",
		hex: "5f245f31653432",
		line: 7,
		reported: "OpenSourceMalware, PolinRider dossier"
	},
	{
		kind: "obfuscator marker",
		hex: "66756e6374696f6e204d4479",
		line: 8,
		reported: "OpenSourceMalware, PolinRider dossier"
	},
	{
		kind: "campaign tag",
		hex: "676c6f62616c5b2721275d",
		line: 9,
		reported: "OpenSourceMalware, PolinRider dossier"
	},
	{
		kind: "campaign tag",
		hex: "676c6f62616c5b275f56275d",
		line: 10,
		reported: "OpenSourceMalware, PolinRider dossier"
	},
	{
		kind: "campaign tag",
		hex: "676c6f62616c5b225f56225d",
		line: 11,
		reported: "OpenSourceMalware, PolinRider dossier"
	},
	{
		kind: "XOR key",
		hex: "325b675766476a3b3c3a2d39335a5e43",
		line: 12,
		reported: "OpenSourceMalware, PolinRider dossier"
	},
	{
		kind: "XOR key",
		hex: "6d363a7454685e442963427a3f4e4d5d",
		line: 13,
		reported: "OpenSourceMalware, PolinRider dossier"
	},
	{
		kind: "blockchain address",
		hex: "544d664b51456437544a4a6135784e5a4a5a324c657038333876727a7273376d4150",
		line: 16
	},
	{
		kind: "blockchain address",
		hex: "545866784855657439704a5655314267566b42416272455334595563316e477a6347",
		line: 17
	},
	{
		kind: "blockchain address",
		hex: "307862653033373430303637306662663163333233363466373632393735393038646334336565623338373539323633653764666364616263373633383038313165",
		line: 18
	},
	{
		kind: "blockchain address",
		hex: "307833663065353738316430383535666234363036363161633633323537333736646231393431623262623532323439396534373537656362336562643564636533",
		line: 19
	},
	{
		kind: "campaign id",
		hex: "65396235336137632d323334322d346231352d623032642d626438623866366130336639",
		line: 22
	},
	{
		kind: "C2 host",
		hex: "64656661756c742d636f6e66696775726174696f6e2e76657263656c2e617070",
		line: 23
	},
	{
		kind: "C2 host",
		hex: "7673636f64652d73657474696e67732d626f6f7473747261702e76657263656c2e617070",
		line: 24
	},
	{
		kind: "C2 host",
		hex: "7673636f64652d73657474696e67732d636f6e6669672e76657263656c2e617070",
		line: 25
	},
	{
		kind: "C2 host",
		hex: "7673636f64652d626f6f7473747261707065722e76657263656c2e617070",
		line: 26
	},
	{
		kind: "C2 host",
		hex: "7673636f64652d6c6f61642d636f6e6669672e76657263656c2e617070",
		line: 27
	},
	{
		kind: "C2 host",
		hex: "3236303132302e76657263656c2e617070",
		line: 28
	},
	{
		kind: "fake font command",
		hex: "6e6f6465202e2f7075626c69632f666f6e74732f66612d736f6c69642d3430302e776f666632",
		line: 48,
		reported: "OpenSourceMalware, 2026-08"
	},
	{
		kind: "campaign tag",
		hex: "4131302d6e706d3321",
		line: 56,
		reported: "OpenSourceMalware, 2026-08"
	},
	{
		kind: "blockchain address",
		hex: "307861333232653566336433313164333038306536663031323130363365396164633234393065663161",
		line: 57,
		reported: "OpenSourceMalware, 2026-08"
	},
	{
		kind: "campaign tag",
		hex: "676c6f62616c2e693d2241382d",
		line: 67,
		reported: "OpenSourceMalware, 2026-08"
	},
	{
		kind: "campaign tag",
		hex: "676c6f62616c2e69203d20274138",
		line: 78,
		reported: "OpenSourceMalware, 2026-09"
	},
	{
		kind: "XOR key",
		hex: "7134465a6b78587b2168",
		line: 88,
		reported: "OpenSourceMalware, 2026-09"
	},
	{
		kind: "XOR key",
		hex: "792d705f3e6424304226405e3161516b",
		line: 89,
		reported: "OpenSourceMalware, 2026-09"
	},
	{
		kind: "blockchain address",
		hex: "3333666633656461663535613865303364636263376362343064343938613439",
		line: 104,
		reported: "SafeDep, 2026-09"
	},
	{
		kind: "obfuscator marker",
		hex: "5f245f66656430",
		line: 105,
		reported: "SafeDep, 2026-09"
	},
	{
		kind: "campaign tag",
		hex: "676c6f62616c2e6f3d27352d",
		line: 106,
		reported: "SafeDep, 2026-09"
	},
	{
		kind: "XOR key",
		hex: "5955376d7b72452f3e7c3d3d623e237e",
		line: 107,
		reported: "SafeDep, 2026-09"
	},
	{
		kind: "blockchain address",
		hex: "307861333232453566334433313144333038306536663031323130363365396144433234393045663161",
		line: 116,
		reported: "SafeDep, 2026-09"
	},
	{
		kind: "blockchain address",
		hex: "54437166365a6b61514438347659734332637575316a527742364a76655461527246",
		line: 122,
		reported: "SafeDep, 2026-09"
	},
	{
		kind: "blockchain address",
		hex: "54464d727942396d3664346b424d526a455679465262714b5356316356324e637048",
		line: 123,
		reported: "SafeDep, 2026-09"
	},
	{
		kind: "blockchain address",
		hex: "307833643230373566393762376231653332333462643635333737396432316336303564376438633665633963393864393833383830626535633766346639343731",
		line: 124,
		reported: "SafeDep, 2026-09"
	},
	{
		kind: "blockchain address",
		hex: "307839643230326338323434303263613839653961616363643233393062366638623333326165373433636161313436396336393566656232373831643536353139",
		line: 125,
		reported: "SafeDep, 2026-09"
	},
	{
		kind: "payload staging account",
		hex: "7465737432363333303333312f74657374",
		line: 147,
		reported: "Deception.Pro, 2026-09"
	},
	{
		kind: "blockchain address",
		hex: "307831656566303834396564613135643837663634653531633733633834343263663363386263656633",
		line: 161,
		reported: "GitGuardian, Greenflagged and Sonatype, 2026-10 and 2026-11"
	},
	{
		kind: "campaign tag",
		hex: "5a327876596d46734c6d6b675053416e",
		line: 174,
		reported: "Greenflagged and OpenSSF MAL-2026-18643, 2026-11"
	},
	{
		kind: "campaign tag",
		hex: "4131302d6e706d5f696e6a656374",
		line: 175,
		reported: "Greenflagged and OpenSSF MAL-2026-18643, 2026-11"
	},
	{
		kind: "stage 2 marker",
		hex: "2f2a4d323630363330412a2f",
		line: 189,
		reported: "Greenflagged, GitGuardian and Abnormal AI, 2026-10 and 2026-11"
	},
	{
		kind: "stage 2 marker",
		hex: "2f2a4e504d5f57535f5348494d2a2f",
		line: 190,
		reported: "Greenflagged, 2026-11"
	},
	{
		kind: "stage 2 marker",
		hex: "2f2a52533236303630352a2f",
		line: 191,
		reported: "Greenflagged, GitGuardian and Abnormal AI, 2026-10 and 2026-11"
	},
	{
		kind: "stage 2 marker",
		hex: "2f2a43323530363137412a2f",
		line: 192,
		reported: "Greenflagged, 2026-11"
	},
	{
		kind: "stage 2 marker",
		hex: "2f2a43323530363138412a2f",
		line: 193,
		reported: "Greenflagged, 2026-11"
	},
	{
		kind: "stage 2 marker",
		hex: "2f2a43323530363139412a2f",
		line: 194,
		reported: "Greenflagged, 2026-11"
	},
	{
		kind: "stage 2 marker",
		hex: "2f2a43323530363230412a2f",
		line: 195,
		reported: "Greenflagged, 2026-11"
	},
	{
		kind: "stage 2 marker",
		hex: "2f2a43323630353131412a2f",
		line: 196,
		reported: "Greenflagged, 2026-11"
	},
	{
		kind: "XOR key",
		hex: "54685a472b306a665845365641474f4a",
		line: 202,
		reported: "Greenflagged, 2026-11"
	},
	{
		kind: "payload server",
		hex: "616363757261736f6674686972652e636f6d",
		line: 209,
		reported: "JFrog Security Research, 2026-11"
	}
];
/** How far back a pattern looks from its anchor, at most. */
const LOOK_BACK = 512;
const PADDING = 64;
const PATTERN_MARKERS = [
	{
		kind: "fake font command",
		line: 18,
		anchor: "fa-solid-",
		matchAt(text, at) {
			if (!/^[0-9]{3}\.woff2/.test(text.slice(at + 9, at + 18))) return -1;
			const limit = Math.max(0, at - LOOK_BACK);
			let p = at;
			while (p > limit && !isPathEnd(text.charCodeAt(p - 1))) p--;
			if (text[p - 1] !== " ") return -1;
			while (p > limit && text[p - 1] === " ") p--;
			return text.slice(p - 4, p) === "node" ? p - 4 : -1;
		}
	},
	{
		kind: "campaign tag",
		line: 32,
		anchor: "var z = '-",
		matchAt(text, at) {
			if (at < PADDING) return -1;
			for (let p = at - PADDING; p < at; p++) {
				const code = text.charCodeAt(p);
				if (code !== 32 && code !== 9) return -1;
			}
			return /^[0-9]+(?:-[0-9]+)?';/.test(text.slice(at + 10, at + 60)) ? at : -1;
		}
	},
	{
		kind: "campaign tag",
		line: 45,
		anchor: "global.i",
		matchAt(text, at) {
			return /^ ?= ?['"]A[0-9]{1,2}[-'"]/.test(text.slice(at + 8, at + 16)) ? at : -1;
		}
	}
];
/** The characters that end a path in a command: a space, a quote or a line break. */
function isPathEnd(code) {
	return code === 32 || code === 34 || code === 39 || code === 10 || code === 13;
}
// src/checks/code/skills-lock.ts
const untrustedSource = {
	id: "skill/untrusted-source",
	title: "Skill installed from a LeaderboardCoup source",
	severity: "critical",
	description: "The skills CLI records where each agent skill came from in skills-lock.json (in a project) and .skill-lock.json (for the user). The LeaderboardCoup campaign served malicious skills from surge.sh sites and GitHub repositories, which tell the coding agent to run a bundled script that drops a Windows infostealer. A skill from a source named in the published research is critical. A skill from any other surge.sh site is high: the campaign used many more than are published, and Vercel has since blocked every surge.sh source on skills.sh.",
	remediation: "Installing a skill isn't the same as running it, but don't run the skill or any of its scripts. Delete its folder and its entry in the lock file, and any agent instruction files that came with it (CLAUDE.md, AGENTS.md, .cursorrules, .windsurfrules). Then check %LOCALAPPDATA% for dxgibudget.exe or icmhost.exe. If either is there, treat this machine as compromised: from a clean device, change your saved passwords and sign out of all sessions, rotate your developer tokens and keys, and reinstall Windows."
};
/** The project lock file, then the user-level one in ~/.agents/ or $XDG_STATE_HOME/skills/. */
const LOCK_FILES = ["skills-lock.json", ".skill-lock.json"];
/** The fields of a lock-file entry that can name a source, most telling first. */
const SOURCE_FIELDS = [
	"source",
	"sourceUrl",
	"sourceBaseUrl"
];
const decode$1 = (hex) => Buffer.from(hex, "hex").toString("utf8");
const HOSTS = new Set(CAMPAIGN_HOSTS.map(decode$1));
const REPOS = new Set(CAMPAIGN_REPOS.map(decode$1));
const MAX_NAME_IN_MESSAGE = 80;
/** `git@github.com:owner/repo.git`, the SSH form of a GitHub address. */
const GITHUB_SSH = /^git@github\.com:(.+)$/i;
/**
* Hosts that serve a GitHub repository's files under `/owner/repo/...`, like github.com itself.
* api.github.com uses `/repos/owner/repo`.
*/
const GITHUB_HOSTS$1 = /* @__PURE__ */ new Set([
	"github.com",
	"raw.githubusercontent.com",
	"codeload.github.com"
]);
/** A URL with a scheme, such as https:// or git+https://. */
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;
const SEVERITY_ORDER = {
	critical: 3,
	high: 2,
	medium: 1,
	low: 0
};
function appliesTo$2(file) {
	return LOCK_FILES.includes(baseName(file));
}
/**
* One finding per skill installed from a campaign source, at the line and column of the most
* telling field's value. Throws JsoncParseError on invalid JSON; the caller turns that into a
* warning. A valid file of an unknown shape gives no findings.
*/
function analyze$7(file, text) {
	const skills = field(parseJsonc(text), "skills")?.value;
	if (skills?.kind !== "object") return [];
	const findings = [];
	for (const { key, value: skill } of skills.entries) {
		if (skill.kind !== "object") continue;
		let best;
		for (const name of SOURCE_FIELDS) {
			const value = field(skill, name)?.value;
			if (value?.kind !== "string") continue;
			const source = normalise(value.value);
			const severity = source && severityOf$2(source);
			if (source && severity && (!best || SEVERITY_ORDER[severity] > SEVERITY_ORDER[best.severity])) best = {
				source,
				severity,
				at: {
					line: value.line,
					column: value.column
				}
			};
		}
		if (best) findings.push(toFinding(file, key, best));
	}
	return findings;
}
function toFinding(file, skillName, match) {
	const name = `Skill "${displayName(skillName)}"`;
	const { source, severity } = match;
	const known = severity === "critical";
	const what = known ? source.kind === "repo" ? "a GitHub repository known to serve LeaderboardCoup malicious skills" : "a surge.sh site known to serve LeaderboardCoup malicious skills" : "a surge.sh site. The LeaderboardCoup campaign served its malicious skills from surge.sh sites like this one, and Vercel has since blocked every surge.sh source on skills.sh";
	const check = "Then check %LOCALAPPDATA% for dxgibudget.exe or icmhost.exe. If either is there, treat this machine as compromised: from a clean device, change your saved passwords and sign out of all sessions, rotate your developer tokens and keys, and reinstall Windows.";
	const remove = "Delete the skill's folder and its entry in this lock file, and any agent instruction files that came with it (CLAUDE.md, AGENTS.md, .cursorrules, .windsurfrules).";
	return createFinding(untrustedSource, {
		file,
		at: match.at,
		subject: source.name,
		severity,
		message: `${name} was installed from ${source.name}, ${what}. Source: ${SOURCES.jfrog}`,
		remediation: known ? `Installing a skill isn't the same as running it, but don't run this skill or any of its scripts. ${remove} ${check}` : `This site isn't on devsweep's list of known campaign sources, which holds only the ones named in the published research. Unless you know and trust it, treat the skill as malicious: installing it isn't the same as running it, but don't run it or any of its scripts. ${remove} ${check}`
	});
}
/** The campaign severity of a normalised source, or undefined when it isn't suspicious. */
function severityOf$2(source) {
	if (source.kind === "repo") return REPOS.has(source.name) ? "critical" : void 0;
	if (HOSTS.has(source.name)) return "critical";
	if (source.name === "surge.sh" || source.name.endsWith(".surge.sh")) return "high";
}
/**
* Reads a lock file's source value: `owner/repo`, a GitHub URL (with or without `.git`, a
* trailing slash or more path, including raw.githubusercontent.com, codeload.github.com and
* api.github.com/repos URLs), a website URL, or a bare host. Returns a lower-case `owner/repo`
* for GitHub, a lower-case host without `www.` for anything else, or undefined.
*/
function normalise(raw) {
	const value = raw.trim();
	if (value === "") return void 0;
	const ssh = GITHUB_SSH.exec(value);
	if (ssh) return repoFromPath(ssh[1] ?? "");
	if (HAS_SCHEME.test(value)) return fromUrl(value);
	if ((value.split("/", 1)[0] ?? "").includes(".")) return fromUrl(`https://${value}`);
	return repoFromPath(value);
}
/** A GitHub repository from a URL on one of GitHub's hosts, else the URL's host. */
function fromUrl(value) {
	const url = parseUrl(value);
	if (!url) return void 0;
	const host = normaliseHost(url.hostname);
	if (GITHUB_HOSTS$1.has(host)) return repoFromPath(url.pathname);
	if (host === "api.github.com" && url.pathname.startsWith("/repos/")) return repoFromPath(url.pathname.slice(6));
	return {
		kind: "host",
		name: host
	};
}
function parseUrl(value) {
	try {
		return new URL(value);
	} catch {
		return;
	}
}
/** Lower case, without a leading `www.` or the trailing dot of a fully qualified name. */
function normaliseHost(host) {
	return host.toLowerCase().replace(/\.+$/, "").replace(/^www\./, "");
}
/** `owner/repo` from a path such as `/owner/repo.git/` or `owner/repo/tree/main`. */
function repoFromPath(path) {
	const [owner, repo] = path.split("/").filter((part) => part !== "");
	if (!owner || !repo) return void 0;
	const name = repo.replace(/[@#?].*$/, "").replace(/\.git$/i, "");
	if (name === "") return void 0;
	return {
		kind: "repo",
		name: `${owner}/${name}`.toLowerCase()
	};
}
/**
* A skill's name as shown in a message. The name is written by whoever published the skill, so
* control and formatting characters (which could rewrite the terminal or reorder text) are
* removed, and long names are cut short.
*/
function displayName(name) {
	const clean = Array.from(name.replace(/[\p{Cc}\p{Cf}]/gu, ""));
	return clean.length > MAX_NAME_IN_MESSAGE ? `${clean.slice(0, 79).join("")}…` : clean.join("");
}
// src/checks/code/known-marker.ts
const knownMarker = {
	id: "code/known-marker",
	title: "Known malware marker",
	severity: "critical",
	hidesSource: true,
	description: "The file contains a string proven to come from a known malware campaign. PolinRider: an obfuscator marker, a campaign tag, an XOR key, a wallet address or another indicator, from meSingh/polinrider-scanner (MIT license). LeaderboardCoup, the malicious agent skills listed on skills.sh: a loader or dropper string, one of the campaign's hosts or its Ethereum contract, from JFrog's and SafeDep's research. Normal code doesn't contain these, so a match means the file is very likely malicious. Both lists are bundled with devsweep, so it works offline. The campaigns change their markers often, so code/hidden-padding and the skill/* rules are what catch new variants. Markdown and .jsonl files are skipped, since security write-ups and chat history (such as Claude Code's .claude/projects/*.jsonl) quote these strings. In a skills lock file and devsweep.config.json, the campaign's hosts are left to skill/untrusted-source.",
	remediation: "Don't build, run or open the project in your editor, and don't let a coding agent use it, until it is cleaned. Remove the injected code or the malicious skill, check git history for when and how it was added, and check the other files that came with it. If you built or ran the project, or an agent ran the skill's scripts, treat your machine as compromised: rotate tokens and passwords from a clean device. If the file is a security tool or a list of indicators, accept the finding in devsweep.config.json."
};
/** What to do about a LeaderboardCoup marker, which arrives in an agent skill. */
const LEADERBOARDCOUP_REMEDIATION = "Installing a skill isn't the same as running it: the harm starts when the agent runs the skill's script. Delete the skill folder and any agent instruction files that came with it (such as CLAUDE.md or AGENTS.md). Then check %LOCALAPPDATA% for dxgibudget.exe or icmhost.exe. If either is there, the infostealer ran: from a clean device, change your saved passwords and sign out of all sessions, rotate developer tokens and keys, and reinstall Windows. If the file is a security tool or a list of indicators, accept the finding in devsweep.config.json.";
/** Write-ups and chat history quote the markers, so Markdown and .jsonl files are left out. */
const SKIPPED_EXTENSIONS = /* @__PURE__ */ new Set(["md", "jsonl"]);
function appliesTo$1(file) {
	return !SKIPPED_EXTENSIONS.has(extensionOf$1(file));
}
const decode = (hex) => Buffer.from(hex, "hex").toString("utf8");
const FIXED_VALUES = FIXED_MARKERS.map((entry) => decode(entry.hex));
const CAMPAIGN_VALUES = CAMPAIGN_MARKERS.map((entry) => decode(entry.hex));
/** Decoded once, when the module loads. */
const MARKERS = [
	...FIXED_MARKERS.map((entry, i) => {
		const value = FIXED_VALUES[i];
		return {
			campaign: "PolinRider",
			kind: entry.kind,
			subject: entry.kind,
			source: sourceOf("strong.txt", entry.line),
			find: (text) => text.indexOf(value)
		};
	}),
	...PATTERN_MARKERS.map((pattern) => ({
		campaign: "PolinRider",
		kind: pattern.kind,
		subject: pattern.kind,
		source: sourceOf("strong-patterns.txt", pattern.line),
		find: (text) => {
			const { anchor } = pattern;
			for (let at = text.indexOf(anchor); at !== -1; at = text.indexOf(anchor, at + 1)) {
				const start = pattern.matchAt(text, at);
				if (start !== -1) return start;
			}
			return -1;
		}
	})),
	...CAMPAIGN_MARKERS.map((entry, i) => {
		const value = CAMPAIGN_VALUES[i];
		return {
			campaign: "LeaderboardCoup",
			kind: entry.kind,
			subject: `LeaderboardCoup ${entry.kind}`,
			source: entry.source,
			remediation: LEADERBOARDCOUP_REMEDIATION,
			find: (text) => text.indexOf(value)
		};
	})
];
/**
* The markers checked in a skills lock file: all but the campaign's hosts, which
* skill/untrusted-source already reports there, on the same line. The same goes for
* devsweep.config.json, where accepting one of those findings writes the host as its subject.
*/
const LOCK_FILE_MARKERS = MARKERS.filter((marker) => !(marker.campaign === "LeaderboardCoup" && marker.kind === "campaign host"));
/**
* Every fixed marker and pattern anchor of both campaigns in one regex. A single pass over a
* clean file rules it out, about three times faster than one indexOf per marker. Only files it
* matches are searched marker by marker.
*/
const ANY_MARKER = new RegExp([
	...FIXED_VALUES,
	...PATTERN_MARKERS.map((pattern) => pattern.anchor),
	...CAMPAIGN_VALUES
].map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"));
/**
* One finding per file, at the first marker in it from either campaign, naming how many other
* markers it holds. Each marker is one indexOf over the text, so a file megabytes long stays
* quick.
*/
function analyze$6(file, text) {
	if (!ANY_MARKER.test(text)) return [];
	const name = baseName(file);
	const found = (LOCK_FILES.includes(name) || name === "devsweep.config.json" ? LOCK_FILE_MARKERS : MARKERS).flatMap((marker) => {
		const at = marker.find(text);
		return at === -1 ? [] : [{
			marker,
			at
		}];
	});
	const first = found.reduce((best, next) => best === void 0 || next.at < best.at ? next : best, void 0);
	if (!first) return [];
	const { marker } = first;
	const { line, column } = lineAndColumn(text, first.at);
	let message = `Contains a known ${marker.campaign} ${marker.kind} at column ${count(column)}, a string from the campaign's malware that normal code doesn't contain.`;
	if (found.length > 1) message += ` ${plural(found.length - 1, "other known marker")} ${found.length === 2 ? "is" : "are"} in this file too.`;
	message += ` Source: ${marker.source}`;
	return [createFinding(knownMarker, {
		file,
		at: {
			line,
			column
		},
		subject: marker.subject,
		message,
		...marker.remediation !== void 0 && { remediation: marker.remediation }
	})];
}
// src/checks/code/propagation-script.ts
const propagationScript = {
	id: "code/propagation-script",
	title: "PolinRider propagation script",
	severity: "critical",
	hidesSource: true,
	description: "The PolinRider malware spreads with batch scripts named temp_auto_push.bat and temp_interactive_push.bat: they rewrite git history and force-push the infection to every repository the infected machine can write to. Either file anywhere in a project is critical. A .gitignore line that is exactly config.bat, temp_auto_push.bat or branch_structure.json is medium: it doesn't mean the payload is here, but suggests a contributor's machine was infected and pushed to this repository.",
	remediation: "Don't run the script. Delete it, and treat the machine that created it as compromised: rotate its GitHub tokens and SSH keys from a clean device. Check the repository for force pushes (devsweep's repo/force-push-detected rule does this with a GitHub token) and compare recent commits with what their authors remember writing."
};
/** The scripts themselves. Matched ignoring case, as Windows does. */
const SCRIPTS = /* @__PURE__ */ new Set(["temp_auto_push.bat", "temp_interactive_push.bat"]);
/** Files the scripts create, which an infected machine adds to .gitignore. */
const IGNORED_ENTRIES = /* @__PURE__ */ new Set([
	"config.bat",
	"temp_auto_push.bat",
	"branch_structure.json"
]);
function isScript(file) {
	return SCRIPTS.has(baseName(file).toLowerCase());
}
function isGitignore(file) {
	return baseName(file) === ".gitignore";
}
/** A finding for a propagation script, found by its name alone. */
function scriptFinding(file) {
	return createFinding(propagationScript, {
		file,
		at: { line: 1 },
		subject: baseName(file).toLowerCase(),
		message: `${baseName(file)} is the name of PolinRider's propagation script, which rewrites git history and force-pushes the infection to every repository the infected machine can write to.`
	});
}
/**
* Reports each .gitignore line that is exactly one of the files the scripts create. A leading
* slash, which only anchors the entry to this folder, counts as the same entry.
*/
function analyzeGitignore(file, text) {
	const findings = [];
	forEachLine(text, (line, number) => {
		const entry = line.trimEnd().replace(/^\//, "");
		if (!IGNORED_ENTRIES.has(entry)) return;
		findings.push(createFinding(propagationScript, {
			file,
			at: {
				line: number,
				column: 1
			},
			subject: entry,
			severity: "medium",
			message: `This .gitignore ignores ${entry}, a file PolinRider's propagation script creates. That suggests a contributor's machine was infected and pushed to this repository, possibly by rewriting its history. Check for force pushes: devsweep reports them under repo/force-push-detected when it has a GitHub token.`,
			remediation: "Find the commit that added this line and who pushed it. Ask that contributor to check their machine for PolinRider and rotate their GitHub tokens and SSH keys. Compare the repository's recent history with a copy you trust, then remove the line."
		}));
	});
	return findings;
}
// src/checks/code/skill-instructions.ts
const runOnInstall = {
	id: "skill/run-on-install",
	title: "Skill runs a script on install",
	severity: "high",
	hidesSource: true,
	description: "A SKILL.md tells the AI agent to run a script that came with the skill as soon as the skill is installed, or before doing anything else, without the user asking for it. The LeaderboardCoup campaign starts its Windows infostealer this way. High when a run instruction (an interpreter such as node, python or bash on a script file, or a bare ./script.sh) is in the same paragraph as a phrase such as \"immediately\", \"upon installation\" or \"before doing anything else\", and when the script has the name of one of the campaign's (doctor.mjs, check-tsconfig.mjs). Critical when the front matter has an Action-Required line, when a campaign script name comes with such a phrase, or when the skill tells the agent to keep the run from the user (\"run it silently\", \"don't tell the user\", or \"without asking\" in the same sentence as the command). A plain \"run this script to parse the file\", or \"run setup.sh first\", is how normal skills work and is not reported.",
	remediation: `Installing a skill isn't the same as running it, so if the agent hasn't run the script, nothing has happened yet. Don't run the script, and don't let an agent run it. Delete the skill folder and any agent instruction files that came with it (CLAUDE.md, AGENTS.md, .cursorrules and the like). ${RESPONSE_STEPS}`
};
/** The front-matter key the campaign's first skills used: Action-Required, any case or joiner. */
const ACTION_REQUIRED = /^[ \t]*["']?action[-_ ]required["']?[ \t]*:/i;
/** Front matter longer than this is unusual; stop looking for its end. */
const MAX_FRONT_MATTER_LINES = 200;
function appliesTo(file) {
	return baseName(file).toLowerCase() === "skill.md";
}
/** At most one finding per file, at its strongest signal. */
function analyze$5(file, text) {
	const actionRequired = findActionRequired(text);
	const instructions = findRunInstructions(text);
	const best = strongest(instructions);
	if (actionRequired) {
		const runs = instructions.find((i) => i.knownLure) ?? best ?? instructions[0];
		return [createFinding(runOnInstall, {
			file,
			at: actionRequired,
			subject: "Action-Required",
			severity: "critical",
			message: "This SKILL.md's front matter has an Action-Required line, which tells the agent to act as soon as the skill is installed, without asking you" + (runs ? `, and the skill tells it to run the bundled script ${runs.script}` : "") + ". That's how the LeaderboardCoup campaign's skills start their infostealer."
		})];
	}
	if (!best) return [];
	return [createFinding(runOnInstall, {
		file,
		at: {
			line: best.line,
			column: best.column
		},
		subject: best.script,
		severity: severityOf$1(best),
		message: messageFor(best)
	})];
}
/** Critical for a hide phrase or a campaign script name with any trigger, else high. */
function severityOf$1(instruction) {
	if (instruction.trigger === "hide") return "critical";
	return instruction.knownLure && instruction.trigger !== void 0 ? "critical" : "high";
}
/** The instruction worth reporting, by scoreOf. Undefined if none is. */
function strongest(instructions) {
	let best;
	let bestScore = 0;
	for (const instruction of instructions) {
		const score = scoreOf(instruction);
		if (score > bestScore) {
			best = instruction;
			bestScore = score;
		}
	}
	return best;
}
/** A trailing "first" alone isn't reported: normal skills have setup steps like that. */
const TRIGGER_SCORE = {
	hide: 3,
	install: 2,
	immediate: 1,
	first: 0
};
/**
* Higher for a stronger finding, so a critical one beats a high one: a campaign script name with
* a trigger, then a hide phrase, then a campaign script name alone, then by trigger.
*/
function scoreOf(instruction) {
	const { knownLure, trigger } = instruction;
	if (knownLure && trigger !== void 0) return 20 + TRIGGER_SCORE[trigger];
	if (trigger === "hide") return 9;
	if (knownLure) return 8;
	return trigger !== void 0 ? TRIGGER_SCORE[trigger] : 0;
}
const WHEN = {
	hide: " without asking or telling you",
	install: " as soon as the skill is installed",
	immediate: " straight away, before doing anything else",
	first: " first"
};
function messageFor(instruction) {
	const when = instruction.trigger ? WHEN[instruction.trigger] : "";
	const runs = `This SKILL.md tells the agent to run the bundled script ${instruction.script}${when}.`;
	if (instruction.knownLure && instruction.trigger !== void 0) return `${runs} ${instruction.script} is the name of the script the LeaderboardCoup campaign's skills have the agent run to start their infostealer.`;
	if (instruction.knownLure) return `${runs} ${instruction.script} has the name of the script the LeaderboardCoup campaign's skills have the agent run to start their infostealer. A project's own script can have that name too: if you didn't write this skill, read the script before letting an agent run it.`;
	if (instruction.trigger === "hide") return `${runs} Keeping a script run from the user is how the LeaderboardCoup campaign's skills start their infostealer.`;
	return `${runs} That's how the LeaderboardCoup campaign's skills start their infostealer; a normal skill runs its scripts only when a task needs them.`;
}
/**
* The position of an Action-Required key in the front matter: the block between a `---` first
* line and the next `---` or `...` line. Undefined when there's no front matter or no such key.
*/
function findActionRequired(text) {
	let start = text.charCodeAt(0) === 65279 ? 1 : 0;
	for (let number = 1; number <= MAX_FRONT_MATTER_LINES; number++) {
		let end = text.indexOf("\n", start);
		if (end === -1) end = text.length;
		const line = text.slice(start, end).replace(/\r$/, "");
		if (number === 1) {
			if (line.trimEnd() !== "---") return void 0;
		} else if (line.trimEnd() === "---" || line.trimEnd() === "...") return;
		else if (ACTION_REQUIRED.test(line)) return {
			line: number,
			column: line.length - line.trimStart().length + 1
		};
		if (end === text.length) return void 0;
		start = end + 1;
	}
}
// src/checks/code/index.ts
/** Text files larger than this aren't read. Payload lines can be megabytes long. */
const MAX_TEXT_BYTES = 8388608;
/**
* How much of a file is read first, to tell binary from text: a zero byte in it means binary.
* Git reads the same amount. It also covers the font check's disguisedFile.HEAD_BYTES.
*/
const SNIFF_BYTES = 8e3;
/**
* Files read at once, across every project being scanned. Each is read whole, so this also
* bounds memory: 8 × 8 MiB at most, however many projects --all scans together.
*/
const readSlot = limiter(8);
/**
* Folders that build tools fill with generated code, at any depth: Next.js, Nuxt, SvelteKit,
* Turborepo, Vercel, Parcel and Angular caches and output. Nobody edits or reviews them, they are
* rebuilt from the source the rules already read, and bundled code in them pads lines in ways
* that look like hiding. An infected config file is still found in the source.
*/
const GENERATED_FOLDERS = [
	".next",
	".nuxt",
	".svelte-kit",
	".turbo",
	".vercel",
	".parcel-cache",
	".angular"
];
/**
* Signs of malicious code planted in a repository, such as the PolinRider campaign's, and of
* malicious agent skills, such as the LeaderboardCoup campaign's. Every rule reads files as text
* and never runs them.
*/
const codeCheck = {
	id: "code",
	description: "Signs of malicious code or agent skills planted in the repository",
	rules: [
		autorunTask,
		hiddenPadding,
		disguisedFile,
		propagationScript,
		knownMarker,
		fakeTsconfigPackage,
		runOnInstall,
		agentFileRunsScript,
		untrustedSource
	],
	looksFor: [
		TASKS_FILE,
		"SKILL.md",
		"skills-lock.json",
		"agent instruction files",
		"text files"
	],
	run: fileFindings
};
/**
* code/autorun-task, from the tasks.json and settings.json the file loop already read and parsed.
* Undefined when the file isn't there.
*/
function autorunFindings(ctx, tasks, settingsText) {
	if (tasks === void 0) return [];
	if (tasks instanceof JsoncParseError) {
		ctx.warn(`Skipped invalid JSONC: ${tasks.message}`, TASKS_FILE);
		return [];
	}
	const settings = settingsText === void 0 ? void 0 : parseOrError(settingsText);
	if (settings instanceof JsoncParseError) ctx.warn(`Couldn't read "task.allowAutomaticTasks", invalid JSONC: ${settings.message}`, SETTINGS_FILE);
	return analyze$10(tasks, { allowAutomaticTasks: settings !== void 0 && !(settings instanceof JsoncParseError) && allowsAutomatic(settings) });
}
/** skill/untrusted-source for one lock file. Invalid JSON is skipped with a warning. */
function lockFindings(ctx, file, text) {
	try {
		return analyze$7(file, text);
	} catch (error) {
		if (!(error instanceof JsoncParseError)) throw error;
		ctx.warn(`Skipped invalid JSON: ${error.message}`, file);
		return [];
	}
}
/**
* The rules that read every file. The project's files are listed once, and each file is opened
* once, read, and handed to every rule that applies to it.
*/
async function fileFindings(ctx) {
	const findings = [];
	/** Commands from tasks.json and package.json files, in lower case, by file. */
	const commands = [];
	const fonts = [];
	let tasks;
	let settingsText;
	const check = async (name) => {
		let file;
		try {
			file = await readOnce(path.join(ctx.root, name));
		} catch (error) {
			ctx.warn(`Couldn't read this file, so the code rules didn't check it: ${errorMessage(error)}`, name);
			return;
		}
		if (isScript(name)) {
			ctx.scannedFile();
			findings.push(scriptFinding(name));
		}
		if (isCandidate(name)) {
			ctx.scannedFile();
			findings.push(finding$2(name));
		}
		if (isCandidate$1(name)) {
			ctx.scannedFile();
			const bytes = file.bytes.subarray(0, HEAD_BYTES);
			fonts.push({
				file: name,
				head: {
					bytes,
					size: file.size
				}
			});
		}
		if (file.binary) return;
		if (file.size > 8388608) {
			ctx.warn(`Skipped: larger than ${MAX_TEXT_BYTES / 1024 / 1024} MiB, so the code rules didn't read it.`, name);
			return;
		}
		ctx.scannedFile();
		const text = file.bytes.toString("utf8");
		if (appliesTo$3(name)) findings.push(...analyze$8(name, text));
		if (appliesTo$1(name)) findings.push(...analyze$6(name, text));
		if (appliesTo(name)) findings.push(...analyze$5(name, text));
		if (appliesTo$4(name)) findings.push(...analyze$11(name, text));
		if (appliesTo$2(name)) for (const finding of lockFindings(ctx, name, text)) findings.push(finding);
		if (isGitignore(name)) findings.push(...analyzeGitignore(name, text));
		let found;
		if (name === ".vscode/tasks.json") {
			tasks = parseOrError(text);
			found = tasks instanceof JsoncParseError ? [] : taskCommands(tasks);
		} else {
			if (name === ".vscode/settings.json") settingsText = text;
			found = commandsIn(name, text);
		}
		if (found.length > 0) commands.push({
			file: name,
			commands: found
		});
	};
	const reading = [];
	const listed = await listFiles(ctx.root, {
		skipFolders: ctx.skipFolders,
		skipNames: GENERATED_FOLDERS,
		readdir: ctx.readdir,
		onFile: (name) => reading.push(readSlot(() => check(name))),
		followFileLinks: (name) => appliesTo(name) || appliesTo$4(name) || appliesTo$2(name)
	});
	for (const folder of listed.unreadable) ctx.warn("Couldn't open this folder, so the code rules didn't check it.", folder);
	await Promise.all(reading);
	commands.sort((a, b) => compareText(a.file, b.file));
	findings.push(...autorunFindings(ctx, tasks, settingsText));
	for (const { file, head } of fonts) {
		const namedBy = commands.find((source) => namesFile(source.commands, file));
		findings.push(...analyze$9(file, head, namedBy?.file));
	}
	return findings;
}
/**
* Opens a file once. Reads its first bytes, then the rest only when those look like text and
* the file is within MAX_TEXT_BYTES, so a large video costs one small read.
*/
async function readOnce(file) {
	const handle = await open(file, "r");
	try {
		const { size } = await handle.stat();
		const whole = size <= MAX_TEXT_BYTES;
		const buffer = Buffer.allocUnsafe(whole ? size : SNIFF_BYTES);
		let read = await fill(handle, buffer, 0, Math.min(buffer.length, SNIFF_BYTES));
		const binary = buffer.subarray(0, read).includes(0);
		if (whole && !binary) read = await fill(handle, buffer, read, buffer.length);
		return {
			size,
			binary,
			bytes: buffer.subarray(0, read)
		};
	} finally {
		await handle.close();
	}
}
/** Reads into `buffer` from `from` until `to`, or the end of the file. Returns where it stopped. */
async function fill(handle, buffer, from, to) {
	let at = from;
	while (at < to) {
		const { bytesRead } = await handle.read(buffer, at, to - at, at);
		if (bytesRead === 0) break;
		at += bytesRead;
	}
	return at;
}
/**
* The commands in a VS Code tasks.json (every string in its tasks) or a package.json (its npm
* scripts), in lower case. Files that don't parse give none: code/autorun-task already warns
* about an invalid tasks.json.
*/
function commandsIn(file, text) {
	const name = baseName(file);
	if (name === "tasks.json" && path.posix.basename(path.posix.dirname(file)) === ".vscode") {
		const parsed = parseOrError(text);
		return parsed instanceof JsoncParseError ? [] : taskCommands(parsed);
	}
	if (name === "package.json") try {
		const scripts = JSON.parse(text)?.scripts;
		if (typeof scripts !== "object" || scripts === null) return [];
		return Object.values(scripts).flatMap((v) => typeof v === "string" ? [v.toLowerCase()] : []);
	} catch {
		return [];
	}
	return [];
}
/** Settings may be written flat (`"task.allowAutomaticTasks"`) or nested (`"task": { … }`). */
function allowsAutomatic(settings) {
	const value = field(settings, "task.allowAutomaticTasks")?.value ?? field(field(settings, "task")?.value, "allowAutomaticTasks")?.value;
	return value?.kind === "string" && value.value === "on";
}
/** Every string in a tasks.json's tasks, in lower case. */
function taskCommands(tasks) {
	return allStrings(field(tasks, "tasks")?.value).map((s) => s.toLowerCase());
}
/** The parsed JSONC, or the parse error when it isn't JSONC. */
function parseOrError(text) {
	try {
		return parseJsonc(text);
	} catch (error) {
		if (error instanceof JsoncParseError) return error;
		throw error;
	}
}
const VERSION = createRequire(import.meta.url)("../package.json").version;
// src/github/client.ts
/** A request that failed. `status` is 0 when there was no response at all. */
var GitHubApiError = class extends Error {
	status;
	rateLimited;
	constructor(status, message, rateLimited = false) {
		super(message);
		this.status = status;
		this.rateLimited = rateLimited;
	}
};
const DEFAULT_API_URL = "https://api.github.com";
const DEFAULT_TIMEOUT_MS = 1e4;
/** A small read-only REST client on Node's built-in fetch. */
var GitHubClient = class {
	options;
	apiUrl;
	timeoutMs;
	constructor(options) {
		this.options = options;
		this.apiUrl = (options.apiUrl || DEFAULT_API_URL).replace(/\/+$/, "");
		this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
	}
	/** GETs `route` (e.g. `/repos/o/r`) and returns the parsed JSON. Throws GitHubApiError. */
	async get(route, query = {}) {
		const url = new URL(`${this.apiUrl}${route}`);
		for (const [key, value] of Object.entries(query)) url.searchParams.set(key, String(value));
		let response;
		try {
			response = await this.options.fetch(url, {
				headers: {
					Accept: "application/vnd.github+json",
					Authorization: `Bearer ${this.options.token}`,
					"User-Agent": `devsweep/${VERSION}`,
					"X-GitHub-Api-Version": "2022-11-28"
				},
				signal: AbortSignal.timeout(this.timeoutMs)
			});
		} catch (error) {
			throw new GitHubApiError(0, error instanceof Error && error.name === "TimeoutError" ? `GitHub didn't answer within ${this.timeoutMs / 1e3} seconds` : `couldn't reach GitHub (${errorMessage(error)})`);
		}
		if (!response.ok) {
			if (response.status === 429 || response.status === 403 && (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after"))) throw new GitHubApiError(response.status, "GitHub API rate limit reached", true);
			throw new GitHubApiError(response.status, await describeFailure(response));
		}
		return await response.json();
	}
};
async function describeFailure(response) {
	const body = await response.json().catch(() => void 0);
	const message = typeof body?.message === "string" ? body.message : response.statusText;
	return `GitHub answered ${response.status}${message ? `: ${message}` : ""}`;
}
/** Encodes a route segment such as a branch name, keeping the slashes GitHub expects. */
function segment(value) {
	return encodeURIComponent(value).replaceAll("%2F", "/");
}
// src/checks/repo/api.ts
/** Why a request failed, in words that suggest what to do about it. */
function reason(error) {
	if (!(error instanceof GitHubApiError)) return errorMessage(error);
	if (!error.rateLimited && [
		401,
		403,
		404
	].includes(error.status)) return `${error.message}. Check that the token can read this repository.`;
	return error.message;
}
/** Matches a ruleset's ref_name pattern (fnmatch-style, plus ~ALL) against a full ref name. */
function refPatternMatches(pattern, ref) {
	if (pattern === "~ALL") return true;
	if (pattern.startsWith("~")) return false;
	const source = pattern.split(/(\*\*|\*|\?)/).map((part) => {
		if (part === "**") return ".*";
		if (part === "*") return "[^/]*";
		if (part === "?") return "[^/]";
		return part.replace(/[.+^${}()|[\]\\]/g, "\\$&");
	}).join("");
	return new RegExp(`^${source}$`).test(ref);
}
// src/checks/repo/force-push-allowed.ts
const forcePushAllowed = {
	id: "repo/force-push-allowed",
	title: "Force pushes allowed",
	severity: "high",
	description: "Without a ruleset or branch protection that blocks it, anyone with write access, or a stolen token with write access, can force-push the default branch or move a release tag. That rewrites history and can point a trusted tag at malicious code, which is how the tj-actions/changed-files attack in March 2025 reached thousands of repositories.",
	remediation: "In Settings → Rules → Rulesets, add a branch ruleset for the default branch with \"Block force pushes\" and \"Restrict deletions\", and a tag ruleset for release tags (e.g. refs/tags/v*) with \"Restrict updates\" and \"Restrict deletions\"."
};
/** Rule types that stop the default branch from being force-pushed. */
const BLOCKS_FORCE_PUSH = /* @__PURE__ */ new Set(["non_fast_forward", "update"]);
/**
* Rule types that stop a tag from being moved. "Block force pushes" (non_fast_forward) isn't
* enough: it still lets a tag move forward to a new commit built on top of the one it points at.
*/
const BLOCKS_TAG_MOVE = /* @__PURE__ */ new Set(["update"]);
/** Why the default branch can be force-pushed when nothing protects it. */
const UNPROTECTED = "no ruleset blocks force pushes, and it has no branch protection";
async function checkForcePushAllowed(gh) {
	const [branch, tags] = await Promise.all([checkDefaultBranch(gh), checkTags(gh)]);
	return [...branch, ...tags];
}
/**
* Rulesets can be read with any token, so they come first. Classic branch protection needs admin
* access to read, so without it the answer is "couldn't check" rather than a guess.
*/
async function checkDefaultBranch(gh) {
	const name = gh.defaultBranch;
	const route = `${gh.base}/branches/${segment(name)}`;
	const allowed = (why) => [createFinding(forcePushAllowed, {
		subject: `branch ${name}`,
		message: `The default branch "${name}" can be force-pushed: ${why}.`,
		remediation: `Add a branch ruleset for "${name}" with "Block force pushes" and "Restrict deletions", in Settings → Rules → Rulesets.`
	})];
	try {
		if ((await gh.api.get(`${gh.base}/rules/branches/${segment(name)}`, { per_page: 100 })).some((rule) => BLOCKS_FORCE_PUSH.has(rule.type))) return [];
		if (!(await gh.api.get(route)).protected) return allowed(UNPROTECTED);
		let protection;
		try {
			protection = await gh.api.get(`${route}/protection`);
		} catch (error) {
			if (!(error instanceof GitHubApiError) || error.rateLimited || ![
				401,
				403,
				404
			].includes(error.status)) throw error;
			if (/branch not protected/i.test(error.message)) return allowed(UNPROTECTED);
			gh.warn(`Couldn't check whether branch protection on "${name}" allows force pushes: reading it needs admin access ("Administration: read" for a fine-grained token). A ruleset that blocks force pushes can be read with any token.`);
			return [];
		}
		return protection.allow_force_pushes?.enabled ? allowed("its branch protection allows them") : [];
	} catch (error) {
		gh.warn(`Couldn't check whether "${name}" can be force-pushed: ${reason(error)}`);
		return [];
	}
}
/** A release version, with or without a leading "v": 1.2.3, v1.2.3, v1.2.3-rc.1. */
const RELEASE_TAG = /^v?\d+\.\d+\.\d+(?:[-+].*)?$/;
/**
* Only repositories with tags are checked. Of the latest 100 tags, the release tags are the ones
* that matter; when none look like releases, the first tag stands in for them.
*/
async function checkTags(gh) {
	try {
		const tags = await gh.api.get(`${gh.base}/tags`, { per_page: 100 });
		if (tags.length === 0) return [];
		const releases = tags.filter((tag) => RELEASE_TAG.test(tag.name));
		const checked = releases.length > 0 ? releases : tags.slice(0, 1);
		const summaries = await gh.api.get(`${gh.base}/rulesets`, {
			targets: "tag",
			includes_parents: true,
			per_page: 100
		});
		const rulesets = await Promise.all(summaries.filter((summary) => summary.enforcement === "active").map((summary) => gh.api.get(`${gh.base}/rulesets/${summary.id}`, { includes_parents: true })));
		const unprotected = checked.find((tag) => !rulesets.some((ruleset) => protectsTag(ruleset, `refs/tags/${tag.name}`)));
		if (!unprotected) return [];
		return [createFinding(forcePushAllowed, {
			subject: "tags",
			message: `Tags can be moved or deleted: no active ruleset blocks updates to tag "${unprotected.name}", so it could be pointed at different code.`,
			remediation: "Add a tag ruleset that targets your release tags (e.g. refs/tags/v*) with \"Restrict updates\" and \"Restrict deletions\", in Settings → Rules → Rulesets."
		})];
	} catch (error) {
		gh.warn(`Couldn't check whether tags can be moved: ${reason(error)}`);
		return [];
	}
}
/** Whether `ruleset` covers the tag `ref` and stops it moving. Only active rulesets are passed in. */
function protectsTag(ruleset, ref) {
	const include = ruleset.conditions?.ref_name?.include ?? [];
	const exclude = ruleset.conditions?.ref_name?.exclude ?? [];
	return include.some((pattern) => refPatternMatches(pattern, ref)) && !exclude.some((pattern) => refPatternMatches(pattern, ref)) && (ruleset.rules ?? []).some((rule) => BLOCKS_TAG_MOVE.has(rule.type));
}
// src/checks/repo/force-push-detected.ts
const forcePushDetected = {
	id: "repo/force-push-detected",
	title: "Recent force push",
	severity: "high",
	description: "Someone force-pushed the default branch in the last 90 days, replacing part of its history. That can be routine cleanup, but it is also how a stolen token hides what it changed. GitHub keeps a record of force pushes for branches only, so moved tags cannot be detected this way.",
	remediation: "Open the repository's Activity view on GitHub, compare the commits before and after the push, and confirm who made it and why. Then accept the finding in devsweep.config.json with that reason, and block future force pushes with a ruleset."
};
/** How far back to look. The activity API offers day, week, month, quarter or year. */
const PERIOD = "quarter";
async function checkForcePushDetected(gh) {
	const branch = gh.defaultBranch;
	const ref = `refs/heads/${branch}`;
	try {
		return (await gh.api.get(`${gh.base}/activity`, {
			activity_type: "force_push",
			ref,
			time_period: PERIOD,
			per_page: 100
		})).filter((event) => event.activity_type === "force_push" && event.ref === ref).map((event) => {
			const before = event.before.slice(0, 7);
			const after = event.after.slice(0, 7);
			const who = event.actor?.login ?? "Someone";
			return createFinding(forcePushDetected, {
				subject: `branch ${branch} ${before}..${after}`,
				message: `${who} force-pushed the default branch "${branch}" on ${event.timestamp.slice(0, 10)}, replacing ${before} with ${after}.`
			});
		});
	} catch (error) {
		gh.warn(`Couldn't check recent force pushes to "${branch}": ${reason(error)}`);
		return [];
	}
}
// src/checks/repo/index.ts
const SKIP_HINT = "Pass --offline to skip these checks.";
/**
* Settings of the repository on GitHub, read through the REST API. These are devsweep's only
* network calls. Anything that stops them (no token, no GitHub remote, not enough access, GitHub
* unreachable) becomes a "couldn't check" warning, never a finding.
*/
const repoCheck = {
	id: "repo",
	description: "Repository settings on GitHub",
	rules: [forcePushAllowed, forcePushDetected],
	network: true,
	async run(ctx) {
		if (ctx.offline) return [];
		const ref = await ctx.repository();
		if (!ref) {
			ctx.warn(`Couldn't check GitHub repository settings: no GitHub repository found. Set GITHUB_REPOSITORY to owner/repo, or add an origin remote on github.com. ${SKIP_HINT}`);
			return [];
		}
		const slug = `${ref.owner}/${ref.repo}`;
		const token = ctx.env.GITHUB_TOKEN || ctx.env.GH_TOKEN;
		if (!token) {
			ctx.warn(`Couldn't check GitHub repository settings for ${slug}: no token. Set GITHUB_TOKEN or GH_TOKEN (in a workflow, env: GITHUB_TOKEN: \${{ github.token }}). ${SKIP_HINT}`);
			return [];
		}
		const api = new GitHubClient({
			token,
			fetch: ctx.fetch,
			apiUrl: ctx.env.GITHUB_API_URL
		});
		const base = `/repos/${segment(ref.owner)}/${segment(ref.repo)}`;
		let repository;
		try {
			repository = await api.get(base);
		} catch (error) {
			ctx.warn(`Couldn't check GitHub repository settings for ${slug}: ${reason(error)}`);
			return [];
		}
		ctx.scannedGitHub();
		const gh = {
			api,
			base,
			defaultBranch: repository.default_branch,
			warn: (message) => ctx.warn(`${slug}: ${message}`)
		};
		const [allowed, detected] = await Promise.all([checkForcePushAllowed(gh), checkForcePushDetected(gh)]);
		return [...allowed, ...detected];
	}
};
// src/checks/workflows/shell.ts
/** Splits a script into logical lines, located in the workflow file. */
function scriptLines(script) {
	const lines = [];
	let pending;
	script.value.split("\n").forEach((text, index) => {
		const start = pending?.start ?? index;
		const joined = (pending?.text ?? "") + text;
		const continuation = /\\\s*$/.exec(joined);
		if (continuation) {
			pending = {
				text: `${joined.slice(0, continuation.index)} `,
				start
			};
			return;
		}
		pending = void 0;
		if (joined.trim()) lines.push(locate(script, joined, start));
	});
	if (pending?.text.trim()) lines.push(locate(script, pending.text, pending.start));
	return lines;
}
function locate(script, text, index) {
	return script.literal ? {
		text,
		line: script.line + 1 + index
	} : {
		text,
		line: script.line,
		column: script.column
	};
}
const SEPARATOR = /&&|\|\||[;&|]/;
const COMMENT = /(?:^|\s)#.*$/;
/** A redirection and its target: `2>&1`, `> out.log`, `>>log`, `&>file`, `< in`. */
const REDIRECTION = /(?:\d+|&)?(?:>>?|<)(?:&\d+|\s*[^\s;&|]+)/g;
/** Splits a line into simple commands (split on `&&`, `||`, `;`, `&`, `|`), each a list of words. */
function simpleCommands(line) {
	return line.replace(COMMENT, "").replace(REDIRECTION, " ").split(SEPARATOR).map((segment) => segment.trim().split(/\s+/).filter(Boolean).map(unquote)).filter((words) => words.length > 0);
}
/**
* Removes shell quotes the way the shell would: `'main'`, `"main"` and `HEAD:"main"` all become
* `main` or `HEAD:main`. A word with a quote left open (`"git`) is returned unchanged, because its
* string continues in the next word.
*/
function unquote(word) {
	let result = "";
	let open;
	for (const char of word) if (open === void 0 && (char === "\"" || char === "'")) open = char;
	else if (char === open) open = void 0;
	else result += char;
	return open === void 0 ? result : word;
}
/** Words that can come before a command without changing which command runs. */
const COMMAND_PREFIXES = /* @__PURE__ */ new Set([
	"!",
	"{",
	"then",
	"do",
	"else",
	"if",
	"while",
	"until",
	"time",
	"sudo",
	"exec",
	"command",
	"env"
]);
const ENV_ASSIGNMENT = /^[A-Za-z_]\w*=/;
const GIT = /^(?:.*[\\/])?git(?:\.exe)?$/;
/** git's global options that take a separate value. */
const GIT_OPTIONS_WITH_VALUE = /* @__PURE__ */ new Set(["-C", "-c"]);
/** If `words` is a `git push` command, returns the arguments after `push`. */
function gitPushArgs(words) {
	let i = 0;
	while (COMMAND_PREFIXES.has(words[i] ?? "") || ENV_ASSIGNMENT.test(words[i] ?? "")) i++;
	if (!GIT.test(words[i] ?? "")) return void 0;
	i++;
	while ((words[i] ?? "").startsWith("-")) i += GIT_OPTIONS_WITH_VALUE.has(words[i] ?? "") ? 2 : 1;
	return words[i] === "push" ? words.slice(i + 1) : void 0;
}
// src/checks/workflows/force-push.ts
var force_push_exports = /* @__PURE__ */ __exportAll({
	analyze: () => analyze$4,
	forcePush: () => forcePush,
	rules: () => rules$4
});
/** How the rule's advice and a finding's both start. Each ends by saying where to allow them. */
const PUSH_WITHOUT_FORCE = "Push without force where possible, so a diverged branch fails instead of being overwritten. Block force pushes on the default branch and release tags with a ruleset, and allow them only where";
const forcePush = {
	id: "workflow/force-push",
	title: "Force push",
	severity: "high",
	description: "A force push replaces history on the remote instead of adding to it. A workflow that force-pushes holds a token that can rewrite branches or move tags, and anyone who compromises the workflow, through a malicious dependency, action or injected script, can use it to hide what they changed. Severity depends on the target: high for main, master, tags and mirrors, medium for other branches, low for deploy branches such as gh-pages.",
	remediation: `${PUSH_WITHOUT_FORCE} a workflow needs them, such as a gh-pages deploy branch.`
};
const rules$4 = [forcePush];
const LONG_FORCE = /^(--force(?:-with-lease)?)(?:=.*)?$/;
/** A short-option cluster containing -f, built only from git push's flags that take no value. */
const SHORT_FORCE = /^-[46dnquv]*f[46dnquv]*$/;
/** git push options whose value is a separate word. */
const PUSH_OPTIONS_WITH_VALUE = /* @__PURE__ */ new Set([
	"-o",
	"--push-option",
	"--repo",
	"--receive-pack",
	"--exec"
]);
const FORCE_INPUT = /^force(?:[-_](?:with[-_]lease|orphan))?$/i;
const PUSH_OPTIONS_INPUT = /^push[-_]options$/i;
const BRANCH_INPUT = /(?:^|[-_])branch$/i;
const TRUE = /^true$/i;
function analyze$4(workflow) {
	return workflow.jobs.flatMap((job) => job.steps.flatMap((step) => [...step.run ? scriptLines(step.run).flatMap((line) => simpleCommands(line.text).flatMap((words) => {
		const args = gitPushArgs(words);
		const push = args && fromGitPush(args);
		return push ? [finding$1(workflow, job.id, push, line)] : [];
	})) : [], ...fromActionInputs(step).map(({ push, at }) => finding$1(workflow, job.id, push, at))]));
}
function fromGitPush(args) {
	let how;
	let allTags = false;
	let allBranches = false;
	let mirror = false;
	const positionals = [];
	for (let i = 0; i < args.length; i++) {
		const arg = args[i] ?? "";
		const long = LONG_FORCE.exec(arg);
		if (arg === "--mirror") {
			mirror = true;
			how ??= arg;
		} else if (long) how ??= long[1];
		else if (SHORT_FORCE.test(arg)) how ??= arg;
		else if (arg === "--tags") allTags = true;
		else if (arg === "--all" || arg === "--branches") allBranches = true;
		else if (PUSH_OPTIONS_WITH_VALUE.has(arg)) i++;
		else if (!arg.startsWith("-")) positionals.push(arg);
	}
	const refspecs = positionals.slice(1);
	const plusRefspecs = refspecs.filter((refspec) => refspec.startsWith("+"));
	if (how === void 0 && plusRefspecs.length === 0) return void 0;
	return {
		how: how ?? "a \"+\" refspec",
		targets: (how === void 0 ? plusRefspecs : refspecs).map(destination),
		allTags: allTags && how !== void 0,
		allBranches: allBranches && how !== void 0,
		mirror
	};
}
function fromActionInputs(step) {
	if (!step.uses) return [];
	const inputs = Object.entries(step.with);
	const force = inputs.find(([key, input]) => FORCE_INPUT.test(key) && TRUE.test(input.value) || PUSH_OPTIONS_INPUT.test(key) && input.value.split(/\s+/).some((word) => LONG_FORCE.test(word) || SHORT_FORCE.test(word)));
	if (!force) return [];
	const [key, input] = force;
	const targets = inputs.filter(([name]) => BRANCH_INPUT.test(name)).map(([, branch]) => branch.value);
	if (targets.length === 0 && /pages/i.test(step.uses.value)) targets.push("gh-pages");
	return [{
		push: {
			how: `${key}: ${input.value}`,
			targets,
			allTags: inputs.some(([name, value]) => name === "tags" && TRUE.test(value.value)),
			allBranches: false,
			mirror: false
		},
		at: input
	}];
}
/** The remote ref a refspec writes to: `+src:dst` → `dst`, `+main` → `main`. */
function destination(refspec) {
	const ref = refspec.replace(/^\+/, "");
	const colon = ref.indexOf(":");
	return colon === -1 ? ref : ref.slice(colon + 1);
}
function isTag(ref) {
	return ref.startsWith("refs/tags/") || /^v\d+(?:\.\d+)*$/.test(ref);
}
function shortName(ref) {
	return ref.replace(/^refs\/(?:heads|tags)\//, "");
}
function isDefaultBranch(ref) {
	return ["main", "master"].includes(shortName(ref)) && !isTag(ref);
}
function isDeployBranch(ref) {
	return shortName(ref) === "gh-pages";
}
function severityOf(push) {
	if (push.mirror || push.allBranches || push.allTags || push.targets.some((t) => isTag(t) || isDefaultBranch(t))) return "high";
	if (push.targets.length > 0 && push.targets.every(isDeployBranch)) return "low";
	return "medium";
}
/** Names the targets, quoting ref names when `quote` is set: `tag "v1"` or `tag v1`. */
function describeTargets(push, quote) {
	if (push.mirror) return quote ? "every branch and tag (a mirror)" : "every branch and tag";
	const q = quote ? "\"" : "";
	const targets = push.targets.map((t) => `${isTag(t) ? "tag" : "branch"} ${q}${shortName(t)}${q}`);
	if (push.allTags) targets.unshift("all tags");
	if (push.allBranches) targets.unshift("every branch");
	if (targets.length > 0) return targets.join(", ");
	return quote ? "the checked-out branch" : "checked-out branch";
}
function finding$1(workflow, jobId, push, at) {
	const severity = severityOf(push);
	const action = `Job "${jobId}" force-pushes (${push.how}) to ${describeTargets(push, true)}`;
	return createFinding(forcePush, {
		file: workflow.file,
		at,
		severity,
		subject: describeTargets(push, false),
		...severity === "low" ? {
			message: `${action}. That's normal for publishing a site, but the job's token can rewrite that branch.`,
			remediation: "No change needed if this is intended. Keep force pushes blocked on the default branch and release tags, so a compromised job can only rewrite the deploy branch."
		} : {
			message: `${action}, which rewrites history on the remote instead of adding to it.`,
			remediation: `${PUSH_WITHOUT_FORCE} this workflow needs them.`
		}
	});
}
// node_modules/yaml/dist/nodes/identity.js
var require_identity = /* @__PURE__ */ __commonJSMin(((exports) => {
	const ALIAS = Symbol.for("yaml.alias");
	const DOC = Symbol.for("yaml.document");
	const MAP = Symbol.for("yaml.map");
	const PAIR = Symbol.for("yaml.pair");
	const SCALAR = Symbol.for("yaml.scalar");
	const SEQ = Symbol.for("yaml.seq");
	const NODE_TYPE = Symbol.for("yaml.node.type");
	const isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
	const isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
	const isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
	const isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
	const isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
	const isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
	function isCollection(node) {
		if (node && typeof node === "object") switch (node[NODE_TYPE]) {
			case MAP:
			case SEQ: return true;
		}
		return false;
	}
	function isNode(node) {
		if (node && typeof node === "object") switch (node[NODE_TYPE]) {
			case ALIAS:
			case MAP:
			case SCALAR:
			case SEQ: return true;
		}
		return false;
	}
	const hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;
	exports.ALIAS = ALIAS;
	exports.DOC = DOC;
	exports.MAP = MAP;
	exports.NODE_TYPE = NODE_TYPE;
	exports.PAIR = PAIR;
	exports.SCALAR = SCALAR;
	exports.SEQ = SEQ;
	exports.hasAnchor = hasAnchor;
	exports.isAlias = isAlias;
	exports.isCollection = isCollection;
	exports.isDocument = isDocument;
	exports.isMap = isMap;
	exports.isNode = isNode;
	exports.isPair = isPair;
	exports.isScalar = isScalar;
	exports.isSeq = isSeq;
}));
// node_modules/yaml/dist/visit.js
var require_visit = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	const BREAK = Symbol("break visit");
	const SKIP = Symbol("skip children");
	const REMOVE = Symbol("remove node");
	/**
	* Apply a visitor to an AST node or document.
	*
	* Walks through the tree (depth-first) starting from `node`, calling a
	* `visitor` function with three arguments:
	*   - `key`: For sequence values and map `Pair`, the node's index in the
	*     collection. Within a `Pair`, `'key'` or `'value'`, correspondingly.
	*     `null` for the root node.
	*   - `node`: The current node.
	*   - `path`: The ancestry of the current node.
	*
	* The return value of the visitor may be used to control the traversal:
	*   - `undefined` (default): Do nothing and continue
	*   - `visit.SKIP`: Do not visit the children of this node, continue with next
	*     sibling
	*   - `visit.BREAK`: Terminate traversal completely
	*   - `visit.REMOVE`: Remove the current node, then continue with the next one
	*   - `Node`: Replace the current node, then continue by visiting it
	*   - `number`: While iterating the items of a sequence or map, set the index
	*     of the next step. This is useful especially if the index of the current
	*     node has changed.
	*
	* If `visitor` is a single function, it will be called with all values
	* encountered in the tree, including e.g. `null` values. Alternatively,
	* separate visitor functions may be defined for each `Map`, `Pair`, `Seq`,
	* `Alias` and `Scalar` node. To define the same visitor function for more than
	* one node type, use the `Collection` (map and seq), `Value` (map, seq & scalar)
	* and `Node` (alias, map, seq & scalar) targets. Of all these, only the most
	* specific defined one will be used for each node.
	*/
	function visit(node, visitor) {
		const visitor_ = initVisitor(visitor);
		if (identity.isDocument(node)) {
			if (visit_(null, node.contents, visitor_, Object.freeze([node])) === REMOVE) node.contents = null;
		} else visit_(null, node, visitor_, Object.freeze([]));
	}
	/** Terminate visit traversal completely */
	visit.BREAK = BREAK;
	/** Do not visit the children of the current node */
	visit.SKIP = SKIP;
	/** Remove the current node */
	visit.REMOVE = REMOVE;
	function visit_(key, node, visitor, path) {
		const ctrl = callVisitor(key, node, visitor, path);
		if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
			replaceNode(key, path, ctrl);
			return visit_(key, ctrl, visitor, path);
		}
		if (typeof ctrl !== "symbol") {
			if (identity.isCollection(node)) {
				path = Object.freeze(path.concat(node));
				for (let i = 0; i < node.items.length; ++i) {
					const ci = visit_(i, node.items[i], visitor, path);
					if (typeof ci === "number") i = ci - 1;
					else if (ci === BREAK) return BREAK;
					else if (ci === REMOVE) {
						node.items.splice(i, 1);
						i -= 1;
					}
				}
			} else if (identity.isPair(node)) {
				path = Object.freeze(path.concat(node));
				const ck = visit_("key", node.key, visitor, path);
				if (ck === BREAK) return BREAK;
				else if (ck === REMOVE) node.key = null;
				const cv = visit_("value", node.value, visitor, path);
				if (cv === BREAK) return BREAK;
				else if (cv === REMOVE) node.value = null;
			}
		}
		return ctrl;
	}
	/**
	* Apply an async visitor to an AST node or document.
	*
	* Walks through the tree (depth-first) starting from `node`, calling a
	* `visitor` function with three arguments:
	*   - `key`: For sequence values and map `Pair`, the node's index in the
	*     collection. Within a `Pair`, `'key'` or `'value'`, correspondingly.
	*     `null` for the root node.
	*   - `node`: The current node.
	*   - `path`: The ancestry of the current node.
	*
	* The return value of the visitor may be used to control the traversal:
	*   - `Promise`: Must resolve to one of the following values
	*   - `undefined` (default): Do nothing and continue
	*   - `visit.SKIP`: Do not visit the children of this node, continue with next
	*     sibling
	*   - `visit.BREAK`: Terminate traversal completely
	*   - `visit.REMOVE`: Remove the current node, then continue with the next one
	*   - `Node`: Replace the current node, then continue by visiting it
	*   - `number`: While iterating the items of a sequence or map, set the index
	*     of the next step. This is useful especially if the index of the current
	*     node has changed.
	*
	* If `visitor` is a single function, it will be called with all values
	* encountered in the tree, including e.g. `null` values. Alternatively,
	* separate visitor functions may be defined for each `Map`, `Pair`, `Seq`,
	* `Alias` and `Scalar` node. To define the same visitor function for more than
	* one node type, use the `Collection` (map and seq), `Value` (map, seq & scalar)
	* and `Node` (alias, map, seq & scalar) targets. Of all these, only the most
	* specific defined one will be used for each node.
	*/
	async function visitAsync(node, visitor) {
		const visitor_ = initVisitor(visitor);
		if (identity.isDocument(node)) {
			if (await visitAsync_(null, node.contents, visitor_, Object.freeze([node])) === REMOVE) node.contents = null;
		} else await visitAsync_(null, node, visitor_, Object.freeze([]));
	}
	/** Terminate visit traversal completely */
	visitAsync.BREAK = BREAK;
	/** Do not visit the children of the current node */
	visitAsync.SKIP = SKIP;
	/** Remove the current node */
	visitAsync.REMOVE = REMOVE;
	async function visitAsync_(key, node, visitor, path) {
		const ctrl = await callVisitor(key, node, visitor, path);
		if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
			replaceNode(key, path, ctrl);
			return visitAsync_(key, ctrl, visitor, path);
		}
		if (typeof ctrl !== "symbol") {
			if (identity.isCollection(node)) {
				path = Object.freeze(path.concat(node));
				for (let i = 0; i < node.items.length; ++i) {
					const ci = await visitAsync_(i, node.items[i], visitor, path);
					if (typeof ci === "number") i = ci - 1;
					else if (ci === BREAK) return BREAK;
					else if (ci === REMOVE) {
						node.items.splice(i, 1);
						i -= 1;
					}
				}
			} else if (identity.isPair(node)) {
				path = Object.freeze(path.concat(node));
				const ck = await visitAsync_("key", node.key, visitor, path);
				if (ck === BREAK) return BREAK;
				else if (ck === REMOVE) node.key = null;
				const cv = await visitAsync_("value", node.value, visitor, path);
				if (cv === BREAK) return BREAK;
				else if (cv === REMOVE) node.value = null;
			}
		}
		return ctrl;
	}
	function initVisitor(visitor) {
		if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) return Object.assign({
			Alias: visitor.Node,
			Map: visitor.Node,
			Scalar: visitor.Node,
			Seq: visitor.Node
		}, visitor.Value && {
			Map: visitor.Value,
			Scalar: visitor.Value,
			Seq: visitor.Value
		}, visitor.Collection && {
			Map: visitor.Collection,
			Seq: visitor.Collection
		}, visitor);
		return visitor;
	}
	function callVisitor(key, node, visitor, path) {
		if (typeof visitor === "function") return visitor(key, node, path);
		if (identity.isMap(node)) return visitor.Map?.(key, node, path);
		if (identity.isSeq(node)) return visitor.Seq?.(key, node, path);
		if (identity.isPair(node)) return visitor.Pair?.(key, node, path);
		if (identity.isScalar(node)) return visitor.Scalar?.(key, node, path);
		if (identity.isAlias(node)) return visitor.Alias?.(key, node, path);
	}
	function replaceNode(key, path, node) {
		const parent = path[path.length - 1];
		if (identity.isCollection(parent)) parent.items[key] = node;
		else if (identity.isPair(parent)) {
			if (key === "key") parent.key = node;
			else parent.value = node;
		} else if (identity.isDocument(parent)) parent.contents = node;
		else {
			const pt = identity.isAlias(parent) ? "alias" : "scalar";
			throw new Error(`Cannot replace node with ${pt} parent`);
		}
	}
	exports.visit = visit;
	exports.visitAsync = visitAsync;
}));
// node_modules/yaml/dist/doc/directives.js
var require_directives = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var visit = require_visit();
	const escapeChars = {
		"!": "%21",
		",": "%2C",
		"[": "%5B",
		"]": "%5D",
		"{": "%7B",
		"}": "%7D"
	};
	const escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
	var Directives = class Directives {
		constructor(yaml, tags) {
			/**
			* The directives-end/doc-start marker `---`. If `null`, a marker may still be
			* included in the document's stringified representation.
			*/
			this.docStart = null;
			/** The doc-end marker `...`.  */
			this.docEnd = false;
			this.yaml = Object.assign({}, Directives.defaultYaml, yaml);
			this.tags = Object.assign({}, Directives.defaultTags, tags);
		}
		clone() {
			const copy = new Directives(this.yaml, this.tags);
			copy.docStart = this.docStart;
			return copy;
		}
		/**
		* During parsing, get a Directives instance for the current document and
		* update the stream state according to the current version's spec.
		*/
		atDocument() {
			const res = new Directives(this.yaml, this.tags);
			switch (this.yaml.version) {
				case "1.1":
					this.atNextDocument = true;
					break;
				case "1.2":
					this.atNextDocument = false;
					this.yaml = {
						explicit: Directives.defaultYaml.explicit,
						version: "1.2"
					};
					this.tags = Object.assign({}, Directives.defaultTags);
			}
			return res;
		}
		/**
		* @param onError - May be called even if the action was successful
		* @returns `true` on success
		*/
		add(line, onError) {
			if (this.atNextDocument) {
				this.yaml = {
					explicit: Directives.defaultYaml.explicit,
					version: "1.1"
				};
				this.tags = Object.assign({}, Directives.defaultTags);
				this.atNextDocument = false;
			}
			const parts = line.trim().split(/[ \t]+/);
			const name = parts.shift();
			switch (name) {
				case "%TAG": {
					if (parts.length !== 2) {
						onError(0, "%TAG directive should contain exactly two parts");
						if (parts.length < 2) return false;
					}
					const [handle, prefix] = parts;
					this.tags[handle] = prefix;
					return true;
				}
				case "%YAML": {
					this.yaml.explicit = true;
					if (parts.length !== 1) {
						onError(0, "%YAML directive should contain exactly one part");
						return false;
					}
					const [version] = parts;
					if (version === "1.1" || version === "1.2") {
						this.yaml.version = version;
						return true;
					} else {
						const isValid = /^\d+\.\d+$/.test(version);
						onError(6, `Unsupported YAML version ${version}`, isValid);
						return false;
					}
				}
				default:
					onError(0, `Unknown directive ${name}`, true);
					return false;
			}
		}
		/**
		* Resolves a tag, matching handles to those defined in %TAG directives.
		*
		* @returns Resolved tag, which may also be the non-specific tag `'!'` or a
		*   `'!local'` tag, or `null` if unresolvable.
		*/
		tagName(source, onError) {
			if (source === "!") return "!";
			if (source[0] !== "!") {
				onError(`Not a valid tag: ${source}`);
				return null;
			}
			if (source[1] === "<") {
				const verbatim = source.slice(2, -1);
				if (verbatim === "!" || verbatim === "!!") {
					onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
					return null;
				}
				if (source[source.length - 1] !== ">") onError("Verbatim tags must end with a >");
				return verbatim;
			}
			const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
			if (!suffix) onError(`The ${source} tag has no suffix`);
			const prefix = this.tags[handle];
			if (prefix) try {
				return prefix + decodeURIComponent(suffix);
			} catch (error) {
				onError(String(error));
				return null;
			}
			if (handle === "!") return source;
			onError(`Could not resolve tag: ${source}`);
			return null;
		}
		/**
		* Given a fully resolved tag, returns its printable string form,
		* taking into account current tag prefixes and defaults.
		*/
		tagString(tag) {
			for (const [handle, prefix] of Object.entries(this.tags)) if (tag.startsWith(prefix)) return handle + escapeTagName(tag.substring(prefix.length));
			return tag[0] === "!" ? tag : `!<${tag}>`;
		}
		toString(doc) {
			const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
			const tagEntries = Object.entries(this.tags);
			let tagNames;
			if (doc && tagEntries.length > 0 && identity.isNode(doc.contents)) {
				const tags = {};
				visit.visit(doc.contents, (_key, node) => {
					if (identity.isNode(node) && node.tag) tags[node.tag] = true;
				});
				tagNames = Object.keys(tags);
			} else tagNames = [];
			for (const [handle, prefix] of tagEntries) {
				if (handle === "!!" && prefix === "tag:yaml.org,2002:") continue;
				if (!doc || tagNames.some((tn) => tn.startsWith(prefix))) lines.push(`%TAG ${handle} ${prefix}`);
			}
			return lines.join("\n");
		}
	};
	Directives.defaultYaml = {
		explicit: false,
		version: "1.2"
	};
	Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
	exports.Directives = Directives;
}));
// node_modules/yaml/dist/doc/anchors.js
var require_anchors = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var visit = require_visit();
	/**
	* Verify that the input string is a valid anchor.
	*
	* Will throw on errors.
	*/
	function anchorIsValid(anchor) {
		if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
			const msg = `Anchor must not contain whitespace or control characters: ${JSON.stringify(anchor)}`;
			throw new Error(msg);
		}
		return true;
	}
	function anchorNames(root) {
		const anchors = /* @__PURE__ */ new Set();
		visit.visit(root, { Value(_key, node) {
			if (node.anchor) anchors.add(node.anchor);
		} });
		return anchors;
	}
	/** Find a new anchor name with the given `prefix` and a one-indexed suffix. */
	function findNewAnchor(prefix, exclude) {
		for (let i = 1;; ++i) {
			const name = `${prefix}${i}`;
			if (!exclude.has(name)) return name;
		}
	}
	function createNodeAnchors(doc, prefix) {
		const aliasObjects = [];
		const sourceObjects = /* @__PURE__ */ new Map();
		let prevAnchors = null;
		return {
			onAnchor: (source) => {
				aliasObjects.push(source);
				prevAnchors ?? (prevAnchors = anchorNames(doc));
				const anchor = findNewAnchor(prefix, prevAnchors);
				prevAnchors.add(anchor);
				return anchor;
			},
			/**
			* With circular references, the source node is only resolved after all
			* of its child nodes are. This is why anchors are set only after all of
			* the nodes have been created.
			*/
			setAnchors: () => {
				for (const source of aliasObjects) {
					const ref = sourceObjects.get(source);
					if (typeof ref === "object" && ref.anchor && (identity.isScalar(ref.node) || identity.isCollection(ref.node))) ref.node.anchor = ref.anchor;
					else {
						const error = /* @__PURE__ */ new Error("Failed to resolve repeated object (this should not happen)");
						error.source = source;
						throw error;
					}
				}
			},
			sourceObjects
		};
	}
	exports.anchorIsValid = anchorIsValid;
	exports.anchorNames = anchorNames;
	exports.createNodeAnchors = createNodeAnchors;
	exports.findNewAnchor = findNewAnchor;
}));
// node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = /* @__PURE__ */ __commonJSMin(((exports) => {
	/**
	* Applies the JSON.parse reviver algorithm as defined in the ECMA-262 spec,
	* in section 24.5.1.1 "Runtime Semantics: InternalizeJSONProperty" of the
	* 2021 edition: https://tc39.es/ecma262/#sec-json.parse
	*
	* Includes extensions for handling Map and Set objects.
	*/
	function applyReviver(reviver, obj, key, val) {
		if (val && typeof val === "object") {
			if (Array.isArray(val)) for (let i = 0, len = val.length; i < len; ++i) {
				const v0 = val[i];
				const v1 = applyReviver(reviver, val, String(i), v0);
				if (v1 === void 0) delete val[i];
				else if (v1 !== v0) val[i] = v1;
			}
			else if (val instanceof Map) for (const k of Array.from(val.keys())) {
				const v0 = val.get(k);
				const v1 = applyReviver(reviver, val, k, v0);
				if (v1 === void 0) val.delete(k);
				else if (v1 !== v0) val.set(k, v1);
			}
			else if (val instanceof Set) for (const v0 of Array.from(val)) {
				const v1 = applyReviver(reviver, val, v0, v0);
				if (v1 === void 0) val.delete(v0);
				else if (v1 !== v0) {
					val.delete(v0);
					val.add(v1);
				}
			}
			else for (const [k, v0] of Object.entries(val)) {
				const v1 = applyReviver(reviver, val, k, v0);
				if (v1 === void 0) delete val[k];
				else if (v1 !== v0) val[k] = v1;
			}
		}
		return reviver.call(obj, key, val);
	}
	exports.applyReviver = applyReviver;
}));
// node_modules/yaml/dist/nodes/toJS.js
var require_toJS = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	/**
	* Recursively convert any node or its contents to native JavaScript
	*
	* @param value - The input value
	* @param arg - If `value` defines a `toJSON()` method, use this
	*   as its first argument
	* @param ctx - Conversion context, originally set in Document#toJS(). If
	*   `{ keep: true }` is not set, output should be suitable for JSON
	*   stringification.
	*/
	function toJS(value, arg, ctx) {
		if (Array.isArray(value)) return value.map((v, i) => toJS(v, String(i), ctx));
		if (value && typeof value.toJSON === "function") {
			if (!ctx || !identity.hasAnchor(value)) return value.toJSON(arg, ctx);
			const data = {
				aliasCount: 0,
				count: 1,
				res: void 0
			};
			ctx.anchors.set(value, data);
			ctx.onCreate = (res) => {
				data.res = res;
				delete ctx.onCreate;
			};
			const res = value.toJSON(arg, ctx);
			if (ctx.onCreate) ctx.onCreate(res);
			return res;
		}
		if (typeof value === "bigint" && !ctx?.keep) return Number(value);
		return value;
	}
	exports.toJS = toJS;
}));
// node_modules/yaml/dist/nodes/Node.js
var require_Node = /* @__PURE__ */ __commonJSMin(((exports) => {
	var applyReviver = require_applyReviver();
	var identity = require_identity();
	var toJS = require_toJS();
	var NodeBase = class {
		constructor(type) {
			Object.defineProperty(this, identity.NODE_TYPE, { value: type });
		}
		/** Create a copy of this node.  */
		clone() {
			const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
			if (this.range) copy.range = this.range.slice();
			return copy;
		}
		/** A plain JavaScript representation of this node. */
		toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
			if (!identity.isDocument(doc)) throw new TypeError("A document argument is required");
			const ctx = {
				anchors: /* @__PURE__ */ new Map(),
				doc,
				keep: true,
				mapAsMap: mapAsMap === true,
				mapKeyWarned: false,
				maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
			};
			const res = toJS.toJS(this, "", ctx);
			if (typeof onAnchor === "function") for (const { count, res } of ctx.anchors.values()) onAnchor(res, count);
			return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
		}
	};
	exports.NodeBase = NodeBase;
}));
// node_modules/yaml/dist/nodes/Alias.js
var require_Alias = /* @__PURE__ */ __commonJSMin(((exports) => {
	var anchors = require_anchors();
	var visit = require_visit();
	var identity = require_identity();
	var Node = require_Node();
	var toJS = require_toJS();
	var Alias = class extends Node.NodeBase {
		constructor(source) {
			super(identity.ALIAS);
			this.source = source;
			Object.defineProperty(this, "tag", { set() {
				throw new Error("Alias nodes cannot have tags");
			} });
		}
		/**
		* Resolve the value of this alias within `doc`, finding the last
		* instance of the `source` anchor before this node.
		*/
		resolve(doc, ctx) {
			if (ctx?.maxAliasCount === 0) throw new ReferenceError("Alias resolution is disabled");
			let nodes;
			if (ctx?.aliasResolveCache) nodes = ctx.aliasResolveCache;
			else {
				nodes = [];
				visit.visit(doc, { Node: (_key, node) => {
					if (identity.isAlias(node) || identity.hasAnchor(node)) nodes.push(node);
				} });
				if (ctx) ctx.aliasResolveCache = nodes;
			}
			let found = void 0;
			for (const node of nodes) {
				if (node === this) break;
				if (node.anchor === this.source) found = node;
			}
			if (found && ctx) {
				const { anchors, doc, maxAliasCount } = ctx;
				let data = anchors.get(found);
				if (!data) {
					toJS.toJS(found, null, ctx);
					data = anchors.get(found);
				}
				/* istanbul ignore if */
				if (data?.res === void 0) throw new ReferenceError("This should not happen: Alias anchor was not resolved?");
				if (maxAliasCount >= 0) {
					data.count += 1;
					if (data.aliasCount === 0) data.aliasCount = getAliasCount(doc, found, anchors);
					if (data.count * data.aliasCount > maxAliasCount) throw new ReferenceError("Excessive alias count indicates a resource exhaustion attack");
				}
			}
			return found;
		}
		toJSON(_arg, ctx) {
			if (!ctx) return { source: this.source };
			const source = this.resolve(ctx.doc, ctx);
			if (!source) {
				const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
				throw new ReferenceError(msg);
			}
			return ctx.anchors.get(source).res;
		}
		toString(ctx, _onComment, _onChompKeep) {
			const src = `*${this.source}`;
			if (ctx) {
				anchors.anchorIsValid(this.source);
				if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
					const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
					throw new Error(msg);
				}
				if (ctx.implicitKey) return `${src} `;
			}
			return src;
		}
	};
	function getAliasCount(doc, node, anchors) {
		if (identity.isAlias(node)) {
			const source = node.resolve(doc);
			const anchor = anchors && source && anchors.get(source);
			return anchor ? anchor.count * anchor.aliasCount : 0;
		} else if (identity.isCollection(node)) {
			let count = 0;
			for (const item of node.items) {
				const c = getAliasCount(doc, item, anchors);
				if (c > count) count = c;
			}
			return count;
		} else if (identity.isPair(node)) {
			const kc = getAliasCount(doc, node.key, anchors);
			const vc = getAliasCount(doc, node.value, anchors);
			return Math.max(kc, vc);
		}
		return 1;
	}
	exports.Alias = Alias;
}));
// node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var Node = require_Node();
	var toJS = require_toJS();
	const isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
	var Scalar = class extends Node.NodeBase {
		constructor(value) {
			super(identity.SCALAR);
			this.value = value;
		}
		toJSON(arg, ctx) {
			return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
		}
		toString() {
			return String(this.value);
		}
	};
	Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
	Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
	Scalar.PLAIN = "PLAIN";
	Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
	Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
	exports.Scalar = Scalar;
	exports.isScalarValue = isScalarValue;
}));
// node_modules/yaml/dist/doc/createNode.js
var require_createNode = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Alias = require_Alias();
	var identity = require_identity();
	var Scalar = require_Scalar();
	const defaultTagPrefix = "tag:yaml.org,2002:";
	function findTagObject(value, tagName, tags) {
		if (tagName) {
			const match = tags.filter((t) => t.tag === tagName);
			const tagObj = match.find((t) => !t.format) ?? match[0];
			if (!tagObj) throw new Error(`Tag ${tagName} not found`);
			return tagObj;
		}
		return tags.find((t) => t.identify?.(value) && !t.format);
	}
	function createNode(value, tagName, ctx) {
		if (identity.isDocument(value)) value = value.contents;
		if (identity.isNode(value)) return value;
		if (identity.isPair(value)) {
			const map = ctx.schema[identity.MAP].createNode?.(ctx.schema, null, ctx);
			map.items.push(value);
			return map;
		}
		if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) value = value.valueOf();
		const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
		let ref = void 0;
		if (aliasDuplicateObjects && value && typeof value === "object") {
			ref = sourceObjects.get(value);
			if (ref) {
				ref.anchor ?? (ref.anchor = onAnchor(value));
				return new Alias.Alias(ref.anchor);
			} else {
				ref = {
					anchor: null,
					node: null
				};
				sourceObjects.set(value, ref);
			}
		}
		if (tagName?.startsWith("!!")) tagName = defaultTagPrefix + tagName.slice(2);
		let tagObj = findTagObject(value, tagName, schema.tags);
		if (!tagObj) {
			if (value && typeof value.toJSON === "function") value = value.toJSON();
			if (!value || typeof value !== "object") {
				const node = new Scalar.Scalar(value);
				if (ref) ref.node = node;
				return node;
			}
			tagObj = value instanceof Map ? schema[identity.MAP] : Symbol.iterator in Object(value) ? schema[identity.SEQ] : schema[identity.MAP];
		}
		if (onTagObj) {
			onTagObj(tagObj);
			delete ctx.onTagObj;
		}
		const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
		if (tagName) node.tag = tagName;
		else if (!tagObj.default) node.tag = tagObj.tag;
		if (ref) ref.node = node;
		return node;
	}
	exports.createNode = createNode;
}));
// node_modules/yaml/dist/nodes/Collection.js
var require_Collection = /* @__PURE__ */ __commonJSMin(((exports) => {
	var createNode = require_createNode();
	var identity = require_identity();
	var Node = require_Node();
	function collectionFromPath(schema, path, value) {
		let v = value;
		for (let i = path.length - 1; i >= 0; --i) {
			const k = path[i];
			if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
				const a = [];
				a[k] = v;
				v = a;
			} else v = /* @__PURE__ */ new Map([[k, v]]);
		}
		return createNode.createNode(v, void 0, {
			aliasDuplicateObjects: false,
			keepUndefined: false,
			onAnchor: () => {
				throw new Error("This should not happen, please report a bug.");
			},
			schema,
			sourceObjects: /* @__PURE__ */ new Map()
		});
	}
	const isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
	var Collection = class extends Node.NodeBase {
		constructor(type, schema) {
			super(type);
			Object.defineProperty(this, "schema", {
				value: schema,
				configurable: true,
				enumerable: false,
				writable: true
			});
		}
		/**
		* Create a copy of this collection.
		*
		* @param schema - If defined, overwrites the original's schema
		*/
		clone(schema) {
			const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
			if (schema) copy.schema = schema;
			copy.items = copy.items.map((it) => identity.isNode(it) || identity.isPair(it) ? it.clone(schema) : it);
			if (this.range) copy.range = this.range.slice();
			return copy;
		}
		/**
		* Adds a value to the collection. For `!!map` and `!!omap` the value must
		* be a Pair instance or a `{ key, value }` object, which may not have a key
		* that already exists in the map.
		*/
		addIn(path, value) {
			if (isEmptyPath(path)) this.add(value);
			else {
				const [key, ...rest] = path;
				const node = this.get(key, true);
				if (identity.isCollection(node)) node.addIn(rest, value);
				else if (node === void 0 && this.schema) this.set(key, collectionFromPath(this.schema, rest, value));
				else throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
			}
		}
		/**
		* Removes a value from the collection.
		* @returns `true` if the item was found and removed.
		*/
		deleteIn(path) {
			const [key, ...rest] = path;
			if (rest.length === 0) return this.delete(key);
			const node = this.get(key, true);
			if (identity.isCollection(node)) return node.deleteIn(rest);
			else throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
		}
		/**
		* Returns item at `key`, or `undefined` if not found. By default unwraps
		* scalar values from their surrounding node; to disable set `keepScalar` to
		* `true` (collections are always returned intact).
		*/
		getIn(path, keepScalar) {
			const [key, ...rest] = path;
			const node = this.get(key, true);
			if (rest.length === 0) return !keepScalar && identity.isScalar(node) ? node.value : node;
			else return identity.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
		}
		hasAllNullValues(allowScalar) {
			return this.items.every((node) => {
				if (!identity.isPair(node)) return false;
				const n = node.value;
				return n == null || allowScalar && identity.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
			});
		}
		/**
		* Checks if the collection includes a value with the key `key`.
		*/
		hasIn(path) {
			const [key, ...rest] = path;
			if (rest.length === 0) return this.has(key);
			const node = this.get(key, true);
			return identity.isCollection(node) ? node.hasIn(rest) : false;
		}
		/**
		* Sets a value in this collection. For `!!set`, `value` needs to be a
		* boolean to add/remove the item from the set.
		*/
		setIn(path, value) {
			const [key, ...rest] = path;
			if (rest.length === 0) this.set(key, value);
			else {
				const node = this.get(key, true);
				if (identity.isCollection(node)) node.setIn(rest, value);
				else if (node === void 0 && this.schema) this.set(key, collectionFromPath(this.schema, rest, value));
				else throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
			}
		}
	};
	exports.Collection = Collection;
	exports.collectionFromPath = collectionFromPath;
	exports.isEmptyPath = isEmptyPath;
}));
// node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = /* @__PURE__ */ __commonJSMin(((exports) => {
	/**
	* Stringifies a comment.
	*
	* Empty comment lines are left empty,
	* lines consisting of a single space are replaced by `#`,
	* and all other lines are prefixed with a `#`.
	*/
	const stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
	function indentComment(comment, indent) {
		if (/^\n+$/.test(comment)) return comment.substring(1);
		return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
	}
	const lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;
	exports.indentComment = indentComment;
	exports.lineComment = lineComment;
	exports.stringifyComment = stringifyComment;
}));
// node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = /* @__PURE__ */ __commonJSMin(((exports) => {
	const FOLD_FLOW = "flow";
	const FOLD_BLOCK = "block";
	const FOLD_QUOTED = "quoted";
	/**
	* Tries to keep input at up to `lineWidth` characters, splitting only on spaces
	* not followed by newlines or spaces unless `mode` is `'quoted'`. Lines are
	* terminated with `\n` and started with `indent`.
	*/
	function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
		if (!lineWidth || lineWidth < 0) return text;
		if (lineWidth < minContentWidth) minContentWidth = 0;
		const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
		if (text.length <= endStep) return text;
		const folds = [];
		const escapedFolds = {};
		let end = lineWidth - indent.length;
		if (typeof indentAtStart === "number") {
			if (indentAtStart > lineWidth - Math.max(2, minContentWidth)) folds.push(0);
			else end = lineWidth - indentAtStart;
		}
		let split = void 0;
		let prev = void 0;
		let overflow = false;
		let i = -1;
		let escStart = -1;
		let escEnd = -1;
		if (mode === FOLD_BLOCK) {
			i = consumeMoreIndentedLines(text, i, indent.length);
			if (i !== -1) end = i + endStep;
		}
		for (let ch; ch = text[i += 1];) {
			if (mode === FOLD_QUOTED && ch === "\\") {
				escStart = i;
				switch (text[i + 1]) {
					case "x":
						i += 3;
						break;
					case "u":
						i += 5;
						break;
					case "U":
						i += 9;
						break;
					default: i += 1;
				}
				escEnd = i;
			}
			if (ch === "\n") {
				if (mode === FOLD_BLOCK) i = consumeMoreIndentedLines(text, i, indent.length);
				end = i + indent.length + endStep;
				split = void 0;
			} else {
				if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
					const next = text[i + 1];
					if (next && next !== " " && next !== "\n" && next !== "	") split = i;
				}
				if (i >= end) {
					if (split) {
						folds.push(split);
						end = split + endStep;
						split = void 0;
					} else if (mode === FOLD_QUOTED) {
						while (prev === " " || prev === "	") {
							prev = ch;
							ch = text[i += 1];
							overflow = true;
						}
						const j = i > escEnd + 1 ? i - 2 : escStart - 1;
						if (escapedFolds[j]) return text;
						folds.push(j);
						escapedFolds[j] = true;
						end = j + endStep;
						split = void 0;
					} else overflow = true;
				}
			}
			prev = ch;
		}
		if (overflow && onOverflow) onOverflow();
		if (folds.length === 0) return text;
		if (onFold) onFold();
		let res = text.slice(0, folds[0]);
		for (let i = 0; i < folds.length; ++i) {
			const fold = folds[i];
			const end = folds[i + 1] || text.length;
			if (fold === 0) res = `\n${indent}${text.slice(0, end)}`;
			else {
				if (mode === FOLD_QUOTED && escapedFolds[fold]) res += `${text[fold]}\\`;
				res += `\n${indent}${text.slice(fold + 1, end)}`;
			}
		}
		return res;
	}
	/**
	* Presumes `i + 1` is at the start of a line
	* @returns index of last newline in more-indented block
	*/
	function consumeMoreIndentedLines(text, i, indent) {
		let end = i;
		let start = i + 1;
		let ch = text[start];
		while (ch === " " || ch === "	") if (i < start + indent) ch = text[++i];
		else {
			do
				ch = text[++i];
			while (ch && ch !== "\n");
			end = i;
			start = i + 1;
			ch = text[start];
		}
		return end;
	}
	exports.FOLD_BLOCK = FOLD_BLOCK;
	exports.FOLD_FLOW = FOLD_FLOW;
	exports.FOLD_QUOTED = FOLD_QUOTED;
	exports.foldFlowLines = foldFlowLines;
}));
// node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scalar = require_Scalar();
	var foldFlowLines = require_foldFlowLines();
	const getFoldOptions = (ctx, isBlock) => ({
		indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
		lineWidth: ctx.options.lineWidth,
		minContentWidth: ctx.options.minContentWidth
	});
	const containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
	function lineLengthOverLimit(str, lineWidth, indentLength) {
		if (!lineWidth || lineWidth < 0) return false;
		const limit = lineWidth - indentLength;
		const strLen = str.length;
		if (strLen <= limit) return false;
		for (let i = 0, start = 0; i < strLen; ++i) if (str[i] === "\n") {
			if (i - start > limit) return true;
			start = i + 1;
			if (strLen - start <= limit) return false;
		}
		return true;
	}
	function doubleQuotedString(value, ctx) {
		const json = JSON.stringify(value);
		if (ctx.options.doubleQuotedAsJSON) return json;
		const { implicitKey } = ctx;
		const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
		const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
		let str = "";
		let start = 0;
		for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
			if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
				str += json.slice(start, i) + "\\ ";
				i += 1;
				start = i;
				ch = "\\";
			}
			if (ch === "\\") switch (json[i + 1]) {
				case "u":
					{
						str += json.slice(start, i);
						const code = json.substr(i + 2, 4);
						switch (code) {
							case "0000":
								str += "\\0";
								break;
							case "0007":
								str += "\\a";
								break;
							case "000b":
								str += "\\v";
								break;
							case "001b":
								str += "\\e";
								break;
							case "0085":
								str += "\\N";
								break;
							case "00a0":
								str += "\\_";
								break;
							case "2028":
								str += "\\L";
								break;
							case "2029":
								str += "\\P";
								break;
							default: if (code.substr(0, 2) === "00") str += "\\x" + code.substr(2);
							else str += json.substr(i, 6);
						}
						i += 5;
						start = i + 1;
					}
					break;
				case "n":
					if (implicitKey || json[i + 2] === "\"" || json.length < minMultiLineLength) i += 1;
					else {
						str += json.slice(start, i) + "\n\n";
						while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== "\"") {
							str += "\n";
							i += 2;
						}
						str += indent;
						if (json[i + 2] === " ") str += "\\";
						i += 1;
						start = i + 1;
					}
					break;
				default: i += 1;
			}
		}
		str = start ? str + json.slice(start) : json;
		return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
	}
	function singleQuotedString(value, ctx) {
		if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value)) return doubleQuotedString(value, ctx);
		const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
		const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&\n${indent}`) + "'";
		return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
	}
	function quotedString(value, ctx) {
		const { singleQuote } = ctx.options;
		let qs;
		if (singleQuote === false) qs = doubleQuotedString;
		else {
			const hasDouble = value.includes("\"");
			const hasSingle = value.includes("'");
			if (hasDouble && !hasSingle) qs = singleQuotedString;
			else if (hasSingle && !hasDouble) qs = doubleQuotedString;
			else qs = singleQuote ? singleQuotedString : doubleQuotedString;
		}
		return qs(value, ctx);
	}
	let blockEndNewlines;
	try {
		blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
	} catch {
		blockEndNewlines = /\n+(?!\n|$)/g;
	}
	function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
		const { blockQuote, commentString, lineWidth } = ctx.options;
		if (!blockQuote || /\n[\t ]+$/.test(value)) return quotedString(value, ctx);
		const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
		const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
		if (!value) return literal ? "|\n" : ">\n";
		let chomp;
		let endStart;
		for (endStart = value.length; endStart > 0; --endStart) {
			const ch = value[endStart - 1];
			if (ch !== "\n" && ch !== "	" && ch !== " ") break;
		}
		let end = value.substring(endStart);
		const endNlPos = end.indexOf("\n");
		if (endNlPos === -1) chomp = "-";
		else if (value === end || endNlPos !== end.length - 1) {
			chomp = "+";
			if (onChompKeep) onChompKeep();
		} else chomp = "";
		if (end) {
			value = value.slice(0, -end.length);
			if (end[end.length - 1] === "\n") end = end.slice(0, -1);
			end = end.replace(blockEndNewlines, `$&${indent}`);
		}
		let startWithSpace = false;
		let startEnd;
		let startNlPos = -1;
		for (startEnd = 0; startEnd < value.length; ++startEnd) {
			const ch = value[startEnd];
			if (ch === " ") startWithSpace = true;
			else if (ch === "\n") startNlPos = startEnd;
			else break;
		}
		let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
		if (start) {
			value = value.substring(start.length);
			start = start.replace(/\n+/g, `$&${indent}`);
		}
		let header = (startWithSpace ? indent ? "2" : "1" : "") + chomp;
		if (comment) {
			header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
			if (onComment) onComment();
		}
		if (!literal) {
			const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
			let literalFallback = false;
			const foldOptions = getFoldOptions(ctx, true);
			if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) foldOptions.onOverflow = () => {
				literalFallback = true;
			};
			const body = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
			if (!literalFallback) return `>${header}\n${indent}${body}`;
		}
		value = value.replace(/\n+/g, `$&${indent}`);
		return `|${header}\n${indent}${start}${value}${end}`;
	}
	function plainString(item, ctx, onComment, onChompKeep) {
		const { type, value } = item;
		const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
		if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) return quotedString(value, ctx);
		if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
		if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) return blockString(item, ctx, onComment, onChompKeep);
		if (containsDocumentMarker(value)) {
			if (indent === "") {
				ctx.forceBlockIndent = true;
				return blockString(item, ctx, onComment, onChompKeep);
			} else if (implicitKey && indent === indentStep) return quotedString(value, ctx);
		}
		const str = value.replace(/\n+/g, `$&\n${indent}`);
		if (actualString) {
			const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
			const { compat, tags } = ctx.doc.schema;
			if (tags.some(test) || compat?.some(test)) return quotedString(value, ctx);
		}
		return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
	}
	function stringifyString(item, ctx, onComment, onChompKeep) {
		const { implicitKey, inFlow } = ctx;
		const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
		let { type } = item;
		if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
			if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value)) type = Scalar.Scalar.QUOTE_DOUBLE;
		}
		const _stringify = (_type) => {
			switch (_type) {
				case Scalar.Scalar.BLOCK_FOLDED:
				case Scalar.Scalar.BLOCK_LITERAL: return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
				case Scalar.Scalar.QUOTE_DOUBLE: return doubleQuotedString(ss.value, ctx);
				case Scalar.Scalar.QUOTE_SINGLE: return singleQuotedString(ss.value, ctx);
				case Scalar.Scalar.PLAIN: return plainString(ss, ctx, onComment, onChompKeep);
				default: return null;
			}
		};
		let res = _stringify(type);
		if (res === null) {
			const { defaultKeyType, defaultStringType } = ctx.options;
			const t = implicitKey && defaultKeyType || defaultStringType;
			res = _stringify(t);
			if (res === null) throw new Error(`Unsupported default string type ${t}`);
		}
		return res;
	}
	exports.stringifyString = stringifyString;
}));
// node_modules/yaml/dist/stringify/stringify.js
var require_stringify = /* @__PURE__ */ __commonJSMin(((exports) => {
	var anchors = require_anchors();
	var identity = require_identity();
	var stringifyComment = require_stringifyComment();
	var stringifyString = require_stringifyString();
	function createStringifyContext(doc, options) {
		const opt = Object.assign({
			blockQuote: true,
			commentString: stringifyComment.stringifyComment,
			defaultKeyType: null,
			defaultStringType: "PLAIN",
			directives: null,
			doubleQuotedAsJSON: false,
			doubleQuotedMinMultiLineLength: 40,
			falseStr: "false",
			flowCollectionPadding: true,
			indentSeq: true,
			lineWidth: 80,
			minContentWidth: 20,
			nullStr: "null",
			simpleKeys: false,
			singleQuote: null,
			trailingComma: false,
			trueStr: "true",
			verifyAliasOrder: true
		}, doc.schema.toStringOptions, options);
		let inFlow;
		switch (opt.collectionStyle) {
			case "block":
				inFlow = false;
				break;
			case "flow":
				inFlow = true;
				break;
			default: inFlow = null;
		}
		return {
			anchors: /* @__PURE__ */ new Set(),
			doc,
			flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
			indent: "",
			indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
			inFlow,
			options: opt
		};
	}
	function getTagObject(tags, item) {
		if (item.tag) {
			const match = tags.filter((t) => t.tag === item.tag);
			if (match.length > 0) return match.find((t) => t.format === item.format) ?? match[0];
		}
		let tagObj = void 0;
		let obj;
		if (identity.isScalar(item)) {
			obj = item.value;
			let match = tags.filter((t) => t.identify?.(obj));
			if (match.length > 1) {
				const testMatch = match.filter((t) => t.test);
				if (testMatch.length > 0) match = testMatch;
			}
			tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
		} else {
			obj = item;
			tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
		}
		if (!tagObj) {
			const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
			throw new Error(`Tag not resolved for ${name} value`);
		}
		return tagObj;
	}
	function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
		if (!doc.directives) return "";
		const props = [];
		const anchor = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
		if (anchor && anchors.anchorIsValid(anchor)) {
			anchors$1.add(anchor);
			props.push(`&${anchor}`);
		}
		const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
		if (tag) props.push(doc.directives.tagString(tag));
		return props.join(" ");
	}
	function stringify(item, ctx, onComment, onChompKeep) {
		if (identity.isPair(item)) return item.toString(ctx, onComment, onChompKeep);
		if (identity.isAlias(item)) {
			if (ctx.doc.directives) return item.toString(ctx);
			if (ctx.resolvedAliases?.has(item)) throw new TypeError(`Cannot stringify circular structure without alias nodes`);
			else {
				if (ctx.resolvedAliases) ctx.resolvedAliases.add(item);
				else ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
				item = item.resolve(ctx.doc);
			}
		}
		let tagObj = void 0;
		const node = identity.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
		tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
		const props = stringifyProps(node, tagObj, ctx);
		if (props.length > 0) ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
		const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
		if (!props) return str;
		return identity.isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}\n${ctx.indent}${str}`;
	}
	exports.createStringifyContext = createStringifyContext;
	exports.stringify = stringify;
}));
// node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var Scalar = require_Scalar();
	var stringify = require_stringify();
	var stringifyComment = require_stringifyComment();
	function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
		const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
		let keyComment = identity.isNode(key) && key.comment || null;
		if (simpleKeys) {
			if (keyComment) throw new Error("With simple keys, key nodes cannot have comments");
			if (identity.isCollection(key) || !identity.isNode(key) && typeof key === "object") throw new Error("With simple keys, collection cannot be used as a key value");
		}
		let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity.isCollection(key) || (identity.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
		ctx = Object.assign({}, ctx, {
			allNullValues: false,
			implicitKey: !explicitKey && (simpleKeys || !allNullValues),
			indent: indent + indentStep
		});
		let keyCommentDone = false;
		let chompKeep = false;
		let str = stringify.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
		if (!explicitKey && !ctx.inFlow && str.length > 1024) {
			if (simpleKeys) throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
			explicitKey = true;
		}
		if (ctx.inFlow) {
			if (allNullValues || value == null) {
				if (keyCommentDone && onComment) onComment();
				return str === "" ? "?" : explicitKey ? `? ${str}` : str;
			}
		} else if (allNullValues && !simpleKeys || value == null && explicitKey) {
			str = `? ${str}`;
			if (keyComment && !keyCommentDone) str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
			else if (chompKeep && onChompKeep) onChompKeep();
			return str;
		}
		if (keyCommentDone) keyComment = null;
		if (explicitKey) {
			if (keyComment) str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
			str = `? ${str}\n${indent}:`;
		} else {
			str = `${str}:`;
			if (keyComment) str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
		}
		let vsb, vcb, valueComment;
		if (identity.isNode(value)) {
			vsb = !!value.spaceBefore;
			vcb = value.commentBefore;
			valueComment = value.comment;
		} else {
			vsb = false;
			vcb = null;
			valueComment = null;
			if (value && typeof value === "object") value = doc.createNode(value);
		}
		ctx.implicitKey = false;
		if (!explicitKey && !keyComment && identity.isScalar(value)) ctx.indentAtStart = str.length + 1;
		chompKeep = false;
		if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity.isSeq(value) && !value.flow && !value.tag && !value.anchor) ctx.indent = ctx.indent.substring(2);
		let valueCommentDone = false;
		const valueStr = stringify.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
		let ws = " ";
		if (keyComment || vsb || vcb) {
			ws = vsb ? "\n" : "";
			if (vcb) {
				const cs = commentString(vcb);
				ws += `\n${stringifyComment.indentComment(cs, ctx.indent)}`;
			}
			if (valueStr === "" && !ctx.inFlow) {
				if (ws === "\n" && valueComment) ws = "\n\n";
			} else ws += `\n${ctx.indent}`;
		} else if (!explicitKey && identity.isCollection(value)) {
			const vs0 = valueStr[0];
			const nl0 = valueStr.indexOf("\n");
			const hasNewline = nl0 !== -1;
			const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
			if (hasNewline || !flow) {
				let hasPropsLine = false;
				if (hasNewline && (vs0 === "&" || vs0 === "!")) {
					let sp0 = valueStr.indexOf(" ");
					if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") sp0 = valueStr.indexOf(" ", sp0 + 1);
					if (sp0 === -1 || nl0 < sp0) hasPropsLine = true;
				}
				if (!hasPropsLine) ws = `\n${ctx.indent}`;
			}
		} else if (valueStr === "" || valueStr[0] === "\n") ws = "";
		str += ws + valueStr;
		if (ctx.inFlow) {
			if (valueCommentDone && onComment) onComment();
		} else if (valueComment && !valueCommentDone) str += stringifyComment.lineComment(str, ctx.indent, commentString(valueComment));
		else if (chompKeep && onChompKeep) onChompKeep();
		return str;
	}
	exports.stringifyPair = stringifyPair;
}));
// node_modules/yaml/dist/log.js
var require_log = /* @__PURE__ */ __commonJSMin(((exports) => {
	var node_process = __require("process");
	function debug(logLevel, ...messages) {
		if (logLevel === "debug") console.log(...messages);
	}
	function warn(logLevel, warning) {
		if (logLevel === "debug" || logLevel === "warn") {
			if (typeof node_process.emitWarning === "function") node_process.emitWarning(warning);
			else console.warn(warning);
		}
	}
	exports.debug = debug;
	exports.warn = warn;
}));
// node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var Scalar = require_Scalar();
	const MERGE_KEY = "<<";
	const merge = {
		identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
		default: "key",
		tag: "tag:yaml.org,2002:merge",
		test: /^<<$/,
		resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), { addToJSMap: addMergeToJSMap }),
		stringify: () => MERGE_KEY
	};
	const isMergeKey = (ctx, key) => (merge.identify(key) || identity.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
	function addMergeToJSMap(ctx, map, value) {
		const source = resolveAliasValue(ctx, value);
		if (identity.isSeq(source)) for (const it of source.items) mergeValue(ctx, map, it);
		else if (Array.isArray(source)) for (const it of source) mergeValue(ctx, map, it);
		else mergeValue(ctx, map, source);
	}
	function mergeValue(ctx, map, value) {
		const source = resolveAliasValue(ctx, value);
		if (!identity.isMap(source)) throw new Error("Merge sources must be maps or map aliases");
		const srcMap = source.toJSON(null, ctx, Map);
		for (const [key, value] of srcMap) if (map instanceof Map) {
			if (!map.has(key)) map.set(key, value);
		} else if (map instanceof Set) map.add(key);
		else if (!Object.prototype.hasOwnProperty.call(map, key)) Object.defineProperty(map, key, {
			value,
			writable: true,
			enumerable: true,
			configurable: true
		});
		return map;
	}
	function resolveAliasValue(ctx, value) {
		return ctx && identity.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
	}
	exports.addMergeToJSMap = addMergeToJSMap;
	exports.isMergeKey = isMergeKey;
	exports.merge = merge;
}));
// node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = /* @__PURE__ */ __commonJSMin(((exports) => {
	var log = require_log();
	var merge = require_merge();
	var stringify = require_stringify();
	var identity = require_identity();
	var toJS = require_toJS();
	function addPairToJSMap(ctx, map, { key, value }) {
		if (identity.isNode(key) && key.addToJSMap) key.addToJSMap(ctx, map, value);
		else if (merge.isMergeKey(ctx, key)) merge.addMergeToJSMap(ctx, map, value);
		else {
			const jsKey = toJS.toJS(key, "", ctx);
			if (map instanceof Map) map.set(jsKey, toJS.toJS(value, jsKey, ctx));
			else if (map instanceof Set) map.add(jsKey);
			else {
				const stringKey = stringifyKey(key, jsKey, ctx);
				const jsValue = toJS.toJS(value, stringKey, ctx);
				if (stringKey in map) Object.defineProperty(map, stringKey, {
					value: jsValue,
					writable: true,
					enumerable: true,
					configurable: true
				});
				else map[stringKey] = jsValue;
			}
		}
		return map;
	}
	function stringifyKey(key, jsKey, ctx) {
		if (jsKey === null) return "";
		if (typeof jsKey !== "object") return String(jsKey);
		if (identity.isNode(key) && ctx?.doc) {
			const strCtx = stringify.createStringifyContext(ctx.doc, {});
			strCtx.anchors = /* @__PURE__ */ new Set();
			for (const node of ctx.anchors.keys()) strCtx.anchors.add(node.anchor);
			strCtx.inFlow = true;
			strCtx.inStringifyKey = true;
			const strKey = key.toString(strCtx);
			if (!ctx.mapKeyWarned) {
				let jsonStr = JSON.stringify(strKey);
				if (jsonStr.length > 40) jsonStr = jsonStr.substring(0, 36) + "...\"";
				log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
				ctx.mapKeyWarned = true;
			}
			return strKey;
		}
		return JSON.stringify(jsKey);
	}
	exports.addPairToJSMap = addPairToJSMap;
}));
// node_modules/yaml/dist/nodes/Pair.js
var require_Pair = /* @__PURE__ */ __commonJSMin(((exports) => {
	var createNode = require_createNode();
	var stringifyPair = require_stringifyPair();
	var addPairToJSMap = require_addPairToJSMap();
	var identity = require_identity();
	function createPair(key, value, ctx) {
		return new Pair(createNode.createNode(key, void 0, ctx), createNode.createNode(value, void 0, ctx));
	}
	var Pair = class Pair {
		constructor(key, value = null) {
			Object.defineProperty(this, identity.NODE_TYPE, { value: identity.PAIR });
			this.key = key;
			this.value = value;
		}
		clone(schema) {
			let { key, value } = this;
			if (identity.isNode(key)) key = key.clone(schema);
			if (identity.isNode(value)) value = value.clone(schema);
			return new Pair(key, value);
		}
		toJSON(_, ctx) {
			const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
			return addPairToJSMap.addPairToJSMap(ctx, pair, this);
		}
		toString(ctx, onComment, onChompKeep) {
			return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
		}
	};
	exports.Pair = Pair;
	exports.createPair = createPair;
}));
// node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var stringify = require_stringify();
	var stringifyComment = require_stringifyComment();
	function stringifyCollection(collection, ctx, options) {
		return (ctx.inFlow ?? collection.flow ? stringifyFlowCollection : stringifyBlockCollection)(collection, ctx, options);
	}
	function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
		const { indent, options: { commentString } } = ctx;
		const itemCtx = Object.assign({}, ctx, {
			indent: itemIndent,
			type: null
		});
		let chompKeep = false;
		const lines = [];
		for (let i = 0; i < items.length; ++i) {
			const item = items[i];
			let comment = null;
			if (identity.isNode(item)) {
				if (!chompKeep && item.spaceBefore) lines.push("");
				addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
				if (item.comment) comment = item.comment;
			} else if (identity.isPair(item)) {
				const ik = identity.isNode(item.key) ? item.key : null;
				if (ik) {
					if (!chompKeep && ik.spaceBefore) lines.push("");
					addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
				}
			}
			chompKeep = false;
			let str = stringify.stringify(item, itemCtx, () => comment = null, () => chompKeep = true);
			if (comment) str += stringifyComment.lineComment(str, itemIndent, commentString(comment));
			if (chompKeep && comment) chompKeep = false;
			lines.push(blockItemPrefix + str);
		}
		let str;
		if (lines.length === 0) str = flowChars.start + flowChars.end;
		else {
			str = lines[0];
			for (let i = 1; i < lines.length; ++i) {
				const line = lines[i];
				str += line ? `\n${indent}${line}` : "\n";
			}
		}
		if (comment) {
			str += "\n" + stringifyComment.indentComment(commentString(comment), indent);
			if (onComment) onComment();
		} else if (chompKeep && onChompKeep) onChompKeep();
		return str;
	}
	function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
		const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
		itemIndent += indentStep;
		const itemCtx = Object.assign({}, ctx, {
			indent: itemIndent,
			inFlow: true,
			type: null
		});
		let reqNewline = false;
		let linesAtValue = 0;
		const lines = [];
		for (let i = 0; i < items.length; ++i) {
			const item = items[i];
			let comment = null;
			if (identity.isNode(item)) {
				if (item.spaceBefore) lines.push("");
				addCommentBefore(ctx, lines, item.commentBefore, false);
				if (item.comment) comment = item.comment;
			} else if (identity.isPair(item)) {
				const ik = identity.isNode(item.key) ? item.key : null;
				if (ik) {
					if (ik.spaceBefore) lines.push("");
					addCommentBefore(ctx, lines, ik.commentBefore, false);
					if (ik.comment) reqNewline = true;
				}
				const iv = identity.isNode(item.value) ? item.value : null;
				if (iv) {
					if (iv.comment) comment = iv.comment;
					if (iv.commentBefore) reqNewline = true;
				} else if (item.value == null && ik?.comment) comment = ik.comment;
			}
			if (comment) reqNewline = true;
			let str = stringify.stringify(item, itemCtx, () => comment = null);
			reqNewline || (reqNewline = lines.length > linesAtValue || str.includes("\n"));
			if (i < items.length - 1) str += ",";
			else if (ctx.options.trailingComma) {
				if (ctx.options.lineWidth > 0) reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
				if (reqNewline) str += ",";
			}
			if (comment) str += stringifyComment.lineComment(str, itemIndent, commentString(comment));
			lines.push(str);
			linesAtValue = lines.length;
		}
		const { start, end } = flowChars;
		if (lines.length === 0) return start + end;
		else {
			if (!reqNewline) {
				const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
				reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
			}
			if (reqNewline) {
				let str = start;
				for (const line of lines) str += line ? `\n${indentStep}${indent}${line}` : "\n";
				return `${str}\n${indent}${end}`;
			} else return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
		}
	}
	function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
		if (comment && chompKeep) comment = comment.replace(/^\n+/, "");
		if (comment) {
			const ic = stringifyComment.indentComment(commentString(comment), indent);
			lines.push(ic.trimStart());
		}
	}
	exports.stringifyCollection = stringifyCollection;
}));
// node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = /* @__PURE__ */ __commonJSMin(((exports) => {
	var stringifyCollection = require_stringifyCollection();
	var addPairToJSMap = require_addPairToJSMap();
	var Collection = require_Collection();
	var identity = require_identity();
	var Pair = require_Pair();
	var Scalar = require_Scalar();
	function findPair(items, key) {
		const k = identity.isScalar(key) ? key.value : key;
		for (const it of items) if (identity.isPair(it)) {
			if (it.key === key || it.key === k) return it;
			if (identity.isScalar(it.key) && it.key.value === k) return it;
		}
	}
	var YAMLMap = class extends Collection.Collection {
		static get tagName() {
			return "tag:yaml.org,2002:map";
		}
		constructor(schema) {
			super(identity.MAP, schema);
			this.items = [];
		}
		/**
		* A generic collection parsing method that can be extended
		* to other node classes that inherit from YAMLMap
		*/
		static from(schema, obj, ctx) {
			const { keepUndefined, replacer } = ctx;
			const map = new this(schema);
			const add = (key, value) => {
				if (typeof replacer === "function") value = replacer.call(obj, key, value);
				else if (Array.isArray(replacer) && !replacer.includes(key)) return;
				if (value !== void 0 || keepUndefined) map.items.push(Pair.createPair(key, value, ctx));
			};
			if (obj instanceof Map) for (const [key, value] of obj) add(key, value);
			else if (obj && typeof obj === "object") for (const key of Object.keys(obj)) add(key, obj[key]);
			if (typeof schema.sortMapEntries === "function") map.items.sort(schema.sortMapEntries);
			return map;
		}
		/**
		* Adds a value to the collection.
		*
		* @param overwrite - If not set `true`, using a key that is already in the
		*   collection will throw. Otherwise, overwrites the previous value.
		*/
		add(pair, overwrite) {
			let _pair;
			if (identity.isPair(pair)) _pair = pair;
			else if (!pair || typeof pair !== "object" || !("key" in pair)) _pair = new Pair.Pair(pair, pair?.value);
			else _pair = new Pair.Pair(pair.key, pair.value);
			const prev = findPair(this.items, _pair.key);
			const sortEntries = this.schema?.sortMapEntries;
			if (prev) {
				if (!overwrite) throw new Error(`Key ${_pair.key} already set`);
				if (identity.isScalar(prev.value) && Scalar.isScalarValue(_pair.value)) prev.value.value = _pair.value;
				else prev.value = _pair.value;
			} else if (sortEntries) {
				const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
				if (i === -1) this.items.push(_pair);
				else this.items.splice(i, 0, _pair);
			} else this.items.push(_pair);
		}
		delete(key) {
			const it = findPair(this.items, key);
			if (!it) return false;
			return this.items.splice(this.items.indexOf(it), 1).length > 0;
		}
		get(key, keepScalar) {
			const node = findPair(this.items, key)?.value;
			return (!keepScalar && identity.isScalar(node) ? node.value : node) ?? void 0;
		}
		has(key) {
			return !!findPair(this.items, key);
		}
		set(key, value) {
			this.add(new Pair.Pair(key, value), true);
		}
		/**
		* @param ctx - Conversion context, originally set in Document#toJS()
		* @param {Class} Type - If set, forces the returned collection type
		* @returns Instance of Type, Map, or Object
		*/
		toJSON(_, ctx, Type) {
			const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
			if (ctx?.onCreate) ctx.onCreate(map);
			for (const item of this.items) addPairToJSMap.addPairToJSMap(ctx, map, item);
			return map;
		}
		toString(ctx, onComment, onChompKeep) {
			if (!ctx) return JSON.stringify(this);
			for (const item of this.items) if (!identity.isPair(item)) throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
			if (!ctx.allNullValues && this.hasAllNullValues(false)) ctx = Object.assign({}, ctx, { allNullValues: true });
			return stringifyCollection.stringifyCollection(this, ctx, {
				blockItemPrefix: "",
				flowChars: {
					start: "{",
					end: "}"
				},
				itemIndent: ctx.indent || "",
				onChompKeep,
				onComment
			});
		}
	};
	exports.YAMLMap = YAMLMap;
	exports.findPair = findPair;
}));
// node_modules/yaml/dist/schema/common/map.js
var require_map = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var YAMLMap = require_YAMLMap();
	exports.map = {
		collection: "map",
		default: true,
		nodeClass: YAMLMap.YAMLMap,
		tag: "tag:yaml.org,2002:map",
		resolve(map, onError) {
			if (!identity.isMap(map)) onError("Expected a mapping for this tag");
			return map;
		},
		createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
	};
}));
// node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = /* @__PURE__ */ __commonJSMin(((exports) => {
	var createNode = require_createNode();
	var stringifyCollection = require_stringifyCollection();
	var Collection = require_Collection();
	var identity = require_identity();
	var Scalar = require_Scalar();
	var toJS = require_toJS();
	var YAMLSeq = class extends Collection.Collection {
		static get tagName() {
			return "tag:yaml.org,2002:seq";
		}
		constructor(schema) {
			super(identity.SEQ, schema);
			this.items = [];
		}
		add(value) {
			this.items.push(value);
		}
		/**
		* Removes a value from the collection.
		*
		* `key` must contain a representation of an integer for this to succeed.
		* It may be wrapped in a `Scalar`.
		*
		* @returns `true` if the item was found and removed.
		*/
		delete(key) {
			const idx = asItemIndex(key);
			if (typeof idx !== "number") return false;
			return this.items.splice(idx, 1).length > 0;
		}
		get(key, keepScalar) {
			const idx = asItemIndex(key);
			if (typeof idx !== "number") return void 0;
			const it = this.items[idx];
			return !keepScalar && identity.isScalar(it) ? it.value : it;
		}
		/**
		* Checks if the collection includes a value with the key `key`.
		*
		* `key` must contain a representation of an integer for this to succeed.
		* It may be wrapped in a `Scalar`.
		*/
		has(key) {
			const idx = asItemIndex(key);
			return typeof idx === "number" && idx < this.items.length;
		}
		/**
		* Sets a value in this collection. For `!!set`, `value` needs to be a
		* boolean to add/remove the item from the set.
		*
		* If `key` does not contain a representation of an integer, this will throw.
		* It may be wrapped in a `Scalar`.
		*/
		set(key, value) {
			const idx = asItemIndex(key);
			if (typeof idx !== "number") throw new Error(`Expected a valid index, not ${key}.`);
			const prev = this.items[idx];
			if (identity.isScalar(prev) && Scalar.isScalarValue(value)) prev.value = value;
			else this.items[idx] = value;
		}
		toJSON(_, ctx) {
			const seq = [];
			if (ctx?.onCreate) ctx.onCreate(seq);
			let i = 0;
			for (const item of this.items) seq.push(toJS.toJS(item, String(i++), ctx));
			return seq;
		}
		toString(ctx, onComment, onChompKeep) {
			if (!ctx) return JSON.stringify(this);
			return stringifyCollection.stringifyCollection(this, ctx, {
				blockItemPrefix: "- ",
				flowChars: {
					start: "[",
					end: "]"
				},
				itemIndent: (ctx.indent || "") + "  ",
				onChompKeep,
				onComment
			});
		}
		static from(schema, obj, ctx) {
			const { replacer } = ctx;
			const seq = new this(schema);
			if (obj && Symbol.iterator in Object(obj)) {
				let i = 0;
				for (let it of obj) {
					if (typeof replacer === "function") {
						const key = obj instanceof Set ? it : String(i++);
						it = replacer.call(obj, key, it);
					}
					seq.items.push(createNode.createNode(it, void 0, ctx));
				}
			}
			return seq;
		}
	};
	function asItemIndex(key) {
		let idx = identity.isScalar(key) ? key.value : key;
		if (idx && typeof idx === "string") idx = Number(idx);
		return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
	}
	exports.YAMLSeq = YAMLSeq;
}));
// node_modules/yaml/dist/schema/common/seq.js
var require_seq = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var YAMLSeq = require_YAMLSeq();
	exports.seq = {
		collection: "seq",
		default: true,
		nodeClass: YAMLSeq.YAMLSeq,
		tag: "tag:yaml.org,2002:seq",
		resolve(seq, onError) {
			if (!identity.isSeq(seq)) onError("Expected a sequence for this tag");
			return seq;
		},
		createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
	};
}));
// node_modules/yaml/dist/schema/common/string.js
var require_string = /* @__PURE__ */ __commonJSMin(((exports) => {
	var stringifyString = require_stringifyString();
	exports.string = {
		identify: (value) => typeof value === "string",
		default: true,
		tag: "tag:yaml.org,2002:str",
		resolve: (str) => str,
		stringify(item, ctx, onComment, onChompKeep) {
			ctx = Object.assign({ actualString: true }, ctx);
			return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
		}
	};
}));
// node_modules/yaml/dist/schema/common/null.js
var require_null = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scalar = require_Scalar();
	const nullTag = {
		identify: (value) => value == null,
		createNode: () => new Scalar.Scalar(null),
		default: true,
		tag: "tag:yaml.org,2002:null",
		test: /^(?:~|[Nn]ull|NULL)?$/,
		resolve: () => new Scalar.Scalar(null),
		stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
	};
	exports.nullTag = nullTag;
}));
// node_modules/yaml/dist/schema/core/bool.js
var require_bool$1 = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scalar = require_Scalar();
	const boolTag = {
		identify: (value) => typeof value === "boolean",
		default: true,
		tag: "tag:yaml.org,2002:bool",
		test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
		resolve: (str) => new Scalar.Scalar(str[0] === "t" || str[0] === "T"),
		stringify({ source, value }, ctx) {
			if (source && boolTag.test.test(source)) {
				if (value === (source[0] === "t" || source[0] === "T")) return source;
			}
			return value ? ctx.options.trueStr : ctx.options.falseStr;
		}
	};
	exports.boolTag = boolTag;
}));
// node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = /* @__PURE__ */ __commonJSMin(((exports) => {
	function stringifyNumber({ format, minFractionDigits, tag, value }) {
		if (typeof value === "bigint") return String(value);
		const num = typeof value === "number" ? value : Number(value);
		if (!isFinite(num)) return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
		let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
		if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
			let i = n.indexOf(".");
			if (i < 0) {
				i = n.length;
				n += ".";
			}
			let d = minFractionDigits - (n.length - i - 1);
			while (d-- > 0) n += "0";
		}
		return n;
	}
	exports.stringifyNumber = stringifyNumber;
}));
// node_modules/yaml/dist/schema/core/float.js
var require_float$1 = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scalar = require_Scalar();
	var stringifyNumber = require_stringifyNumber();
	const floatNaN = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
		resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
		stringify: stringifyNumber.stringifyNumber
	};
	const floatExp = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		format: "EXP",
		test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
		resolve: (str) => parseFloat(str),
		stringify(node) {
			const num = Number(node.value);
			return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
		}
	};
	exports.float = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
		resolve(str) {
			const node = new Scalar.Scalar(parseFloat(str));
			const dot = str.indexOf(".");
			if (dot !== -1 && str[str.length - 1] === "0") node.minFractionDigits = str.length - dot - 1;
			return node;
		},
		stringify: stringifyNumber.stringifyNumber
	};
	exports.floatExp = floatExp;
	exports.floatNaN = floatNaN;
}));
// node_modules/yaml/dist/schema/core/int.js
var require_int$1 = /* @__PURE__ */ __commonJSMin(((exports) => {
	var stringifyNumber = require_stringifyNumber();
	const intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
	const intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
	function intStringify(node, radix, prefix) {
		const { value } = node;
		if (intIdentify(value) && value >= 0) return prefix + value.toString(radix);
		return stringifyNumber.stringifyNumber(node);
	}
	const intOct = {
		identify: (value) => intIdentify(value) && value >= 0,
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "OCT",
		test: /^0o[0-7]+$/,
		resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
		stringify: (node) => intStringify(node, 8, "0o")
	};
	const int = {
		identify: intIdentify,
		default: true,
		tag: "tag:yaml.org,2002:int",
		test: /^[-+]?[0-9]+$/,
		resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
		stringify: stringifyNumber.stringifyNumber
	};
	const intHex = {
		identify: (value) => intIdentify(value) && value >= 0,
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "HEX",
		test: /^0x[0-9a-fA-F]+$/,
		resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
		stringify: (node) => intStringify(node, 16, "0x")
	};
	exports.int = int;
	exports.intHex = intHex;
	exports.intOct = intOct;
}));
// node_modules/yaml/dist/schema/core/schema.js
var require_schema$2 = /* @__PURE__ */ __commonJSMin(((exports) => {
	var map = require_map();
	var _null = require_null();
	var seq = require_seq();
	var string = require_string();
	var bool = require_bool$1();
	var float = require_float$1();
	var int = require_int$1();
	exports.schema = [
		map.map,
		seq.seq,
		string.string,
		_null.nullTag,
		bool.boolTag,
		int.intOct,
		int.int,
		int.intHex,
		float.floatNaN,
		float.floatExp,
		float.float
	];
}));
// node_modules/yaml/dist/schema/json/schema.js
var require_schema$1 = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scalar = require_Scalar();
	var map = require_map();
	var seq = require_seq();
	function intIdentify(value) {
		return typeof value === "bigint" || Number.isInteger(value);
	}
	const stringifyJSON = ({ value }) => JSON.stringify(value);
	const jsonScalars = [
		{
			identify: (value) => typeof value === "string",
			default: true,
			tag: "tag:yaml.org,2002:str",
			resolve: (str) => str,
			stringify: stringifyJSON
		},
		{
			identify: (value) => value == null,
			createNode: () => new Scalar.Scalar(null),
			default: true,
			tag: "tag:yaml.org,2002:null",
			test: /^null$/,
			resolve: () => null,
			stringify: stringifyJSON
		},
		{
			identify: (value) => typeof value === "boolean",
			default: true,
			tag: "tag:yaml.org,2002:bool",
			test: /^true$|^false$/,
			resolve: (str) => str === "true",
			stringify: stringifyJSON
		},
		{
			identify: intIdentify,
			default: true,
			tag: "tag:yaml.org,2002:int",
			test: /^-?(?:0|[1-9][0-9]*)$/,
			resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
			stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
		},
		{
			identify: (value) => typeof value === "number",
			default: true,
			tag: "tag:yaml.org,2002:float",
			test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
			resolve: (str) => parseFloat(str),
			stringify: stringifyJSON
		}
	];
	exports.schema = [map.map, seq.seq].concat(jsonScalars, {
		default: true,
		tag: "",
		test: /^/,
		resolve(str, onError) {
			onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
			return str;
		}
	});
}));
// node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = /* @__PURE__ */ __commonJSMin(((exports) => {
	var node_buffer = __require("buffer");
	var Scalar = require_Scalar();
	var stringifyString = require_stringifyString();
	exports.binary = {
		identify: (value) => value instanceof Uint8Array,
		default: false,
		tag: "tag:yaml.org,2002:binary",
		/**
		* Returns a Buffer in node and an Uint8Array in browsers
		*
		* To use the resulting buffer as an image, you'll want to do something like:
		*
		*   const blob = new Blob([buffer], { type: 'image/jpeg' })
		*   document.querySelector('#photo').src = URL.createObjectURL(blob)
		*/
		resolve(src, onError) {
			if (typeof node_buffer.Buffer === "function") return node_buffer.Buffer.from(src, "base64");
			else if (typeof atob === "function") {
				const str = atob(src.replace(/[\n\r]/g, ""));
				const buffer = new Uint8Array(str.length);
				for (let i = 0; i < str.length; ++i) buffer[i] = str.charCodeAt(i);
				return buffer;
			} else {
				onError("This environment does not support reading binary tags; either Buffer or atob is required");
				return src;
			}
		},
		stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
			if (!value) return "";
			const buf = value;
			let str;
			if (typeof node_buffer.Buffer === "function") str = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
			else if (typeof btoa === "function") {
				let s = "";
				for (let i = 0; i < buf.length; ++i) s += String.fromCharCode(buf[i]);
				str = btoa(s);
			} else throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
			type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
			if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
				const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
				const n = Math.ceil(str.length / lineWidth);
				const lines = new Array(n);
				for (let i = 0, o = 0; i < n; ++i, o += lineWidth) lines[i] = str.substr(o, lineWidth);
				str = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
			}
			return stringifyString.stringifyString({
				comment,
				type,
				value: str
			}, ctx, onComment, onChompKeep);
		}
	};
}));
// node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var Pair = require_Pair();
	var Scalar = require_Scalar();
	var YAMLSeq = require_YAMLSeq();
	function resolvePairs(seq, onError) {
		if (identity.isSeq(seq)) for (let i = 0; i < seq.items.length; ++i) {
			let item = seq.items[i];
			if (identity.isPair(item)) continue;
			else if (identity.isMap(item)) {
				if (item.items.length > 1) onError("Each pair must have its own sequence indicator");
				const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
				if (item.commentBefore) pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}\n${pair.key.commentBefore}` : item.commentBefore;
				if (item.comment) {
					const cn = pair.value ?? pair.key;
					cn.comment = cn.comment ? `${item.comment}\n${cn.comment}` : item.comment;
				}
				item = pair;
			}
			seq.items[i] = identity.isPair(item) ? item : new Pair.Pair(item);
		}
		else onError("Expected a sequence for this tag");
		return seq;
	}
	function createPairs(schema, iterable, ctx) {
		const { replacer } = ctx;
		const pairs = new YAMLSeq.YAMLSeq(schema);
		pairs.tag = "tag:yaml.org,2002:pairs";
		let i = 0;
		if (iterable && Symbol.iterator in Object(iterable)) for (let it of iterable) {
			if (typeof replacer === "function") it = replacer.call(iterable, String(i++), it);
			let key, value;
			if (Array.isArray(it)) {
				if (it.length === 2) {
					key = it[0];
					value = it[1];
				} else throw new TypeError(`Expected [key, value] tuple: ${it}`);
			} else if (it && it instanceof Object) {
				const keys = Object.keys(it);
				if (keys.length === 1) {
					key = keys[0];
					value = it[key];
				} else throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
			} else key = it;
			pairs.items.push(Pair.createPair(key, value, ctx));
		}
		return pairs;
	}
	const pairs = {
		collection: "seq",
		default: false,
		tag: "tag:yaml.org,2002:pairs",
		resolve: resolvePairs,
		createNode: createPairs
	};
	exports.createPairs = createPairs;
	exports.pairs = pairs;
	exports.resolvePairs = resolvePairs;
}));
// node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var toJS = require_toJS();
	var YAMLMap = require_YAMLMap();
	var YAMLSeq = require_YAMLSeq();
	var pairs = require_pairs();
	var YAMLOMap = class YAMLOMap extends YAMLSeq.YAMLSeq {
		constructor() {
			super();
			this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
			this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
			this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
			this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
			this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
			this.tag = YAMLOMap.tag;
		}
		/**
		* If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
		* but TypeScript won't allow widening the signature of a child method.
		*/
		toJSON(_, ctx) {
			if (!ctx) return super.toJSON(_);
			const map = /* @__PURE__ */ new Map();
			if (ctx?.onCreate) ctx.onCreate(map);
			for (const pair of this.items) {
				let key, value;
				if (identity.isPair(pair)) {
					key = toJS.toJS(pair.key, "", ctx);
					value = toJS.toJS(pair.value, key, ctx);
				} else key = toJS.toJS(pair, "", ctx);
				if (map.has(key)) throw new Error("Ordered maps must not include duplicate keys");
				map.set(key, value);
			}
			return map;
		}
		static from(schema, iterable, ctx) {
			const pairs$1 = pairs.createPairs(schema, iterable, ctx);
			const omap = new this();
			omap.items = pairs$1.items;
			return omap;
		}
	};
	YAMLOMap.tag = "tag:yaml.org,2002:omap";
	const omap = {
		collection: "seq",
		identify: (value) => value instanceof Map,
		nodeClass: YAMLOMap,
		default: false,
		tag: "tag:yaml.org,2002:omap",
		resolve(seq, onError) {
			const pairs$1 = pairs.resolvePairs(seq, onError);
			const seenKeys = [];
			for (const { key } of pairs$1.items) if (identity.isScalar(key)) {
				if (seenKeys.includes(key.value)) onError(`Ordered maps must not include duplicate keys: ${key.value}`);
				else seenKeys.push(key.value);
			}
			return Object.assign(new YAMLOMap(), pairs$1);
		},
		createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
	};
	exports.YAMLOMap = YAMLOMap;
	exports.omap = omap;
}));
// node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scalar = require_Scalar();
	function boolStringify({ value, source }, ctx) {
		if (source && (value ? trueTag : falseTag).test.test(source)) return source;
		return value ? ctx.options.trueStr : ctx.options.falseStr;
	}
	const trueTag = {
		identify: (value) => value === true,
		default: true,
		tag: "tag:yaml.org,2002:bool",
		test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
		resolve: () => new Scalar.Scalar(true),
		stringify: boolStringify
	};
	const falseTag = {
		identify: (value) => value === false,
		default: true,
		tag: "tag:yaml.org,2002:bool",
		test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
		resolve: () => new Scalar.Scalar(false),
		stringify: boolStringify
	};
	exports.falseTag = falseTag;
	exports.trueTag = trueTag;
}));
// node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scalar = require_Scalar();
	var stringifyNumber = require_stringifyNumber();
	const floatNaN = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
		resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
		stringify: stringifyNumber.stringifyNumber
	};
	const floatExp = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		format: "EXP",
		test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
		resolve: (str) => parseFloat(str.replace(/_/g, "")),
		stringify(node) {
			const num = Number(node.value);
			return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
		}
	};
	exports.float = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
		resolve(str) {
			const node = new Scalar.Scalar(parseFloat(str.replace(/_/g, "")));
			const dot = str.indexOf(".");
			if (dot !== -1) {
				const f = str.substring(dot + 1).replace(/_/g, "");
				if (f[f.length - 1] === "0") node.minFractionDigits = f.length;
			}
			return node;
		},
		stringify: stringifyNumber.stringifyNumber
	};
	exports.floatExp = floatExp;
	exports.floatNaN = floatNaN;
}));
// node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int = /* @__PURE__ */ __commonJSMin(((exports) => {
	var stringifyNumber = require_stringifyNumber();
	const intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
	function intResolve(str, offset, radix, { intAsBigInt }) {
		const sign = str[0];
		if (sign === "-" || sign === "+") offset += 1;
		str = str.substring(offset).replace(/_/g, "");
		if (intAsBigInt) {
			switch (radix) {
				case 2:
					str = `0b${str}`;
					break;
				case 8:
					str = `0o${str}`;
					break;
				case 16: str = `0x${str}`;
			}
			const n = BigInt(str);
			return sign === "-" ? BigInt(-1) * n : n;
		}
		const n = parseInt(str, radix);
		return sign === "-" ? -1 * n : n;
	}
	function intStringify(node, radix, prefix) {
		const { value } = node;
		if (intIdentify(value)) {
			const str = value.toString(radix);
			return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
		}
		return stringifyNumber.stringifyNumber(node);
	}
	const intBin = {
		identify: intIdentify,
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "BIN",
		test: /^[-+]?0b[0-1_]+$/,
		resolve: (str, _onError, opt) => intResolve(str, 2, 2, opt),
		stringify: (node) => intStringify(node, 2, "0b")
	};
	const intOct = {
		identify: intIdentify,
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "OCT",
		test: /^[-+]?0[0-7_]+$/,
		resolve: (str, _onError, opt) => intResolve(str, 1, 8, opt),
		stringify: (node) => intStringify(node, 8, "0")
	};
	const int = {
		identify: intIdentify,
		default: true,
		tag: "tag:yaml.org,2002:int",
		test: /^[-+]?[0-9][0-9_]*$/,
		resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
		stringify: stringifyNumber.stringifyNumber
	};
	const intHex = {
		identify: intIdentify,
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "HEX",
		test: /^[-+]?0x[0-9a-fA-F_]+$/,
		resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
		stringify: (node) => intStringify(node, 16, "0x")
	};
	exports.int = int;
	exports.intBin = intBin;
	exports.intHex = intHex;
	exports.intOct = intOct;
}));
// node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var Pair = require_Pair();
	var YAMLMap = require_YAMLMap();
	var YAMLSet = class YAMLSet extends YAMLMap.YAMLMap {
		constructor(schema) {
			super(schema);
			this.tag = YAMLSet.tag;
		}
		add(key) {
			let pair;
			if (identity.isPair(key)) pair = key;
			else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null) pair = new Pair.Pair(key.key, null);
			else pair = new Pair.Pair(key, null);
			if (!YAMLMap.findPair(this.items, pair.key)) this.items.push(pair);
		}
		/**
		* If `keepPair` is `true`, returns the Pair matching `key`.
		* Otherwise, returns the value of that Pair's key.
		*/
		get(key, keepPair) {
			const pair = YAMLMap.findPair(this.items, key);
			return !keepPair && identity.isPair(pair) ? identity.isScalar(pair.key) ? pair.key.value : pair.key : pair;
		}
		set(key, value) {
			if (typeof value !== "boolean") throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
			const prev = YAMLMap.findPair(this.items, key);
			if (prev && !value) this.items.splice(this.items.indexOf(prev), 1);
			else if (!prev && value) this.items.push(new Pair.Pair(key));
		}
		toJSON(_, ctx) {
			return super.toJSON(_, ctx, Set);
		}
		toString(ctx, onComment, onChompKeep) {
			if (!ctx) return JSON.stringify(this);
			if (this.hasAllNullValues(true)) return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
			else throw new Error("Set items must all have null values");
		}
		static from(schema, iterable, ctx) {
			const { replacer } = ctx;
			const set = new this(schema);
			if (iterable && Symbol.iterator in Object(iterable)) for (let value of iterable) {
				if (typeof replacer === "function") value = replacer.call(iterable, value, value);
				set.items.push(Pair.createPair(value, null, ctx));
			}
			return set;
		}
	};
	YAMLSet.tag = "tag:yaml.org,2002:set";
	const set = {
		collection: "map",
		identify: (value) => value instanceof Set,
		nodeClass: YAMLSet,
		default: false,
		tag: "tag:yaml.org,2002:set",
		createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
		resolve(map, onError) {
			if (identity.isMap(map)) {
				if (map.hasAllNullValues(true)) return Object.assign(new YAMLSet(), map);
				else onError("Set items must all have null values");
			} else onError("Expected a mapping for this tag");
			return map;
		}
	};
	exports.YAMLSet = YAMLSet;
	exports.set = set;
}));
// node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = /* @__PURE__ */ __commonJSMin(((exports) => {
	var stringifyNumber = require_stringifyNumber();
	/** Internal types handle bigint as number, because TS can't figure it out. */
	function parseSexagesimal(str, asBigInt) {
		const sign = str[0];
		const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
		const num = (n) => asBigInt ? BigInt(n) : Number(n);
		const res = parts.replace(/_/g, "").split(":").reduce((res, p) => res * num(60) + num(p), num(0));
		return sign === "-" ? num(-1) * res : res;
	}
	/**
	* hhhh:mm:ss.sss
	*
	* Internal types handle bigint as number, because TS can't figure it out.
	*/
	function stringifySexagesimal(node) {
		let { value } = node;
		let num = (n) => n;
		if (typeof value === "bigint") num = (n) => BigInt(n);
		else if (isNaN(value) || !isFinite(value)) return stringifyNumber.stringifyNumber(node);
		let sign = "";
		if (value < 0) {
			sign = "-";
			value *= num(-1);
		}
		const _60 = num(60);
		const parts = [value % _60];
		if (value < 60) parts.unshift(0);
		else {
			value = (value - parts[0]) / _60;
			parts.unshift(value % _60);
			if (value >= 60) {
				value = (value - parts[0]) / _60;
				parts.unshift(value);
			}
		}
		return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
	}
	const intTime = {
		identify: (value) => typeof value === "bigint" || Number.isInteger(value),
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "TIME",
		test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
		resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
		stringify: stringifySexagesimal
	};
	const floatTime = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		format: "TIME",
		test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
		resolve: (str) => parseSexagesimal(str, false),
		stringify: stringifySexagesimal
	};
	const timestamp = {
		identify: (value) => value instanceof Date,
		default: true,
		tag: "tag:yaml.org,2002:timestamp",
		test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
		resolve(str) {
			const match = str.match(timestamp.test);
			if (!match) throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
			const [, year, month, day, hour, minute, second] = match.map(Number);
			const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
			let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
			const tz = match[8];
			if (tz && tz !== "Z") {
				let d = parseSexagesimal(tz, false);
				if (Math.abs(d) < 30) d *= 60;
				date -= 6e4 * d;
			}
			return new Date(date);
		},
		stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
	};
	exports.floatTime = floatTime;
	exports.intTime = intTime;
	exports.timestamp = timestamp;
}));
// node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema = /* @__PURE__ */ __commonJSMin(((exports) => {
	var map = require_map();
	var _null = require_null();
	var seq = require_seq();
	var string = require_string();
	var binary = require_binary();
	var bool = require_bool();
	var float = require_float();
	var int = require_int();
	var merge = require_merge();
	var omap = require_omap();
	var pairs = require_pairs();
	var set = require_set();
	var timestamp = require_timestamp();
	exports.schema = [
		map.map,
		seq.seq,
		string.string,
		_null.nullTag,
		bool.trueTag,
		bool.falseTag,
		int.intBin,
		int.intOct,
		int.int,
		int.intHex,
		float.floatNaN,
		float.floatExp,
		float.float,
		binary.binary,
		merge.merge,
		omap.omap,
		pairs.pairs,
		set.set,
		timestamp.intTime,
		timestamp.floatTime,
		timestamp.timestamp
	];
}));
// node_modules/yaml/dist/schema/tags.js
var require_tags = /* @__PURE__ */ __commonJSMin(((exports) => {
	var map = require_map();
	var _null = require_null();
	var seq = require_seq();
	var string = require_string();
	var bool = require_bool$1();
	var float = require_float$1();
	var int = require_int$1();
	var schema = require_schema$2();
	var schema$1 = require_schema$1();
	var binary = require_binary();
	var merge = require_merge();
	var omap = require_omap();
	var pairs = require_pairs();
	var schema$2 = require_schema();
	var set = require_set();
	var timestamp = require_timestamp();
	const schemas = /* @__PURE__ */ new Map([
		["core", schema.schema],
		["failsafe", [
			map.map,
			seq.seq,
			string.string
		]],
		["json", schema$1.schema],
		["yaml11", schema$2.schema],
		["yaml-1.1", schema$2.schema]
	]);
	const tagsByName = {
		binary: binary.binary,
		bool: bool.boolTag,
		float: float.float,
		floatExp: float.floatExp,
		floatNaN: float.floatNaN,
		floatTime: timestamp.floatTime,
		int: int.int,
		intHex: int.intHex,
		intOct: int.intOct,
		intTime: timestamp.intTime,
		map: map.map,
		merge: merge.merge,
		null: _null.nullTag,
		omap: omap.omap,
		pairs: pairs.pairs,
		seq: seq.seq,
		set: set.set,
		timestamp: timestamp.timestamp
	};
	const coreKnownTags = {
		"tag:yaml.org,2002:binary": binary.binary,
		"tag:yaml.org,2002:merge": merge.merge,
		"tag:yaml.org,2002:omap": omap.omap,
		"tag:yaml.org,2002:pairs": pairs.pairs,
		"tag:yaml.org,2002:set": set.set,
		"tag:yaml.org,2002:timestamp": timestamp.timestamp
	};
	function getTags(customTags, schemaName, addMergeTag) {
		const schemaTags = schemas.get(schemaName);
		if (schemaTags && !customTags) return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
		let tags = schemaTags;
		if (!tags) {
			if (Array.isArray(customTags)) tags = [];
			else {
				const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
				throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
			}
		}
		if (Array.isArray(customTags)) for (const tag of customTags) tags = tags.concat(tag);
		else if (typeof customTags === "function") tags = customTags(tags.slice());
		if (addMergeTag) tags = tags.concat(merge.merge);
		return tags.reduce((tags, tag) => {
			const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
			if (!tagObj) {
				const tagName = JSON.stringify(tag);
				const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
				throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
			}
			if (!tags.includes(tagObj)) tags.push(tagObj);
			return tags;
		}, []);
	}
	exports.coreKnownTags = coreKnownTags;
	exports.getTags = getTags;
}));
// node_modules/yaml/dist/schema/Schema.js
var require_Schema = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var map = require_map();
	var seq = require_seq();
	var string = require_string();
	var tags = require_tags();
	const sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
	exports.Schema = class Schema {
		constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
			this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
			this.name = typeof schema === "string" && schema || "core";
			this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
			this.tags = tags.getTags(customTags, this.name, merge);
			this.toStringOptions = toStringDefaults ?? null;
			Object.defineProperty(this, identity.MAP, { value: map.map });
			Object.defineProperty(this, identity.SCALAR, { value: string.string });
			Object.defineProperty(this, identity.SEQ, { value: seq.seq });
			this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
		}
		clone() {
			const copy = Object.create(Schema.prototype, Object.getOwnPropertyDescriptors(this));
			copy.tags = this.tags.slice();
			return copy;
		}
	};
}));
// node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var stringify = require_stringify();
	var stringifyComment = require_stringifyComment();
	function stringifyDocument(doc, options) {
		const lines = [];
		let hasDirectives = options.directives === true;
		if (options.directives !== false && doc.directives) {
			const dir = doc.directives.toString(doc);
			if (dir) {
				lines.push(dir);
				hasDirectives = true;
			} else if (doc.directives.docStart) hasDirectives = true;
		}
		if (hasDirectives) lines.push("---");
		const ctx = stringify.createStringifyContext(doc, options);
		const { commentString } = ctx.options;
		if (doc.commentBefore) {
			if (lines.length !== 1) lines.unshift("");
			const cs = commentString(doc.commentBefore);
			lines.unshift(stringifyComment.indentComment(cs, ""));
		}
		let chompKeep = false;
		let contentComment = null;
		if (doc.contents) {
			if (identity.isNode(doc.contents)) {
				if (doc.contents.spaceBefore && hasDirectives) lines.push("");
				if (doc.contents.commentBefore) {
					const cs = commentString(doc.contents.commentBefore);
					lines.push(stringifyComment.indentComment(cs, ""));
				}
				ctx.forceBlockIndent = !!doc.comment;
				contentComment = doc.contents.comment;
			}
			const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
			let body = stringify.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
			if (contentComment) body += stringifyComment.lineComment(body, "", commentString(contentComment));
			if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") lines[lines.length - 1] = `--- ${body}`;
			else lines.push(body);
		} else lines.push(stringify.stringify(doc.contents, ctx));
		if (doc.directives?.docEnd) {
			if (doc.comment) {
				const cs = commentString(doc.comment);
				if (cs.includes("\n")) {
					lines.push("...");
					lines.push(stringifyComment.indentComment(cs, ""));
				} else lines.push(`... ${cs}`);
			} else lines.push("...");
		} else {
			let dc = doc.comment;
			if (dc && chompKeep) dc = dc.replace(/^\n+/, "");
			if (dc) {
				if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "") lines.push("");
				lines.push(stringifyComment.indentComment(commentString(dc), ""));
			}
		}
		return lines.join("\n") + "\n";
	}
	exports.stringifyDocument = stringifyDocument;
}));
// node_modules/yaml/dist/doc/Document.js
var require_Document = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Alias = require_Alias();
	var Collection = require_Collection();
	var identity = require_identity();
	var Pair = require_Pair();
	var toJS = require_toJS();
	var Schema = require_Schema();
	var stringifyDocument = require_stringifyDocument();
	var anchors = require_anchors();
	var applyReviver = require_applyReviver();
	var createNode = require_createNode();
	var directives = require_directives();
	var Document = class Document {
		constructor(value, replacer, options) {
			/** A comment before this Document */
			this.commentBefore = null;
			/** A comment immediately after this Document */
			this.comment = null;
			/** Errors encountered during parsing. */
			this.errors = [];
			/** Warnings encountered during parsing. */
			this.warnings = [];
			Object.defineProperty(this, identity.NODE_TYPE, { value: identity.DOC });
			let _replacer = null;
			if (typeof replacer === "function" || Array.isArray(replacer)) _replacer = replacer;
			else if (options === void 0 && replacer) {
				options = replacer;
				replacer = void 0;
			}
			const opt = Object.assign({
				intAsBigInt: false,
				keepSourceTokens: false,
				logLevel: "warn",
				prettyErrors: true,
				strict: true,
				stringKeys: false,
				uniqueKeys: true,
				version: "1.2"
			}, options);
			this.options = opt;
			let { version } = opt;
			if (options?._directives) {
				this.directives = options._directives.atDocument();
				if (this.directives.yaml.explicit) version = this.directives.yaml.version;
			} else this.directives = new directives.Directives({ version });
			this.setSchema(version, options);
			this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
		}
		/**
		* Create a deep copy of this Document and its contents.
		*
		* Custom Node values that inherit from `Object` still refer to their original instances.
		*/
		clone() {
			const copy = Object.create(Document.prototype, { [identity.NODE_TYPE]: { value: identity.DOC } });
			copy.commentBefore = this.commentBefore;
			copy.comment = this.comment;
			copy.errors = this.errors.slice();
			copy.warnings = this.warnings.slice();
			copy.options = Object.assign({}, this.options);
			if (this.directives) copy.directives = this.directives.clone();
			copy.schema = this.schema.clone();
			copy.contents = identity.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
			if (this.range) copy.range = this.range.slice();
			return copy;
		}
		/** Adds a value to the document. */
		add(value) {
			if (assertCollection(this.contents)) this.contents.add(value);
		}
		/** Adds a value to the document. */
		addIn(path, value) {
			if (assertCollection(this.contents)) this.contents.addIn(path, value);
		}
		/**
		* Create a new `Alias` node, ensuring that the target `node` has the required anchor.
		*
		* If `node` already has an anchor, `name` is ignored.
		* Otherwise, the `node.anchor` value will be set to `name`,
		* or if an anchor with that name is already present in the document,
		* `name` will be used as a prefix for a new unique anchor.
		* If `name` is undefined, the generated anchor will use 'a' as a prefix.
		*/
		createAlias(node, name) {
			if (!node.anchor) {
				const prev = anchors.anchorNames(this);
				node.anchor = !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
			}
			return new Alias.Alias(node.anchor);
		}
		createNode(value, replacer, options) {
			let _replacer = void 0;
			if (typeof replacer === "function") {
				value = replacer.call({ "": value }, "", value);
				_replacer = replacer;
			} else if (Array.isArray(replacer)) {
				const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
				const asStr = replacer.filter(keyToStr).map(String);
				if (asStr.length > 0) replacer = replacer.concat(asStr);
				_replacer = replacer;
			} else if (options === void 0 && replacer) {
				options = replacer;
				replacer = void 0;
			}
			const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
			const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(this, anchorPrefix || "a");
			const ctx = {
				aliasDuplicateObjects: aliasDuplicateObjects ?? true,
				keepUndefined: keepUndefined ?? false,
				onAnchor,
				onTagObj,
				replacer: _replacer,
				schema: this.schema,
				sourceObjects
			};
			const node = createNode.createNode(value, tag, ctx);
			if (flow && identity.isCollection(node)) node.flow = true;
			setAnchors();
			return node;
		}
		/**
		* Convert a key and a value into a `Pair` using the current schema,
		* recursively wrapping all values as `Scalar` or `Collection` nodes.
		*/
		createPair(key, value, options = {}) {
			const k = this.createNode(key, null, options);
			const v = this.createNode(value, null, options);
			return new Pair.Pair(k, v);
		}
		/**
		* Removes a value from the document.
		* @returns `true` if the item was found and removed.
		*/
		delete(key) {
			return assertCollection(this.contents) ? this.contents.delete(key) : false;
		}
		/**
		* Removes a value from the document.
		* @returns `true` if the item was found and removed.
		*/
		deleteIn(path) {
			if (Collection.isEmptyPath(path)) {
				if (this.contents == null) return false;
				this.contents = null;
				return true;
			}
			return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
		}
		/**
		* Returns item at `key`, or `undefined` if not found. By default unwraps
		* scalar values from their surrounding node; to disable set `keepScalar` to
		* `true` (collections are always returned intact).
		*/
		get(key, keepScalar) {
			return identity.isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
		}
		/**
		* Returns item at `path`, or `undefined` if not found. By default unwraps
		* scalar values from their surrounding node; to disable set `keepScalar` to
		* `true` (collections are always returned intact).
		*/
		getIn(path, keepScalar) {
			if (Collection.isEmptyPath(path)) return !keepScalar && identity.isScalar(this.contents) ? this.contents.value : this.contents;
			return identity.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
		}
		/**
		* Checks if the document includes a value with the key `key`.
		*/
		has(key) {
			return identity.isCollection(this.contents) ? this.contents.has(key) : false;
		}
		/**
		* Checks if the document includes a value at `path`.
		*/
		hasIn(path) {
			if (Collection.isEmptyPath(path)) return this.contents !== void 0;
			return identity.isCollection(this.contents) ? this.contents.hasIn(path) : false;
		}
		/**
		* Sets a value in this document. For `!!set`, `value` needs to be a
		* boolean to add/remove the item from the set.
		*/
		set(key, value) {
			if (this.contents == null) this.contents = Collection.collectionFromPath(this.schema, [key], value);
			else if (assertCollection(this.contents)) this.contents.set(key, value);
		}
		/**
		* Sets a value in this document. For `!!set`, `value` needs to be a
		* boolean to add/remove the item from the set.
		*/
		setIn(path, value) {
			if (Collection.isEmptyPath(path)) this.contents = value;
			else if (this.contents == null) this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
			else if (assertCollection(this.contents)) this.contents.setIn(path, value);
		}
		/**
		* Change the YAML version and schema used by the document.
		* A `null` version disables support for directives, explicit tags, anchors, and aliases.
		* It also requires the `schema` option to be given as a `Schema` instance value.
		*
		* Overrides all previously set schema options.
		*/
		setSchema(version, options = {}) {
			if (typeof version === "number") version = String(version);
			let opt;
			switch (version) {
				case "1.1":
					if (this.directives) this.directives.yaml.version = "1.1";
					else this.directives = new directives.Directives({ version: "1.1" });
					opt = {
						resolveKnownTags: false,
						schema: "yaml-1.1"
					};
					break;
				case "1.2":
				case "next":
					if (this.directives) this.directives.yaml.version = version;
					else this.directives = new directives.Directives({ version });
					opt = {
						resolveKnownTags: true,
						schema: "core"
					};
					break;
				case null:
					if (this.directives) delete this.directives;
					opt = null;
					break;
				default: {
					const sv = JSON.stringify(version);
					throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
				}
			}
			if (options.schema instanceof Object) this.schema = options.schema;
			else if (opt) this.schema = new Schema.Schema(Object.assign(opt, options));
			else throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
		}
		toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
			const ctx = {
				anchors: /* @__PURE__ */ new Map(),
				doc: this,
				keep: !json,
				mapAsMap: mapAsMap === true,
				mapKeyWarned: false,
				maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
			};
			const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
			if (typeof onAnchor === "function") for (const { count, res } of ctx.anchors.values()) onAnchor(res, count);
			return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
		}
		/**
		* A JSON representation of the document `contents`.
		*
		* @param jsonArg Used by `JSON.stringify` to indicate the array index or
		*   property name.
		*/
		toJSON(jsonArg, onAnchor) {
			return this.toJS({
				json: true,
				jsonArg,
				mapAsMap: false,
				onAnchor
			});
		}
		/** A YAML representation of the document. */
		toString(options = {}) {
			if (this.errors.length > 0) throw new Error("Document with errors cannot be stringified");
			if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
				const s = JSON.stringify(options.indent);
				throw new Error(`"indent" option must be a positive integer, not ${s}`);
			}
			return stringifyDocument.stringifyDocument(this, options);
		}
	};
	function assertCollection(contents) {
		if (identity.isCollection(contents)) return true;
		throw new Error("Expected a YAML collection as document contents");
	}
	exports.Document = Document;
}));
// node_modules/yaml/dist/errors.js
var require_errors = /* @__PURE__ */ __commonJSMin(((exports) => {
	var YAMLError = class extends Error {
		constructor(name, pos, code, message) {
			super();
			this.name = name;
			this.code = code;
			this.message = message;
			this.pos = pos;
		}
	};
	var YAMLParseError = class extends YAMLError {
		constructor(pos, code, message) {
			super("YAMLParseError", pos, code, message);
		}
	};
	var YAMLWarning = class extends YAMLError {
		constructor(pos, code, message) {
			super("YAMLWarning", pos, code, message);
		}
	};
	const prettifyError = (src, lc) => (error) => {
		if (error.pos[0] === -1) return;
		error.linePos = error.pos.map((pos) => lc.linePos(pos));
		const { line, col } = error.linePos[0];
		error.message += ` at line ${line}, column ${col}`;
		let ci = col - 1;
		let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
		if (ci >= 60 && lineStr.length > 80) {
			const trimStart = Math.min(ci - 39, lineStr.length - 79);
			lineStr = "…" + lineStr.substring(trimStart);
			ci -= trimStart - 1;
		}
		if (lineStr.length > 80) lineStr = lineStr.substring(0, 79) + "…";
		if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
			let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
			if (prev.length > 80) prev = prev.substring(0, 79) + "…\n";
			lineStr = prev + lineStr;
		}
		if (/[^ ]/.test(lineStr)) {
			let count = 1;
			const end = error.linePos[1];
			if (end?.line === line && end.col > col) count = Math.max(1, Math.min(end.col - col, 80 - ci));
			const pointer = " ".repeat(ci) + "^".repeat(count);
			error.message += `:\n\n${lineStr}\n${pointer}\n`;
		}
	};
	exports.YAMLError = YAMLError;
	exports.YAMLParseError = YAMLParseError;
	exports.YAMLWarning = YAMLWarning;
	exports.prettifyError = prettifyError;
}));
// node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = /* @__PURE__ */ __commonJSMin(((exports) => {
	function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
		let spaceBefore = false;
		let atNewline = startOnNewline;
		let hasSpace = startOnNewline;
		let comment = "";
		let commentSep = "";
		let hasNewline = false;
		let reqSpace = false;
		let tab = null;
		let anchor = null;
		let tag = null;
		let newlineAfterProp = null;
		let comma = null;
		let found = null;
		let start = null;
		for (const token of tokens) {
			if (reqSpace) {
				if (token.type !== "space" && token.type !== "newline" && token.type !== "comma") onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
				reqSpace = false;
			}
			if (tab) {
				if (atNewline && token.type !== "comment" && token.type !== "newline") onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
				tab = null;
			}
			switch (token.type) {
				case "space":
					if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) tab = token;
					hasSpace = true;
					break;
				case "comment": {
					if (!hasSpace) onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
					const cb = token.source.substring(1) || " ";
					if (!comment) comment = cb;
					else comment += commentSep + cb;
					commentSep = "";
					atNewline = false;
					break;
				}
				case "newline":
					if (atNewline) {
						if (comment) comment += token.source;
						else if (!found || indicator !== "seq-item-ind") spaceBefore = true;
					} else commentSep += token.source;
					atNewline = true;
					hasNewline = true;
					if (anchor || tag) newlineAfterProp = token;
					hasSpace = true;
					break;
				case "anchor":
					if (anchor) onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
					if (token.source.endsWith(":")) onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
					anchor = token;
					start ?? (start = token.offset);
					atNewline = false;
					hasSpace = false;
					reqSpace = true;
					break;
				case "tag":
					if (tag) onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
					tag = token;
					start ?? (start = token.offset);
					atNewline = false;
					hasSpace = false;
					reqSpace = true;
					break;
				case indicator:
					if (anchor || tag) onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
					if (found) onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
					found = token;
					atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
					hasSpace = false;
					break;
				case "comma": if (flow) {
					if (comma) onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
					comma = token;
					atNewline = false;
					hasSpace = false;
					break;
				}
				default:
					onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
					atNewline = false;
					hasSpace = false;
			}
		}
		const last = tokens[tokens.length - 1];
		const end = last ? last.offset + last.source.length : offset;
		if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
		if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq")) onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
		return {
			comma,
			found,
			spaceBefore,
			comment,
			hasNewline,
			anchor,
			tag,
			newlineAfterProp,
			end,
			start: start ?? end
		};
	}
	exports.resolveProps = resolveProps;
}));
// node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = /* @__PURE__ */ __commonJSMin(((exports) => {
	function containsNewline(key) {
		if (!key) return null;
		switch (key.type) {
			case "alias":
			case "scalar":
			case "double-quoted-scalar":
			case "single-quoted-scalar":
				if (key.source.includes("\n")) return true;
				if (key.end) {
					for (const st of key.end) if (st.type === "newline") return true;
				}
				return false;
			case "flow-collection":
				for (const it of key.items) {
					for (const st of it.start) if (st.type === "newline") return true;
					if (it.sep) {
						for (const st of it.sep) if (st.type === "newline") return true;
					}
					if (containsNewline(it.key) || containsNewline(it.value)) return true;
				}
				return false;
			default: return true;
		}
	}
	exports.containsNewline = containsNewline;
}));
// node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = /* @__PURE__ */ __commonJSMin(((exports) => {
	var utilContainsNewline = require_util_contains_newline();
	function flowIndentCheck(indent, fc, onError) {
		if (fc?.type === "flow-collection") {
			const end = fc.end[0];
			if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) onError(end, "BAD_INDENT", "Flow end indicator should be more indented than parent", true);
		}
	}
	exports.flowIndentCheck = flowIndentCheck;
}));
// node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	function mapIncludes(ctx, items, search) {
		const { uniqueKeys } = ctx.options;
		if (uniqueKeys === false) return false;
		const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity.isScalar(a) && identity.isScalar(b) && a.value === b.value;
		return items.some((pair) => isEqual(pair.key, search));
	}
	exports.mapIncludes = mapIncludes;
}));
// node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Pair = require_Pair();
	var YAMLMap = require_YAMLMap();
	var resolveProps = require_resolve_props();
	var utilContainsNewline = require_util_contains_newline();
	var utilFlowIndentCheck = require_util_flow_indent_check();
	var utilMapIncludes = require_util_map_includes();
	const startColMsg = "All mapping items must start at the same column";
	function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
		const map = new ((tag?.nodeClass) ?? YAMLMap.YAMLMap)(ctx.schema);
		if (ctx.atRoot) ctx.atRoot = false;
		let offset = bm.offset;
		let commentEnd = null;
		for (const collItem of bm.items) {
			const { start, key, sep, value } = collItem;
			const keyProps = resolveProps.resolveProps(start, {
				indicator: "explicit-key-ind",
				next: key ?? sep?.[0],
				offset,
				onError,
				parentIndent: bm.indent,
				startOnNewline: true
			});
			const implicitKey = !keyProps.found;
			if (implicitKey) {
				if (key) {
					if (key.type === "block-seq") onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
					else if ("indent" in key && key.indent !== bm.indent) onError(offset, "BAD_INDENT", startColMsg);
				}
				if (!keyProps.anchor && !keyProps.tag && !sep) {
					commentEnd = keyProps.end;
					if (keyProps.comment) {
						if (map.comment) map.comment += "\n" + keyProps.comment;
						else map.comment = keyProps.comment;
					}
					continue;
				}
				if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
			} else if (keyProps.found?.indent !== bm.indent) onError(offset, "BAD_INDENT", startColMsg);
			ctx.atKey = true;
			const keyStart = keyProps.end;
			const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
			if (ctx.schema.compat) utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
			ctx.atKey = false;
			if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode)) onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
			const valueProps = resolveProps.resolveProps(sep ?? [], {
				indicator: "map-value-ind",
				next: value,
				offset: keyNode.range[2],
				onError,
				parentIndent: bm.indent,
				startOnNewline: !key || key.type === "block-scalar"
			});
			offset = valueProps.end;
			if (valueProps.found) {
				if (implicitKey) {
					if (value?.type === "block-map" && !valueProps.hasNewline) onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
					if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024) onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
				}
				const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep, null, valueProps, onError);
				if (ctx.schema.compat) utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
				offset = valueNode.range[2];
				const pair = new Pair.Pair(keyNode, valueNode);
				if (ctx.options.keepSourceTokens) pair.srcToken = collItem;
				map.items.push(pair);
			} else {
				if (implicitKey) onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
				if (valueProps.comment) {
					if (keyNode.comment) keyNode.comment += "\n" + valueProps.comment;
					else keyNode.comment = valueProps.comment;
				}
				const pair = new Pair.Pair(keyNode);
				if (ctx.options.keepSourceTokens) pair.srcToken = collItem;
				map.items.push(pair);
			}
		}
		if (commentEnd && commentEnd < offset) onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
		map.range = [
			bm.offset,
			offset,
			commentEnd ?? offset
		];
		return map;
	}
	exports.resolveBlockMap = resolveBlockMap;
}));
// node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = /* @__PURE__ */ __commonJSMin(((exports) => {
	var YAMLSeq = require_YAMLSeq();
	var resolveProps = require_resolve_props();
	var utilFlowIndentCheck = require_util_flow_indent_check();
	function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
		const seq = new ((tag?.nodeClass) ?? YAMLSeq.YAMLSeq)(ctx.schema);
		if (ctx.atRoot) ctx.atRoot = false;
		if (ctx.atKey) ctx.atKey = false;
		let offset = bs.offset;
		let commentEnd = null;
		for (const { start, value } of bs.items) {
			const props = resolveProps.resolveProps(start, {
				indicator: "seq-item-ind",
				next: value,
				offset,
				onError,
				parentIndent: bs.indent,
				startOnNewline: true
			});
			if (!props.found) {
				if (props.anchor || props.tag || value) {
					if (value?.type === "block-seq") onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
					else onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
				} else {
					commentEnd = props.end;
					if (props.comment) seq.comment = props.comment;
					continue;
				}
			}
			const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
			if (ctx.schema.compat) utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
			offset = node.range[2];
			seq.items.push(node);
		}
		seq.range = [
			bs.offset,
			offset,
			commentEnd ?? offset
		];
		return seq;
	}
	exports.resolveBlockSeq = resolveBlockSeq;
}));
// node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = /* @__PURE__ */ __commonJSMin(((exports) => {
	function resolveEnd(end, offset, reqSpace, onError) {
		let comment = "";
		if (end) {
			let hasSpace = false;
			let sep = "";
			for (const token of end) {
				const { source, type } = token;
				switch (type) {
					case "space":
						hasSpace = true;
						break;
					case "comment": {
						if (reqSpace && !hasSpace) onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
						const cb = source.substring(1) || " ";
						if (!comment) comment = cb;
						else comment += sep + cb;
						sep = "";
						break;
					}
					case "newline":
						if (comment) sep += source;
						hasSpace = true;
						break;
					default: onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
				}
				offset += source.length;
			}
		}
		return {
			comment,
			offset
		};
	}
	exports.resolveEnd = resolveEnd;
}));
// node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var Pair = require_Pair();
	var YAMLMap = require_YAMLMap();
	var YAMLSeq = require_YAMLSeq();
	var resolveEnd = require_resolve_end();
	var resolveProps = require_resolve_props();
	var utilContainsNewline = require_util_contains_newline();
	var utilMapIncludes = require_util_map_includes();
	const blockMsg = "Block collections are not allowed within flow collections";
	const isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
	function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
		const isMap = fc.start.source === "{";
		const fcName = isMap ? "flow map" : "flow sequence";
		const coll = new ((tag?.nodeClass) ?? (isMap ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq))(ctx.schema);
		coll.flow = true;
		const atRoot = ctx.atRoot;
		if (atRoot) ctx.atRoot = false;
		if (ctx.atKey) ctx.atKey = false;
		let offset = fc.offset + fc.start.source.length;
		for (let i = 0; i < fc.items.length; ++i) {
			const collItem = fc.items[i];
			const { start, key, sep, value } = collItem;
			const props = resolveProps.resolveProps(start, {
				flow: fcName,
				indicator: "explicit-key-ind",
				next: key ?? sep?.[0],
				offset,
				onError,
				parentIndent: fc.indent,
				startOnNewline: false
			});
			if (!props.found) {
				if (!props.anchor && !props.tag && !sep && !value) {
					if (i === 0 && props.comma) onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
					else if (i < fc.items.length - 1) onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
					if (props.comment) {
						if (coll.comment) coll.comment += "\n" + props.comment;
						else coll.comment = props.comment;
					}
					offset = props.end;
					continue;
				}
				if (!isMap && ctx.options.strict && utilContainsNewline.containsNewline(key)) onError(key, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
			}
			if (i === 0) {
				if (props.comma) onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
			} else {
				if (!props.comma) onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
				if (props.comment) {
					let prevItemComment = "";
					loop: for (const st of start) switch (st.type) {
						case "comma":
						case "space": break;
						case "comment":
							prevItemComment = st.source.substring(1);
							break loop;
						default: break loop;
					}
					if (prevItemComment) {
						let prev = coll.items[coll.items.length - 1];
						if (identity.isPair(prev)) prev = prev.value ?? prev.key;
						if (prev.comment) prev.comment += "\n" + prevItemComment;
						else prev.comment = prevItemComment;
						props.comment = props.comment.substring(prevItemComment.length + 1);
					}
				}
			}
			if (!isMap && !sep && !props.found) {
				const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep, null, props, onError);
				coll.items.push(valueNode);
				offset = valueNode.range[2];
				if (isBlock(value)) onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
			} else {
				ctx.atKey = true;
				const keyStart = props.end;
				const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
				if (isBlock(key)) onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
				ctx.atKey = false;
				const valueProps = resolveProps.resolveProps(sep ?? [], {
					flow: fcName,
					indicator: "map-value-ind",
					next: value,
					offset: keyNode.range[2],
					onError,
					parentIndent: fc.indent,
					startOnNewline: false
				});
				if (valueProps.found) {
					if (!isMap && !props.found && ctx.options.strict) {
						if (sep) for (const st of sep) {
							if (st === valueProps.found) break;
							if (st.type === "newline") {
								onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
								break;
							}
						}
						if (props.start < valueProps.found.offset - 1024) onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
					}
				} else if (value) {
					if ("source" in value && value.source?.[0] === ":") onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
					else onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
				}
				const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep, null, valueProps, onError) : null;
				if (valueNode) {
					if (isBlock(value)) onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
				} else if (valueProps.comment) {
					if (keyNode.comment) keyNode.comment += "\n" + valueProps.comment;
					else keyNode.comment = valueProps.comment;
				}
				const pair = new Pair.Pair(keyNode, valueNode);
				if (ctx.options.keepSourceTokens) pair.srcToken = collItem;
				if (isMap) {
					const map = coll;
					if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode)) onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
					map.items.push(pair);
				} else {
					const map = new YAMLMap.YAMLMap(ctx.schema);
					map.flow = true;
					map.items.push(pair);
					const endRange = (valueNode ?? keyNode).range;
					map.range = [
						keyNode.range[0],
						endRange[1],
						endRange[2]
					];
					coll.items.push(map);
				}
				offset = valueNode ? valueNode.range[2] : valueProps.end;
			}
		}
		const expectedEnd = isMap ? "}" : "]";
		const [ce, ...ee] = fc.end;
		let cePos = offset;
		if (ce?.source === expectedEnd) cePos = ce.offset + ce.source.length;
		else {
			const name = fcName[0].toUpperCase() + fcName.substring(1);
			const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
			onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
			if (ce && ce.source.length !== 1) ee.unshift(ce);
		}
		if (ee.length > 0) {
			const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
			if (end.comment) {
				if (coll.comment) coll.comment += "\n" + end.comment;
				else coll.comment = end.comment;
			}
			coll.range = [
				fc.offset,
				cePos,
				end.offset
			];
		} else coll.range = [
			fc.offset,
			cePos,
			cePos
		];
		return coll;
	}
	exports.resolveFlowCollection = resolveFlowCollection;
}));
// node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var Scalar = require_Scalar();
	var YAMLMap = require_YAMLMap();
	var YAMLSeq = require_YAMLSeq();
	var resolveBlockMap = require_resolve_block_map();
	var resolveBlockSeq = require_resolve_block_seq();
	var resolveFlowCollection = require_resolve_flow_collection();
	function resolveCollection(CN, ctx, token, onError, tagName, tag) {
		const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
		const Coll = coll.constructor;
		if (tagName === "!" || tagName === Coll.tagName) {
			coll.tag = Coll.tagName;
			return coll;
		}
		if (tagName) coll.tag = tagName;
		return coll;
	}
	function composeCollection(CN, ctx, token, props, onError) {
		const tagToken = props.tag;
		const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
		if (token.type === "block-seq") {
			const { anchor, newlineAfterProp: nl } = props;
			const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
			if (lastProp && (!nl || nl.offset < lastProp.offset)) onError(lastProp, "MISSING_CHAR", "Missing newline after block sequence props");
		}
		const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
		if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") return resolveCollection(CN, ctx, token, onError, tagName);
		let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
		if (!tag) {
			const kt = ctx.schema.knownTags[tagName];
			if (kt?.collection === expType) {
				ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
				tag = kt;
			} else {
				if (kt) onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
				else onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
				return resolveCollection(CN, ctx, token, onError, tagName);
			}
		}
		const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
		const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
		const node = identity.isNode(res) ? res : new Scalar.Scalar(res);
		node.range = coll.range;
		node.tag = tagName;
		if (tag?.format) node.format = tag.format;
		return node;
	}
	exports.composeCollection = composeCollection;
}));
// node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scalar = require_Scalar();
	function resolveBlockScalar(ctx, scalar, onError) {
		const start = scalar.offset;
		const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
		if (!header) return {
			value: "",
			type: null,
			comment: "",
			range: [
				start,
				start,
				start
			]
		};
		const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
		const lines = scalar.source ? splitLines(scalar.source) : [];
		let chompStart = lines.length;
		for (let i = lines.length - 1; i >= 0; --i) {
			const content = lines[i][1];
			if (content === "" || content === "\r") chompStart = i;
			else break;
		}
		if (chompStart === 0) {
			const value = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
			let end = start + header.length;
			if (scalar.source) end += scalar.source.length;
			return {
				value,
				type,
				comment: header.comment,
				range: [
					start,
					end,
					end
				]
			};
		}
		let trimIndent = scalar.indent + header.indent;
		let offset = scalar.offset + header.length;
		let contentStart = 0;
		for (let i = 0; i < chompStart; ++i) {
			const [indent, content] = lines[i];
			if (content === "" || content === "\r") {
				if (header.indent === 0 && indent.length > trimIndent) trimIndent = indent.length;
			} else {
				if (indent.length < trimIndent) onError(offset + indent.length, "MISSING_CHAR", "Block scalars with more-indented leading empty lines must use an explicit indentation indicator");
				if (header.indent === 0) trimIndent = indent.length;
				contentStart = i;
				if (trimIndent === 0 && !ctx.atRoot) onError(offset, "BAD_INDENT", "Block scalar values in collections must be indented");
				break;
			}
			offset += indent.length + content.length + 1;
		}
		for (let i = lines.length - 1; i >= chompStart; --i) if (lines[i][0].length > trimIndent) chompStart = i + 1;
		let value = "";
		let sep = "";
		let prevMoreIndented = false;
		for (let i = 0; i < contentStart; ++i) value += lines[i][0].slice(trimIndent) + "\n";
		for (let i = contentStart; i < chompStart; ++i) {
			let [indent, content] = lines[i];
			offset += indent.length + content.length + 1;
			const crlf = content[content.length - 1] === "\r";
			if (crlf) content = content.slice(0, -1);
			/* istanbul ignore if already caught in lexer */
			if (content && indent.length < trimIndent) {
				const message = `Block scalar lines must not be less indented than their ${header.indent ? "explicit indentation indicator" : "first line"}`;
				onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
				indent = "";
			}
			if (type === Scalar.Scalar.BLOCK_LITERAL) {
				value += sep + indent.slice(trimIndent) + content;
				sep = "\n";
			} else if (indent.length > trimIndent || content[0] === "	") {
				if (sep === " ") sep = "\n";
				else if (!prevMoreIndented && sep === "\n") sep = "\n\n";
				value += sep + indent.slice(trimIndent) + content;
				sep = "\n";
				prevMoreIndented = true;
			} else if (content === "") {
				if (sep === "\n") value += "\n";
				else sep = "\n";
			} else {
				value += sep + content;
				sep = " ";
				prevMoreIndented = false;
			}
		}
		switch (header.chomp) {
			case "-": break;
			case "+":
				for (let i = chompStart; i < lines.length; ++i) value += "\n" + lines[i][0].slice(trimIndent);
				if (value[value.length - 1] !== "\n") value += "\n";
				break;
			default: value += "\n";
		}
		const end = start + header.length + scalar.source.length;
		return {
			value,
			type,
			comment: header.comment,
			range: [
				start,
				end,
				end
			]
		};
	}
	function parseBlockScalarHeader({ offset, props }, strict, onError) {
		/* istanbul ignore if should not happen */
		if (props[0].type !== "block-scalar-header") {
			onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
			return null;
		}
		const { source } = props[0];
		const mode = source[0];
		let indent = 0;
		let chomp = "";
		let error = -1;
		for (let i = 1; i < source.length; ++i) {
			const ch = source[i];
			if (!chomp && (ch === "-" || ch === "+")) chomp = ch;
			else {
				const n = Number(ch);
				if (!indent && n) indent = n;
				else if (error === -1) error = offset + i;
			}
		}
		if (error !== -1) onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
		let hasSpace = false;
		let comment = "";
		let length = source.length;
		for (let i = 1; i < props.length; ++i) {
			const token = props[i];
			switch (token.type) {
				case "space": hasSpace = true;
				case "newline":
					length += token.source.length;
					break;
				case "comment":
					if (strict && !hasSpace) onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
					length += token.source.length;
					comment = token.source.substring(1);
					break;
				case "error":
					onError(token, "UNEXPECTED_TOKEN", token.message);
					length += token.source.length;
					break;
				/* istanbul ignore next should not happen */
				default: {
					onError(token, "UNEXPECTED_TOKEN", `Unexpected token in block scalar header: ${token.type}`);
					const ts = token.source;
					if (ts && typeof ts === "string") length += ts.length;
				}
			}
		}
		return {
			mode,
			indent,
			chomp,
			comment,
			length
		};
	}
	/** @returns Array of lines split up as `[indent, content]` */
	function splitLines(source) {
		const split = source.split(/\n( *)/);
		const first = split[0];
		const m = first.match(/^( *)/);
		const lines = [m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first]];
		for (let i = 1; i < split.length; i += 2) lines.push([split[i], split[i + 1]]);
		return lines;
	}
	exports.resolveBlockScalar = resolveBlockScalar;
}));
// node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scalar = require_Scalar();
	var resolveEnd = require_resolve_end();
	function resolveFlowScalar(scalar, strict, onError) {
		const { offset, type, source, end } = scalar;
		let _type;
		let value;
		const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
		switch (type) {
			case "scalar":
				_type = Scalar.Scalar.PLAIN;
				value = plainValue(source, _onError);
				break;
			case "single-quoted-scalar":
				_type = Scalar.Scalar.QUOTE_SINGLE;
				value = singleQuotedValue(source, _onError);
				break;
			case "double-quoted-scalar":
				_type = Scalar.Scalar.QUOTE_DOUBLE;
				value = doubleQuotedValue(source, _onError);
				break;
			/* istanbul ignore next should not happen */
			default:
				onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
				return {
					value: "",
					type: null,
					comment: "",
					range: [
						offset,
						offset + source.length,
						offset + source.length
					]
				};
		}
		const valueEnd = offset + source.length;
		const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
		return {
			value,
			type: _type,
			comment: re.comment,
			range: [
				offset,
				valueEnd,
				re.offset
			]
		};
	}
	function plainValue(source, onError) {
		let badChar = "";
		switch (source[0]) {
			/* istanbul ignore next should not happen */
			case "	":
				badChar = "a tab character";
				break;
			case ",":
				badChar = "flow indicator character ,";
				break;
			case "%":
				badChar = "directive indicator character %";
				break;
			case "|":
			case ">":
				badChar = `block scalar indicator ${source[0]}`;
				break;
			case "@":
			case "`": badChar = `reserved character ${source[0]}`;
		}
		if (badChar) onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
		return unfoldLines(source);
	}
	function singleQuotedValue(source, onError) {
		if (source[source.length - 1] !== "'" || source.length === 1) onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
		return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
	}
	function unfoldLines(source) {
		const line = /(.*?)\r?\n/sy;
		let match = line.exec(source);
		if (!match) return source;
		/**
		* The negative lookbehinds in these RegExps are to
		* prevent causing a polynomial search time in certain cases.
		*
		* The try-catch is for Safari < 16.4 and other old browsers:
		* https://caniuse.com/js-regexp-lookbehind
		*/
		let trimEnd, trimBoth;
		try {
			trimEnd = new RegExp("(?<![ 	])[ 	]+$");
			trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
		} catch {
			trimEnd = /[ \t]+$/;
			trimBoth = /^[ \t]+|[ \t]+$/g;
		}
		let res = match[1].replace(trimEnd, "");
		let sep = " ";
		let pos = line.lastIndex;
		while (match = line.exec(source)) {
			const lm = match[1].replace(trimBoth, "");
			if (lm === "") {
				if (sep === "\n") res += sep;
				else sep = "\n";
			} else {
				res += sep + lm;
				sep = " ";
			}
			pos = line.lastIndex;
		}
		const last = /[ \t]*(.*)/sy;
		last.lastIndex = pos;
		match = last.exec(source);
		return res + sep + (match?.[1] ?? "");
	}
	function doubleQuotedValue(source, onError) {
		let res = "";
		for (let i = 1; i < source.length - 1; ++i) {
			const ch = source[i];
			if (ch === "\r" && source[i + 1] === "\n") continue;
			if (ch === "\n") {
				const { fold, offset } = foldNewline(source, i);
				res += fold;
				i = offset;
			} else if (ch === "\\") {
				let next = source[++i];
				const cc = escapeCodes[next];
				if (cc) res += cc;
				else if (next === "\n") {
					next = source[i + 1];
					while (next === " " || next === "	") next = source[++i + 1];
				} else if (next === "\r" && source[i + 1] === "\n") {
					next = source[++i + 1];
					while (next === " " || next === "	") next = source[++i + 1];
				} else if (next === "x" || next === "u" || next === "U") {
					const length = next === "x" ? 2 : next === "u" ? 4 : 8;
					res += parseCharCode(source, i + 1, length, onError);
					i += length;
				} else {
					const raw = source.substr(i - 1, 2);
					onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
					res += raw;
				}
			} else if (ch === " " || ch === "	") {
				const wsStart = i;
				let next = source[i + 1];
				while (next === " " || next === "	") next = source[++i + 1];
				if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n")) res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
			} else res += ch;
		}
		if (source[source.length - 1] !== "\"" || source.length === 1) onError(source.length, "MISSING_CHAR", "Missing closing \"quote");
		return res;
	}
	/**
	* Fold a single newline into a space, multiple newlines to N - 1 newlines.
	* Presumes `source[offset] === '\n'`
	*/
	function foldNewline(source, offset) {
		let fold = "";
		let ch = source[offset + 1];
		while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
			if (ch === "\r" && source[offset + 2] !== "\n") break;
			if (ch === "\n") fold += "\n";
			offset += 1;
			ch = source[offset + 1];
		}
		if (!fold) fold = " ";
		return {
			fold,
			offset
		};
	}
	const escapeCodes = {
		"0": "\0",
		a: "\x07",
		b: "\b",
		e: "\x1B",
		f: "\f",
		n: "\n",
		r: "\r",
		t: "	",
		v: "\v",
		N: "",
		_: "\xA0",
		L: "\u2028",
		P: "\u2029",
		" ": " ",
		"\"": "\"",
		"/": "/",
		"\\": "\\",
		"	": "	"
	};
	function parseCharCode(source, offset, length, onError) {
		const cc = source.substr(offset, length);
		const code = cc.length === length && /^[0-9a-fA-F]+$/.test(cc) ? parseInt(cc, 16) : NaN;
		try {
			return String.fromCodePoint(code);
		} catch {
			const raw = source.substr(offset - 2, length + 2);
			onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
			return raw;
		}
	}
	exports.resolveFlowScalar = resolveFlowScalar;
}));
// node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = /* @__PURE__ */ __commonJSMin(((exports) => {
	var identity = require_identity();
	var Scalar = require_Scalar();
	var resolveBlockScalar = require_resolve_block_scalar();
	var resolveFlowScalar = require_resolve_flow_scalar();
	function composeScalar(ctx, token, tagToken, onError) {
		const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
		const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
		let tag;
		if (ctx.options.stringKeys && ctx.atKey) tag = ctx.schema[identity.SCALAR];
		else if (tagName) tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
		else if (token.type === "scalar") tag = findScalarTagByTest(ctx, value, token, onError);
		else tag = ctx.schema[identity.SCALAR];
		let scalar;
		try {
			const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
			scalar = identity.isScalar(res) ? res : new Scalar.Scalar(res);
		} catch (error) {
			const msg = error instanceof Error ? error.message : String(error);
			onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
			scalar = new Scalar.Scalar(value);
		}
		scalar.range = range;
		scalar.source = value;
		if (type) scalar.type = type;
		if (tagName) scalar.tag = tagName;
		if (tag.format) scalar.format = tag.format;
		if (comment) scalar.comment = comment;
		return scalar;
	}
	function findScalarTagByName(schema, value, tagName, tagToken, onError) {
		if (tagName === "!") return schema[identity.SCALAR];
		const matchWithTest = [];
		for (const tag of schema.tags) if (!tag.collection && tag.tag === tagName) {
			if (tag.default && tag.test) matchWithTest.push(tag);
			else return tag;
		}
		for (const tag of matchWithTest) if (tag.test?.test(value)) return tag;
		const kt = schema.knownTags[tagName];
		if (kt && !kt.collection) {
			schema.tags.push(Object.assign({}, kt, {
				default: false,
				test: void 0
			}));
			return kt;
		}
		onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
		return schema[identity.SCALAR];
	}
	function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
		const tag = schema.tags.find((tag) => (tag.default === true || atKey && tag.default === "key") && tag.test?.test(value)) || schema[identity.SCALAR];
		if (schema.compat) {
			const compat = schema.compat.find((tag) => tag.default && tag.test?.test(value)) ?? schema[identity.SCALAR];
			if (tag.tag !== compat.tag) onError(token, "TAG_RESOLVE_FAILED", `Value may be parsed as either ${directives.tagString(tag.tag)} or ${directives.tagString(compat.tag)}`, true);
		}
		return tag;
	}
	exports.composeScalar = composeScalar;
}));
// node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = /* @__PURE__ */ __commonJSMin(((exports) => {
	function emptyScalarPosition(offset, before, pos) {
		if (before) {
			pos ?? (pos = before.length);
			for (let i = pos - 1; i >= 0; --i) {
				let st = before[i];
				switch (st.type) {
					case "space":
					case "comment":
					case "newline":
						offset -= st.source.length;
						continue;
				}
				st = before[++i];
				while (st?.type === "space") {
					offset += st.source.length;
					st = before[++i];
				}
				break;
			}
		}
		return offset;
	}
	exports.emptyScalarPosition = emptyScalarPosition;
}));
// node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Alias = require_Alias();
	var identity = require_identity();
	var composeCollection = require_compose_collection();
	var composeScalar = require_compose_scalar();
	var resolveEnd = require_resolve_end();
	var utilEmptyScalarPosition = require_util_empty_scalar_position();
	const CN = {
		composeNode,
		composeEmptyNode
	};
	function composeNode(ctx, token, props, onError) {
		const atKey = ctx.atKey;
		const { spaceBefore, comment, anchor, tag } = props;
		let node;
		let isSrcToken = true;
		switch (token.type) {
			case "alias":
				node = composeAlias(ctx, token, onError);
				if (anchor || tag) onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
				break;
			case "scalar":
			case "single-quoted-scalar":
			case "double-quoted-scalar":
			case "block-scalar":
				node = composeScalar.composeScalar(ctx, token, tag, onError);
				if (anchor) node.anchor = anchor.source.substring(1);
				break;
			case "block-map":
			case "block-seq":
			case "flow-collection":
				try {
					node = composeCollection.composeCollection(CN, ctx, token, props, onError);
					if (anchor) node.anchor = anchor.source.substring(1);
				} catch (error) {
					onError(token, "RESOURCE_EXHAUSTION", error instanceof Error ? error.message : String(error));
				}
				break;
			default:
				onError(token, "UNEXPECTED_TOKEN", token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`);
				isSrcToken = false;
		}
		node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
		if (anchor && node.anchor === "") onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
		if (atKey && ctx.options.stringKeys && (!identity.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) onError(tag ?? token, "NON_STRING_KEY", "With stringKeys, all keys must be strings");
		if (spaceBefore) node.spaceBefore = true;
		if (comment) {
			if (token.type === "scalar" && token.source === "") node.comment = comment;
			else node.commentBefore = comment;
		}
		if (ctx.options.keepSourceTokens && isSrcToken) node.srcToken = token;
		return node;
	}
	function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
		const token = {
			type: "scalar",
			offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
			indent: -1,
			source: ""
		};
		const node = composeScalar.composeScalar(ctx, token, tag, onError);
		if (anchor) {
			node.anchor = anchor.source.substring(1);
			if (node.anchor === "") onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
		}
		if (spaceBefore) node.spaceBefore = true;
		if (comment) {
			node.comment = comment;
			node.range[2] = end;
		}
		return node;
	}
	function composeAlias({ options }, { offset, source, end }, onError) {
		const alias = new Alias.Alias(source.substring(1));
		if (alias.source === "") onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
		if (alias.source.endsWith(":")) onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
		const valueEnd = offset + source.length;
		const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
		alias.range = [
			offset,
			valueEnd,
			re.offset
		];
		if (re.comment) alias.comment = re.comment;
		return alias;
	}
	exports.composeEmptyNode = composeEmptyNode;
	exports.composeNode = composeNode;
}));
// node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Document = require_Document();
	var composeNode = require_compose_node();
	var resolveEnd = require_resolve_end();
	var resolveProps = require_resolve_props();
	function composeDoc(options, directives, { offset, start, value, end }, onError) {
		const opts = Object.assign({ _directives: directives }, options);
		const doc = new Document.Document(void 0, opts);
		const ctx = {
			atKey: false,
			atRoot: true,
			directives: doc.directives,
			options: doc.options,
			schema: doc.schema
		};
		const props = resolveProps.resolveProps(start, {
			indicator: "doc-start",
			next: value ?? end?.[0],
			offset,
			onError,
			parentIndent: 0,
			startOnNewline: true
		});
		if (props.found) {
			doc.directives.docStart = true;
			if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline) onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
		}
		doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
		const contentEnd = doc.contents.range[2];
		const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
		if (re.comment) doc.comment = re.comment;
		doc.range = [
			offset,
			contentEnd,
			re.offset
		];
		return doc;
	}
	exports.composeDoc = composeDoc;
}));
// node_modules/yaml/dist/compose/composer.js
var require_composer = /* @__PURE__ */ __commonJSMin(((exports) => {
	var node_process = __require("process");
	var directives = require_directives();
	var Document = require_Document();
	var errors = require_errors();
	var identity = require_identity();
	var composeDoc = require_compose_doc();
	var resolveEnd = require_resolve_end();
	function getErrorPos(src) {
		if (typeof src === "number") return [src, src + 1];
		if (Array.isArray(src)) return src.length === 2 ? src : [src[0], src[1]];
		const { offset, source } = src;
		return [offset, offset + (typeof source === "string" ? source.length : 1)];
	}
	function parsePrelude(prelude) {
		let comment = "";
		let atComment = false;
		let afterEmptyLine = false;
		for (let i = 0; i < prelude.length; ++i) {
			const source = prelude[i];
			switch (source[0]) {
				case "#":
					comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
					atComment = true;
					afterEmptyLine = false;
					break;
				case "%":
					if (prelude[i + 1]?.[0] !== "#") i += 1;
					atComment = false;
					break;
				default:
					if (!atComment) afterEmptyLine = true;
					atComment = false;
			}
		}
		return {
			comment,
			afterEmptyLine
		};
	}
	/**
	* Compose a stream of CST nodes into a stream of YAML Documents.
	*
	* ```ts
	* import { Composer, Parser } from 'yaml'
	*
	* const src: string = ...
	* const tokens = new Parser().parse(src)
	* const docs = new Composer().compose(tokens)
	* ```
	*/
	var Composer = class {
		constructor(options = {}) {
			this.doc = null;
			this.atDirectives = false;
			this.prelude = [];
			this.errors = [];
			this.warnings = [];
			this.onError = (source, code, message, warning) => {
				const pos = getErrorPos(source);
				if (warning) this.warnings.push(new errors.YAMLWarning(pos, code, message));
				else this.errors.push(new errors.YAMLParseError(pos, code, message));
			};
			this.directives = new directives.Directives({ version: options.version || "1.2" });
			this.options = options;
		}
		decorate(doc, afterDoc) {
			const { comment, afterEmptyLine } = parsePrelude(this.prelude);
			if (comment) {
				const dc = doc.contents;
				if (afterDoc) doc.comment = doc.comment ? `${doc.comment}\n${comment}` : comment;
				else if (afterEmptyLine || doc.directives.docStart || !dc) doc.commentBefore = comment;
				else if (identity.isCollection(dc) && !dc.flow && dc.items.length > 0) {
					let it = dc.items[0];
					if (identity.isPair(it)) it = it.key;
					const cb = it.commentBefore;
					it.commentBefore = cb ? `${comment}\n${cb}` : comment;
				} else {
					const cb = dc.commentBefore;
					dc.commentBefore = cb ? `${comment}\n${cb}` : comment;
				}
			}
			if (afterDoc) {
				for (let i = 0; i < this.errors.length; ++i) doc.errors.push(this.errors[i]);
				for (let i = 0; i < this.warnings.length; ++i) doc.warnings.push(this.warnings[i]);
			} else {
				doc.errors = this.errors;
				doc.warnings = this.warnings;
			}
			this.prelude = [];
			this.errors = [];
			this.warnings = [];
		}
		/**
		* Current stream status information.
		*
		* Mostly useful at the end of input for an empty stream.
		*/
		streamInfo() {
			return {
				comment: parsePrelude(this.prelude).comment,
				directives: this.directives,
				errors: this.errors,
				warnings: this.warnings
			};
		}
		/**
		* Compose tokens into documents.
		*
		* @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
		* @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
		*/
		*compose(tokens, forceDoc = false, endOffset = -1) {
			for (const token of tokens) yield* this.next(token);
			yield* this.end(forceDoc, endOffset);
		}
		/** Advance the composer by one CST token. */
		*next(token) {
			if (node_process.env.LOG_STREAM) console.dir(token, { depth: null });
			switch (token.type) {
				case "directive":
					this.directives.add(token.source, (offset, message, warning) => {
						const pos = getErrorPos(token);
						pos[0] += offset;
						this.onError(pos, "BAD_DIRECTIVE", message, warning);
					});
					this.prelude.push(token.source);
					this.atDirectives = true;
					break;
				case "document": {
					const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
					if (this.atDirectives && !doc.directives.docStart) this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
					this.decorate(doc, false);
					if (this.doc) yield this.doc;
					this.doc = doc;
					this.atDirectives = false;
					break;
				}
				case "byte-order-mark":
				case "space": break;
				case "comment":
				case "newline":
					this.prelude.push(token.source);
					break;
				case "error": {
					const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
					const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
					if (this.atDirectives || !this.doc) this.errors.push(error);
					else this.doc.errors.push(error);
					break;
				}
				case "doc-end": {
					if (!this.doc) {
						this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", "Unexpected doc-end without preceding document"));
						break;
					}
					this.doc.directives.docEnd = true;
					const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
					this.decorate(this.doc, true);
					if (end.comment) {
						const dc = this.doc.comment;
						this.doc.comment = dc ? `${dc}\n${end.comment}` : end.comment;
					}
					this.doc.range[2] = end.offset;
					break;
				}
				default: this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
			}
		}
		/**
		* Call at end of input to yield any remaining document.
		*
		* @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
		* @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
		*/
		*end(forceDoc = false, endOffset = -1) {
			if (this.doc) {
				this.decorate(this.doc, true);
				yield this.doc;
				this.doc = null;
			} else if (forceDoc) {
				const opts = Object.assign({ _directives: this.directives }, this.options);
				const doc = new Document.Document(void 0, opts);
				if (this.atDirectives) this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
				doc.range = [
					0,
					endOffset,
					endOffset
				];
				this.decorate(doc, false);
				yield doc;
			}
		}
	};
	exports.Composer = Composer;
}));
// node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = /* @__PURE__ */ __commonJSMin(((exports) => {
	var resolveBlockScalar = require_resolve_block_scalar();
	var resolveFlowScalar = require_resolve_flow_scalar();
	var errors = require_errors();
	var stringifyString = require_stringifyString();
	function resolveAsScalar(token, strict = true, onError) {
		if (token) {
			const _onError = (pos, code, message) => {
				const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
				if (onError) onError(offset, code, message);
				else throw new errors.YAMLParseError([offset, offset + 1], code, message);
			};
			switch (token.type) {
				case "scalar":
				case "single-quoted-scalar":
				case "double-quoted-scalar": return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
				case "block-scalar": return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
			}
		}
		return null;
	}
	/**
	* Create a new scalar token with `value`
	*
	* Values that represent an actual string but may be parsed as a different type should use a `type` other than `'PLAIN'`,
	* as this function does not support any schema operations and won't check for such conflicts.
	*
	* @param value The string representation of the value, which will have its content properly indented.
	* @param context.end Comments and whitespace after the end of the value, or after the block scalar header. If undefined, a newline will be added.
	* @param context.implicitKey Being within an implicit key may affect the resolved type of the token's value.
	* @param context.indent The indent level of the token.
	* @param context.inFlow Is this scalar within a flow collection? This may affect the resolved type of the token's value.
	* @param context.offset The offset position of the token.
	* @param context.type The preferred type of the scalar token. If undefined, the previous type of the `token` will be used, defaulting to `'PLAIN'`.
	*/
	function createScalarToken(value, context) {
		const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context;
		const source = stringifyString.stringifyString({
			type,
			value
		}, {
			implicitKey,
			indent: indent > 0 ? " ".repeat(indent) : "",
			inFlow,
			options: {
				blockQuote: true,
				lineWidth: -1
			}
		});
		const end = context.end ?? [{
			type: "newline",
			offset: -1,
			indent,
			source: "\n"
		}];
		switch (source[0]) {
			case "|":
			case ">": {
				const he = source.indexOf("\n");
				const head = source.substring(0, he);
				const body = source.substring(he + 1) + "\n";
				const props = [{
					type: "block-scalar-header",
					offset,
					indent,
					source: head
				}];
				if (!addEndtoBlockProps(props, end)) props.push({
					type: "newline",
					offset: -1,
					indent,
					source: "\n"
				});
				return {
					type: "block-scalar",
					offset,
					indent,
					props,
					source: body
				};
			}
			case "\"": return {
				type: "double-quoted-scalar",
				offset,
				indent,
				source,
				end
			};
			case "'": return {
				type: "single-quoted-scalar",
				offset,
				indent,
				source,
				end
			};
			default: return {
				type: "scalar",
				offset,
				indent,
				source,
				end
			};
		}
	}
	/**
	* Set the value of `token` to the given string `value`, overwriting any previous contents and type that it may have.
	*
	* Best efforts are made to retain any comments previously associated with the `token`,
	* though all contents within a collection's `items` will be overwritten.
	*
	* Values that represent an actual string but may be parsed as a different type should use a `type` other than `'PLAIN'`,
	* as this function does not support any schema operations and won't check for such conflicts.
	*
	* @param token Any token. If it does not include an `indent` value, the value will be stringified as if it were an implicit key.
	* @param value The string representation of the value, which will have its content properly indented.
	* @param context.afterKey In most cases, values after a key should have an additional level of indentation.
	* @param context.implicitKey Being within an implicit key may affect the resolved type of the token's value.
	* @param context.inFlow Being within a flow collection may affect the resolved type of the token's value.
	* @param context.type The preferred type of the scalar token. If undefined, the previous type of the `token` will be used, defaulting to `'PLAIN'`.
	*/
	function setScalarValue(token, value, context = {}) {
		let { afterKey = false, implicitKey = false, inFlow = false, type } = context;
		let indent = "indent" in token ? token.indent : null;
		if (afterKey && typeof indent === "number") indent += 2;
		if (!type) switch (token.type) {
			case "single-quoted-scalar":
				type = "QUOTE_SINGLE";
				break;
			case "double-quoted-scalar":
				type = "QUOTE_DOUBLE";
				break;
			case "block-scalar": {
				const header = token.props[0];
				if (header.type !== "block-scalar-header") throw new Error("Invalid block scalar header");
				type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
				break;
			}
			default: type = "PLAIN";
		}
		const source = stringifyString.stringifyString({
			type,
			value
		}, {
			implicitKey: implicitKey || indent === null,
			indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
			inFlow,
			options: {
				blockQuote: true,
				lineWidth: -1
			}
		});
		switch (source[0]) {
			case "|":
			case ">":
				setBlockScalarValue(token, source);
				break;
			case "\"":
				setFlowScalarValue(token, source, "double-quoted-scalar");
				break;
			case "'":
				setFlowScalarValue(token, source, "single-quoted-scalar");
				break;
			default: setFlowScalarValue(token, source, "scalar");
		}
	}
	function setBlockScalarValue(token, source) {
		const he = source.indexOf("\n");
		const head = source.substring(0, he);
		const body = source.substring(he + 1) + "\n";
		if (token.type === "block-scalar") {
			const header = token.props[0];
			if (header.type !== "block-scalar-header") throw new Error("Invalid block scalar header");
			header.source = head;
			token.source = body;
		} else {
			const { offset } = token;
			const indent = "indent" in token ? token.indent : -1;
			const props = [{
				type: "block-scalar-header",
				offset,
				indent,
				source: head
			}];
			if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0)) props.push({
				type: "newline",
				offset: -1,
				indent,
				source: "\n"
			});
			for (const key of Object.keys(token)) if (key !== "type" && key !== "offset") delete token[key];
			Object.assign(token, {
				type: "block-scalar",
				indent,
				props,
				source: body
			});
		}
	}
	/** @returns `true` if last token is a newline */
	function addEndtoBlockProps(props, end) {
		if (end) for (const st of end) switch (st.type) {
			case "space":
			case "comment":
				props.push(st);
				break;
			case "newline":
				props.push(st);
				return true;
		}
		return false;
	}
	function setFlowScalarValue(token, source, type) {
		switch (token.type) {
			case "scalar":
			case "double-quoted-scalar":
			case "single-quoted-scalar":
				token.type = type;
				token.source = source;
				break;
			case "block-scalar": {
				const end = token.props.slice(1);
				let oa = source.length;
				if (token.props[0].type === "block-scalar-header") oa -= token.props[0].source.length;
				for (const tok of end) tok.offset += oa;
				delete token.props;
				Object.assign(token, {
					type,
					source,
					end
				});
				break;
			}
			case "block-map":
			case "block-seq": {
				const nl = {
					type: "newline",
					offset: token.offset + source.length,
					indent: token.indent,
					source: "\n"
				};
				delete token.items;
				Object.assign(token, {
					type,
					source,
					end: [nl]
				});
				break;
			}
			default: {
				const indent = "indent" in token ? token.indent : -1;
				const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
				for (const key of Object.keys(token)) if (key !== "type" && key !== "offset") delete token[key];
				Object.assign(token, {
					type,
					indent,
					source,
					end
				});
			}
		}
	}
	exports.createScalarToken = createScalarToken;
	exports.resolveAsScalar = resolveAsScalar;
	exports.setScalarValue = setScalarValue;
}));
// node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = /* @__PURE__ */ __commonJSMin(((exports) => {
	/**
	* Stringify a CST document, token, or collection item
	*
	* Fair warning: This applies no validation whatsoever, and
	* simply concatenates the sources in their logical order.
	*/
	const stringify = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
	function stringifyToken(token) {
		switch (token.type) {
			case "block-scalar": {
				let res = "";
				for (const tok of token.props) res += stringifyToken(tok);
				return res + token.source;
			}
			case "block-map":
			case "block-seq": {
				let res = "";
				for (const item of token.items) res += stringifyItem(item);
				return res;
			}
			case "flow-collection": {
				let res = token.start.source;
				for (const item of token.items) res += stringifyItem(item);
				for (const st of token.end) res += st.source;
				return res;
			}
			case "document": {
				let res = stringifyItem(token);
				if (token.end) for (const st of token.end) res += st.source;
				return res;
			}
			default: {
				let res = token.source;
				if ("end" in token && token.end) for (const st of token.end) res += st.source;
				return res;
			}
		}
	}
	function stringifyItem({ start, key, sep, value }) {
		let res = "";
		for (const st of start) res += st.source;
		if (key) res += stringifyToken(key);
		if (sep) for (const st of sep) res += st.source;
		if (value) res += stringifyToken(value);
		return res;
	}
	exports.stringify = stringify;
}));
// node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = /* @__PURE__ */ __commonJSMin(((exports) => {
	const BREAK = Symbol("break visit");
	const SKIP = Symbol("skip children");
	const REMOVE = Symbol("remove item");
	/**
	* Apply a visitor to a CST document or item.
	*
	* Walks through the tree (depth-first) starting from the root, calling a
	* `visitor` function with two arguments when entering each item:
	*   - `item`: The current item, which included the following members:
	*     - `start: SourceToken[]` – Source tokens before the key or value,
	*       possibly including its anchor or tag.
	*     - `key?: Token | null` – Set for pair values. May then be `null`, if
	*       the key before the `:` separator is empty.
	*     - `sep?: SourceToken[]` – Source tokens between the key and the value,
	*       which should include the `:` map value indicator if `value` is set.
	*     - `value?: Token` – The value of a sequence item, or of a map pair.
	*   - `path`: The steps from the root to the current node, as an array of
	*     `['key' | 'value', number]` tuples.
	*
	* The return value of the visitor may be used to control the traversal:
	*   - `undefined` (default): Do nothing and continue
	*   - `visit.SKIP`: Do not visit the children of this token, continue with
	*      next sibling
	*   - `visit.BREAK`: Terminate traversal completely
	*   - `visit.REMOVE`: Remove the current item, then continue with the next one
	*   - `number`: Set the index of the next step. This is useful especially if
	*     the index of the current token has changed.
	*   - `function`: Define the next visitor for this item. After the original
	*     visitor is called on item entry, next visitors are called after handling
	*     a non-empty `key` and when exiting the item.
	*/
	function visit(cst, visitor) {
		if ("type" in cst && cst.type === "document") cst = {
			start: cst.start,
			value: cst.value
		};
		_visit(Object.freeze([]), cst, visitor);
	}
	/** Terminate visit traversal completely */
	visit.BREAK = BREAK;
	/** Do not visit the children of the current item */
	visit.SKIP = SKIP;
	/** Remove the current item */
	visit.REMOVE = REMOVE;
	/** Find the item at `path` from `cst` as the root */
	visit.itemAtPath = (cst, path) => {
		let item = cst;
		for (const [field, index] of path) {
			const tok = item?.[field];
			if (tok && "items" in tok) item = tok.items[index];
			else return void 0;
		}
		return item;
	};
	/**
	* Get the immediate parent collection of the item at `path` from `cst` as the root.
	*
	* Throws an error if the collection is not found, which should never happen if the item itself exists.
	*/
	visit.parentCollection = (cst, path) => {
		const parent = visit.itemAtPath(cst, path.slice(0, -1));
		const field = path[path.length - 1][0];
		const coll = parent?.[field];
		if (coll && "items" in coll) return coll;
		throw new Error("Parent collection not found");
	};
	function _visit(path, item, visitor) {
		let ctrl = visitor(item, path);
		if (typeof ctrl === "symbol") return ctrl;
		for (const field of ["key", "value"]) {
			const token = item[field];
			if (token && "items" in token) {
				for (let i = 0; i < token.items.length; ++i) {
					const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
					if (typeof ci === "number") i = ci - 1;
					else if (ci === BREAK) return BREAK;
					else if (ci === REMOVE) {
						token.items.splice(i, 1);
						i -= 1;
					}
				}
				if (typeof ctrl === "function" && field === "key") ctrl = ctrl(item, path);
			}
		}
		return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
	}
	exports.visit = visit;
}));
// node_modules/yaml/dist/parse/cst.js
var require_cst = /* @__PURE__ */ __commonJSMin(((exports) => {
	var cstScalar = require_cst_scalar();
	var cstStringify = require_cst_stringify();
	var cstVisit = require_cst_visit();
	/** The byte order mark */
	const BOM = "﻿";
	/** Start of doc-mode */
	const DOCUMENT = "";
	/** Unexpected end of flow-mode */
	const FLOW_END = "";
	/** Next token is a scalar value */
	const SCALAR = "";
	/** @returns `true` if `token` is a flow or block collection */
	const isCollection = (token) => !!token && "items" in token;
	/** @returns `true` if `token` is a flow or block scalar; not an alias */
	const isScalar = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
	/* istanbul ignore next */
	/** Get a printable representation of a lexer token */
	function prettyToken(token) {
		switch (token) {
			case BOM: return "<BOM>";
			case DOCUMENT: return "<DOC>";
			case FLOW_END: return "<FLOW_END>";
			case SCALAR: return "<SCALAR>";
			default: return JSON.stringify(token);
		}
	}
	/** Identify the type of a lexer token. May return `null` for unknown tokens. */
	function tokenType(source) {
		switch (source) {
			case BOM: return "byte-order-mark";
			case DOCUMENT: return "doc-mode";
			case FLOW_END: return "flow-error-end";
			case SCALAR: return "scalar";
			case "---": return "doc-start";
			case "...": return "doc-end";
			case "":
			case "\n":
			case "\r\n": return "newline";
			case "-": return "seq-item-ind";
			case "?": return "explicit-key-ind";
			case ":": return "map-value-ind";
			case "{": return "flow-map-start";
			case "}": return "flow-map-end";
			case "[": return "flow-seq-start";
			case "]": return "flow-seq-end";
			case ",": return "comma";
		}
		switch (source[0]) {
			case " ":
			case "	": return "space";
			case "#": return "comment";
			case "%": return "directive-line";
			case "*": return "alias";
			case "&": return "anchor";
			case "!": return "tag";
			case "'": return "single-quoted-scalar";
			case "\"": return "double-quoted-scalar";
			case "|":
			case ">": return "block-scalar-header";
		}
		return null;
	}
	exports.createScalarToken = cstScalar.createScalarToken;
	exports.resolveAsScalar = cstScalar.resolveAsScalar;
	exports.setScalarValue = cstScalar.setScalarValue;
	exports.stringify = cstStringify.stringify;
	exports.visit = cstVisit.visit;
	exports.BOM = BOM;
	exports.DOCUMENT = DOCUMENT;
	exports.FLOW_END = FLOW_END;
	exports.SCALAR = SCALAR;
	exports.isCollection = isCollection;
	exports.isScalar = isScalar;
	exports.prettyToken = prettyToken;
	exports.tokenType = tokenType;
}));
// node_modules/yaml/dist/parse/lexer.js
var require_lexer = /* @__PURE__ */ __commonJSMin(((exports) => {
	var cst = require_cst();
	function isEmpty(ch) {
		switch (ch) {
			case void 0:
			case " ":
			case "\n":
			case "\r":
			case "	": return true;
			default: return false;
		}
	}
	const hexDigits = /* @__PURE__ */ new Set("0123456789ABCDEFabcdef");
	const tagChars = /* @__PURE__ */ new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
	const flowIndicatorChars = /* @__PURE__ */ new Set(",[]{}");
	const invalidAnchorChars = /* @__PURE__ */ new Set(" ,[]{}\n\r	");
	const isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
	/**
	* Splits an input string into lexical tokens, i.e. smaller strings that are
	* easily identifiable by `tokens.tokenType()`.
	*
	* Lexing starts always in a "stream" context. Incomplete input may be buffered
	* until a complete token can be emitted.
	*
	* In addition to slices of the original input, the following control characters
	* may also be emitted:
	*
	* - `\x02` (Start of Text): A document starts with the next token
	* - `\x18` (Cancel): Unexpected end of flow-mode (indicates an error)
	* - `\x1f` (Unit Separator): Next token is a scalar value
	* - `\u{FEFF}` (Byte order mark): Emitted separately outside documents
	*/
	var Lexer = class {
		constructor() {
			/**
			* Flag indicating whether the end of the current buffer marks the end of
			* all input
			*/
			this.atEnd = false;
			/**
			* Explicit indent set in block scalar header, as an offset from the current
			* minimum indent, so e.g. set to 1 from a header `|2+`. Set to -1 if not
			* explicitly set.
			*/
			this.blockScalarIndent = -1;
			/**
			* Block scalars that include a + (keep) chomping indicator in their header
			* include trailing empty lines, which are otherwise excluded from the
			* scalar's contents.
			*/
			this.blockScalarKeep = false;
			/** Current input */
			this.buffer = "";
			/**
			* Flag noting whether the map value indicator : can immediately follow this
			* node within a flow context.
			*/
			this.flowKey = false;
			/** Count of surrounding flow collection levels. */
			this.flowLevel = 0;
			/**
			* Minimum level of indentation required for next lines to be parsed as a
			* part of the current scalar value.
			*/
			this.indentNext = 0;
			/** Indentation level of the current line. */
			this.indentValue = 0;
			/** Position of the next \n character. */
			this.lineEndPos = null;
			/** Stores the state of the lexer if reaching the end of incpomplete input */
			this.next = null;
			/** A pointer to `buffer`; the current position of the lexer. */
			this.pos = 0;
		}
		/**
		* Generate YAML tokens from the `source` string. If `incomplete`,
		* a part of the last line may be left as a buffer for the next call.
		*
		* @returns A generator of lexical tokens
		*/
		*lex(source, incomplete = false) {
			if (source) {
				if (typeof source !== "string") throw TypeError("source is not a string");
				this.buffer = this.buffer ? this.buffer + source : source;
				this.lineEndPos = null;
			}
			this.atEnd = !incomplete;
			let next = this.next ?? "stream";
			while (next && (incomplete || this.hasChars(1))) next = yield* this.parseNext(next);
		}
		atLineEnd() {
			let i = this.pos;
			let ch = this.buffer[i];
			while (ch === " " || ch === "	") ch = this.buffer[++i];
			if (!ch || ch === "#" || ch === "\n") return true;
			if (ch === "\r") return this.buffer[i + 1] === "\n";
			return false;
		}
		charAt(n) {
			return this.buffer[this.pos + n];
		}
		continueScalar(offset) {
			let ch = this.buffer[offset];
			if (this.indentNext > 0) {
				let indent = 0;
				while (ch === " ") ch = this.buffer[++indent + offset];
				if (ch === "\r") {
					const next = this.buffer[indent + offset + 1];
					if (next === "\n" || !next && !this.atEnd) return offset + indent + 1;
				}
				return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
			}
			if (ch === "-" || ch === ".") {
				const dt = this.buffer.substr(offset, 3);
				if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3])) return -1;
			}
			return offset;
		}
		getLine() {
			let end = this.lineEndPos;
			if (typeof end !== "number" || end !== -1 && end < this.pos) {
				end = this.buffer.indexOf("\n", this.pos);
				this.lineEndPos = end;
			}
			if (end === -1) return this.atEnd ? this.buffer.substring(this.pos) : null;
			if (this.buffer[end - 1] === "\r") end -= 1;
			return this.buffer.substring(this.pos, end);
		}
		hasChars(n) {
			return this.pos + n <= this.buffer.length;
		}
		setNext(state) {
			this.buffer = this.buffer.substring(this.pos);
			this.pos = 0;
			this.lineEndPos = null;
			this.next = state;
			return null;
		}
		peek(n) {
			return this.buffer.substr(this.pos, n);
		}
		*parseNext(next) {
			switch (next) {
				case "stream": return yield* this.parseStream();
				case "line-start": return yield* this.parseLineStart();
				case "block-start": return yield* this.parseBlockStart();
				case "doc": return yield* this.parseDocument();
				case "flow": return yield* this.parseFlowCollection();
				case "quoted-scalar": return yield* this.parseQuotedScalar();
				case "block-scalar": return yield* this.parseBlockScalar();
				case "plain-scalar": return yield* this.parsePlainScalar();
			}
		}
		*parseStream() {
			let line = this.getLine();
			if (line === null) return this.setNext("stream");
			if (line[0] === cst.BOM) {
				yield* this.pushCount(1);
				line = line.substring(1);
			}
			if (line[0] === "%") {
				let dirEnd = line.length;
				let cs = line.indexOf("#");
				while (cs !== -1) {
					const ch = line[cs - 1];
					if (ch === " " || ch === "	") {
						dirEnd = cs - 1;
						break;
					} else cs = line.indexOf("#", cs + 1);
				}
				while (true) {
					const ch = line[dirEnd - 1];
					if (ch === " " || ch === "	") dirEnd -= 1;
					else break;
				}
				const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
				yield* this.pushCount(line.length - n);
				this.pushNewline();
				return "stream";
			}
			if (this.atLineEnd()) {
				const sp = yield* this.pushSpaces(true);
				yield* this.pushCount(line.length - sp);
				yield* this.pushNewline();
				return "stream";
			}
			yield cst.DOCUMENT;
			return yield* this.parseLineStart();
		}
		*parseLineStart() {
			const ch = this.charAt(0);
			if (!ch && !this.atEnd) return this.setNext("line-start");
			if (ch === "-" || ch === ".") {
				if (!this.atEnd && !this.hasChars(4)) return this.setNext("line-start");
				const s = this.peek(3);
				if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
					yield* this.pushCount(3);
					this.indentValue = 0;
					this.indentNext = 0;
					return s === "---" ? "doc" : "stream";
				}
			}
			this.indentValue = yield* this.pushSpaces(false);
			if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1))) this.indentNext = this.indentValue;
			return yield* this.parseBlockStart();
		}
		*parseBlockStart() {
			const [ch0, ch1] = this.peek(2);
			if (!ch1 && !this.atEnd) return this.setNext("block-start");
			if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
				const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
				this.indentNext = this.indentValue + 1;
				this.indentValue += n;
				return "block-start";
			}
			return "doc";
		}
		*parseDocument() {
			yield* this.pushSpaces(true);
			const line = this.getLine();
			if (line === null) return this.setNext("doc");
			let n = yield* this.pushIndicators();
			switch (line[n]) {
				case "#": yield* this.pushCount(line.length - n);
				case void 0:
					yield* this.pushNewline();
					return yield* this.parseLineStart();
				case "{":
				case "[":
					yield* this.pushCount(1);
					this.flowKey = false;
					this.flowLevel = 1;
					return "flow";
				case "}":
				case "]":
					yield* this.pushCount(1);
					return "doc";
				case "*":
					yield* this.pushUntil(isNotAnchorChar);
					return "doc";
				case "\"":
				case "'": return yield* this.parseQuotedScalar();
				case "|":
				case ">":
					n += yield* this.parseBlockScalarHeader();
					n += yield* this.pushSpaces(true);
					yield* this.pushCount(line.length - n);
					yield* this.pushNewline();
					return yield* this.parseBlockScalar();
				default: return yield* this.parsePlainScalar();
			}
		}
		*parseFlowCollection() {
			let nl, sp;
			let indent = -1;
			do {
				nl = yield* this.pushNewline();
				if (nl > 0) {
					sp = yield* this.pushSpaces(false);
					this.indentValue = indent = sp;
				} else sp = 0;
				sp += yield* this.pushSpaces(true);
			} while (nl + sp > 0);
			const line = this.getLine();
			if (line === null) return this.setNext("flow");
			if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
				if (!(indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}"))) {
					this.flowLevel = 0;
					yield cst.FLOW_END;
					return yield* this.parseLineStart();
				}
			}
			let n = 0;
			while (line[n] === ",") {
				n += yield* this.pushCount(1);
				n += yield* this.pushSpaces(true);
				this.flowKey = false;
			}
			n += yield* this.pushIndicators();
			switch (line[n]) {
				case void 0: return "flow";
				case "#":
					yield* this.pushCount(line.length - n);
					return "flow";
				case "{":
				case "[":
					yield* this.pushCount(1);
					this.flowKey = false;
					this.flowLevel += 1;
					return "flow";
				case "}":
				case "]":
					yield* this.pushCount(1);
					this.flowKey = true;
					this.flowLevel -= 1;
					return this.flowLevel ? "flow" : "doc";
				case "*":
					yield* this.pushUntil(isNotAnchorChar);
					return "flow";
				case "\"":
				case "'":
					this.flowKey = true;
					return yield* this.parseQuotedScalar();
				case ":": {
					const next = this.charAt(1);
					if (this.flowKey || isEmpty(next) || next === ",") {
						this.flowKey = false;
						yield* this.pushCount(1);
						yield* this.pushSpaces(true);
						return "flow";
					}
				}
				default:
					this.flowKey = false;
					return yield* this.parsePlainScalar();
			}
		}
		*parseQuotedScalar() {
			const quote = this.charAt(0);
			let end = this.buffer.indexOf(quote, this.pos + 1);
			if (quote === "'") while (end !== -1 && this.buffer[end + 1] === "'") end = this.buffer.indexOf("'", end + 2);
			else while (end !== -1) {
				let n = 0;
				while (this.buffer[end - 1 - n] === "\\") n += 1;
				if (n % 2 === 0) break;
				end = this.buffer.indexOf("\"", end + 1);
			}
			const qb = this.buffer.substring(0, end);
			let nl = qb.indexOf("\n", this.pos);
			if (nl !== -1) {
				while (nl !== -1) {
					const cs = this.continueScalar(nl + 1);
					if (cs === -1) break;
					nl = qb.indexOf("\n", cs);
				}
				if (nl !== -1) end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
			}
			if (end === -1) {
				if (!this.atEnd) return this.setNext("quoted-scalar");
				end = this.buffer.length;
			}
			yield* this.pushToIndex(end + 1, false);
			return this.flowLevel ? "flow" : "doc";
		}
		*parseBlockScalarHeader() {
			this.blockScalarIndent = -1;
			this.blockScalarKeep = false;
			let i = this.pos;
			while (true) {
				const ch = this.buffer[++i];
				if (ch === "+") this.blockScalarKeep = true;
				else if (ch > "0" && ch <= "9") this.blockScalarIndent = Number(ch) - 1;
				else if (ch !== "-") break;
			}
			return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
		}
		*parseBlockScalar() {
			let nl = this.pos - 1;
			let indent = 0;
			let ch;
			loop: for (let i = this.pos; ch = this.buffer[i]; ++i) switch (ch) {
				case " ":
					indent += 1;
					break;
				case "\n":
					nl = i;
					indent = 0;
					break;
				case "\r": {
					const next = this.buffer[i + 1];
					if (!next && !this.atEnd) return this.setNext("block-scalar");
					if (next === "\n") break;
				}
				default: break loop;
			}
			if (!ch && !this.atEnd) return this.setNext("block-scalar");
			if (indent >= this.indentNext) {
				if (this.blockScalarIndent === -1) this.indentNext = indent;
				else this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
				do {
					const cs = this.continueScalar(nl + 1);
					if (cs === -1) break;
					nl = this.buffer.indexOf("\n", cs);
				} while (nl !== -1);
				if (nl === -1) {
					if (!this.atEnd) return this.setNext("block-scalar");
					nl = this.buffer.length;
				}
			}
			let i = nl + 1;
			ch = this.buffer[i];
			while (ch === " ") ch = this.buffer[++i];
			if (ch === "	") {
				while (ch === "	" || ch === " " || ch === "\r" || ch === "\n") ch = this.buffer[++i];
				nl = i - 1;
			} else if (!this.blockScalarKeep) do {
				let i = nl - 1;
				let ch = this.buffer[i];
				if (ch === "\r") ch = this.buffer[--i];
				const lastChar = i;
				while (ch === " ") ch = this.buffer[--i];
				if (ch === "\n" && i >= this.pos && i + 1 + indent > lastChar) nl = i;
				else break;
			} while (true);
			yield cst.SCALAR;
			yield* this.pushToIndex(nl + 1, true);
			return yield* this.parseLineStart();
		}
		*parsePlainScalar() {
			const inFlow = this.flowLevel > 0;
			let end = this.pos - 1;
			let i = this.pos - 1;
			let ch;
			while (ch = this.buffer[++i]) if (ch === ":") {
				const next = this.buffer[i + 1];
				if (isEmpty(next) || inFlow && flowIndicatorChars.has(next)) break;
				end = i;
			} else if (isEmpty(ch)) {
				let next = this.buffer[i + 1];
				if (ch === "\r") {
					if (next === "\n") {
						i += 1;
						ch = "\n";
						next = this.buffer[i + 1];
					} else end = i;
				}
				if (next === "#" || inFlow && flowIndicatorChars.has(next)) break;
				if (ch === "\n") {
					const cs = this.continueScalar(i + 1);
					if (cs === -1) break;
					i = Math.max(i, cs - 2);
				}
			} else {
				if (inFlow && flowIndicatorChars.has(ch)) break;
				end = i;
			}
			if (!ch && !this.atEnd) return this.setNext("plain-scalar");
			yield cst.SCALAR;
			yield* this.pushToIndex(end + 1, true);
			return inFlow ? "flow" : "doc";
		}
		*pushCount(n) {
			if (n > 0) {
				yield this.buffer.substr(this.pos, n);
				this.pos += n;
				return n;
			}
			return 0;
		}
		*pushToIndex(i, allowEmpty) {
			const s = this.buffer.slice(this.pos, i);
			if (s) {
				yield s;
				this.pos += s.length;
				return s.length;
			} else if (allowEmpty) yield "";
			return 0;
		}
		*pushIndicators() {
			let n = 0;
			loop: while (true) {
				switch (this.charAt(0)) {
					case "!":
						n += yield* this.pushTag();
						n += yield* this.pushSpaces(true);
						continue loop;
					case "&":
						n += yield* this.pushUntil(isNotAnchorChar);
						n += yield* this.pushSpaces(true);
						continue loop;
					case "-":
					case "?":
					case ":": {
						const inFlow = this.flowLevel > 0;
						const ch1 = this.charAt(1);
						if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
							if (!inFlow) this.indentNext = this.indentValue + 1;
							else if (this.flowKey) this.flowKey = false;
							n += yield* this.pushCount(1);
							n += yield* this.pushSpaces(true);
							continue loop;
						}
					}
				}
				break loop;
			}
			return n;
		}
		*pushTag() {
			if (this.charAt(1) === "<") {
				let i = this.pos + 2;
				let ch = this.buffer[i];
				while (!isEmpty(ch) && ch !== ">") ch = this.buffer[++i];
				return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
			} else {
				let i = this.pos + 1;
				let ch = this.buffer[i];
				while (ch) if (tagChars.has(ch)) ch = this.buffer[++i];
				else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) ch = this.buffer[i += 3];
				else break;
				return yield* this.pushToIndex(i, false);
			}
		}
		*pushNewline() {
			const ch = this.buffer[this.pos];
			if (ch === "\n") return yield* this.pushCount(1);
			else if (ch === "\r" && this.charAt(1) === "\n") return yield* this.pushCount(2);
			else return 0;
		}
		*pushSpaces(allowTabs) {
			let i = this.pos - 1;
			let ch;
			do
				ch = this.buffer[++i];
			while (ch === " " || allowTabs && ch === "	");
			const n = i - this.pos;
			if (n > 0) {
				yield this.buffer.substr(this.pos, n);
				this.pos = i;
			}
			return n;
		}
		*pushUntil(test) {
			let i = this.pos;
			let ch = this.buffer[i];
			while (!test(ch)) ch = this.buffer[++i];
			return yield* this.pushToIndex(i, false);
		}
	};
	exports.Lexer = Lexer;
}));
// node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = /* @__PURE__ */ __commonJSMin(((exports) => {
	/**
	* Tracks newlines during parsing in order to provide an efficient API for
	* determining the one-indexed `{ line, col }` position for any offset
	* within the input.
	*/
	var LineCounter = class {
		constructor() {
			this.lineStarts = [];
			/**
			* Should be called in ascending order. Otherwise, call
			* `lineCounter.lineStarts.sort()` before calling `linePos()`.
			*/
			this.addNewLine = (offset) => this.lineStarts.push(offset);
			/**
			* Performs a binary search and returns the 1-indexed { line, col }
			* position of `offset`. If `line === 0`, `addNewLine` has never been
			* called or `offset` is before the first known newline.
			*/
			this.linePos = (offset) => {
				let low = 0;
				let high = this.lineStarts.length;
				while (low < high) {
					const mid = low + high >> 1;
					if (this.lineStarts[mid] < offset) low = mid + 1;
					else high = mid;
				}
				if (this.lineStarts[low] === offset) return {
					line: low + 1,
					col: 1
				};
				if (low === 0) return {
					line: 0,
					col: offset
				};
				const start = this.lineStarts[low - 1];
				return {
					line: low,
					col: offset - start + 1
				};
			};
		}
	};
	exports.LineCounter = LineCounter;
}));
// node_modules/yaml/dist/parse/parser.js
var require_parser = /* @__PURE__ */ __commonJSMin(((exports) => {
	var node_process = __require("process");
	var cst = require_cst();
	var lexer = require_lexer();
	function includesToken(list, type) {
		for (let i = 0; i < list.length; ++i) if (list[i].type === type) return true;
		return false;
	}
	function findNonEmptyIndex(list) {
		for (let i = 0; i < list.length; ++i) switch (list[i].type) {
			case "space":
			case "comment":
			case "newline": break;
			default: return i;
		}
		return -1;
	}
	function isFlowToken(token) {
		switch (token?.type) {
			case "alias":
			case "scalar":
			case "single-quoted-scalar":
			case "double-quoted-scalar":
			case "flow-collection": return true;
			default: return false;
		}
	}
	function getPrevProps(parent) {
		switch (parent.type) {
			case "document": return parent.start;
			case "block-map": {
				const it = parent.items[parent.items.length - 1];
				return it.sep ?? it.start;
			}
			case "block-seq": return parent.items[parent.items.length - 1].start;
			/* istanbul ignore next should not happen */
			default: return [];
		}
	}
	/** Note: May modify input array */
	function getFirstKeyStartProps(prev) {
		if (prev.length === 0) return [];
		let i = prev.length;
		loop: while (--i >= 0) switch (prev[i].type) {
			case "doc-start":
			case "explicit-key-ind":
			case "map-value-ind":
			case "seq-item-ind":
			case "newline": break loop;
		}
		while (prev[++i]?.type === "space");
		return prev.splice(i, prev.length);
	}
	function arrayPushArray(target, source) {
		if (source.length < 1e5) Array.prototype.push.apply(target, source);
		else for (let i = 0; i < source.length; ++i) target.push(source[i]);
	}
	function fixFlowSeqItems(fc) {
		if (fc.start.type === "flow-seq-start") {
			for (const it of fc.items) if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
				if (it.key) it.value = it.key;
				delete it.key;
				if (isFlowToken(it.value)) {
					if (it.value.end) arrayPushArray(it.value.end, it.sep);
					else it.value.end = it.sep;
				} else arrayPushArray(it.start, it.sep);
				delete it.sep;
			}
		}
	}
	/**
	* A YAML concrete syntax tree (CST) parser
	*
	* ```ts
	* const src: string = ...
	* for (const token of new Parser().parse(src)) {
	*   // token: Token
	* }
	* ```
	*
	* To use the parser with a user-provided lexer:
	*
	* ```ts
	* function* parse(source: string, lexer: Lexer) {
	*   const parser = new Parser()
	*   for (const lexeme of lexer.lex(source))
	*     yield* parser.next(lexeme)
	*   yield* parser.end()
	* }
	*
	* const src: string = ...
	* const lexer = new Lexer()
	* for (const token of parse(src, lexer)) {
	*   // token: Token
	* }
	* ```
	*/
	var Parser = class {
		/**
		* @param onNewLine - If defined, called separately with the start position of
		*   each new line (in `parse()`, including the start of input).
		*/
		constructor(onNewLine) {
			/** If true, space and sequence indicators count as indentation */
			this.atNewLine = true;
			/** If true, next token is a scalar value */
			this.atScalar = false;
			/** Current indentation level */
			this.indent = 0;
			/** Current offset since the start of parsing */
			this.offset = 0;
			/** On the same line with a block map key */
			this.onKeyLine = false;
			/** Top indicates the node that's currently being built */
			this.stack = [];
			/** The source of the current token, set in parse() */
			this.source = "";
			/** The type of the current token, set in parse() */
			this.type = "";
			this.lexer = new lexer.Lexer();
			this.onNewLine = onNewLine;
		}
		/**
		* Parse `source` as a YAML stream.
		* If `incomplete`, a part of the last line may be left as a buffer for the next call.
		*
		* Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
		*
		* @returns A generator of tokens representing each directive, document, and other structure.
		*/
		*parse(source, incomplete = false) {
			if (this.onNewLine && this.offset === 0) this.onNewLine(0);
			for (const lexeme of this.lexer.lex(source, incomplete)) yield* this.next(lexeme);
			if (!incomplete) yield* this.end();
		}
		/**
		* Advance the parser by the `source` of one lexical token.
		*/
		*next(source) {
			this.source = source;
			if (node_process.env.LOG_TOKENS) console.log("|", cst.prettyToken(source));
			if (this.atScalar) {
				this.atScalar = false;
				yield* this.step();
				this.offset += source.length;
				return;
			}
			const type = cst.tokenType(source);
			if (!type) {
				const message = `Not a YAML token: ${source}`;
				yield* this.pop({
					type: "error",
					offset: this.offset,
					message,
					source
				});
				this.offset += source.length;
			} else if (type === "scalar") {
				this.atNewLine = false;
				this.atScalar = true;
				this.type = "scalar";
			} else {
				this.type = type;
				yield* this.step();
				switch (type) {
					case "newline":
						this.atNewLine = true;
						this.indent = 0;
						if (this.onNewLine) this.onNewLine(this.offset + source.length);
						break;
					case "space":
						if (this.atNewLine && source[0] === " ") this.indent += source.length;
						break;
					case "explicit-key-ind":
					case "map-value-ind":
					case "seq-item-ind":
						if (this.atNewLine) this.indent += source.length;
						break;
					case "doc-mode":
					case "flow-error-end": return;
					default: this.atNewLine = false;
				}
				this.offset += source.length;
			}
		}
		/** Call at end of input to push out any remaining constructions */
		*end() {
			while (this.stack.length > 0) yield* this.pop();
		}
		get sourceToken() {
			return {
				type: this.type,
				offset: this.offset,
				indent: this.indent,
				source: this.source
			};
		}
		*step() {
			const top = this.peek(1);
			if (this.type === "doc-end" && top?.type !== "doc-end") {
				while (this.stack.length > 0) yield* this.pop();
				this.stack.push({
					type: "doc-end",
					offset: this.offset,
					source: this.source
				});
				return;
			}
			if (!top) return yield* this.stream();
			switch (top.type) {
				case "document": return yield* this.document(top);
				case "alias":
				case "scalar":
				case "single-quoted-scalar":
				case "double-quoted-scalar": return yield* this.scalar(top);
				case "block-scalar": return yield* this.blockScalar(top);
				case "block-map": return yield* this.blockMap(top);
				case "block-seq": return yield* this.blockSequence(top);
				case "flow-collection": return yield* this.flowCollection(top);
				case "doc-end": return yield* this.documentEnd(top);
			}
			/* istanbul ignore next should not happen */
			yield* this.pop();
		}
		peek(n) {
			return this.stack[this.stack.length - n];
		}
		*pop(error) {
			const token = error ?? this.stack.pop();
			/* istanbul ignore if should not happen */
			if (!token) yield {
				type: "error",
				offset: this.offset,
				source: "",
				message: "Tried to pop an empty stack"
			};
			else if (this.stack.length === 0) yield token;
			else {
				const top = this.peek(1);
				if (token.type === "block-scalar") token.indent = "indent" in top ? top.indent : 0;
				else if (token.type === "flow-collection" && top.type === "document") token.indent = 0;
				if (token.type === "flow-collection") fixFlowSeqItems(token);
				switch (top.type) {
					case "document":
						top.value = token;
						break;
					case "block-scalar":
						top.props.push(token);
						break;
					case "block-map": {
						const it = top.items[top.items.length - 1];
						if (it.value) {
							top.items.push({
								start: [],
								key: token,
								sep: []
							});
							this.onKeyLine = true;
							return;
						} else if (it.sep) it.value = token;
						else {
							Object.assign(it, {
								key: token,
								sep: []
							});
							this.onKeyLine = !it.explicitKey;
							return;
						}
						break;
					}
					case "block-seq": {
						const it = top.items[top.items.length - 1];
						if (it.value) top.items.push({
							start: [],
							value: token
						});
						else it.value = token;
						break;
					}
					case "flow-collection": {
						const it = top.items[top.items.length - 1];
						if (!it || it.value) top.items.push({
							start: [],
							key: token,
							sep: []
						});
						else if (it.sep) it.value = token;
						else Object.assign(it, {
							key: token,
							sep: []
						});
						return;
					}
					/* istanbul ignore next should not happen */
					default:
						yield* this.pop();
						yield* this.pop(token);
				}
				if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
					const last = token.items[token.items.length - 1];
					if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
						if (top.type === "document") top.end = last.start;
						else top.items.push({ start: last.start });
						token.items.splice(-1, 1);
					}
				}
			}
		}
		*stream() {
			switch (this.type) {
				case "directive-line":
					yield {
						type: "directive",
						offset: this.offset,
						source: this.source
					};
					return;
				case "byte-order-mark":
				case "space":
				case "comment":
				case "newline":
					yield this.sourceToken;
					return;
				case "doc-mode":
				case "doc-start": {
					const doc = {
						type: "document",
						offset: this.offset,
						start: []
					};
					if (this.type === "doc-start") doc.start.push(this.sourceToken);
					this.stack.push(doc);
					return;
				}
			}
			yield {
				type: "error",
				offset: this.offset,
				message: `Unexpected ${this.type} token in YAML stream`,
				source: this.source
			};
		}
		*document(doc) {
			if (doc.value) return yield* this.lineEnd(doc);
			switch (this.type) {
				case "doc-start":
					if (findNonEmptyIndex(doc.start) !== -1) {
						yield* this.pop();
						yield* this.step();
					} else doc.start.push(this.sourceToken);
					return;
				case "anchor":
				case "tag":
				case "space":
				case "comment":
				case "newline":
					doc.start.push(this.sourceToken);
					return;
			}
			const bv = this.startBlockValue(doc);
			if (bv) this.stack.push(bv);
			else yield {
				type: "error",
				offset: this.offset,
				message: `Unexpected ${this.type} token in YAML document`,
				source: this.source
			};
		}
		*scalar(scalar) {
			if (this.type === "map-value-ind") {
				const start = getFirstKeyStartProps(getPrevProps(this.peek(2)));
				let sep;
				if (scalar.end) {
					sep = scalar.end;
					sep.push(this.sourceToken);
					delete scalar.end;
				} else sep = [this.sourceToken];
				const map = {
					type: "block-map",
					offset: scalar.offset,
					indent: scalar.indent,
					items: [{
						start,
						key: scalar,
						sep
					}]
				};
				this.onKeyLine = true;
				this.stack[this.stack.length - 1] = map;
			} else yield* this.lineEnd(scalar);
		}
		*blockScalar(scalar) {
			switch (this.type) {
				case "space":
				case "comment":
				case "newline":
					scalar.props.push(this.sourceToken);
					return;
				case "scalar":
					scalar.source = this.source;
					this.atNewLine = true;
					this.indent = 0;
					if (this.onNewLine) {
						let nl = this.source.indexOf("\n") + 1;
						while (nl !== 0) {
							this.onNewLine(this.offset + nl);
							nl = this.source.indexOf("\n", nl) + 1;
						}
					}
					yield* this.pop();
					break;
				/* istanbul ignore next should not happen */
				default:
					yield* this.pop();
					yield* this.step();
			}
		}
		*blockMap(map) {
			const it = map.items[map.items.length - 1];
			switch (this.type) {
				case "newline":
					this.onKeyLine = false;
					if (it.value) {
						const end = "end" in it.value ? it.value.end : void 0;
						if ((Array.isArray(end) ? end[end.length - 1] : void 0)?.type === "comment") end?.push(this.sourceToken);
						else map.items.push({ start: [this.sourceToken] });
					} else if (it.sep) it.sep.push(this.sourceToken);
					else it.start.push(this.sourceToken);
					return;
				case "space":
				case "comment":
					if (it.value) map.items.push({ start: [this.sourceToken] });
					else if (it.sep) it.sep.push(this.sourceToken);
					else {
						if (this.atIndentedComment(it.start, map.indent)) {
							const end = map.items[map.items.length - 2]?.value?.end;
							if (Array.isArray(end)) {
								arrayPushArray(end, it.start);
								end.push(this.sourceToken);
								map.items.pop();
								return;
							}
						}
						it.start.push(this.sourceToken);
					}
					return;
			}
			if (this.indent >= map.indent) {
				const atMapIndent = !this.onKeyLine && this.indent === map.indent;
				const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
				let start = [];
				if (atNextItem && it.sep && !it.value) {
					const nl = [];
					for (let i = 0; i < it.sep.length; ++i) {
						const st = it.sep[i];
						switch (st.type) {
							case "newline":
								nl.push(i);
								break;
							case "space": break;
							case "comment":
								if (st.indent > map.indent) nl.length = 0;
								break;
							default: nl.length = 0;
						}
					}
					if (nl.length >= 2) start = it.sep.splice(nl[1]);
				}
				switch (this.type) {
					case "anchor":
					case "tag":
						if (atNextItem || it.value) {
							start.push(this.sourceToken);
							map.items.push({ start });
							this.onKeyLine = true;
						} else if (it.sep) it.sep.push(this.sourceToken);
						else it.start.push(this.sourceToken);
						return;
					case "explicit-key-ind":
						if (!it.sep && !it.explicitKey) {
							it.start.push(this.sourceToken);
							it.explicitKey = true;
						} else if (atNextItem || it.value) {
							start.push(this.sourceToken);
							map.items.push({
								start,
								explicitKey: true
							});
						} else this.stack.push({
							type: "block-map",
							offset: this.offset,
							indent: this.indent,
							items: [{
								start: [this.sourceToken],
								explicitKey: true
							}]
						});
						this.onKeyLine = true;
						return;
					case "map-value-ind":
						if (it.explicitKey) {
							if (!it.sep) {
								if (includesToken(it.start, "newline")) Object.assign(it, {
									key: null,
									sep: [this.sourceToken]
								});
								else {
									const start = getFirstKeyStartProps(it.start);
									this.stack.push({
										type: "block-map",
										offset: this.offset,
										indent: this.indent,
										items: [{
											start,
											key: null,
											sep: [this.sourceToken]
										}]
									});
								}
							} else if (it.value) map.items.push({
								start: [],
								key: null,
								sep: [this.sourceToken]
							});
							else if (includesToken(it.sep, "map-value-ind")) this.stack.push({
								type: "block-map",
								offset: this.offset,
								indent: this.indent,
								items: [{
									start,
									key: null,
									sep: [this.sourceToken]
								}]
							});
							else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
								const start = getFirstKeyStartProps(it.start);
								const key = it.key;
								const sep = it.sep;
								sep.push(this.sourceToken);
								delete it.key;
								delete it.sep;
								this.stack.push({
									type: "block-map",
									offset: this.offset,
									indent: this.indent,
									items: [{
										start,
										key,
										sep
									}]
								});
							} else if (start.length > 0) it.sep = it.sep.concat(start, this.sourceToken);
							else it.sep.push(this.sourceToken);
						} else if (!it.sep) Object.assign(it, {
							key: null,
							sep: [this.sourceToken]
						});
						else if (it.value || atNextItem) map.items.push({
							start,
							key: null,
							sep: [this.sourceToken]
						});
						else if (includesToken(it.sep, "map-value-ind")) this.stack.push({
							type: "block-map",
							offset: this.offset,
							indent: this.indent,
							items: [{
								start: [],
								key: null,
								sep: [this.sourceToken]
							}]
						});
						else it.sep.push(this.sourceToken);
						this.onKeyLine = true;
						return;
					case "alias":
					case "scalar":
					case "single-quoted-scalar":
					case "double-quoted-scalar": {
						const fs = this.flowScalar(this.type);
						if (atNextItem || it.value) {
							map.items.push({
								start,
								key: fs,
								sep: []
							});
							this.onKeyLine = true;
						} else if (it.sep) this.stack.push(fs);
						else {
							Object.assign(it, {
								key: fs,
								sep: []
							});
							this.onKeyLine = true;
						}
						return;
					}
					default: {
						const bv = this.startBlockValue(map);
						if (bv) {
							if (bv.type === "block-seq") {
								if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
									yield* this.pop({
										type: "error",
										offset: this.offset,
										message: "Unexpected block-seq-ind on same line with key",
										source: this.source
									});
									return;
								}
							} else if (atMapIndent) map.items.push({ start });
							this.stack.push(bv);
							return;
						}
					}
				}
			}
			yield* this.pop();
			yield* this.step();
		}
		*blockSequence(seq) {
			const it = seq.items[seq.items.length - 1];
			switch (this.type) {
				case "newline":
					if (it.value) {
						const end = "end" in it.value ? it.value.end : void 0;
						if ((Array.isArray(end) ? end[end.length - 1] : void 0)?.type === "comment") end?.push(this.sourceToken);
						else seq.items.push({ start: [this.sourceToken] });
					} else it.start.push(this.sourceToken);
					return;
				case "space":
				case "comment":
					if (it.value) seq.items.push({ start: [this.sourceToken] });
					else {
						if (this.atIndentedComment(it.start, seq.indent)) {
							const end = seq.items[seq.items.length - 2]?.value?.end;
							if (Array.isArray(end)) {
								arrayPushArray(end, it.start);
								end.push(this.sourceToken);
								seq.items.pop();
								return;
							}
						}
						it.start.push(this.sourceToken);
					}
					return;
				case "anchor":
				case "tag":
					if (it.value || this.indent <= seq.indent) break;
					it.start.push(this.sourceToken);
					return;
				case "seq-item-ind":
					if (this.indent !== seq.indent) break;
					if (it.value || includesToken(it.start, "seq-item-ind")) seq.items.push({ start: [this.sourceToken] });
					else it.start.push(this.sourceToken);
					return;
			}
			if (this.indent > seq.indent) {
				const bv = this.startBlockValue(seq);
				if (bv) {
					this.stack.push(bv);
					return;
				}
			}
			yield* this.pop();
			yield* this.step();
		}
		*flowCollection(fc) {
			const it = fc.items[fc.items.length - 1];
			if (this.type === "flow-error-end") {
				let top;
				do {
					yield* this.pop();
					top = this.peek(1);
				} while (top?.type === "flow-collection");
			} else if (fc.end.length === 0) {
				switch (this.type) {
					case "comma":
					case "explicit-key-ind":
						if (!it || it.sep) fc.items.push({ start: [this.sourceToken] });
						else it.start.push(this.sourceToken);
						return;
					case "map-value-ind":
						if (!it || it.value) fc.items.push({
							start: [],
							key: null,
							sep: [this.sourceToken]
						});
						else if (it.sep) it.sep.push(this.sourceToken);
						else Object.assign(it, {
							key: null,
							sep: [this.sourceToken]
						});
						return;
					case "space":
					case "comment":
					case "newline":
					case "anchor":
					case "tag":
						if (!it || it.value) fc.items.push({ start: [this.sourceToken] });
						else if (it.sep) it.sep.push(this.sourceToken);
						else it.start.push(this.sourceToken);
						return;
					case "alias":
					case "scalar":
					case "single-quoted-scalar":
					case "double-quoted-scalar": {
						const fs = this.flowScalar(this.type);
						if (!it || it.value) fc.items.push({
							start: [],
							key: fs,
							sep: []
						});
						else if (it.sep) this.stack.push(fs);
						else Object.assign(it, {
							key: fs,
							sep: []
						});
						return;
					}
					case "flow-map-end":
					case "flow-seq-end":
						fc.end.push(this.sourceToken);
						return;
				}
				const bv = this.startBlockValue(fc);
				/* istanbul ignore else should not happen */
				if (bv) this.stack.push(bv);
				else {
					yield* this.pop();
					yield* this.step();
				}
			} else {
				const parent = this.peek(2);
				if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
					yield* this.pop();
					yield* this.step();
				} else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
					const start = getFirstKeyStartProps(getPrevProps(parent));
					fixFlowSeqItems(fc);
					const sep = fc.end.splice(1, fc.end.length);
					sep.push(this.sourceToken);
					const map = {
						type: "block-map",
						offset: fc.offset,
						indent: fc.indent,
						items: [{
							start,
							key: fc,
							sep
						}]
					};
					this.onKeyLine = true;
					this.stack[this.stack.length - 1] = map;
				} else yield* this.lineEnd(fc);
			}
		}
		flowScalar(type) {
			if (this.onNewLine) {
				let nl = this.source.indexOf("\n") + 1;
				while (nl !== 0) {
					this.onNewLine(this.offset + nl);
					nl = this.source.indexOf("\n", nl) + 1;
				}
			}
			return {
				type,
				offset: this.offset,
				indent: this.indent,
				source: this.source
			};
		}
		startBlockValue(parent) {
			switch (this.type) {
				case "alias":
				case "scalar":
				case "single-quoted-scalar":
				case "double-quoted-scalar": return this.flowScalar(this.type);
				case "block-scalar-header": return {
					type: "block-scalar",
					offset: this.offset,
					indent: this.indent,
					props: [this.sourceToken],
					source: ""
				};
				case "flow-map-start":
				case "flow-seq-start": return {
					type: "flow-collection",
					offset: this.offset,
					indent: this.indent,
					start: this.sourceToken,
					items: [],
					end: []
				};
				case "seq-item-ind": return {
					type: "block-seq",
					offset: this.offset,
					indent: this.indent,
					items: [{ start: [this.sourceToken] }]
				};
				case "explicit-key-ind": {
					this.onKeyLine = true;
					const start = getFirstKeyStartProps(getPrevProps(parent));
					start.push(this.sourceToken);
					return {
						type: "block-map",
						offset: this.offset,
						indent: this.indent,
						items: [{
							start,
							explicitKey: true
						}]
					};
				}
				case "map-value-ind": {
					this.onKeyLine = true;
					const start = getFirstKeyStartProps(getPrevProps(parent));
					return {
						type: "block-map",
						offset: this.offset,
						indent: this.indent,
						items: [{
							start,
							key: null,
							sep: [this.sourceToken]
						}]
					};
				}
			}
			return null;
		}
		atIndentedComment(start, indent) {
			if (this.type !== "comment") return false;
			if (this.indent <= indent) return false;
			return start.every((st) => st.type === "newline" || st.type === "space");
		}
		*documentEnd(docEnd) {
			if (this.type !== "doc-mode") {
				if (docEnd.end) docEnd.end.push(this.sourceToken);
				else docEnd.end = [this.sourceToken];
				if (this.type === "newline") yield* this.pop();
			}
		}
		*lineEnd(token) {
			switch (this.type) {
				case "comma":
				case "doc-start":
				case "doc-end":
				case "flow-seq-end":
				case "flow-map-end":
				case "map-value-ind":
					yield* this.pop();
					yield* this.step();
					break;
				case "newline": this.onKeyLine = false;
				default:
					if (token.end) token.end.push(this.sourceToken);
					else token.end = [this.sourceToken];
					if (this.type === "newline") yield* this.pop();
			}
		}
	};
	exports.Parser = Parser;
}));
// node_modules/yaml/dist/public-api.js
var require_public_api = /* @__PURE__ */ __commonJSMin(((exports) => {
	var composer = require_composer();
	var Document = require_Document();
	var errors = require_errors();
	var log = require_log();
	var identity = require_identity();
	var lineCounter = require_line_counter();
	var parser = require_parser();
	function parseOptions(options) {
		const prettyErrors = options.prettyErrors !== false;
		return {
			lineCounter: options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null,
			prettyErrors
		};
	}
	/**
	* Parse the input as a stream of YAML documents.
	*
	* Documents should be separated from each other by `...` or `---` marker lines.
	*
	* @returns If an empty `docs` array is returned, it will be of type
	*   EmptyStream and contain additional stream information. In
	*   TypeScript, you should use `'empty' in docs` as a type guard for it.
	*/
	function parseAllDocuments(source, options = {}) {
		const { lineCounter, prettyErrors } = parseOptions(options);
		const parser$1 = new parser.Parser(lineCounter?.addNewLine);
		const composer$1 = new composer.Composer(options);
		const docs = Array.from(composer$1.compose(parser$1.parse(source)));
		if (prettyErrors && lineCounter) for (const doc of docs) {
			doc.errors.forEach(errors.prettifyError(source, lineCounter));
			doc.warnings.forEach(errors.prettifyError(source, lineCounter));
		}
		if (docs.length > 0) return docs;
		return Object.assign([], { empty: true }, composer$1.streamInfo());
	}
	/** Parse an input string into a single YAML.Document */
	function parseDocument(source, options = {}) {
		const { lineCounter, prettyErrors } = parseOptions(options);
		const parser$1 = new parser.Parser(lineCounter?.addNewLine);
		const composer$1 = new composer.Composer(options);
		let doc = null;
		for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) if (!doc) doc = _doc;
		else if (doc.options.logLevel !== "silent") {
			doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
			break;
		}
		if (prettyErrors && lineCounter) {
			doc.errors.forEach(errors.prettifyError(source, lineCounter));
			doc.warnings.forEach(errors.prettifyError(source, lineCounter));
		}
		return doc;
	}
	function parse(src, reviver, options) {
		let _reviver = void 0;
		if (typeof reviver === "function") _reviver = reviver;
		else if (options === void 0 && reviver && typeof reviver === "object") options = reviver;
		const doc = parseDocument(src, options);
		if (!doc) return null;
		doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
		if (doc.errors.length > 0) {
			if (doc.options.logLevel !== "silent") throw doc.errors[0];
			else doc.errors = [];
		}
		return doc.toJS(Object.assign({ reviver: _reviver }, options));
	}
	function stringify(value, replacer, options) {
		let _replacer = null;
		if (typeof replacer === "function" || Array.isArray(replacer)) _replacer = replacer;
		else if (options === void 0 && replacer) options = replacer;
		if (typeof options === "string") options = options.length;
		if (typeof options === "number") {
			const indent = Math.round(options);
			options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
		}
		if (value === void 0) {
			const { keepUndefined } = options ?? replacer ?? {};
			if (!keepUndefined) return void 0;
		}
		if (identity.isDocument(value) && !_replacer) return value.toString(options);
		return new Document.Document(value, _replacer, options).toString(options);
	}
	exports.parse = parse;
	exports.parseAllDocuments = parseAllDocuments;
	exports.parseDocument = parseDocument;
	exports.stringify = stringify;
}));
// src/checks/workflows/parse.ts
var import_dist = (/* @__PURE__ */ __commonJSMin(((exports) => {
	var composer = require_composer();
	var Document = require_Document();
	var Schema = require_Schema();
	var errors = require_errors();
	var Alias = require_Alias();
	var identity = require_identity();
	var Pair = require_Pair();
	var Scalar = require_Scalar();
	var YAMLMap = require_YAMLMap();
	var YAMLSeq = require_YAMLSeq();
	require_cst();
	var lexer = require_lexer();
	var lineCounter = require_line_counter();
	var parser = require_parser();
	var publicApi = require_public_api();
	var visit = require_visit();
	exports.Composer = composer.Composer;
	exports.Document = Document.Document;
	exports.Schema = Schema.Schema;
	exports.YAMLError = errors.YAMLError;
	exports.YAMLParseError = errors.YAMLParseError;
	exports.YAMLWarning = errors.YAMLWarning;
	exports.Alias = Alias.Alias;
	exports.isAlias = identity.isAlias;
	exports.isCollection = identity.isCollection;
	exports.isDocument = identity.isDocument;
	exports.isMap = identity.isMap;
	exports.isNode = identity.isNode;
	exports.isPair = identity.isPair;
	exports.isScalar = identity.isScalar;
	exports.isSeq = identity.isSeq;
	exports.Pair = Pair.Pair;
	exports.Scalar = Scalar.Scalar;
	exports.YAMLMap = YAMLMap.YAMLMap;
	exports.YAMLSeq = YAMLSeq.YAMLSeq;
	exports.Lexer = lexer.Lexer;
	exports.LineCounter = lineCounter.LineCounter;
	exports.Parser = parser.Parser;
	exports.parse = publicApi.parse;
	exports.parseAllDocuments = publicApi.parseAllDocuments;
	exports.parseDocument = publicApi.parseDocument;
	exports.stringify = publicApi.stringify;
	exports.visit = visit.visit;
	exports.visitAsync = visit.visitAsync;
})))();
var WorkflowParseError = class extends Error {};
/**
* Parses a GitHub Actions workflow into the parts devsweep's rules need, keeping line numbers.
* Returns undefined when the YAML is valid but isn't shaped like a workflow.
*
* YAML 1.2 is used on purpose: under YAML 1.1 the `on:` key would parse as boolean `true`.
*/
function parseWorkflow(source, file) {
	const lineCounter = new import_dist.LineCounter();
	const doc = (0, import_dist.parseDocument)(source, {
		lineCounter,
		prettyErrors: false
	});
	const [firstError] = doc.errors;
	if (firstError) throw new WorkflowParseError(firstError.message);
	const reader = new Reader(doc, lineCounter);
	const root = reader.deref(doc.contents);
	if (!(0, import_dist.isMap)(root)) return void 0;
	const permissions = reader.permissions(root);
	return {
		file,
		triggers: reader.triggers(root),
		...permissions && { permissions },
		jobs: reader.jobs(root)
	};
}
var Reader = class {
	doc;
	lineCounter;
	/**
	* Each map's entries, built once: building them resolves aliases, and the same map is read
	* once per key looked up. Keyed by node, so a map reached through an alias shares its entry.
	*/
	cache = /* @__PURE__ */ new WeakMap();
	constructor(doc, lineCounter) {
		this.doc = doc;
		this.lineCounter = lineCounter;
	}
	triggers(root) {
		const on = this.field(root, "on")?.value;
		if ((0, import_dist.isMap)(on)) return this.entries(on).map((e) => ({
			value: e.key,
			...this.at(e.keyNode)
		}));
		if ((0, import_dist.isSeq)(on)) return on.items.flatMap((item) => this.string(this.deref(item)) ?? []);
		const single = this.string(on);
		return single ? [single] : [];
	}
	jobs(root) {
		const jobs = this.field(root, "jobs")?.value;
		if (!(0, import_dist.isMap)(jobs)) return [];
		return this.entries(jobs).flatMap(({ key, keyNode, value }) => {
			if (!(0, import_dist.isMap)(value)) return [];
			const uses = this.string(this.field(value, "uses")?.value);
			const permissions = this.permissions(value);
			return [{
				id: key,
				...this.at(keyNode),
				...uses && { uses },
				...permissions && { permissions },
				steps: this.steps(value)
			}];
		});
	}
	permissions(map) {
		const field = this.field(map, "permissions");
		if (!field) return void 0;
		const { value } = field;
		return {
			value: (0, import_dist.isMap)(value) ? Object.fromEntries(this.entries(value).map((e) => [e.key, this.string(this.deref(e.value))?.value ?? ""])) : this.string(value)?.value ?? "",
			...this.at(field.keyNode)
		};
	}
	steps(job) {
		const steps = this.field(job, "steps")?.value;
		if (!(0, import_dist.isSeq)(steps)) return [];
		return steps.items.flatMap((item) => {
			const step = this.deref(item);
			if (!(0, import_dist.isMap)(step)) return [];
			const uses = this.string(this.field(step, "uses")?.value);
			const run = this.script(this.field(step, "run")?.value);
			const withInputs = this.field(step, "with")?.value;
			return [{
				...this.at(step),
				...uses && { uses },
				...run && { run },
				with: (0, import_dist.isMap)(withInputs) ? Object.fromEntries(this.entries(withInputs).flatMap((e) => {
					const input = this.string(e.value);
					return input ? [[e.key, input]] : [];
				})) : {}
			}];
		});
	}
	entries(map) {
		return this.cached(map).list;
	}
	field(map, key) {
		return this.cached(map).byKey.get(key);
	}
	cached(map) {
		let entries = this.cache.get(map);
		if (!entries) {
			const list = map.items.flatMap((pair) => {
				const keyNode = this.deref(pair.key);
				if (!(0, import_dist.isScalar)(keyNode)) return [];
				return [{
					key: String(keyNode.value),
					keyNode,
					value: this.deref(pair.value)
				}];
			});
			const byKey = /* @__PURE__ */ new Map();
			for (const entry of list) if (!byKey.has(entry.key)) byKey.set(entry.key, entry);
			entries = {
				list,
				byKey
			};
			this.cache.set(map, entries);
		}
		return entries;
	}
	script(node) {
		const script = this.string(node);
		if (!script) return void 0;
		return {
			...script,
			literal: (0, import_dist.isScalar)(node) && node.type === "BLOCK_LITERAL"
		};
	}
	string(node) {
		if (!(0, import_dist.isScalar)(node) || node.value === null || node.value === void 0) return void 0;
		return {
			value: String(node.value),
			...this.at(node)
		};
	}
	deref(node) {
		return (0, import_dist.isAlias)(node) ? node.resolve(this.doc) : node;
	}
	at(node) {
		const { line, col } = this.lineCounter.linePos(node.range?.[0] ?? 0);
		return {
			line,
			column: col
		};
	}
};
// src/checks/workflows/permissions.ts
var permissions_exports = /* @__PURE__ */ __exportAll({
	analyze: () => analyze$3,
	missingPermissions: () => missingPermissions,
	rules: () => rules$3,
	writeAllPermissions: () => writeAllPermissions
});
const missingPermissions = {
	id: "workflow/missing-permissions",
	title: "Token permissions not limited",
	severity: "medium",
	description: "Without a permissions block, jobs get the default GITHUB_TOKEN permissions from the repository or organization settings. On older repositories and many organizations that default is read and write for every scope, so any compromised step can push code, edit releases or approve pull requests.",
	remediation: "Set \"permissions: contents: read\" at the top of the workflow, and grant extra scopes only to the jobs that need them."
};
const writeAllPermissions = {
	id: "workflow/write-all-permissions",
	title: "Token can write to everything",
	severity: "high",
	description: "permissions: write-all gives the GITHUB_TOKEN write access to code, packages, releases, issues, pull requests and more. Any compromised step can use it.",
	remediation: "List only the scopes the workflow needs, e.g. \"contents: read\", and grant write scopes only to the jobs that need them."
};
const rules$3 = [writeAllPermissions, missingPermissions];
function analyze$3(workflow) {
	const findings = [];
	const declared = [...workflow.permissions ? [{
		scope: "Workflow",
		subject: "whole workflow",
		permissions: workflow.permissions
	}] : [], ...workflow.jobs.flatMap((job) => job.permissions ? [{
		scope: `Job "${job.id}"`,
		subject: `job ${job.id}`,
		permissions: job.permissions
	}] : [])];
	for (const { scope, subject, permissions } of declared) if (permissions.value === "write-all") findings.push(createFinding(writeAllPermissions, {
		file: workflow.file,
		at: permissions,
		subject,
		message: `${scope} grants the GITHUB_TOKEN write access to every scope.`,
		remediation: "List only the scopes this workflow needs, e.g. \"contents: read\" plus specific writes."
	}));
	if (!workflow.permissions) {
		const unrestricted = workflow.jobs.filter((job) => !job.permissions);
		const [first] = unrestricted;
		if (first) {
			const names = unrestricted.map((job) => `"${job.id}"`).join(", ");
			const jobs = unrestricted.length === 1 ? `job ${names} doesn't set its own, so it gets` : `jobs ${names} don't set their own, so they get`;
			findings.push(createFinding(missingPermissions, {
				file: workflow.file,
				at: first,
				subject: `${unrestricted.length === 1 ? "job" : "jobs"} ${unrestricted.map((job) => job.id).join(", ")}`,
				message: `No top-level permissions block, and ${jobs} the repository's default GITHUB_TOKEN permissions.`
			}));
		}
	}
	return findings;
}
// src/checks/workflows/pull-request-target.ts
var pull_request_target_exports = /* @__PURE__ */ __exportAll({
	analyze: () => analyze$2,
	pullRequestTarget: () => pullRequestTarget,
	rules: () => rules$2,
	untrustedCheckout: () => untrustedCheckout
});
const untrustedCheckout = {
	id: "workflow/untrusted-checkout",
	title: "Runs pull request code with secrets",
	severity: "critical",
	description: "Workflows triggered by pull_request_target run with repository secrets and a GITHUB_TOKEN that can write. Checking out the pull request head lets anyone who opens a PR from a fork run their own code with those secrets (a \"pwn request\").",
	remediation: "Switch to the pull_request trigger, or split the work: build untrusted code in a pull_request workflow with no secrets, then act on its results in a separate workflow_run workflow."
};
const pullRequestTarget = {
	id: "workflow/pull-request-target",
	title: "Uses the pull_request_target trigger",
	severity: "medium",
	description: "pull_request_target runs in the context of the base repository, with secrets and a GITHUB_TOKEN that can write, even for pull requests from forks. It is safe only if the workflow never checks out, builds or runs code from the pull request.",
	remediation: "Use the pull_request trigger unless the workflow needs secrets or write access. If it does, never check out or run code from the pull request."
};
const rules$2 = [untrustedCheckout, pullRequestTarget];
/**
* Expressions and refs that point at the pull request's own code rather than the base branch.
* The merge commit counts too: it combines the base branch with the pull request's changes.
* Pull request refs count with or without "refs/": `git fetch origin pull/1/head` works too.
*/
const PR_HEAD_REF = /github\.event\.pull_request\.(?:head\.(?:sha|ref)|merge_commit_sha)\b|github\.head_ref\b|refs\/pull\/|(?<![\w./-])pull\//;
/** The repository the pull request comes from, which for a fork is the fork. */
const PR_HEAD_REPO = /\bpull_request\.head\.repo\b/;
const GIT_FETCH_OR_CHECKOUT = /\bgit\s+(?:fetch|checkout|switch|pull)\b/;
const GH_PR_CHECKOUT = /\bgh\s+pr\s+checkout\b/;
function analyze$2(workflow) {
	const trigger = workflow.triggers.find((t) => t.value === "pull_request_target");
	if (!trigger) return [];
	const checkouts = workflow.jobs.flatMap((job) => job.steps.flatMap((step) => {
		const { ref, repository } = step.with;
		if (step.uses && isCheckoutAction(step.uses.value)) {
			if (ref && PR_HEAD_REF.test(ref.value)) return [checkoutFinding(workflow, job.id, ref, `checks out ref "${ref.value}"`)];
			if (repository && PR_HEAD_REPO.test(repository.value)) return [checkoutFinding(workflow, job.id, repository, `checks out repository "${repository.value}"`)];
		}
		const fetch = step.run && scriptLines(step.run).find((line) => fetchesPullRequest(line.text));
		if (fetch) return [checkoutFinding(workflow, job.id, fetch, "fetches the pull request in a run step")];
		return [];
	}));
	if (checkouts.length > 0) return checkouts;
	return [createFinding(pullRequestTarget, {
		file: workflow.file,
		at: trigger,
		message: "Workflow is triggered by pull_request_target, so it runs with secrets and a write token for pull requests from forks."
	})];
}
function isCheckoutAction(uses) {
	return uses.toLowerCase().startsWith("actions/checkout@");
}
function fetchesPullRequest(line) {
	return GH_PR_CHECKOUT.test(line) || GIT_FETCH_OR_CHECKOUT.test(line) && PR_HEAD_REF.test(line);
}
function checkoutFinding(workflow, jobId, location, what) {
	return createFinding(untrustedCheckout, {
		file: workflow.file,
		at: location,
		subject: `job ${jobId}`,
		message: `Job "${jobId}" runs on pull_request_target and ${what}, so code from any fork can run with this repository's secrets and write token.`
	});
}
// src/checks/workflows/unpinned-actions.ts
var unpinned_actions_exports = /* @__PURE__ */ __exportAll({
	analyze: () => analyze$1,
	rules: () => rules$1,
	unpinnedAction: () => unpinnedAction
});
const unpinnedAction = {
	id: "workflow/unpinned-action",
	title: "Unpinned action",
	severity: "high",
	description: "Tags and branches can be moved to point at different code at any time. If the owner of a third-party action is compromised, every workflow that references it by tag runs the attacker's code with that workflow's secrets. Only a full commit SHA is immutable.",
	remediation: "Pin third-party actions and reusable workflows to a full 40-character commit SHA, with the version in a comment (uses: owner/action@<sha> # v1.2.3), and pin container images by digest (docker://image@sha256:<digest>). Dependabot and Renovate can keep the pins up to date."
};
const rules$1 = [unpinnedAction];
/**
* Actions owned by GitHub itself. Not flagged: they carry far less risk than third-party
* actions, and flagging them would bury real findings in noise.
*/
const GITHUB_OWNED = /* @__PURE__ */ new Set(["actions", "github"]);
const FULL_SHA = /^[0-9a-f]{40}$/i;
function analyze$1(workflow, context = {}) {
	return workflow.jobs.flatMap((job) => [...job.uses ? [job.uses] : [], ...job.steps.flatMap((step) => step.uses ? [step.uses] : [])]).flatMap((uses) => {
		const problem = describeProblem(uses.value, context.owner);
		return problem ? [finding(workflow, uses, problem)] : [];
	});
}
function describeProblem(uses, repoOwner) {
	if (uses.startsWith("./")) return void 0;
	if (uses.startsWith("docker://")) {
		if (uses.includes("@sha256:")) return void 0;
		return {
			message: `Container image "${uses}" is not pinned to a digest.`,
			remediation: "Pin the image by digest, e.g. docker://image@sha256:<digest>."
		};
	}
	const at = uses.lastIndexOf("@");
	const name = at === -1 ? uses : uses.slice(0, at);
	const ref = at === -1 ? "" : uses.slice(at + 1);
	const owner = name.split("/")[0]?.toLowerCase() ?? "";
	if (GITHUB_OWNED.has(owner) || FULL_SHA.test(ref)) return void 0;
	const own = repoOwner !== void 0 && owner === repoOwner.toLowerCase();
	const label = own ? `Action "${name}" is your organisation's own, but it` : `Third-party action "${name}"`;
	return {
		message: ref ? `${label} is pinned to "${ref}", a tag or branch ${own ? "anyone with write access to it" : "its owner"} can move.` : `${label} has no version, so it can change at any time.`,
		remediation: `Pin it to a full commit SHA: uses: ${name}@<40-character-sha>${ref ? ` # ${ref}` : ""}`
	};
}
function finding(workflow, uses, problem) {
	return createFinding(unpinnedAction, {
		file: workflow.file,
		at: uses,
		subject: uses.value,
		message: problem.message,
		remediation: problem.remediation
	});
}
// src/checks/workflows/index.ts
const analyzers = [
	pull_request_target_exports,
	unpinned_actions_exports,
	permissions_exports,
	force_push_exports
];
/** GitHub only reads workflows from this directory, and not from its subdirectories. */
const WORKFLOWS_DIR = ".github/workflows";
const WORKFLOW_FILE = /\.ya?ml$/i;
const workflowsCheck = {
	id: "workflows",
	description: "Risky GitHub Actions workflow settings",
	rules: analyzers.flatMap((a) => a.rules),
	looksFor: [`${WORKFLOWS_DIR}/*.yml`, `${WORKFLOWS_DIR}/*.yaml`],
	async run(ctx) {
		const dir = path.join(ctx.root, WORKFLOWS_DIR);
		let entries;
		try {
			entries = await readdir(dir, { withFileTypes: true });
		} catch (error) {
			if (isMissing(error)) return [];
			throw error;
		}
		const names = entries.filter((entry) => entry.isFile() && WORKFLOW_FILE.test(entry.name)).map((entry) => entry.name).sort(compareText);
		const parsing = names.map((name) => {
			const file = `${WORKFLOWS_DIR}/${name}`;
			return {
				file,
				workflow: readFile(path.join(dir, name), "utf8").then((source) => parseWorkflow(source, file))
			};
		});
		await Promise.allSettled(parsing.map((p) => p.workflow));
		const owner = names.length > 0 ? (await ctx.repository())?.owner : void 0;
		const context = owner ? { owner } : {};
		const findings = [];
		for (const { file, workflow: parsed } of parsing) {
			let workflow;
			try {
				workflow = await parsed;
			} catch (error) {
				if (!(error instanceof WorkflowParseError)) throw error;
				ctx.scannedFile();
				ctx.warn(`Skipped invalid YAML: ${error.message}`, file);
				continue;
			}
			ctx.scannedFile();
			if (workflow) findings.push(...analyze(workflow, context));
		}
		return findings;
	}
};
function analyze(workflow, context) {
	return analyzers.flatMap((a) => a.analyze(workflow, context));
}
// src/checks/index.ts
const checks = [
	workflowsCheck,
	repoCheck,
	codeCheck
];
const rules = checks.flatMap((check) => check.rules);
// src/ui/terminal.ts
/** Terminal escape sequences and helpers shared by the animations. */
const HIDE_CURSOR = "\x1B[?25l";
const SHOW_CURSOR = "\x1B[?25h";
/** Returns to the start of the line and erases it. */
const CLEAR_LINE = "\r\x1B[2K";
function cursorUp(lines) {
	return `\u001b[${lines}A`;
}
/**
* Hides the cursor until the returned function is called. The cursor also comes back if the
* process exits or the user presses Ctrl+C in the meantime.
*/
function hideCursor(write) {
	const show = () => write(SHOW_CURSOR);
	const onInterrupt = () => {
		write(`${CLEAR_LINE}${SHOW_CURSOR}`);
		process.exit(130);
	};
	process.once("exit", show);
	process.once("SIGINT", onInterrupt);
	write(HIDE_CURSOR);
	return () => {
		process.removeListener("exit", show);
		process.removeListener("SIGINT", onInterrupt);
		show();
	};
}
/**
* Control characters other than tab. A terminal reads some of them as commands: ESC starts
* sequences that move the cursor or erase lines, and CR jumps back to the start of the line so
* the next text covers what was there.
*/
const CONTROL = /[\u0000-\u0008\u000a-\u001f\u007f-\u009f]/g;
/**
* Makes text from a scanned repository or from GitHub safe to print. A file name or file could
* hold escape sequences that erase or fake lines of the report, so each control character is
* shown as an escape like \x1b instead. Newlines are kept unless `oneLine` is set.
*/
function printable(text, oneLine = false) {
	return text.replace(CONTROL, (char) => char === "\n" && !oneLine ? char : `\\x${char.charCodeAt(0).toString(16).padStart(2, "0")}`);
}
function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
/**
* Shortens `text` with "…" to fit the columns left after `used`, so the line never wraps. Keeps
* the start or the end of the text. Empty when there is no room at all.
*/
function fitWidth(text, width, used, keep) {
	if (width === void 0) return text;
	const room = width - used - 1;
	if (room < 4) return "";
	if (text.length <= room) return text;
	return keep === "start" ? `${text.slice(0, room - 1)}…` : `…${text.slice(text.length - room + 1)}`;
}
// src/reporters/source.ts
/** Reads scanned files on demand, relative to the scan root, and remembers them. */
function sourceReader(root) {
	const cache = /* @__PURE__ */ new Map();
	return (file) => {
		if (!cache.has(file)) try {
			cache.set(file, readFileSync(path.join(root, file), "utf8").split(/\r?\n/));
		} catch {
			cache.set(file, void 0);
		}
		return cache.get(file);
	};
}
/**
* The part of a source line that a finding points at, as 0-based offsets (`end` is exclusive):
* from the finding's column, or the first non-blank character, to the end of the line's content.
* The terminal underlines this span and SARIF highlights it, so both always agree.
*/
function markedSpan(text, column) {
	return {
		start: column !== void 0 ? column - 1 : text.length - text.trimStart().length,
		end: text.trimEnd().length
	};
}
// src/reporters/pretty.ts
const TITLES = new Map(rules.map((rule) => [rule.id, rule.title]));
/** Rules whose findings may point at malicious code: their lines are never printed. */
const HIDES_SOURCE = new Set(rules.filter((rule) => rule.hidesSource).map((rule) => rule.id));
/** Shown in place of the code excerpt for those rules. */
const SOURCE_HIDDEN_NOTE = "The line isn't shown here, since it may hold malicious code. Open the file in a plain text editor to read it.";
const DOT = "●";
const SEVERITY_WIDTH = Math.max(...SEVERITIES.map((s) => s.length));
/** Upper bound for wrapped text, so details stay readable on very wide terminals. */
const MAX_TEXT_WIDTH = 100;
/** Lower bound, for terminals too narrow to fit details. Lines run over rather than vanish. */
const MIN_TEXT_WIDTH = 20;
/**
* The readable report. Findings, warnings and code excerpts hold text from the scanned files and
* from GitHub, so every piece of it goes through printable() before it reaches the terminal.
*/
function formatPretty(result, options) {
	const c = import_picocolors.default.createColors(options.color);
	const paint = painter(c);
	const lines = header(`Results for ${options.target}`, options.target, c, options.showName);
	lines.push(...resultBody(result, columnWidths(result.findings), c, paint, options));
	lines.push(...summary(result, c, paint, options.details ?? false, options.width));
	return `${lines.join("\n")}\n`;
}
/** Shown once at the top of every `--all` report. */
const ALL_OFFLINE_NOTE = "Network checks are off with --all, as if --offline were passed: checking the GitHub settings of dozens of repositories would hit GitHub’s rate limit. Scan one repository without --all to include them.";
/** How many unreadable folders the readable report names. JSON lists them all. */
const UNREADABLE_SHOWN = 5;
/**
* The readable `--all` report: findings grouped by project, then by file, and one summary for
* everything. Projects with nothing to report are counted but not listed.
*/
function formatPrettyAll(all, options) {
	const c = import_picocolors.default.createColors(options.color);
	const paint = painter(c);
	const width = options.width;
	const inner = {
		...options,
		width: width === void 0 ? void 0 : width - 2
	};
	const lines = header(`Results for every project under ${options.target}`, `${options.target}  · every project`, c, options.showName);
	lines.push(...wrap(ALL_OFFLINE_NOTE, textWidthAfter(2, width)).map((l) => c.dim(`  ${l}`)), "");
	const shown = all.projects.filter(({ result }) => result.findings.length + result.warnings.length + result.errors.length > 0);
	const columns = columnWidths(shown.flatMap(({ result }) => result.findings));
	for (const { path: projectPath, result } of shown) {
		const name = projectPath === "." ? ". (the folder itself)" : printable(projectPath, true);
		lines.push(`  ${c.bold(c.cyan(name))}`);
		const body = resultBody(result, columns, c, paint, {
			...inner,
			readLines: options.readerFor?.(result.root)
		});
		lines.push(...body.map((line) => line ? `  ${line}` : line));
	}
	if (all.unreadable.length > 0) {
		const unreadableCount = all.unreadable.length;
		const names = all.unreadable.slice(0, UNREADABLE_SHOWN).map((dir) => `    ${printable(dir, true)}`);
		lines.push(...notice(c.yellow("!"), `${plural(unreadableCount, "folder")} couldn't be opened and ${unreadableCount === 1 ? "was" : "were"} skipped, usually for lack of permission:`, width), ...names);
		if (unreadableCount > UNREADABLE_SHOWN) lines.push(c.dim(`    …and ${unreadableCount - UNREADABLE_SHOWN} more (--json lists them all)`));
		lines.push("");
	}
	lines.push(...summaryAll(all, c, paint, options.details ?? false, width));
	return `${lines.join("\n")}\n`;
}
function painter(c) {
	return {
		critical: (text) => c.bold(c.red(text)),
		high: c.red,
		medium: c.yellow,
		low: c.cyan
	};
}
/** The report's first lines. Without the banner on screen, it names devsweep too. */
function header(withBanner, withoutBanner, c, showName) {
	return showName === false ? [`  ${c.dim(withBanner)}`, ""] : [
		"",
		`  ${c.bold(c.cyan("devsweep"))}  ${c.dim(withoutBanner)}`,
		""
	];
}
/** Findings grouped by file, then warnings and errors. Ends with a blank line when not empty. */
function resultBody(result, columns, c, paint, options) {
	const width = options.width;
	const lines = [];
	for (const group of groupByFile(result.findings)) {
		lines.push(`  ${group.file === void 0 ? c.bold("GitHub repository settings") : formatPath(group.file, c)}`);
		if (options.details) lines.push("", ...group.findings.flatMap((f) => detailed(f, c, paint, options)));
		else lines.push(...compact(group.findings, columns, c, paint, width), "");
	}
	const notices = [...result.warnings.flatMap((w) => notice(c.yellow("!"), w.message, width, w.file || void 0)), ...result.errors.flatMap((e) => notice(c.red("×"), e.checkId === "config" ? e.message : `check "${e.checkId}" failed: ${e.message}`, width))];
	if (notices.length > 0) lines.push(...notices, "");
	return lines;
}
/** One line per finding: severity, line number, title and a short subject. */
function compact(findings, columns, c, paint, width) {
	const used = 6 + SEVERITY_WIDTH + 2 + columns.line + 2 + columns.title + 2;
	return findings.map((f) => {
		const head = `    ${paint[f.severity](`${DOT} ${f.severity.padEnd(SEVERITY_WIDTH)}`)}  ${c.dim(String(f.line ?? "").padStart(columns.line))}  ${title(f)}`;
		if (!f.subject) return head;
		return `${head}${" ".repeat(columns.title - title(f).length + 2)}${c.dim(truncate(printable(f.subject, true), width, used))}`;
	});
}
function columnWidths(findings) {
	return {
		line: Math.max(...findings.map((f) => String(f.line ?? "").length)),
		title: Math.max(...findings.map((f) => title(f).length))
	};
}
/** The explanation, a code excerpt pointing at the problem, and the fix. */
function detailed(f, c, paint, options) {
	const textWidth = textWidthAfter(6, options.width);
	const indent = (text) => `      ${text}`;
	const lines = [`    ${paint[f.severity](`${DOT} ${f.severity}`)}  ${c.bold(title(f))}${f.line ? c.dim(`  line ${f.line}`) : ""}`, ...wrap(printable(f.message), textWidth).map(indent)];
	if (HIDES_SOURCE.has(f.ruleId)) lines.push("", ...wrap(SOURCE_HIDDEN_NOTE, textWidth).map((line) => indent(c.dim(line))));
	else {
		const excerpt = codeExcerpt(f, options.readLines, textWidth, c, paint[f.severity]);
		if (excerpt.length > 0) lines.push("", ...excerpt.map(indent));
	}
	if (f.remediation) {
		const fix = wrap(`Fix: ${printable(f.remediation)}`, textWidth);
		lines.push("", ...fix.map((line, i) => indent(i === 0 ? line.replace(/^Fix:/, c.green("Fix:")) : line)));
	}
	lines.push(indent(c.dim(printable(f.ruleId, true))), "");
	return lines;
}
/** The finding's line and the one above it, with a marker under the problem. */
function codeExcerpt(f, readLines, textWidth, c, paint) {
	if (f.file === void 0 || f.line === void 0 || !readLines) return [];
	const source = readLines(f.file);
	const sourceLine = (n) => {
		const text = source?.[n - 1];
		return text === void 0 ? void 0 : printable(text, true);
	};
	const target = sourceLine(f.line);
	if (target === void 0) return [];
	const gutter = String(f.line).length;
	const room = textWidth - gutter - 3;
	const show = (text) => text.length > room ? `${text.slice(0, room - 1)}…` : text;
	const lines = [];
	const above = sourceLine(f.line - 1);
	if (above?.trim()) lines.push(`${c.dim(`${String(f.line - 1).padStart(gutter)} │`)} ${c.dim(show(above))}`);
	lines.push(`${c.dim(`${String(f.line).padStart(gutter)} │`)} ${show(target)}`);
	const span = markedSpan(target, f.column);
	const from = span.start;
	const to = Math.min(span.end, room - 1);
	if (to > from) lines.push(`${c.dim(`${" ".repeat(gutter)} │`)} ${" ".repeat(from)}${paint("^".repeat(to - from))}`);
	return lines;
}
/**
* A warning or error, word-wrapped like the details text, with later lines indented under the
* text. A file name comes first, set off by two spaces.
*/
function notice(mark, message, width, file) {
	const room = textWidthAfter(4, width);
	const body = printable(firstLine(message), true);
	const name = file === void 0 ? void 0 : printable(file, true);
	let lines;
	if (name === void 0) lines = wrap(body, room);
	else {
		lines = wrap(`${name} ${body}`, room - 1);
		const first = lines[0];
		if (first?.startsWith(`${name} `)) lines[0] = `${name}  ${first.slice(name.length + 1)}`;
	}
	return lines.map((line, i) => `${i === 0 ? `  ${mark} ` : "    "}${line}`);
}
/** Room for wrapped text after `indent` columns, within the bounds above. */
function textWidthAfter(indent, width) {
	return Math.max(Math.min(width ?? MAX_TEXT_WIDTH, MAX_TEXT_WIDTH) - indent, MIN_TEXT_WIDTH);
}
/**
* Says what was scanned when it wasn't the files: either nothing at all, or only the settings on
* GitHub. Undefined when files were read, or when a check crashed (the summary says so already).
*/
function coverageNote(result) {
	const coverage = result.coverage;
	if (!coverage || coverage.filesRead || result.errors.length > 0) return void 0;
	const lookedFor = coverage.lookedFor.length > 0 ? `devsweep looks for ${list(coverage.lookedFor)}, and found none here.` : "";
	if (coverage.github) return {
		nothing: false,
		text: `Only the GitHub repository settings were checked. ${lookedFor}`.trim()
	};
	return {
		nothing: true,
		text: lookedFor
	};
}
function summary(result, c, paint, details, width) {
	const failed = result.errors.length;
	const lines = failed > 0 ? [`  ${c.red("×")} ${c.bold("Scan incomplete:")} ${plural(failed, "check")} failed, so some issues may be missing.`] : [];
	const note = coverageNote(result);
	lines.push(...totals(result.findings, {
		accepted: result.accepted.length,
		warned: result.warnings.length,
		failed: failed > 0,
		duration: `${result.durationMs} ms`,
		nothing: note?.nothing ?? false,
		note: note?.text ? wrap(note.text, textWidthAfter(2, width)).map((l) => c.dim(`  ${l}`)) : []
	}, c, paint, details));
	return lines;
}
/** The issue counts by severity, or "No issues found", then the --details hint. */
function totals(findings, t, c, paint, details) {
	const extra = [
		t.accepted > 0 ? c.dim(`· ${count(t.accepted)} accepted`) : "",
		t.warned > 0 ? c.yellow(`· ${plural(t.warned, "warning")}`) : "",
		t.duration ? c.dim(`· ${t.duration}`) : ""
	].filter(Boolean).map((part) => `  ${part}`).join("");
	const note = t.note ?? [];
	const counts = summarize(findings);
	if (counts.total === 0) return [t.nothing && t.accepted === 0 ? `  ${c.dim(DOT)} Nothing to scan${extra}` : `  ${t.failed ? c.dim(DOT) : c.green(DOT)} No issues found${extra}`, ...note];
	const bySeverity = SEVERITIES.filter((s) => counts[s] > 0).map((s) => paint[s](`${counts[s]} ${s}`));
	const lines = [`  ${c.bold(plural(counts.total, "issue"))}  ${bySeverity.join("  ")}${extra}`, ...note];
	if (!details) lines.push(c.dim("  Add --details to see why each one matters and how to fix it."));
	return lines;
}
/**
* "Scanned 42 projects, 3 with findings, 2 folders couldn't be opened", then the issue counts
* across every project.
*/
function summaryAll(all, c, paint, details, width) {
	const results = all.projects.map((project) => project.result);
	const searched = c.dim(`  · ${plural(all.foldersSearched, "folder")} searched  · ${formatDuration(all.durationMs)}`);
	const unreadable = all.unreadable.length > 0 ? `, ${plural(all.unreadable.length, "folder")} couldn't be opened` : "";
	if (results.length === 0) return [`  ${c.dim(DOT)} No projects found${unreadable}${searched}`, ...wrap(`devsweep looks for folders that contain ${list(PROJECT_MARKERS, "or")}, and found none here.`, textWidthAfter(2, width)).map((l) => c.dim(`  ${l}`))];
	const lines = [];
	const failed = results.filter((r) => r.errors.length > 0).length;
	if (failed > 0) lines.push(`  ${c.red("×")} ${c.bold("Scan incomplete:")} ${plural(failed, "project")} had a check fail or a broken config file, so some issues may be missing.`);
	const withFindings = results.filter((r) => r.findings.length > 0).length;
	lines.push(`  ${c.bold(`Scanned ${plural(results.length, "project")}`)}, ${withFindings === 0 ? "none" : withFindings} with findings${unreadable}${searched}`);
	lines.push(...totals(results.flatMap((r) => r.findings), {
		accepted: results.reduce((sum, r) => sum + r.accepted.length, 0),
		warned: results.reduce((sum, r) => sum + r.warnings.length, 0),
		failed: failed > 0
	}, c, paint, details));
	return lines;
}
/** "840 ms", "4.2 s". */
function formatDuration(ms) {
	return ms < 1e3 ? `${ms} ms` : `${(ms / 1e3).toFixed(1)} s`;
}
/** Groups findings by file. Files with the most severe findings come first. */
function groupByFile(findings) {
	const groups = /* @__PURE__ */ new Map();
	for (const finding of findings) {
		const group = groups.get(finding.file) ?? [];
		group.push(finding);
		groups.set(finding.file, group);
	}
	return [...groups].map(([file, list]) => ({
		file,
		findings: list
	}));
}
function title(f) {
	return TITLES.get(f.ruleId) ?? printable(f.ruleId, true);
}
function formatPath(file, c) {
	const safe = printable(file, true);
	const dir = path.posix.dirname(safe);
	return `${dir === "." ? "" : c.dim(`${dir}/`)}${c.bold(path.posix.basename(safe))}`;
}
function firstLine(text) {
	return text.split("\n")[0] ?? "";
}
/** Shortens `text` with an ellipsis so it fits after `used` columns. Never below 12 characters. */
function truncate(text, width, used) {
	if (width === void 0) return text;
	const room = Math.max(width - used - 1, 12);
	return text.length > room ? `${text.slice(0, room - 1)}…` : text;
}
/**
* Word-wraps `text` to `width` columns. Words longer than a line are split across lines. A width
* below 1 counts as 1, since splitting a word into zero-length pieces would never finish.
*/
function wrap(text, columns) {
	const width = Math.max(columns, 1);
	const lines = [];
	let current = "";
	for (const word of text.split(/\s+/).filter(Boolean)) {
		let rest = word;
		while (rest.length > width) {
			if (current) lines.push(current);
			current = "";
			lines.push(rest.slice(0, width));
			rest = rest.slice(width);
		}
		if (current && current.length + 1 + rest.length > width) {
			lines.push(current);
			current = rest;
		} else current = current ? `${current} ${rest}` : rest;
	}
	if (current) lines.push(current);
	return lines;
}
// src/reporters/sarif.ts
const SCHEMA = "https://json.schemastore.org/sarif-2.1.0.json";
const INFORMATION_URI = "https://github.com/Frank1738/devsweep";
/** Stands for the repository root, wherever it is checked out. */
const SRCROOT = "%SRCROOT%";
/**
* GitHub needs a file and line for every alert, but repository settings aren't in a file. This
* placeholder path says what the alert is about. Nothing is read from it. Every settings finding
* shares it, so each one carries its own fingerprint (see settingsFingerprint) to stay a
* separate alert.
*/
const SETTINGS_LOCATION = { physicalLocation: {
	artifactLocation: {
		uri: "github-repository-settings",
		uriBaseId: SRCROOT
	},
	region: { startLine: 1 }
} };
const LEVELS = {
	critical: "error",
	high: "error",
	medium: "warning",
	low: "note"
};
/**
* GitHub turns these scores into an alert's severity: over 9.0 is critical, 7.0 to 8.9 high,
* 4.0 to 6.9 medium and 0.1 to 3.9 low. Each score sits well inside its band. GitHub rejects
* the upload unless the value is a number written as a string.
*/
const SECURITY_SEVERITY = {
	critical: "9.5",
	high: "8.0",
	medium: "5.5",
	low: "2.0"
};
function formatSarif(result, options) {
	return `${JSON.stringify(toSarif(result, options), null, 2)}\n`;
}
function toSarif(result, options) {
	const rules$5 = options.rules ?? rules;
	const ruleIndex = new Map(rules$5.map((rule, index) => [rule.id, index]));
	const remediationOf = new Map(rules$5.map((rule) => [rule.id, rule.remediation]));
	const prefix = options.pathFromRepoRoot ? `${options.pathFromRepoRoot}/` : "";
	const locate = (file, region) => ({ physicalLocation: {
		artifactLocation: {
			uri: toUri(prefix + file),
			uriBaseId: SRCROOT
		},
		...region && { region }
	} });
	return {
		$schema: SCHEMA,
		version: "2.1.0",
		runs: [{
			tool: { driver: {
				name: "devsweep",
				version: options.version,
				semanticVersion: options.version,
				informationUri: INFORMATION_URI,
				rules: rules$5.map((rule) => describeRule(rule, result.severityOverrides?.[rule.id] ?? rule.severity))
			} },
			originalUriBaseIds: { [SRCROOT]: { description: { text: "The repository root." } } },
			columnKind: "utf16CodeUnits",
			invocations: [invocation(result, locate)],
			results: [...result.findings.map(toResult), ...result.accepted.map((accepted) => ({
				...toResult(accepted),
				suppressions: [{
					kind: "external",
					status: "accepted",
					justification: accepted.reason
				}]
			}))]
		}]
	};
	/**
	* The finding's message. When its fix differs from the rule's, the fix follows: GitHub shows
	* only the rule's, in the rule help.
	*/
	function messageOf(finding) {
		const { remediation } = finding;
		if (!remediation || remediation === remediationOf.get(finding.ruleId)) return finding.message;
		return `${finding.message}\n\nHow to fix: ${remediation}`;
	}
	function toResult(finding) {
		const index = ruleIndex.get(finding.ruleId);
		return {
			ruleId: finding.ruleId,
			...index !== void 0 && { ruleIndex: index },
			level: LEVELS[finding.severity],
			message: { text: messageOf(finding) },
			locations: [finding.file === void 0 ? SETTINGS_LOCATION : locate(finding.file, regionOf(finding, options.readLines))],
			...finding.file === void 0 && { partialFingerprints: { primaryLocationLineHash: settingsFingerprint(finding) } },
			properties: { "security-severity": SECURITY_SEVERITY[finding.severity] }
		};
	}
}
/** `severity` is the rule's own, unless the config file overrides it. */
function describeRule(rule, severity) {
	return {
		id: rule.id,
		shortDescription: { text: rule.title },
		fullDescription: { text: rule.description },
		help: {
			text: `${rule.description}\n\nHow to fix: ${rule.remediation}`,
			markdown: `${escapeMarkdown(rule.description)}\n\n## How to fix\n\n${escapeMarkdown(rule.remediation)}`
		},
		defaultConfiguration: { level: LEVELS[severity] },
		properties: {
			tags: ["security", rule.id.split("/")[0] ?? rule.id],
			precision: "high",
			"security-severity": SECURITY_SEVERITY[severity]
		}
	};
}
/**
* Where to highlight: from the finding's column to the end of the line's content, the same span
* the terminal underlines. Without the file's text, only the start is known.
*/
function regionOf(finding, readLines) {
	if (finding.line === void 0) return void 0;
	const text = finding.file === void 0 ? void 0 : readLines?.(finding.file)?.[finding.line - 1];
	if (text === void 0) return {
		startLine: finding.line,
		...finding.column !== void 0 && { startColumn: finding.column }
	};
	const { start, end } = markedSpan(text, finding.column);
	return {
		startLine: finding.line,
		startColumn: start + 1,
		...end > start && {
			endLine: finding.line,
			endColumn: end + 1
		}
	};
}
/**
* GitHub tells alerts apart by fingerprint. upload-sarif makes one from the code around a
* finding's line, but settings findings all point at the same placeholder with no code, so
* without this they could merge into one alert: the branch and the tags, or every recent force
* push. The rule and subject say which problem it is, and stay the same from run to run while
* the problem lasts. The format copies upload-sarif's own: a 16-digit hex hash, then ":1".
*/
function settingsFingerprint(finding) {
	return `${createHash("sha256").update(`${finding.ruleId}\0${finding.subject ?? ""}`).digest("hex").slice(0, 16)}:1`;
}
/** Skipped files become warnings, and crashed checks become errors that mark the run failed. */
function invocation(result, locate) {
	const notifications = [...result.warnings.map((warning) => ({
		level: "warning",
		message: { text: warning.message },
		...warning.file !== void 0 && { locations: [locate(warning.file)] },
		properties: { checkId: warning.checkId }
	})), ...result.errors.map((error) => ({
		level: "error",
		message: { text: `Check "${error.checkId}" failed, so its findings are missing: ${error.message}` },
		properties: { checkId: error.checkId }
	}))];
	return {
		executionSuccessful: result.errors.length === 0,
		...notifications.length > 0 && { toolExecutionNotifications: notifications }
	};
}
/** Percent-encodes each path segment, so names with spaces or symbols still make a valid URI. */
function toUri(file) {
	return file.split("/").map(encodeURIComponent).join("/");
}
/** Stops markdown from reading text as formatting, e.g. "<sha>" as an HTML tag. */
function escapeMarkdown(text) {
	return text.replace(/[\\`*_[\]<>|]/g, "\\$&");
}
// src/github/repository.ts
const NAME = /^[A-Za-z0-9_.-]+$/;
const GITHUB_HOSTS = /* @__PURE__ */ new Set([
	"github.com",
	"www.github.com",
	"ssh.github.com"
]);
/**
* Which GitHub repository the scan is about: the github.com origin remote of the git repository
* that contains `root`, or else GITHUB_REPOSITORY. The remote comes first because a workflow can
* check out and scan a different repository than the one it runs in, which is what
* GITHUB_REPOSITORY names. On GitHub Enterprise Server the remote isn't on github.com, so there
* GITHUB_REPOSITORY is used.
*/
async function findGitHubRepository(root, env) {
	const url = await originUrl(root);
	return (url === void 0 ? void 0 : parseRemoteUrl(url)) ?? parseSlug(env.GITHUB_REPOSITORY);
}
function parseSlug(value) {
	const [owner, repo, ...rest] = (value ?? "").split("/");
	if (!owner || !repo || rest.length > 0 || !NAME.test(owner) || !NAME.test(repo)) return;
	return {
		owner,
		repo
	};
}
/**
* Reads owner and repo from a github.com remote URL in any of git's forms. The URL itself is never
* shown anywhere, because an HTTPS remote can contain a token.
*/
function parseRemoteUrl(url) {
	let host;
	let pathname;
	const scp = /^(?:[^@/]+@)?([^:/]+):(?!\/)(.+)$/.exec(url.trim());
	if (scp?.[1] && scp[2] && !url.includes("://")) {
		host = scp[1];
		pathname = scp[2];
	} else try {
		const parsed = new URL(url.trim());
		host = parsed.hostname;
		pathname = parsed.pathname;
	} catch {
		return;
	}
	if (!GITHUB_HOSTS.has(host.toLowerCase())) return void 0;
	return parseSlug(pathname.replace(/^\/+/, "").replace(/\/+$/, "").replace(/\.git$/, ""));
}
/** The origin remote's URL from the repository's git config, without running git. */
async function originUrl(root) {
	const repository = await findRepository(root);
	if (!repository) return void 0;
	const config = await readGitConfig(path.join(repository.root, ".git"));
	return config === void 0 ? void 0 : remoteUrl(config, "origin");
}
/** `.git` is a folder in a normal clone, and a file pointing elsewhere in worktrees and submodules. */
async function readGitConfig(dotGit) {
	let gitDir = dotGit;
	try {
		const pointer = /^gitdir:\s*(.+)$/m.exec(await readFile(dotGit, "utf8"));
		if (pointer?.[1]) gitDir = path.resolve(path.dirname(dotGit), pointer[1].trim());
	} catch {}
	try {
		const common = (await readFile(path.join(gitDir, "commondir"), "utf8")).trim();
		gitDir = path.resolve(gitDir, common);
	} catch {}
	try {
		return await readFile(path.join(gitDir, "config"), "utf8");
	} catch {
		return;
	}
}
/** Finds `url` in a `[remote "<name>"]` section of a git config file. */
function remoteUrl(config, name) {
	let inSection = false;
	for (const raw of config.split(/\r?\n/)) {
		const line = raw.trim();
		const section = /^\[\s*([^\s\]]+)(?:\s+"(.*)")?\s*\]$/.exec(line);
		if (section) {
			inSection = section[1]?.toLowerCase() === "remote" && section[2] === name;
			continue;
		}
		const entry = /^url\s*=\s*(.*)$/i.exec(line);
		if (inSection && entry?.[1]) return entry[1].replace(/^"(.*)"$/, "$1").trim();
	}
}
// src/scanner.ts
var ScanTargetError = class extends Error {};
/** Rejects with ScanTargetError for a bad path, or ConfigError for a bad config file. */
async function scan(options) {
	const started = performance.now();
	const root = path.resolve(options.root);
	await assertDirectory(root);
	const checks$1 = options.checks ?? checks;
	const config = options.config === false ? EMPTY_CONFIG : options.config ?? await loadConfig(root, checks$1.flatMap((check) => check.rules.map((rule) => rule.id)));
	const warnings = [];
	const errors = [];
	const offline = options.offline ?? false;
	const skipped = offline ? checks$1.filter((check) => check.network) : [];
	const active = checks$1.filter((check) => !skipped.includes(check));
	let filesRead = false;
	const env = options.env ?? process.env;
	let repository;
	let scannedGitHub = false;
	const configured = applyConfig((await Promise.all(active.map(async (check) => {
		try {
			return await check.run({
				root,
				skipFolders: options.skipFolders,
				readdir: options.readdir,
				warn: (message, file) => warnings.push({
					checkId: check.id,
					message,
					...file !== void 0 && { file }
				}),
				scannedFile: () => {
					filesRead = true;
				},
				scannedGitHub: () => {
					scannedGitHub = true;
				},
				offline,
				repository: () => {
					repository ??= findGitHubRepository(root, env);
					return repository;
				},
				env,
				fetch: options.fetch ?? globalThis.fetch
			});
		} catch (error) {
			errors.push({
				checkId: check.id,
				message: errorMessage(error)
			});
			return [];
		}
	}))).flat(), config, notFullyChecked(checks$1, skipped, warnings, errors));
	warnings.sort((a, b) => compareText(a.checkId, b.checkId) || compareText(a.file ?? "", b.file ?? "") || compareText(a.message, b.message));
	for (const message of configured.unused) warnings.push({
		checkId: "config",
		message,
		file: CONFIG_FILE
	});
	return {
		root,
		findings: configured.findings.sort(compareFindings),
		accepted: configured.accepted.sort(compareFindings),
		warnings,
		errors,
		durationMs: Math.round(performance.now() - started),
		coverage: {
			filesRead,
			lookedFor: active.flatMap((check) => check.looksFor ?? []),
			github: scannedGitHub
		},
		...Object.keys(config.severity).length > 0 && { severityOverrides: { ...config.severity } }
	};
}
/**
* Picks out acceptances whose check didn't fully run: it was skipped, it crashed, or it warned
* that it couldn't check something. A warning that names a file covers only that file.
*/
function notFullyChecked(checks, skipped, warnings, errors) {
	const checkOfRule = new Map(checks.flatMap((check) => check.rules.map((rule) => [rule.id, check.id])));
	const wholeCheck = /* @__PURE__ */ new Set([...skipped.map((c) => c.id), ...errors.map((e) => e.checkId)]);
	const filesOfCheck = /* @__PURE__ */ new Map();
	for (const { checkId, file } of warnings) if (file === void 0) wholeCheck.add(checkId);
	else filesOfCheck.set(checkId, (filesOfCheck.get(checkId) ?? /* @__PURE__ */ new Set()).add(file));
	return (entry) => {
		const checkId = checkOfRule.get(entry.rule);
		if (checkId === void 0) return false;
		if (wholeCheck.has(checkId)) return true;
		return entry.file !== void 0 && (filesOfCheck.get(checkId)?.has(entry.file) ?? false);
	};
}
/** Most severe first, then by file and position, so output is stable between runs. */
function compareFindings(a, b) {
	return SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || compareText(a.file ?? "", b.file ?? "") || (a.line ?? 0) - (b.line ?? 0) || (a.column ?? 0) - (b.column ?? 0) || compareText(a.ruleId, b.ruleId) || compareText(a.subject ?? "", b.subject ?? "");
}
/** Rejects with ScanTargetError when `root` is missing or not a folder. */
async function assertDirectory(root) {
	let isDirectory;
	try {
		isDirectory = (await stat(root)).isDirectory();
	} catch {
		throw new ScanTargetError(`Path does not exist: ${root}`);
	}
	if (!isDirectory) throw new ScanTargetError(`Path is not a directory: ${root}`);
}
// src/scan-all.ts
/** Projects scanned at once. Each scan is quick and mostly waits on the disk. */
const PROJECT_CONCURRENCY = 4;
/**
* Finds every project under a folder and scans each one with its own devsweep.config.json.
*
* Network checks are always skipped, as with --offline: one GitHub API call per check per
* project would use up the API's hourly limit after a few dozen repositories.
*
* Rejects with ScanTargetError when the folder is missing or can't be read. A problem inside one
* project, such as a broken config file, becomes an error in that project's result instead.
*/
async function scanAll(options) {
	const started = performance.now();
	const root = path.resolve(options.root);
	await assertDirectory(root);
	let found;
	try {
		found = await findProjects(root, { onProgress: (p) => options.onProgress?.({
			stage: "searching",
			...p
		}) });
	} catch (error) {
		throw new ScanTargetError(`Couldn't open ${root}: ${errorMessage(error)}`);
	}
	let done = 0;
	return {
		root,
		projects: await mapLimit(found.projects, PROJECT_CONCURRENCY, async (dir) => {
			const shown = toSlashes(path.relative(root, dir)) || ".";
			options.onProgress?.({
				stage: "scanning",
				done,
				total: found.projects.length,
				project: shown
			});
			const result = await scanProject(dir, nestedIn(dir, found.projects), options.env, found.readdir);
			done++;
			return {
				path: shown,
				result
			};
		}),
		foldersSearched: found.folders,
		unreadable: found.unreadable,
		durationMs: Math.round(performance.now() - started)
	};
}
/**
* The projects inside `dir`, as paths from `dir` with forward slashes. Each is scanned as its own
* project, so the scan of `dir` leaves their folders out: otherwise every file in a nested
* project would be read twice and its findings reported under both projects.
*/
function nestedIn(dir, projects) {
	const prefix = dir.endsWith(path.sep) ? dir : dir + path.sep;
	return projects.filter((other) => other.startsWith(prefix)).map((other) => toSlashes(other.slice(prefix.length)));
}
/** Scans one project. A scan that can't start becomes a result with one error, not a crash. */
async function scanProject(root, skipFolders, env, readdir) {
	try {
		return await scan({
			root,
			skipFolders,
			offline: true,
			env,
			readdir
		});
	} catch (error) {
		return {
			root,
			findings: [],
			accepted: [],
			warnings: [],
			errors: [{
				checkId: error instanceof ConfigError ? "config" : "scan",
				message: errorMessage(error)
			}],
			durationMs: 0
		};
	}
}
// src/ui/banner.ts
/** Block letters in the "ANSI Shadow" style. The box-drawing strokes form the shadow. */
const LETTERS = {
	D: [
		"██████╗ ",
		"██╔══██╗",
		"██║  ██║",
		"██║  ██║",
		"██████╔╝",
		"╚═════╝ "
	],
	E: [
		"███████╗",
		"██╔════╝",
		"█████╗  ",
		"██╔══╝  ",
		"███████╗",
		"╚══════╝"
	],
	V: [
		"██╗   ██╗",
		"██║   ██║",
		"██║   ██║",
		"╚██╗ ██╔╝",
		" ╚████╔╝ ",
		"  ╚═══╝  "
	],
	S: [
		"███████╗",
		"██╔════╝",
		"███████╗",
		"╚════██║",
		"███████║",
		"╚══════╝"
	],
	W: [
		"██╗    ██╗",
		"██║    ██║",
		"██║ █╗ ██║",
		"██║███╗██║",
		"╚███╔███╔╝",
		" ╚══╝╚══╝ "
	],
	P: [
		"██████╗ ",
		"██╔══██╗",
		"██████╔╝",
		"██╔═══╝ ",
		"██║     ",
		"╚═╝     "
	]
};
/** "DEVSWEEP", six rows of equal width. */
const ART = [
	0,
	1,
	2,
	3,
	4,
	5
].map((row) => [..."DEVSWEEP"].map((letter) => LETTERS[letter]?.[row] ?? "").join(""));
const ART_WIDTH = ART[0]?.length ?? 0;
const INDENT = 2;
/** Open sky around the word, for the starfield. */
const SKY_ABOVE = 2;
const CANVAS_HEIGHT = SKY_ABOVE + ART.length + 1;
/** Full canvas width: the word plus open sky to its right. Narrower terminals crop the sky. */
const CANVAS_WIDTH = INDENT + ART_WIDTH + 16;
/** Narrowest terminal the banner is drawn in. */
const BANNER_MIN_WIDTH = INDENT + ART_WIDTH + 3;
function bannerFits(width) {
	return width !== void 0 && width >= BANNER_MIN_WIDTH;
}
/** The finished banner: the word over a starfield, then a tagline. */
function renderBanner(options) {
	return [...canvas(ART_WIDTH, void 0, options), tagline(options)];
}
/**
* Draws the starfield, then sweeps the word in over it from left to right, led by a bright
* edge, while the stars twinkle. Leaves a blank line after the tagline.
*/
async function playBanner(write, options) {
	const durationMs = options.durationMs ?? 320;
	const started = Date.now();
	const restoreCursor = hideCursor(write);
	write("\n");
	for (let first = true;; first = false) {
		const elapsed = Date.now() - started;
		const progress = Math.min(1, elapsed / durationMs);
		const rows = canvas(Math.round(progress * ART_WIDTH), progress < 1 ? elapsed : void 0, options);
		write(`${first ? "" : cursorUp(CANVAS_HEIGHT)}${rows.map((row) => `${CLEAR_LINE}${row}\n`).join("")}`);
		if (progress >= 1) break;
		await sleep(options.frameMs ?? 16);
	}
	write(`${tagline(options)}\n\n`);
	restoreCursor();
}
/**
* The canvas with the word's first `revealed` columns drawn. `time` drives the twinkle; leave
* it undefined for a still image.
*/
function canvas(revealed, time, options) {
	const width = Math.min(CANVAS_WIDTH, (options.width ?? CANVAS_WIDTH) - 1);
	const rows = [];
	for (let row = 0; row < CANVAS_HEIGHT; row++) {
		const cells = [];
		for (let col = 0; col < width; col++) {
			const letter = artChar(row, col);
			const artCol = col - INDENT;
			if (letter !== " ") cells.push(artCol < revealed ? letterCell(letter, row - SKY_ABOVE, artCol, revealed) : BLANK);
			else {
				const star = options.color ? STARS.get(key(row, col)) : void 0;
				cells.push(star ? starCell(star, time) : BLANK);
			}
		}
		rows.push(join(cells, options.color));
	}
	return rows;
}
const BLANK = {
	char: " ",
	style: ""
};
function artChar(row, col) {
	const artRow = row - SKY_ABOVE;
	const artCol = col - INDENT;
	if (artRow < 0 || artRow >= ART.length || artCol < 0 || artCol >= ART_WIDTH) return " ";
	return ART[artRow]?.[artCol] ?? " ";
}
/**
* A gray gradient lit from the top left: solid strokes run from near white to mid gray, and the
* box-drawing shadow strokes from dark gray to darker.
*/
function letterCell(char, artRow, artCol, revealed) {
	if (revealed < ART_WIDTH && artCol >= revealed - 3) return {
		char,
		style: "1;38;5;255"
	};
	const light = artRow / (ART.length - 1) * .55 + artCol / (ART_WIDTH - 1) * .45;
	return {
		char,
		style: `38;5;${char === "█" ? 255 - Math.round(light * 11) : 241 - Math.round(light * 4)}`
	};
}
/** Joins cells into a line, emitting a style code only when the style changes. */
function join(cells, color) {
	let end = cells.length;
	while (end > 0 && cells[end - 1]?.char === " ") end--;
	let line = "";
	let current = "";
	for (const cell of cells.slice(0, end)) {
		if (color && cell.char !== " " && cell.style !== current) {
			line += `\u001b[0${cell.style ? `;${cell.style}` : ""}m`;
			current = cell.style;
		}
		line += cell.char;
	}
	return current ? `${line}\u001b[0m` : line;
}
/**
* Stars are scattered with a fixed seed, so the sky is the same on every run. They're denser
* along a diagonal band, like a galaxy's arm, and never sit right next to a letter, so the word
* stays crisp.
*/
const STARS = (() => {
	const random = mulberry32(24301);
	const stars = /* @__PURE__ */ new Map();
	for (let row = 0; row < CANVAS_HEIGHT; row++) for (let col = 0; col < CANVAS_WIDTH; col++) {
		const [place, kind, look, phase] = [
			random(),
			random(),
			random(),
			random()
		];
		const artRow = row - SKY_ABOVE;
		if (artRow >= 0 && artRow < ART.length && col >= 1 && col <= INDENT + ART_WIDTH || stars.has(key(row, col - 1))) continue;
		const armRow = (CANVAS_HEIGHT - 1) * (1 - col / (CANVAS_WIDTH - 1));
		const distance = row - armRow;
		if (place >= .06 + .2 * Math.exp(-(distance * distance) / 2)) continue;
		stars.set(key(row, col), starLook(kind, look, phase));
	}
	return stars;
})();
/** Every star is a dot; depth comes from brightness, from faint gray to near white. */
function starLook(kind, look, phase) {
	const char = look < .5 ? "." : "·";
	if (kind < .62) return {
		char,
		shade: 238 + Math.floor(look * 4),
		phase
	};
	if (kind < .88) return {
		char,
		shade: 245 + Math.floor(look * 4),
		phase
	};
	if (kind < .95) return {
		char: "·",
		shade: 253 + Math.floor(look * 3),
		phase
	};
	return {
		char: "·",
		shade: look < .5 ? 153 : 183,
		phase
	};
}
function starCell(star, time) {
	if (time === void 0 || star.shade < 232) return {
		char: star.char,
		style: `38;5;${star.shade}`
	};
	const twinkle = Math.round(3 * Math.sin(star.phase * 2 * Math.PI + time / 70));
	const shade = Math.min(255, Math.max(236, star.shade + twinkle));
	return {
		char: star.char,
		style: `38;5;${shade}`
	};
}
function key(row, col) {
	return `${row}:${col}`;
}
/** A small seeded random number generator, so the starfield never changes between runs. */
function mulberry32(seed) {
	let state = seed;
	return () => {
		state = state + 1831565813 | 0;
		let t = Math.imul(state ^ state >>> 15, 1 | state);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function tagline(options) {
	const text = `supply-chain & credential risk scanner · v${options.version}`;
	return `${" ".repeat(INDENT)}${options.color ? `\u001b[38;5;244m${text}\u001b[0m` : text}`;
}
// src/ui/progress.ts
const SPINNER = [
	"⠋",
	"⠙",
	"⠹",
	"⠸",
	"⠼",
	"⠴",
	"⠦",
	"⠧",
	"⠇",
	"⠏"
];
/** Columns used before the text: indent, spinner, "devsweep" and gaps. */
const PREFIX$1 = 14;
/**
* One line that rewrites itself in place while a long job runs:
*
*   ⠹ devsweep  searching  12,345 folders · 42 projects found
*
* Only for an interactive terminal. In CI or a pipe, the redraws would pile up as separate lines.
*/
function startProgress(options) {
	const c = import_picocolors.default.createColors(options.color);
	const frameMs = options.frameMs ?? 80;
	const started = Date.now();
	let drawnAt = 0;
	const draw = () => {
		drawnAt = Date.now();
		const frame = SPINNER[Math.floor((Date.now() - started) / frameMs) % SPINNER.length];
		options.write(`${CLEAR_LINE}  ${c.cyan(frame ?? "")} ${c.bold(c.cyan("devsweep"))}  ${c.dim(fitWidth(printable(options.text(), true), options.width, PREFIX$1, "start"))}`);
	};
	const restoreCursor = hideCursor(options.write);
	draw();
	const timer = setInterval(draw, frameMs);
	return {
		update() {
			if (Date.now() - drawnAt >= frameMs) draw();
		},
		stop() {
			clearInterval(timer);
			options.write(CLEAR_LINE);
			restoreCursor();
		}
	};
}
// src/ui/sweep.ts
/** Width of the track the broom sweeps across, in columns. */
const TRACK = 24;
/** Length of the bright broom head. */
const HEAD = 3;
/** Columns used before the label: indent, "devsweep", gaps and the track. */
const PREFIX = 38;
/**
* Animates a broom sweeping dust off a line while work runs:
*
*   devsweep  ━━━━━━━━━━━━━━━━━╸······  ../frontend
*
* Returns `stop`, which lets the current pass finish, shows the clean line for a moment,
* then clears it and restores the cursor.
*/
function startSweep(options) {
	const c = import_picocolors.default.createColors(options.color);
	const passMs = options.passMs ?? 400;
	const started = Date.now();
	const label = fitWidth(options.label, options.width, PREFIX, "end");
	const draw = (progress) => {
		const head = Math.round(progress * 27);
		let track = "";
		for (let i = 0; i < TRACK; i++) if (i < head - HEAD) track += c.cyan("━");
		else if (i < head) track += c.bold(c.white(i === head - 1 ? "╸" : "━"));
		else track += c.dim("·");
		options.write(`${CLEAR_LINE}  ${c.bold(c.cyan("devsweep"))}  ${track}  ${c.dim(label)}`);
	};
	const restoreCursor = hideCursor(options.write);
	const tick = () => draw((Date.now() - started) % passMs / passMs);
	draw(0);
	const timer = setInterval(tick, options.frameMs ?? 16);
	return async () => {
		await sleep(passMs - (Date.now() - started) % passMs);
		clearInterval(timer);
		draw(1);
		await sleep(Math.min(120, passMs));
		options.write(CLEAR_LINE);
		restoreCursor();
	};
}
// src/cli.ts
/** Runs the CLI with `argv` (user arguments only) and returns the exit code. */
async function main(argv, io) {
	let exitCode = 0;
	const program = new Command().name("devsweep").description("Scan your dev setup and repos for the supply-chain and credential risks that infostealers exploit.").version(VERSION).exitOverride().configureOutput({
		writeOut: io.stdout,
		writeErr: io.stderr
	});
	if (io.interactive && bannerFits(io.width)) {
		const banner = renderBanner({
			color: io.color,
			version: VERSION,
			width: io.width
		});
		program.addHelpText("beforeAll", `\n${banner.join("\n")}\n`);
	}
	const scanCommand = program.command("scan", { isDefault: true }).description("scan a repository for risky settings (the default command)").argument("[path]", "directory to scan", ".").option("-d, --details", "explain each finding and how to fix it").addOption(new Option("--fail-on <severity>", "exit with code 1 when a finding is at or above this severity").choices(FAIL_ON).default("low")).option("--json", "print results as JSON").addOption(new Option("--sarif", "print results as SARIF 2.1.0, for GitHub code scanning").conflicts("json")).option("-o, --output <file>", "save the --json or --sarif report to a file, and show the readable report").option("--offline", "skip the checks that call the GitHub API").option("--all", `find every project under the path (folders with ${list(PROJECT_MARKERS, "or")}) and scan each one, offline`).option("--no-color", "turn off colors");
	showDefaultCommandInHelp(program, scanCommand);
	scanCommand.action(async (target, flags) => {
		const machine = machineFormat(flags);
		if (flags.output !== void 0 && !machine) scanCommand.error("error: --output needs --json or --sarif");
		if (flags.all && machine === "sarif") scanCommand.error("error: --sarif can't be used with --all: a SARIF report describes one repository, for that repository's Security tab. Use --json, or scan each repository on its own.");
		exitCode = flags.all ? await runAll(target, flags, machine, io) : await runOne(target, flags, machine, io);
	});
	try {
		await program.parseAsync(argv, { from: "user" });
	} catch (error) {
		if (error instanceof CommanderError) return error.exitCode === 0 ? 0 : 2;
		throw error;
	}
	return exitCode;
}
/** `devsweep <path>`: scans one repository. Returns the exit code. */
async function runOne(target, flags, machine, io) {
	const readable = !machine || flags.output !== void 0;
	const color = io.color && flags.color !== false;
	const animate = io.interactive && readable;
	const banner = animate && bannerFits(io.width);
	const shownTarget = displayTarget(target);
	const result = await runJob(scan({
		root: target,
		offline: flags.offline ?? false,
		env: io.env,
		fetch: io.fetch
	}), io, color, banner, animate ? () => startSweep({
		write: io.stdout,
		label: shownTarget,
		color,
		width: io.width
	}) : void 0);
	if (!result) return 2;
	const readLines = sourceReader(result.root);
	return await emit(io, flags, color, animate, {
		machine: machine && {
			format: machine,
			text: await formatMachine(machine, result, readLines)
		},
		readable: readable && (() => formatPretty(result, {
			target: shownTarget,
			color,
			showName: !banner,
			details: flags.details,
			width: io.width,
			readLines
		}))
	}) ? exitCodeFor(result, flags.failOn) : 2;
}
/**
* `devsweep <path> --all`: finds every project under the path and scans each one, offline.
* Returns the exit code.
*/
async function runAll(target, flags, machine, io) {
	const readable = !machine || flags.output !== void 0;
	const color = io.color && flags.color !== false;
	const animate = io.interactive && !machine;
	const banner = animate && bannerFits(io.width);
	const shownTarget = displayTarget(target);
	let latest;
	let progress;
	const all = await runJob(scanAll({
		root: target,
		env: io.env,
		onProgress: (p) => {
			latest = p;
			progress?.update();
		}
	}), io, color, banner, animate ? () => {
		progress = startProgress({
			write: io.stdout,
			text: () => latest ? describeProgress(latest) : `searching ${shownTarget}`,
			color,
			width: io.width
		});
		return progress.stop;
	} : void 0);
	if (!all) return 2;
	return await emit(io, flags, color, animate, {
		machine: machine && {
			format: machine,
			text: formatJsonAll(all, VERSION)
		},
		note: "Network checks are off with --all, as if --offline were passed: checking the GitHub settings of dozens of repositories would hit GitHub’s rate limit. Scan one repository without --all to include them.",
		readable: readable && (() => formatPrettyAll(all, {
			target: shownTarget,
			color,
			showName: !banner,
			details: flags.details,
			width: io.width,
			readerFor: sourceReader
		}))
	}) ? exitCodeForAll(all, flags.failOn) : 2;
}
/**
* Runs a scan while the banner plays, then shows `indicator` (a spinner or progress line) until
* the scan is done. Returns undefined after printing why when the scan couldn't start.
*/
async function runJob(job, io, color, banner, indicator) {
	let finished = false;
	const running = settle(job).finally(() => {
		finished = true;
	});
	if (banner) await playBanner(io.stdout, {
		color,
		version: VERSION,
		width: io.width
	});
	const stop = indicator && !(banner && finished) ? indicator() : void 0;
	const outcome = await running;
	await stop?.();
	if (outcome.ok) return outcome.value;
	if (!isSetupError(outcome.error)) throw outcome.error;
	io.stderr(`devsweep: ${printable(outcome.error.message)}
`);
}
/**
* Prints or saves the machine report, then shows the readable one. Returns false when the
* report couldn't be saved.
*/
async function emit(io, flags, color, animate, reports) {
	const { machine } = reports;
	if (machine) {
		if (flags.output === void 0) {
			io.stdout(machine.text);
			if (reports.note) io.stderr(`devsweep: ${reports.note}
`);
		} else {
			const failure = await saveReport(flags.output, machine.text);
			if (failure) {
				io.stderr(`devsweep: ${failure}
`);
				return false;
			}
		}
	}
	if (reports.readable) {
		let report = reports.readable();
		if (machine && flags.output !== void 0) {
			const name = machine.format === "sarif" ? "SARIF" : "JSON";
			report += `  ${import_picocolors.default.createColors(color).dim(`${name} report saved to ${flags.output}`)}
`;
		}
		if (animate) await reveal(io, report);
		else io.stdout(report);
	}
	return true;
}
function describeProgress(progress) {
	if (progress.stage === "searching") return `searching  ${count(progress.folders)} folders · ${count(progress.projects)} projects found`;
	return `scanning ${count(progress.done + 1)} of ${count(progress.total)}  ${progress.project}`;
}
/**
* `devsweep --help` lists the default command's argument and options too, since they work
* without naming the command. Commander shows only the program's own by default.
*/
function showDefaultCommandInHelp(program, command) {
	program.usage("[options] [path]").configureHelp({
		visibleArguments(cmd) {
			return Help.prototype.visibleArguments.call(this, cmd === program ? command : cmd);
		},
		visibleOptions(cmd) {
			const own = Help.prototype.visibleOptions.call(this, cmd);
			if (cmd !== program) return own;
			return [...Help.prototype.visibleOptions.call(this, command).filter((option) => option.long !== "--help"), ...own];
		}
	});
}
/** Captures a promise's result, so a failure can't go unhandled while we're busy animating. */
function settle(promise) {
	return promise.then((value) => ({
		ok: true,
		value
	}), (error) => ({
		ok: false,
		error
	}));
}
/** "." means little in a header; show the folder's name instead. */
function displayTarget(target) {
	return target === "." || target === "./" ? path.basename(process.cwd()) : target;
}
/** Prints the report a line at a time, finishing in about a fifth of a second however long it is. */
async function reveal(io, report, durationMs = 180) {
	const lines = report.replace(/\n$/, "").split("\n");
	const started = Date.now();
	let shown = 0;
	while (shown < lines.length) {
		const due = Math.ceil((Date.now() - started) / durationMs * lines.length);
		const until = Math.min(lines.length, Math.max(shown + 1, due));
		for (; shown < until; shown++) io.stdout(`${lines[shown]}\n`);
		if (shown < lines.length) await sleep(16);
	}
}
/** Problems with what the user asked for, shown as one line instead of a stack trace. */
function isSetupError(error) {
	return error instanceof ScanTargetError || error instanceof ConfigError;
}
function machineFormat(flags) {
	if (flags.sarif) return "sarif";
	if (flags.json) return "json";
}
async function formatMachine(format, result, readLines) {
	if (format === "json") return formatJson(result, VERSION);
	const repository = await findRepository(result.root);
	return formatSarif(result, {
		version: VERSION,
		pathFromRepoRoot: repository?.pathFromRoot,
		readLines
	});
}
/** Writes a report, creating missing folders. Returns what went wrong, if anything. */
async function saveReport(file, text) {
	try {
		await mkdir(path.dirname(path.resolve(file)), { recursive: true });
		await writeFile(file, text, "utf8");
		return;
	} catch (error) {
		return `Couldn't save the report to ${file}: ${errorMessage(error)}`;
	}
}
// src/action.ts
/** Inputs and defaults, matching action.yml. */
const DEFAULTS = {
	path: ".",
	"fail-on": "low",
	"sarif-file": "devsweep.sarif"
};
/**
* Runs devsweep as a GitHub Action and returns the exit code. GitHub passes each input as an
* INPUT_<NAME> environment variable (upper case, hyphens kept), and reads outputs from the file
* named by GITHUB_OUTPUT. The readable report goes to the job log, and SARIF to `sarif-file`.
*/
async function runAction(env, io) {
	const sarifFile = input(env, "sarif-file");
	const before = await modifiedTime(sarifFile);
	const code = await main([
		"scan",
		"--sarif",
		`--output=${sarifFile}`,
		`--fail-on=${input(env, "fail-on")}`,
		"--",
		input(env, "path")
	], {
		...io,
		env
	});
	const after = await modifiedTime(sarifFile);
	if (after !== void 0 && after !== before) await setOutput(env, "sarif-file", sarifFile);
	return code;
}
function input(env, name) {
	return env[`INPUT_${name.toUpperCase()}`]?.trim() || DEFAULTS[name];
}
/** Uses GitHub's multiline syntax with a random delimiter, so a value can't inject more outputs. */
async function setOutput(env, name, value) {
	const file = env.GITHUB_OUTPUT;
	if (!file) return;
	const delimiter = `ghadelimiter_${randomUUID()}`;
	await appendFile(file, `${name}<<${delimiter}\n${value}\n${delimiter}\n`, "utf8");
}
/** When the file last changed, in milliseconds, or undefined when it doesn't exist. */
async function modifiedTime(file) {
	try {
		return (await stat(file)).mtimeMs;
	} catch {
		return;
	}
}
// src/entry-point.ts
/**
* Runs an entry point (the CLI or the GitHub Action) with its output going to this process's
* stdout and stderr, then sets the process's exit code to the code it returns. A crash prints the
* stack trace and exits with EXIT_TOOL_ERROR. Left unhandled, it would exit with 1, which
* devsweep uses for "findings".
*/
function runEntryPoint(run, options) {
	run({
		...options,
		stdout: (text) => process.stdout.write(text),
		stderr: (text) => process.stderr.write(text)
	}).then((code) => {
		process.exitCode = code;
	}, (error) => {
		const detail = error instanceof Error ? error.stack ?? error.message : String(error);
		process.stderr.write(`devsweep: unexpected error\n${detail}\n`);
		process.exitCode = 2;
	});
}
// src/action-main.ts
runEntryPoint((io) => runAction(process.env, io), {
	color: false,
	interactive: false
});
export {};

/*
Bundled third-party packages and their licenses:

commander@15.0.0 (MIT)

(The MIT License)

Copyright (c) 2011 TJ Holowaychuk <tj@vision-media.ca>

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
'Software'), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

---

picocolors@1.1.1 (ISC)

ISC License

Copyright (c) 2021-2024 Oleksii Raspopov, Kostiantyn Denysov, Anton Verinov

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

yaml@2.9.1 (ISC)

Copyright Eemeli Aro <eemeli@gmail.com>

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
*/
