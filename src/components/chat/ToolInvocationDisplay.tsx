"use client";

import { Loader2 } from "lucide-react";

interface StrReplaceArgs {
  command: "view" | "create" | "str_replace" | "insert" | "undo_edit";
  path: string;
}

interface FileManagerArgs {
  command: "rename" | "delete";
  path: string;
  new_path?: string;
}

interface ToolInvocation {
  toolName: string;
  args: StrReplaceArgs | FileManagerArgs | Record<string, unknown>;
  state: string;
  result?: unknown;
}

interface ToolInvocationDisplayProps {
  tool: ToolInvocation;
}

function getLabel(tool: ToolInvocation): string {
  const args = tool.args as Record<string, string>;
  const path = args.path ?? "";
  const fileName = path.split("/").filter(Boolean).pop() ?? path;

  if (tool.toolName === "str_replace_editor") {
    switch (args.command) {
      case "create":
        return `Creating ${fileName}`;
      case "str_replace":
      case "insert":
        return `Editing ${fileName}`;
      case "view":
        return `Reading ${fileName}`;
      default:
        return `Updating ${fileName}`;
    }
  }

  if (tool.toolName === "file_manager") {
    const newPath = args.new_path ?? "";
    const newFileName = newPath.split("/").filter(Boolean).pop() ?? newPath;
    switch (args.command) {
      case "rename":
        return `Renaming ${fileName} to ${newFileName}`;
      case "delete":
        return `Deleting ${fileName}`;
      default:
        return `Managing ${fileName}`;
    }
  }

  return tool.toolName;
}

export function ToolInvocationDisplay({ tool }: ToolInvocationDisplayProps) {
  const isDone = tool.state === "result" && tool.result != null;
  const label = getLabel(tool);

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {isDone ? (
        <div className="w-2 h-2 rounded-full bg-emerald-500" />
      ) : (
        <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
      )}
      <span className="text-neutral-700">{label}</span>
    </div>
  );
}
