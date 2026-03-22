/**
 * Tauri + TypeScript integration example
 *
 * In Tauri v2, the dragover event does not fire when dragDropEnabled is true
 * (the default). This is because Tauri registers a native IDropTarget on the
 * window to handle OS-level file drops, which prevents dragover from reaching
 * the WebView.
 *
 * This module implements drag-to-reorder using mouse events instead of the
 * HTML5 Drag and Drop API, so it works regardless of the dragDropEnabled setting.
 */

/**
 * Enable mouse-drag reordering for list rows.
 *
 * @param container       Parent element containing the rows
 * @param rowSelector     CSS selector for draggable rows
 * @param handleSelector  CSS selector for drag handles within each row
 * @param onReorder       Called with the new order (array of data-id values) after drop
 */
export function initDragReorder(
  container: HTMLElement,
  rowSelector: string,
  handleSelector: string,
  onReorder: (order: string[]) => void | Promise<void>
): void {
  container.querySelectorAll<HTMLElement>(handleSelector).forEach(handle => {
    handle.addEventListener("mousedown", (e: MouseEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();

      const row     = handle.closest<HTMLElement>(rowSelector)!;
      const rowRect = row.getBoundingClientRect();
      const startY  = e.clientY;

      // ── Drag start ─────────────────────────────────────────────────

      // Add a class to the body so we can set cursor: grabbing globally
      document.body.classList.add("is-dragging");
      row.classList.add("dragging");

      // Insert a placeholder at the row's original position to show the drop target
      const ph = document.createElement("div");
      ph.className = "drag-placeholder";
      ph.style.height = rowRect.height + "px";
      container.insertBefore(ph, row);

      // Lift the row out of flow so it can follow the cursor freely
      row.style.position = "fixed";
      row.style.top      = rowRect.top + "px";
      row.style.left     = rowRect.left + "px";
      row.style.width    = rowRect.width + "px";
      row.style.zIndex   = "1000";
      row.style.margin   = "0";

      // ── mousemove: follow cursor & move placeholder ─────────────────

      const onMove = (ev: MouseEvent) => {
        // Row follows the cursor vertically
        row.style.top = (rowRect.top + ev.clientY - startY) + "px";

        // Move the placeholder to the projected drop position
        const siblings = Array.from(container.querySelectorAll<HTMLElement>(rowSelector))
          .filter(r => r !== row);

        let inserted = false;
        for (const sib of siblings) {
          const rect = sib.getBoundingClientRect();
          if (ev.clientY < rect.top + rect.height / 2) {
            if (ph.nextElementSibling !== sib) container.insertBefore(ph, sib);
            inserted = true;
            break;
          }
        }
        if (!inserted && siblings.length > 0 && ph !== container.lastElementChild) {
          container.appendChild(ph);
        }
      };

      // ── mouseup: finalize ───────────────────────────────────────────

      const onUp = async () => {
        // Reset row styles
        row.style.position = "";
        row.style.top      = "";
        row.style.left     = "";
        row.style.width    = "";
        row.style.zIndex   = "";
        row.style.margin   = "";
        row.classList.remove("dragging");
        document.body.classList.remove("is-dragging");

        // Insert row at the placeholder's position, then remove placeholder
        container.insertBefore(row, ph);
        ph.remove();

        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);

        // Pass the new order to the callback
        const order = Array.from(container.querySelectorAll<HTMLElement>(rowSelector))
          .map(r => r.dataset.id ?? "");
        await onReorder(order);
      };

      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    });
  });
}

// ── Usage example ─────────────────────────────────────────────────────────

/*
// HTML:
// <div id="list">
//   <div class="row" data-id="1"><span class="handle">⠿</span> Item A</div>
//   <div class="row" data-id="2"><span class="handle">⠿</span> Item B</div>
// </div>

// CSS (minimum required):
// .row.dragging         { opacity: 0.85; transform: scale(0.97); pointer-events: none; }
// .drag-placeholder     { border: 2px dashed #1e6fd9; border-radius: 6px; box-sizing: border-box; }
// body.is-dragging *    { cursor: grabbing !important; user-select: none !important; }

import { initDragReorder } from "./tauri-integration-example";
import { invoke } from "@tauri-apps/api/core";

const list = document.getElementById("list")!;

initDragReorder(list, ".row", ".handle", async (order) => {
  // Send the new order to the Tauri backend
  const ids = order.map(id => parseInt(id));
  await invoke("reorder_items", { ids });
});
*/
