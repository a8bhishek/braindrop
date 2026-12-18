import type { LucideIcon } from "lucide-react";
import {
  Calendar,
  CheckSquare,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  StickyNote,
  Table2,
} from "lucide-react";

export type SlashInsertResult = {
  text: string;
  anchorOffset: number;
  headOffset?: number;
};

export type SlashCommandItem = {
  id: string;
  label: string;
  description: string;
  syntax: string;
  keywords: string[];
  icon: LucideIcon;
  apply: (isLineStart: boolean) => SlashInsertResult;
};

function lineOrNewlinePrefix(isLineStart: boolean, snippet: string) {
  return isLineStart ? snippet : `\n${snippet}`;
}

export const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: "h1",
    label: "Heading 1",
    description: "Large section heading",
    syntax: "#",
    keywords: ["h1", "heading1", "title", "heading"],
    icon: Heading1,
    apply: (isLineStart) => {
      const text = lineOrNewlinePrefix(isLineStart, "# ");
      return { text, anchorOffset: text.length };
    },
  },
  {
    id: "h2",
    label: "Heading 2",
    description: "Medium section heading",
    syntax: "##",
    keywords: ["h2", "heading2", "subtitle", "heading"],
    icon: Heading2,
    apply: (isLineStart) => {
      const text = lineOrNewlinePrefix(isLineStart, "## ");
      return { text, anchorOffset: text.length };
    },
  },
  {
    id: "h3",
    label: "Heading 3",
    description: "Small section heading",
    syntax: "###",
    keywords: ["h3", "heading3", "heading"],
    icon: Heading3,
    apply: (isLineStart) => {
      const text = lineOrNewlinePrefix(isLineStart, "### ");
      return { text, anchorOffset: text.length };
    },
  },
  {
    id: "todo",
    label: "Task List",
    description: "Checkbox to-do item",
    syntax: "- [ ]",
    keywords: ["todo", "task", "checkbox", "check"],
    icon: CheckSquare,
    apply: (isLineStart) => {
      const text = lineOrNewlinePrefix(isLineStart, "- [ ] ");
      return { text, anchorOffset: text.length };
    },
  },
  {
    id: "bullet",
    label: "Bullet List",
    description: "Unordered list item",
    syntax: "-",
    keywords: ["ul", "bullet", "list"],
    icon: List,
    apply: (isLineStart) => {
      const text = lineOrNewlinePrefix(isLineStart, "- ");
      return { text, anchorOffset: text.length };
    },
  },
  {
    id: "numbered",
    label: "Numbered List",
    description: "Ordered list item",
    syntax: "1.",
    keywords: ["ol", "numbered", "ordered", "list"],
    icon: ListOrdered,
    apply: (isLineStart) => {
      const text = lineOrNewlinePrefix(isLineStart, "1. ");
      return { text, anchorOffset: text.length };
    },
  },
  {
    id: "codeblock",
    label: "Code Block",
    description: "Fenced syntax-highlighted block",
    syntax: "```",
    keywords: ["code", "codeblock", "fence", "pre", "snippet"],
    icon: Code2,
    apply: (isLineStart) => {
      const prefix = isLineStart ? "" : "\n";
      const text = `${prefix}\`\`\`\n\n\`\`\``;
      return { text, anchorOffset: prefix.length + 3 };
    },
  },
  {
    id: "quote",
    label: "Blockquote",
    description: "Quoted text or callout",
    syntax: ">",
    keywords: ["quote", "blockquote", "callout"],
    icon: Quote,
    apply: (isLineStart) => {
      const text = lineOrNewlinePrefix(isLineStart, "> ");
      return { text, anchorOffset: text.length };
    },
  },
  {
    id: "table",
    label: "Table",
    description: "2-column Markdown table",
    syntax: "| | |",
    keywords: ["table", "grid", "columns"],
    icon: Table2,
    apply: (isLineStart) => {
      const prefix = isLineStart ? "" : "\n";
      const text = `${prefix}| Column 1 | Column 2 |\n| --- | --- |\n|  |  |`;
      return {
        text,
        anchorOffset: prefix.length + 2,
        headOffset: prefix.length + 10,
      };
    },
  },
  {
    id: "divider",
    label: "Divider",
    description: "Horizontal separator line",
    syntax: "---",
    keywords: ["hr", "divider", "line", "rule", "separator"],
    icon: Minus,
    apply: (isLineStart) => {
      const text = lineOrNewlinePrefix(isLineStart, "---\n");
      return { text, anchorOffset: text.length };
    },
  },
  {
    id: "link",
    label: "Link",
    description: "Markdown hyperlink",
    syntax: "[text](url)",
    keywords: ["link", "url", "href"],
    icon: Link2,
    apply: () => ({
      text: "[title](https://)",
      anchorOffset: 1,
      headOffset: 6,
    }),
  },
  {
    id: "inline-code",
    label: "Inline Code",
    description: "Monospace code span",
    syntax: "`code`",
    keywords: ["inline", "mono", "backtick", "code"],
    icon: StickyNote,
    apply: () => ({
      text: "``",
      anchorOffset: 1,
    }),
  },
  {
    id: "date",
    label: "Today's Date",
    description: "Insert ISO date (YYYY-MM-DD)",
    syntax: "YYYY-MM-DD",
    keywords: ["date", "today", "now"],
    icon: Calendar,
    apply: () => {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const dd = String(now.getDate()).padStart(2, "0");
      const dateStr = `${yyyy}-${mm}-${dd}`;
      return { text: dateStr, anchorOffset: dateStr.length };
    },
  },
];

export function filterSlashCommands(query: string): SlashCommandItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return SLASH_COMMANDS;

  const exactOrPrefix: SlashCommandItem[] = [];
  const contains: SlashCommandItem[] = [];

  for (const item of SLASH_COMMANDS) {
    const label = item.label.toLowerCase();
    const keywordMatch = item.keywords.some((k) => k.startsWith(q));
    if (label.startsWith(q) || keywordMatch || item.id === q) {
      exactOrPrefix.push(item);
    } else if (
      label.includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.includes(q))
    ) {
      contains.push(item);
    }
  }

  return [...exactOrPrefix, ...contains];
}
