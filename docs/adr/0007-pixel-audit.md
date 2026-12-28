# 0007. Check rendered components in the catalog and installed apps

**Context.** A working control can still clip a focus ring or squash an icon. A catalog preview can also look right while the installed package or a copied block renders differently.

**Decision.** Require a visible preview contract for each control and block. Measure geometry and interaction states across engines and themes, then check painted details and installed layouts in the consumer suites. Run these checks in local CI independently of any agent. For new or changed UI, agents also inspect screenshots using the pixel-audit skill or the checklist in `AGENTS.md`.

**Options considered.** Full-page screenshot baselines change with fonts and rasterization. Geometry alone misses paint defects. A Claude-only hook misses shell patches and other editors, and launching browsers on every edit would repeatedly test unfinished work.

**Consequences.** New previews need matching selectors and relevant state checks. The private Claude hook supplies instructions only. CI needs three browser engines, but no skill installation or stored screenshots. Simulated reflow is not native zoom; only the dedicated Chromium smoke test exercises real tab zoom.
