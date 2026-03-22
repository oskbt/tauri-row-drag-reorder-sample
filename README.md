# Drag-to-Reorder List Rows in Tauri

A minimal example of reordering list rows by mouse drag in Tauri v2, without relying on the HTML5 Drag and Drop API.

## Background

When building a desktop app with Tauri, a common need is to let users reorder list items by dragging. The natural approach is to use the **HTML5 Drag and Drop API** — but this doesn't work properly in Tauri v2.

### Root Cause: Tauri's File Drop Handler

Tauri v2 enables an OS-level file drop handler by default (`dragDropEnabled: true`). This allows users to drag files from the OS file manager into the app window.

To implement this, Tauri intercepts OS-level drag-and-drop messages at the native layer (on Windows, it registers its own `IDropTarget`). As a side effect, **the `dragover` event never fires inside the WebView**.

```
Regular browser:    dragstart ✓  dragover ✓  drop ✓
Tauri (default):    dragstart ✓  dragover ✗  drop ✗  ← can't reorder
```

### Why Not Just Set `dragDropEnabled: false`?

Setting `dragDropEnabled: false` in `tauri.conf.json` does make `dragover` work again — but it disables the OS file drop feature (`tauri://drag-drop` events stop firing).

If your app needs both file drop registration and list reordering, you can't simply turn it off.

### Solution: Use Mouse Events Instead

**`dragover` doesn't fire, but `mousemove` works fine.**

By implementing drag-and-drop reordering with `mousedown` / `mousemove` / `mouseup` instead of HTML5 DnD events, everything works regardless of the `dragDropEnabled` setting.

| Event | Tauri (dragDropEnabled: true) |
|-------|-------------------------------|
| dragstart | ✓ fires |
| dragover  | ✗ does NOT fire |
| mousedown | ✓ fires |
| mousemove | ✓ fires |
| mouseup   | ✓ fires |

---

## How It Works

1. On `mousedown` on the drag handle, lift the row using `position: fixed` so it follows the cursor
2. Insert a placeholder element at the projected drop position to show a preview
3. On `mouseup`, insert the row at the placeholder's position and finalize

```
While dragging:

  [ Item B ]           ← other rows stay in place
  [- - - - -]          ← placeholder (blue dashed) = "Item A will land here"
  [ Item C ]
  [ Item D ]
                ↑
        [ Item A ]     ← follows cursor, semi-transparent
```

---

## Demo

Open `demo.html` in any browser or inside a Tauri WebView. No dependencies required.

```
Just double-click demo.html — it runs as-is in any browser.
```

For integration into a Tauri + TypeScript project, see `tauri-integration-example.ts`.

---

## Files

```
demo.html                     # Standalone demo (vanilla JS, no dependencies)
tauri-integration-example.ts  # TypeScript version for Tauri projects
```

## Tested On

- Tauri v2
- Windows 11 (WebView2)
- Also works in Chrome / Edge / Firefox
