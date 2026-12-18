"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cssLanguage } from "@codemirror/lang-css";
import { htmlLanguage } from "@codemirror/lang-html";
import {
  javascriptLanguage,
  jsxLanguage,
  tsxLanguage,
  typescriptLanguage,
} from "@codemirror/lang-javascript";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import {
  HighlightStyle,
  type Language,
  StreamLanguage,
  syntaxHighlighting,
  syntaxTree,
} from "@codemirror/language";
import {
  Compartment,
  EditorSelection,
  type EditorState,
  Prec,
  RangeSetBuilder,
} from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  keymap,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { useTheme } from "@/components/ThemeProvider";
import MarkdownPreview from "./MarkdownPreview";
import {
  filterSlashCommands,
  type SlashCommandItem,
} from "./slash-commands";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), {
  ssr: false,
  loading: () => (
    <div className="h-full px-8 py-6 text-xs text-bd-text-faint font-mono">
      Loading editor...
    </div>
  ),
});

const SQL_KEYWORDS = new Set([
  "SELECT",
  "FROM",
  "WHERE",
  "INSERT",
  "INTO",
  "VALUES",
  "UPDATE",
  "SET",
  "DELETE",
  "CREATE",
  "ALTER",
  "DROP",
  "TABLE",
  "INDEX",
  "ON",
  "JOIN",
  "LEFT",
  "RIGHT",
  "INNER",
  "OUTER",
  "FULL",
  "CROSS",
  "AS",
  "AND",
  "OR",
  "NOT",
  "NULL",
  "IS",
  "IN",
  "EXISTS",
  "BETWEEN",
  "LIKE",
  "ILIKE",
  "BEGIN",
  "COMMIT",
  "ROLLBACK",
  "TRANSACTION",
  "FOR",
  "LOCK",
  "SHARE",
  "NOWAIT",
  "SKIP",
  "LOCKED",
  "RETURNING",
  "ORDER",
  "GROUP",
  "BY",
  "HAVING",
  "LIMIT",
  "OFFSET",
  "DISTINCT",
  "CASE",
  "WHEN",
  "THEN",
  "ELSE",
  "END",
  "PRIMARY",
  "KEY",
  "REFERENCES",
  "UNIQUE",
  "DEFAULT",
  "CONSTRAINT",
  "IF",
  "WITH",
  "UNION",
  "ALL",
  "COUNT",
  "SUM",
  "AVG",
  "MIN",
  "MAX",
]);

const SQL_TYPES = new Set([
  "INT",
  "INTEGER",
  "BIGINT",
  "SMALLINT",
  "TEXT",
  "VARCHAR",
  "CHAR",
  "BOOLEAN",
  "BOOL",
  "TIMESTAMP",
  "TIMESTAMPTZ",
  "DATE",
  "UUID",
  "JSON",
  "JSONB",
  "FLOAT",
  "NUMERIC",
  "DECIMAL",
  "VECTOR",
]);

