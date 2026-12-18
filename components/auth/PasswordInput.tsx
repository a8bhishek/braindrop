"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

type PasswordInputProps = {
  id: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
  required?: boolean;
  className?: string;
};

export default function PasswordInput({
  id,
  name,
  autoComplete,
  placeholder,
  minLength = 6,
  maxLength = 100,
  required = true,
  className = "",
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  const radiusClass = className.includes("rounded-") ? "" : "rounded-xl";

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        minLength={minLength}
        maxLength={maxLength}
        required={required}
        className={`w-full ${radiusClass} border border-bd-border bg-bd-editor pl-3 pr-10 py-2 text-sm text-bd-text placeholder:text-bd-text-faint outline-none focus:border-bd-accent transition-colors ${className}`
          .replace(/\s+/g, " ")
          .trim()}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-bd-text-muted hover:text-bd-text cursor-pointer transition-colors"
      >
        {visible ? (
          <EyeOff className="w-4 h-4" />
        ) : (
          <Eye className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}
