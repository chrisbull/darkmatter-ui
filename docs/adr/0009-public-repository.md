# 0009. Make the repository public from one fresh commit

**Context.** The owner asked for a public repository. A scan of the earlier history found no secrets, but it held working notes for agents and names from the private source app.

**Decision.** Remove those notes from the files, restart the history at one commit and make the same repository public. This replaces the private-repository rule in [ADR 0004](0004-source-boundary.md). The source-only review copy and its checks stay.

**Options considered.** A second, public copy would have to be kept in sync. Publishing the old history would keep the notes on show.

**Consequences.** Commits before this one are gone from the branches. The owner chose the MIT license on 2026-12-28, so others may reuse the original work with its notice. Publishing the package to npm still needs its own approval.
