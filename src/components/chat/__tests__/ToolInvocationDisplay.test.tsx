import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ToolInvocationDisplay } from "../ToolInvocationDisplay";

function makeTool(toolName: string, args: Record<string, string>, state = "result", result: unknown = "ok") {
  return { toolName, args, state, result };
}

describe("ToolInvocationDisplay", () => {
  describe("str_replace_editor", () => {
    it("shows 'Creating' for create command", () => {
      render(<ToolInvocationDisplay tool={makeTool("str_replace_editor", { command: "create", path: "/App.jsx" })} />);
      expect(screen.getByText("Creating App.jsx")).toBeTruthy();
    });

    it("shows 'Editing' for str_replace command", () => {
      render(<ToolInvocationDisplay tool={makeTool("str_replace_editor", { command: "str_replace", path: "/components/Card.tsx" })} />);
      expect(screen.getByText("Editing Card.tsx")).toBeTruthy();
    });

    it("shows 'Editing' for insert command", () => {
      render(<ToolInvocationDisplay tool={makeTool("str_replace_editor", { command: "insert", path: "/index.tsx" })} />);
      expect(screen.getByText("Editing index.tsx")).toBeTruthy();
    });

    it("shows 'Reading' for view command", () => {
      render(<ToolInvocationDisplay tool={makeTool("str_replace_editor", { command: "view", path: "/utils.ts" })} />);
      expect(screen.getByText("Reading utils.ts")).toBeTruthy();
    });

    it("extracts filename from nested path", () => {
      render(<ToolInvocationDisplay tool={makeTool("str_replace_editor", { command: "create", path: "/src/components/Button.tsx" })} />);
      expect(screen.getByText("Creating Button.tsx")).toBeTruthy();
    });
  });

  describe("file_manager", () => {
    it("shows 'Renaming' with old and new filename", () => {
      render(<ToolInvocationDisplay tool={makeTool("file_manager", { command: "rename", path: "/Button.tsx", new_path: "/components/Button.tsx" })} />);
      expect(screen.getByText("Renaming Button.tsx to Button.tsx")).toBeTruthy();
    });

    it("shows 'Deleting' for delete command", () => {
      render(<ToolInvocationDisplay tool={makeTool("file_manager", { command: "delete", path: "/OldComponent.jsx" })} />);
      expect(screen.getByText("Deleting OldComponent.jsx")).toBeTruthy();
    });
  });

  describe("state indicators", () => {
    it("shows spinner when not done", () => {
      const { container } = render(
        <ToolInvocationDisplay tool={makeTool("str_replace_editor", { command: "create", path: "/App.jsx" }, "call", undefined)} />
      );
      expect(container.querySelector(".animate-spin")).toBeTruthy();
    });

    it("shows green dot when done", () => {
      const { container } = render(
        <ToolInvocationDisplay tool={makeTool("str_replace_editor", { command: "create", path: "/App.jsx" }, "result", "File created")} />
      );
      expect(container.querySelector(".bg-emerald-500")).toBeTruthy();
    });
  });

  describe("unknown tools", () => {
    it("falls back to tool name for unknown tools", () => {
      render(<ToolInvocationDisplay tool={makeTool("some_other_tool", { command: "foo", path: "/file.ts" })} />);
      expect(screen.getByText("some_other_tool")).toBeTruthy();
    });
  });
});