const sqlLanguage = StreamLanguage.define<{ inComment: boolean }>({
  startState: () => ({ inComment: false }),
  token(stream, state) {
    if (state.inComment) {
      if (stream.match(/^[\s\S]*?\*\//)) {
        state.inComment = false;
      } else {
        stream.skipToEnd();
      }
      return "comment";
    }
    if (stream.eatSpace()) return null;
    if (stream.match(/^--.*/)) return "comment";
    if (stream.match(/^\/\*/)) {
      if (!stream.match(/^[\s\S]*?\*\//)) {
        state.inComment = true;
      }
      return "comment";
    }
    if (stream.match(/^'(?:''|[^'])*'/)) return "string";
    if (stream.match(/^"(?:""|[^"])*"/)) return "string";
    if (stream.match(/^\$\d+/)) return "number";
    if (stream.match(/^\d+(?:\.\d+)?/)) return "number";
    if (stream.match(/^(TRUE|FALSE)\b/i)) return "bool";
    if (stream.match(/^[A-Za-z_][A-Za-z0-9_]*/)) {
      const upper = stream.current().toUpperCase();
      if (SQL_KEYWORDS.has(upper)) return "keyword";
      if (SQL_TYPES.has(upper)) return "typeName";
      return "variableName";
    }
    if (stream.match(/^[=<>!+\-*/%|]+/)) return "operator";
    if (stream.match(/^[(),.;[\]]+/)) return "punctuation";
    stream.next();
    return null;
  },
});

const SHELL_KEYWORDS = new Set([
  "if",
  "then",
  "else",
  "elif",
  "fi",
  "for",
  "in",
  "do",
  "done",
  "while",
  "case",
  "esac",
  "export",
  "local",
  "return",
  "exit",
  "cd",
  "echo",
  "bun",
  "npm",
  "npx",
  "git",
  "docker",
  "curl",
  "ls",
  "mkdir",
  "rm",
  "cp",
  "mv",
  "cat",
]);

const shellLanguage = StreamLanguage.define({
  token(stream) {
    if (stream.eatSpace()) return null;
    if (stream.match(/^#.*/)) return "comment";
    if (stream.match(/^"(?:\\.|[^"\\])*"/) || stream.match(/^'[^']*'/)) {
      return "string";
    }
    if (stream.match(/^\$(?:\{[^}]+\}|[A-Za-z0-9_]+)/)) return "variableName";
    if (stream.match(/^--?[A-Za-z0-9-]+/)) return "operator";
    if (stream.match(/^[A-Za-z_][A-Za-z0-9_-]*/)) {
      return SHELL_KEYWORDS.has(stream.current()) ? "keyword" : "variableName";
    }
    if (stream.match(/^\d+/)) return "number";
    if (stream.match(/^[|&;<>()[\]{}=]+/)) return "operator";
    stream.next();
    return null;
  },
});

function resolveCodeLanguage(info: string): Language | null {
  const lang = info.trim().toLowerCase().split(/\s+/)[0];
  switch (lang) {
    case "js":
    case "javascript":
    case "mjs":
    case "cjs":
    case "json":
    case "jsonc":
      return javascriptLanguage;
    case "jsx":
      return jsxLanguage;
    case "ts":
    case "typescript":
    case "mts":
    case "cts":
      return typescriptLanguage;
    case "tsx":
      return tsxLanguage;
    case "css":
    case "scss":
      return cssLanguage;
    case "html":
    case "xml":
    case "svg":
      return htmlLanguage;
    case "sql":
    case "postgres":
    case "postgresql":
    case "psql":
    case "mysql":
    case "sqlite":
      return sqlLanguage;
    case "sh":
    case "bash":
    case "zsh":
    case "shell":
      return shellLanguage;
    case "md":
    case "markdown":
      return markdownLanguage;
    default:
      return null;
  }
}

const markdownHighlightStyle = HighlightStyle.define([
  { tag: tags.list, class: "cm-md-list" },
  { tag: tags.heading, class: "cm-md-heading" },
  { tag: tags.heading1, class: "cm-md-h1" },
  { tag: tags.heading2, class: "cm-md-h2" },
  { tag: tags.heading3, class: "cm-md-h3" },
  { tag: [tags.heading4, tags.heading5, tags.heading6], class: "cm-md-h4" },
  { tag: tags.quote, class: "cm-md-quote" },
  { tag: tags.strong, class: "cm-md-strong" },
  { tag: tags.emphasis, class: "cm-md-emphasis" },
  { tag: tags.strikethrough, class: "cm-md-strike" },
  { tag: tags.link, class: "cm-md-link" },
  { tag: tags.url, class: "cm-md-url" },
  { tag: tags.monospace, class: "cm-md-monospace" },
  { tag: tags.labelName, class: "cm-md-label" },
  { tag: tags.atom, class: "cm-md-atom" },
  { tag: tags.contentSeparator, class: "cm-md-hr" },
  { tag: tags.processingInstruction, class: "cm-md-mark" },
  { tag: tags.keyword, class: "cm-md-keyword" },
  { tag: [tags.string, tags.inserted], class: "cm-md-string" },
  { tag: [tags.number, tags.bool], class: "cm-md-number" },
  {
    tag: [tags.function(tags.variableName), tags.function(tags.propertyName)],
    class: "cm-md-function",
  },
  { tag: [tags.typeName, tags.className, tags.namespace], class: "cm-md-type" },
  { tag: [tags.comment, tags.meta], class: "cm-md-comment" },
  {
    tag: [tags.variableName, tags.propertyName, tags.attributeName],
    class: "cm-md-var",
  },
  {
    tag: [
      tags.operator,
      tags.tagName,
      tags.deleted,
      tags.escape,
      tags.character,
    ],
    class: "cm-md-operator",
  },
  {
    tag: [tags.punctuation, tags.bracket, tags.separator],
    class: "cm-md-punct",
  },
]);

const slashKeymapCompartment = new Compartment();

const completedTaskMark = Decoration.mark({ class: "cm-md-task-done" });

function buildCompletedTaskDecorations(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const tree = syntaxTree(view.state);
  let lastTo = -1;

  for (const { from, to } of view.visibleRanges) {
    tree.iterate({
      from,
      to,
      enter(node) {
        if (node.name !== "Task") return;
        const marker = node.node.getChild("TaskMarker");
        if (!marker) return;
        const markerText = view.state.doc.sliceString(marker.from, marker.to);
        if (markerText !== "[x]" && markerText !== "[X]") return;
        if (marker.to >= lastTo && marker.to < node.to) {
          builder.add(marker.to, node.to, completedTaskMark);
          lastTo = node.to;
        }
      },
    });
  }

  return builder.finish();
}

const completedTaskPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = buildCompletedTaskDecorations(view);
    }

    update(update: ViewUpdate) {
      if (
        update.docChanged ||
        update.viewportChanged ||
        syntaxTree(update.state) !== syntaxTree(update.startState)
      ) {
        this.decorations = buildCompletedTaskDecorations(update.view);
      }
    }
  },
  {
    decorations: (plugin) => plugin.decorations,
  },
);

