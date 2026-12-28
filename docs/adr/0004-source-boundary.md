# 0004. Review a history-free selection, not the private repository

**Context.** The private checkout needs launchers, configuration and a detailed extraction record. They are not inputs to a consumer build. A Git archive would still include tracked internal files; rewriting shared history would not establish rights.

**Decision.** Keep an explicit path list, generate only minimal local settings, verify the emitted tree and rebuild separately. Audit reachable Git history locally, outside source-only CI. Compare packed bytes, reviewed notices and served JSON, not just declarations of intent.

**Consequences.** Maintain the path and pack lists when changing source. The review copy has no private snapshot test or host automation. Keep it private until rights, reporting, human checks and distribution approvals are complete.
