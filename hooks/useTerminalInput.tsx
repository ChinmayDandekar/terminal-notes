import { CARET_LOGO, HELP_TEXT } from "@/lib/constants";
import { useEffect, useRef, useState } from "react";

type OutputLine = {
  type: "text" | "ascii" | "input";
  content: string;
};

const COMMANDS = [":help", ":about", ":clear", ":note"];

type ParsedCommand = {
  raw: string;
  command: string;
  args: string[];
  flags: Record<string, string | boolean>;
};

export function parseCommand(input: string): ParsedCommand | null {
  if (!input.startsWith(":")) return null;

  const raw = input.trim();

  // split by spaces (v1 — quoted args later)
  const tokens = raw.slice(1).split(/\s+/);

  const command = tokens[0] ?? "";
  const args: string[] = [];
  const flags: Record<string, string | boolean> = {};

  for (let i = 1; i < tokens.length; i++) {
    const token = tokens[i];

    // --flag or --flag=value
    if (token.startsWith("--")) {
      const [key, value] = token.slice(2).split("=");

      flags[key] = value ?? true;
      continue;
    }

    // -abc → a,b,c
    if (token.startsWith("-") && token.length > 2) {
      token
        .slice(1)
        .split("")
        .forEach((f) => {
          flags[f] = true;
        });
      continue;
    }

    // -f
    if (token.startsWith("-")) {
      flags[token.slice(1)] = true;
      continue;
    }

    args.push(token);
  }

  return {
    raw,
    command,
    args,
    flags,
  };
}

type Note = {
  id: number;
  text: string;
  createdAt: number;
};

type EditorState = {
  id: string;
  title: string;
  content: string;
  date: number;
};

