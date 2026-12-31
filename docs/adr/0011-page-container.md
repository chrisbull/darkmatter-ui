# 0011. Use one page container

**Context.** Guide titles, prose and wide demos had different left edges. The public site used another width rule. Copied pages left every host to choose its own gutters.

**Decision.** Each ordinary page uses one Container or the equivalent `dm-container` class. The package stylesheet caps width at 1240px and reserves `clamp(20px, 4vw, 60px)` on each side. Vertical spacing belongs to the page. Full-window shells use the whole viewport.

**Options considered.** Size variants would let page edges drift again. A width rule inside each editable block would compound gutters when composing blocks and tie their source to a new package release. The independent website keeps its own CSS to avoid a kit dependency.

**Consequences.** Hosts supply the container. The website repeats the rule on sibling section wrappers and a unit test checks parity. Guides limit prose to 760px within the shared edges. The local build includes Container ahead of the next npm release. Hosts on 0.1.0 can use the [CSS fallback](../../apps/docs/content/docs/container.mdx).
