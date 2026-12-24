// Colours from the approved pictures of the screens (docs/design/app/draw.py).
export const STYLE = `
.mihawkBlocks .blocklyMainBackground { stroke: none; }
.mihawkBlocks .blocklySvg { background: #f6f4ee; }
.mihawkBlocks .blocklyMainBackground { fill: #f6f4ee; }
.mihawkBlocks .blocklyFlyoutBackground { fill: #ece7d9; fill-opacity: 1; }
.mihawkBlocks .blocklyFlyoutButton .blocklyFlyoutButtonBackground, .mihawkBlocks .blocklyFlyoutButtonBackground { fill: #fff; stroke: #cfc8b6; stroke-width: 2px; }
.mihawkBlocks .blocklyFlyoutButton .blocklyText { fill: #0f1b2d; font-weight: 800; }
.mihawkBlocks .running > .blocklyPath { stroke: #d9b653 !important; stroke-width: 5px !important; }
.mihawkBlocks .wrong > .blocklyPath { stroke: #e8604f !important; stroke-width: 5px !important; }
.mihawk-picture-renderer.mihawk-theme .blocklyPath { stroke: #0004; stroke-width: 1.5px; }
.mihawk-picture-renderer.mihawk-theme .blocklySelected > .blocklyPath { stroke: #0f1b2d; stroke-width: 2.5px; }
.mihawk-picture-renderer.mihawk-theme .blocklyInsertionMarker > .blocklyPath { fill: #0f1b2d; fill-opacity: .22; stroke: none; }
.mihawk-picture-renderer.mihawk-theme .blocklyReplaceable > .blocklyPath { fill-opacity: .5; }
.mihawk-picture-renderer.mihawk-theme .blocklyDraggingDelete { opacity: .5; }
.mihawk-picture-renderer.mihawk-theme .blocklyDraggable { cursor: grab; }
.mihawk-picture-renderer.mihawk-theme .blocklyText { font: 800 14px Manrope, Cairo, "Segoe UI"; fill: #0f1b2d; pointer-events: none; }
.mihawk-picture-renderer.mihawk-theme .blocklyField > .blocklyFieldRect { fill: #fff; fill-opacity: 1; }
.mihawk-picture-renderer.mihawk-theme .mihawk-port > .blocklyFieldRect.blocklyFieldRect { fill: #2f6fd6; fill-opacity: 1; stroke: #fff; stroke-width: 2px; }
.mihawk-picture-renderer.mihawk-theme .mihawk-servo > .blocklyFieldRect.blocklyFieldRect { fill: #0f1b2d; fill-opacity: 1; stroke: #fff; stroke-width: 2px; }
.mihawk-picture-renderer.mihawk-theme .mihawk-port .blocklyText, .mihawk-picture-renderer.mihawk-theme .mihawk-servo .blocklyText { fill: #fff; fill-opacity: 1; }
.mihawkPiano { position: relative; display: flex; height: 120px; touch-action: none; }
.mihawkKey { width: 34px; padding: 0 0 6px; border: 1.5px solid #0f1b2d; border-radius: 0 0 6px 6px; background: #fff; color: #0f1b2d; font: 700 11px Manrope, Cairo, "Segoe UI"; display: flex; align-items: flex-end; justify-content: center; cursor: pointer; }
.mihawkKey.black { position: absolute; top: 0; width: 22px; height: 74px; background: #0f1b2d; }
.mihawkKey.on, .mihawkKey:active { background: #d9b653; }
.mihawkMelody { font: 700 14px Manrope, Cairo, "Segoe UI"; color: #0f1b2d; }
.mihawkRow { display: flex; gap: 8px; align-items: center; margin-top: 10px; }
.mihawkButton { border: 2px solid #cfc8b6; border-radius: 10px; background: #fff; color: inherit; font: 800 14px Manrope, Cairo, "Segoe UI"; padding: 6px 12px; cursor: pointer; }
.mihawkButton:disabled { opacity: .45; cursor: default; }
.mihawkCount { color: #4a5468; }
.blocklyDropDownDiv .blocklyMenu:has(img) { display: grid; grid-template-columns: repeat(5, auto); gap: 4px; }
.blocklyDropDownDiv .blocklyMenu .blocklyMenuItem { min-width: 0; font: 800 16px Manrope, Cairo, "Segoe UI"; border-radius: 8px; }
.blocklyDropDownDiv .blocklyMenu:has(img) .blocklyMenuItem { padding: 8px; }
.blocklyDropDownDiv .blocklyMenu:has(img) .blocklyMenuItemCheckbox { display: none; }
.blocklyDropDownDiv .blocklyMenu:has(img) .blocklyMenuItemSelected { box-shadow: 0 0 0 3px #fff inset; }
.blocklyDropDownDiv .blocklyMenu:has(img) .blocklyMenuItemHighlight { background: #fff4; }
`;