export function useTerminalInput() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [value, setValue] = useState("");
  const [cursorIndex, setCursorIndex] = useState(0);
  const [isBlinking, setIsBlinking] = useState(true);
  const [output, setOutput] = useState<OutputLine[]>([]);

  // Command History
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [draftValue, setDraftValue] = useState<string | null>(null);

  // AutoComplete
  const [autocompleteMatches, setAutocompleteMatches] = useState<string[]>([]);
  const [autocompleteIndex, setAutocompleteIndex] = useState(0);
  const [autocompletePrefix, setAutocompletePrefix] = useState<string | null>(
    null,
  );

  // Notes
  const [notes, setNotes] = useState<Note[]>(() => {
    if (typeof window === "undefined") return [];
    const saved = localStorage.getItem("caret-notes");
    return saved ? JSON.parse(saved) : [];
  });

  // Terminal Modes
  const [mode, setMode] = useState<"terminal" | "note-editor">("terminal");
  const [editor, setEditor] = useState<EditorState | null>(null);

  useEffect(() => {
    localStorage.setItem("caret-notes", JSON.stringify(notes));
  }, [notes]);

  const focus = () => inputRef.current?.focus();
  const isWordChar = (c: string) => /[a-zA-Z0-9_]/.test(c);
  const resetAutocomplete = () => {
    setAutocompleteMatches([]);
    setAutocompleteIndex(0);
    setAutocompletePrefix(null);
  };

  const getGhostText = () => {
    if (!value.startsWith(":")) return "";
    if (!value) return "";

    const match = COMMANDS.find((cmd) => cmd.startsWith(value));

    if (!match || match === value) return "";

    return match.slice(value.length);
  };

  const ghostText = getGhostText();

  const truncate = (str: string, len: number) =>
    str.length > len ? str.slice(0, len) + "…" : str;

  const printError = (msg: string) =>
    setOutput((o) => [...o, { type: "text", content: `Error: ${msg}` }]);

  function handleNote(cmd: ParsedCommand) {
    const sub = cmd.args[0];

    switch (sub) {
      case "create": {
        const title = cmd.args.join(" ");

        if (!title) {
          printError("Usage: :note create <title>");
          return;
        }

        const draft: EditorState = {
          id: Math.random().toString(36).slice(2, 8),
          title,
          content: "",
          date: Date.now(),
        };

        setEditor(draft);
        setMode("note-editor");

        setOutput((o) => [
          ...o,
          { type: "ascii", content: `--- NOTE: ${title} ---` },
          {
            type: "text",
            content:
              "Type your content below.\nUse :note save to save, :note cancel to discard.\n",
          },
        ]);

        setValue("");
        setCursorIndex(0);
        break;
      }

      case "list": {
        if (notes.length === 0) {
          setOutput((o) => [...o, { type: "text", content: "No notes yet" }]);
          return;
        }

        setOutput((o: OutputLine[]) => [
          ...o,
          ...notes.map(
            (n) =>
              ({
                type: "text",
                content: `#${n.id}  ${truncate(n.text, 40)}`,
              }) as OutputLine,
          ),
        ]);
        break;
      }

      case "show": {
        const id = Number(cmd.args[1]);
        const note = notes.find((n) => n.id === id);

        if (!note) {
          printError(`Note ${id} not found`);
          return;
        }

        setOutput((o) => [
          ...o,
          { type: "text", content: `#${note.id}` },
          { type: "text", content: note.text },
        ]);
        break;
      }

      case "delete": {
        const id = Number(cmd.args[1]);

        if (!id) {
          printError("Usage: :note delete <id>");
          return;
        }

        setNotes((n) => n.filter((note) => note.id !== id));

        setOutput((o) => [
          ...o,
          { type: "text", content: `✓ Deleted note ${id}` },
        ]);
        break;
      }

      case "clear": {
        setNotes([]);
        setOutput((o) => [
          ...o,
          { type: "text", content: "✓ All notes cleared" },
        ]);
        break;
      }

      default:
        setOutput((o) => [
          ...o,
          { type: "text", content: "Usage:" },
          { type: "text", content: ":note add <text>" },
          { type: "text", content: ":note list" },
          { type: "text", content: ":note show <id>" },
          { type: "text", content: ":note delete <id>" },
        ]);
    }
  }

  const runCommand = (value: string) => {
    const parsed = parseCommand(value.trim());

    if (!parsed) return;

    switch (parsed.command) {
      case "about":
        setOutput((o) => [
          ...o,
          {
            type: "ascii",
            content: CARET_LOGO,
          },
          {
            type: "text",
            content: "Local-first notes. Cursor-first thinking.",
          },
        ]);
        break;

      case "help":
        setOutput((o) => [
          ...o,
          {
            type: "text",
            content: HELP_TEXT,
          },
        ]);
        break;

      case "clear":
        setOutput([]);
        break;

      case "new":
        break;

      case "note":
        handleNote(parsed);
        break;

      default:
        setOutput((o) => [
          ...o,
          {
            type: "text",
            content: `Unknown command: ${parsed.command}`,
          },
        ]);
    }
  };

  /* pause blinking while typing or moving cursor */
  useEffect(() => {
    // setIsBlinking(false);
    const t = setTimeout(() => setIsBlinking(true), 600);
    return () => clearTimeout(t);
  }, [value, cursorIndex]);

  useEffect(() => {
    window.addEventListener("click", () => focus());
    return () => {
      window.removeEventListener("click", () => focus());
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case "ArrowLeft":
        e.preventDefault();
        resetAutocomplete();
        setCursorIndex((i) => Math.max(0, i - 1));
        break;
      case "ArrowRight":
        e.preventDefault();
        resetAutocomplete();
        setCursorIndex((i) => Math.min(value.length, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        resetAutocomplete();
        if (history.length === 0) break;

        // first time pressing ↑
        if (historyIndex === null) {
          setDraftValue(value);
          const lastIndex = history.length - 1;
          setHistoryIndex(lastIndex);
          setValue(history[lastIndex]);
          setCursorIndex(history[lastIndex].length);
          break;
        }

        // move up
        if (historyIndex > 0) {
          const nextIndex = historyIndex - 1;
          setHistoryIndex(nextIndex);
          setValue(history[nextIndex]);
          setCursorIndex(history[nextIndex].length);
        }
        break;
      case "ArrowDown":
        e.preventDefault();
        resetAutocomplete();
        if (historyIndex === null) break;

        // move down
        if (historyIndex < history.length - 1) {
          const nextIndex = historyIndex + 1;
          setHistoryIndex(nextIndex);
          setValue(history[nextIndex]);
          setCursorIndex(history[nextIndex].length);
          break;
        }

        // reached end → restore draft
        setHistoryIndex(null);
        setValue(draftValue ?? "");
        setCursorIndex((draftValue ?? "").length);
        setDraftValue(null);
        break;
      case "Backspace":
        e.preventDefault();

        if (cursorIndex === 0) break;

        // CTRL + Backspace → delete previous word
        if (e.ctrlKey || e.metaKey) {
          let i = cursorIndex - 1;

          // 1️⃣ skip trailing spaces
          while (i >= 0 && !isWordChar(value[i])) i--;

          // 2️⃣ delete until word boundary
          while (i >= 0 && isWordChar(value[i])) i--;

          const deleteFrom = i + 1;

          setValue(value.slice(0, deleteFrom) + value.slice(cursorIndex));
          setCursorIndex(deleteFrom);
          break;
        }

        // Normal Backspace → delete single char
        setValue(value.slice(0, cursorIndex - 1) + value.slice(cursorIndex));
        setCursorIndex(cursorIndex - 1);
        break;
      case "Delete":
        e.preventDefault();
        setValue(value.slice(0, cursorIndex) + value.slice(cursorIndex + 1));
        break;
      case "Enter":
        e.preventDefault();

        if (!value.trim()) break;
        // Add input to history
        setHistory((h) => [...h.slice(-49), value]);
        setHistoryIndex(null);
        setDraftValue(null);

        console.log(history);

        // 1️⃣ echo input
        setOutput((o) => [...o, { type: "input", content: value }]);

        if (value.startsWith(":")) {
          runCommand(value);
        } else {
          setOutput((o) => [...o, { type: "text", content: value }]);
        }

        setValue("");
        setCursorIndex(0);
        break;

      case "Tab":
        e.preventDefault();

        // only autocomplete commands
        if (!value.startsWith(":")) break;

        // first Tab
        if (autocompletePrefix === null) {
          const prefix = value;
          const matches = COMMANDS.filter((cmd) => cmd.startsWith(prefix));

          if (matches.length === 0) break;

          setAutocompletePrefix(prefix);
          setAutocompleteMatches(matches);
          setAutocompleteIndex(0);

          setValue(matches[0]);
          setCursorIndex(matches[0].length);
          break;
        }

        if (ghostText) {
          setValue(value + ghostText);
          setCursorIndex(value.length + ghostText.length);
          resetAutocomplete();
          break;
        }

        // cycle matches
        const nextIndex = (autocompleteIndex + 1) % autocompleteMatches.length;

        setAutocompleteIndex(nextIndex);
        const nextValue = autocompleteMatches[nextIndex];

        setValue(nextValue);
        setCursorIndex(nextValue.length);
        break;

      default:
        setHistoryIndex(null);
        setDraftValue(null);
        resetAutocomplete();
        if (e.key.length === 1) {
          e.preventDefault();
          setValue(
            value.slice(0, cursorIndex) + e.key + value.slice(cursorIndex),
          );
          setCursorIndex(cursorIndex + 1);
        }
        break;
    }
  };

  return {
    /* state */
    value,
    cursorIndex,
    isBlinking,
    output,
    ghostText,

    /* refs */
    inputRef,

    /* actions */
    focus,
    onKeyDown,
    setValue,
    setCursorIndex,
  };
}
