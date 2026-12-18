"use client";

import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { Check, Copy } from "lucide-react";
import Markdown, { type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

type HastElement = NonNullable<ExtraProps["node"]>;

type TaskItemContextValue = {
  isChecked: boolean;
  interactive: boolean;
  onToggle?: () => void;
};

const TaskItemContext = createContext<TaskItemContextValue | null>(null);

function isCheckboxElement(node: HastElement): boolean {
  return (
    node.tagName === "input" && node.properties?.type === "checkbox"
  );
}

function getHastTaskChecked(node?: HastElement): boolean | null {
  if (!node) return null;

  for (const child of node.children) {
    if (child.type !== "element") continue;

    if (isCheckboxElement(child)) {
      return Boolean(child.properties?.checked);
    }
    if (child.tagName === "p") {
      for (const grandChild of child.children) {
        if (grandChild.type === "element" && isCheckboxElement(grandChild)) {
          return Boolean(grandChild.properties?.checked);
        }
      }
    }
  }

  return null;
}

export function toggleTaskAtOffset(
  markdown: string,
  offset: number,
): string | null {
  if (offset < 0 || offset >= markdown.length) return null;

  const rest = markdown.slice(offset);
  const match = rest.match(/^((?:[-*+]|\d+[.)])[ \t]+\[)([ xX])(\])/);
  if (!match) return null;

  const nextMark = match[2] === " " ? "x" : " ";
  return (
    markdown.slice(0, offset) +
    match[1] +
    nextMark +
    match[3] +
    rest.slice(match[0].length)
  );
}

function CodeBlockPre({
  children,
  ...props
}: ComponentPropsWithoutRef<"pre">) {
  const preRef = useRef<HTMLPreElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    const codeText =
      preRef.current?.querySelector("code")?.textContent ??
      preRef.current?.textContent ??
      "";
    if (!codeText) return;

    try {
      await navigator.clipboard.writeText(codeText.replace(/\n$/, ""));
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  return (
    <div className="bd-code-wrap relative group">
      <pre ref={preRef} {...props}>
        {children}
      </pre>
      <button
        type="button"
        onClick={() => void handleCopy()}
        title={copied ? "Copied!" : "Copy code"}
        aria-label={copied ? "Code copied" : "Copy code"}
        className={`absolute top-2.5 right-2.5 p-1.5 rounded-md border border-bd-border bg-bd-surface/90 hover:bg-bd-surface-hover cursor-pointer transition-opacity ${
          copied
            ? "opacity-100 text-emerald-400"
            : "opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 text-bd-text-muted hover:text-bd-text"
        }`}
      >
        {copied ? (
          <Check className="w-3.5 h-3.5" />
        ) : (
          <Copy className="w-3.5 h-3.5" />
        )}
      </button>
    </div>
  );
}

function TaskCheckbox({
  type,
  checked,
  disabled,
  className = "",
  ...props
}: ComponentPropsWithoutRef<"input">) {
  const taskCtx = useContext(TaskItemContext);

  if (type !== "checkbox") {
    return <input type={type} checked={checked} disabled={disabled} className={className} {...props} />;
  }

  if (taskCtx?.interactive && taskCtx.onToggle) {
    return (
      <input
        type="checkbox"
        checked={taskCtx.isChecked}
        onChange={taskCtx.onToggle}
        className={`cursor-pointer ${className}`.trim()}
        {...props}
      />
    );
  }

  return (
    <input
      type="checkbox"
      checked={Boolean(checked)}
      disabled
      className={className}
      {...props}
    />
  );
}

export default function MarkdownPreview({
  content,
  onChange,
  disableLinks = false,
  emptyFallback = "Nothing written yet.",
  className = "",
}: {
  content: string;
  onChange?: (nextContent: string) => void;
  disableLinks?: boolean;
  emptyFallback?: string;
  className?: string;
}) {
  if (!content.trim()) {
    return (
      <p className="text-sm italic text-bd-text-faint">{emptyFallback}</p>
    );
  }

  return (
    <div className={`bd-markdown${className ? ` ${className}` : ""}`}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          pre: ({ children, ...props }) => (
            <CodeBlockPre {...props}>{children}</CodeBlockPre>
          ),
          a: ({ href, children, ...props }) =>
            disableLinks ? (
              <span className="bd-preview-link">{children}</span>
            ) : (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                {...props}
              >
                {children}
              </a>
            ),
          input: (inputProps) => {
            const { node: _unusedNode, ...props } = inputProps;
            void _unusedNode;
            return <TaskCheckbox {...props} />;
          },
          li: ({ node, className: liClassName, children, ...props }) => {
            const isTaskItem = liClassName?.includes("task-list-item");
            const taskChecked = isTaskItem ? getHastTaskChecked(node) : null;
            const offset = node?.position?.start?.offset;

            if (!isTaskItem || taskChecked === null) {
              return (
                <li className={liClassName} {...props}>
                  {children}
                </li>
              );
            }

            const childArray = Children.toArray(children);
            const headChildren: typeof childArray = [];
            const nestedLists: typeof childArray = [];

            for (const child of childArray) {
              if (
                isValidElement(child) &&
                (child.type === "ul" || child.type === "ol")
              ) {
                nestedLists.push(child);
              } else {
                headChildren.push(child);
              }
            }

            const handleToggle =
              onChange && typeof offset === "number"
                ? () => {
                    const updated = toggleTaskAtOffset(content, offset);
                    if (updated !== null) {
                      onChange(updated);
                    }
                  }
                : undefined;

            return (
              <TaskItemContext.Provider
                value={{
                  isChecked: taskChecked,
                  interactive: Boolean(handleToggle),
                  onToggle: handleToggle,
                }}
              >
                <li className={liClassName} {...props}>
                  <div
                    className={`bd-task-row${taskChecked ? " bd-task-checked" : ""}`}
                  >
                    {headChildren}
                  </div>
                  {nestedLists}
                </li>
              </TaskItemContext.Provider>
            );
          },
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}