export type EditorMode = "edit" | "split" | "preview";

type SlashMenuState = {
  from: number;
  to: number;
  query: string;
  isLineStart: boolean;
  left: number;
  top: number;
  bottom: number;
  above: boolean;
};

const BLOCKED_SLASH_NODES = new Set([
  "FencedCode",
  "CodeBlock",
  "InlineCode",
  "CodeText",
  "URL",
  "Link",
]);

function isInsideBlockedSyntax(state: EditorState, pos: number): boolean {
  let node: ReturnType<ReturnType<typeof syntaxTree>["resolveInner"]> | null =
    syntaxTree(state).resolveInner(pos, -1);
  while (node) {
    if (BLOCKED_SLASH_NODES.has(node.name)) {
      return true;
    }
    node = node.parent;
  }
  return false;
}

function detectSlashContext(state: EditorState) {
  const sel = state.selection.main;
  if (!sel.empty) return null;
  if (isInsideBlockedSyntax(state, sel.head)) return null;

  const line = state.doc.lineAt(sel.head);
  const beforeCursor = line.text.slice(0, sel.head - line.from);
  const match = beforeCursor.match(/(?:^|\s)(\/([^\s]*))$/);
  if (!match) return null;

  const token = match[1];
  const query = match[2] ?? "";
  const from = sel.head - token.length;
  const to = sel.head;
  const isLineStart = line.text.slice(0, from - line.from).trim().length === 0;

  return { from, to, query, isLineStart };
}

type NoteEditorProps = {
  value: string;
  onChange: (nextValue: string) => void;
  mode: EditorMode;
};

