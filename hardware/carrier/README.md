# carrier

Design tool: KiCad (D-025).

- `board-1-power-ports/`, `board-2-brains/`, `board-3-face-buttons/`: the hub schematic, split over three stacked boards (D-022), approved 2026-12-23. Each folder has a PDF
- PCB layout, first draft (not approved): the `.kicad_pcb` in each board folder; picture in `preview/pcb-draft.png`. Part sizes: `../part-sizes.md`
- `single-layer/`: draft of the same hub on four boards with copper on one side only (not approved)
- `single-layer-v2/`: **the version to build** (approved 2026-12-24, D-027). Carrier and lower board, 70 × 114 mm, copper on one side. Pictures in `preview/` (1 to 9 are from before the ground wires, which are in 10), pins in `pin-map.md`
- `laser/`: exports for laser cutting
- `print/`: exports for 3D printing

The engineering team reviews the exports and chooses the method and material (D-005, D-022).