export default function NoteEditor({ value, onChange, mode }: NoteEditorProps) {
  const { theme } = useTheme();
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const slashMenuElRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const dismissedFromRef = useRef<number | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [slashMenu, setSlashMenu] = useState<SlashMenuState | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const filteredCommands = useMemo(
    () => (slashMenu ? filterSlashCommands(slashMenu.query) : []),
    [slashMenu],
  );

  const activeIndex =
    filteredCommands.length > 0 ? selectedIndex % filteredCommands.length : 0;

  useEffect(() => {
    if (!slashMenu) return;
    itemRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [slashMenu, activeIndex]);

  const applySlashCommand = useCallback(
    (item: SlashCommandItem, menu: SlashMenuState) => {
      const view = viewRef.current;
      if (!view) return;

      const result = item.apply(menu.isLineStart);
      const anchor = menu.from + result.anchorOffset;
      const head =
        result.headOffset !== undefined
          ? menu.from + result.headOffset
          : anchor;

      dismissedFromRef.current = null;
      setSlashMenu(null);
      setSelectedIndex(0);

      view.dispatch({
        changes: {
          from: menu.from,
          to: menu.to,
          insert: result.text,
        },
        selection: EditorSelection.range(anchor, head),
      });
      view.focus();
    },
    [],
  );

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    if (!slashMenu) {
      view.dispatch({ effects: slashKeymapCompartment.reconfigure([]) });
      return;
    }

    const activeMenu = slashMenu;
    const itemCount = filteredCommands.length;
    const chosen = filteredCommands[activeIndex];

    view.dispatch({
      effects: slashKeymapCompartment.reconfigure(
        Prec.highest(
          keymap.of([
            {
              key: "ArrowDown",
              run: () => {
                if (itemCount === 0) return false;
                setSelectedIndex((prev) => (prev + 1) % itemCount);
                return true;
              },
            },
            {
              key: "ArrowUp",
              run: () => {
                if (itemCount === 0) return false;
                setSelectedIndex((prev) => (prev - 1 + itemCount) % itemCount);
                return true;
              },
            },
            {
              key: "Enter",
              run: () => {
                if (!chosen) return false;
                applySlashCommand(chosen, activeMenu);
                return true;
              },
            },
            {
              key: "Tab",
              run: () => {
                if (!chosen) return false;
                applySlashCommand(chosen, activeMenu);
                return true;
              },
            },
            {
              key: "Escape",
              run: () => {
                dismissedFromRef.current = activeMenu.from;
                setSlashMenu(null);
                return true;
              },
            },
          ]),
        ),
      ),
    });
  }, [slashMenu, filteredCommands, activeIndex, applySlashCommand]);

  const syncSlashMenu = useCallback((update: ViewUpdate) => {
    if (!update.docChanged && !update.selectionSet) return;

    if (update.docChanged) {
      dismissedFromRef.current = null;
    }

    const ctx = detectSlashContext(update.state);
    if (!ctx) {
      dismissedFromRef.current = null;
      setSlashMenu(null);
      return;
    }

    if (dismissedFromRef.current === ctx.from) {
      setSlashMenu(null);
      return;
    }

    const coords = update.view.coordsAtPos(ctx.from);
    const box = editorContainerRef.current?.getBoundingClientRect();
    if (!coords || !box) {
      setSlashMenu(null);
      return;
    }

    const menuWidth = 280;
    const menuMaxHeight = 276;
    const left = Math.max(
      12,
      Math.min(coords.left - box.left, Math.max(12, box.width - menuWidth - 12)),
    );
    const spaceBelow = Math.min(box.bottom, window.innerHeight) - coords.bottom;
    const spaceAbove = coords.top - Math.max(box.top, 0);
    const above = spaceBelow < menuMaxHeight && spaceAbove > spaceBelow;

    setSlashMenu((prev) => {
      if (!prev || prev.query !== ctx.query || prev.from !== ctx.from) {
        setSelectedIndex(0);
      }
      return {
        ...ctx,
        left,
        top: coords.bottom - box.top + 6,
        bottom: box.bottom - coords.top + 6,
        above,
      };
    });
  }, []);

  const extensions = useMemo(
    () => [
      markdown({ base: markdownLanguage, codeLanguages: resolveCodeLanguage }),
      syntaxHighlighting(markdownHighlightStyle),
      completedTaskPlugin,
      EditorView.lineWrapping,
      slashKeymapCompartment.of([]),
      EditorView.theme(
        {
          "&": {
            backgroundColor: "transparent",
            color: "var(--bd-text)",
            height: "100%",
            fontSize: "0.9375rem",
          },
          ".cm-scroller": {
            fontFamily: "var(--font-geist-mono), monospace",
            lineHeight: "1.75",
          },
          ".cm-content": {
            padding: "20px 36px 48px 16px",
            caretColor: "var(--bd-accent)",
          },
          ".cm-cursor, .cm-dropCursor": {
            borderLeftColor: "var(--bd-accent)",
            borderLeftWidth: "2px",
          },
          "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
            {
              backgroundColor: "var(--bd-accent-soft)",
            },
          ".cm-gutters": {
            backgroundColor: "transparent",
            borderRight: "none",
            color: "var(--bd-text-faint)",
            paddingLeft: "18px",
          },
          ".cm-lineNumbers .cm-gutterElement": {
            minWidth: "24px",
            paddingRight: "14px",
            opacity: "0.75",
          },
          ".cm-activeLine": {
            backgroundColor: "transparent",
          },
          ".cm-activeLineGutter": {
            backgroundColor: "transparent",
            color: "var(--bd-text-muted)",
          },
          "&.cm-focused": {
            outline: "none",
          },
        },
        { dark: theme === "dark" },
      ),
    ],
    [theme],
  );

  const showEditor = mode === "edit" || mode === "split";
  const showPreview = mode === "preview" || mode === "split";

  return (
    <div
      className={`flex-1 min-h-0 grid bg-bd-editor ${
        mode === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
      }`}
    >
      {showEditor && (
        <div
          ref={editorContainerRef}
          onScrollCapture={(e) => {
            if (!slashMenuElRef.current?.contains(e.target as Node)) {
              setSlashMenu(null);
            }
          }}
          onBlur={(e) => {
            if (!editorContainerRef.current?.contains(e.relatedTarget as Node)) {
              setSlashMenu(null);
            }
          }}
          className={`bd-codemirror relative h-full min-h-0 overflow-hidden bg-bd-editor ${
            mode === "split"
              ? "border-b lg:border-b-0 lg:border-r border-bd-border"
              : ""
          }`}
        >
          <CodeMirror
            className="h-full"
            value={value}
            height="100%"
            theme="none"
            extensions={extensions}
            placeholder="Just start typing in Markdown, or press / for commands..."
            basicSetup={{
              lineNumbers: true,
              foldGutter: false,
              highlightActiveLineGutter: false,
              highlightActiveLine: false,
              autocompletion: false,
            }}
            onCreateEditor={(view) => {
              viewRef.current = view;
            }}
            onUpdate={syncSlashMenu}
            onChange={(nextValue) => onChange(nextValue)}
          />

          {slashMenu && (
            <div
              ref={slashMenuElRef}
              role="listbox"
              aria-label="Markdown commands"
              style={{
                left: `${slashMenu.left}px`,
                ...(slashMenu.above
                  ? { bottom: `${slashMenu.bottom}px` }
                  : { top: `${slashMenu.top}px` }),
              }}
              className="absolute z-30 w-70 rounded-xl border border-bd-border bg-bd-surface shadow-2xl overflow-hidden"
            >
              <div className="px-2.5 py-1.5 border-b border-bd-border flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-bd-text-faint">
                <span>Insert Block</span>
                {slashMenu.query && (
                  <span className="font-mono normal-case text-bd-accent">
                    /{slashMenu.query}
                  </span>
                )}
              </div>

              {filteredCommands.length === 0 ? (
                <p className="px-3 py-2.5 text-xs text-bd-text-faint">
                  No matching commands
                </p>
              ) : (
                <div className="max-h-60 overflow-y-auto p-1">
                  {filteredCommands.map((item, idx) => {
                    const Icon = item.icon;
                    const isActive = idx === activeIndex;

                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          itemRefs.current[idx] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          applySlashCommand(item, slashMenu);
                        }}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg text-left cursor-pointer transition-colors ${
                          isActive
                            ? "bg-bd-active-row text-bd-text"
                            : "text-bd-text-muted hover:bg-bd-surface-hover/70"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 ${
                              isActive
                                ? "border-bd-accent/40 bg-bd-accent-soft text-bd-accent"
                                : "border-bd-border bg-bd-editor text-bd-text-muted"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-bd-text truncate">
                              {item.label}
                            </p>
                            <p className="text-[11px] text-bd-text-faint truncate">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        <kbd className="text-[10px] font-mono text-bd-text-faint bg-bd-editor border border-bd-border rounded px-1.5 py-0.5 shrink-0">
                          {item.syntax}
                        </kbd>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showPreview && (
        <div className="h-full min-h-0 overflow-y-auto px-6 md:px-9 py-6 bg-bd-editor">
          <div className={mode === "preview" ? "max-w-3xl" : ""}>
            <MarkdownPreview content={value} onChange={onChange} />
          </div>
        </div>
      )}
    </div>
  );
}
