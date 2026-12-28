# 0010. Publish only the controls package to npm

**Context.** Apps using the kit install a copied archive, so every new version has to be copied into each one by hand. The repository is already public under MIT ([ADR 0009](0009-public-repository.md)). The owner chose on 2026-12-28 to prepare `@darkmatter-ui/react` for npm and confirmed owning the `darkmatter-ui` organization there.

**Decision.** Make `packages/react` the only publishable manifest. The release check now requires it to be public and everything else to stay private. Publish the archive that check verified, not the package folder. Each publish still needs the owner's go-ahead.

**Options considered.** Attaching archives to GitHub releases needs no npm account, but gives apps no version ranges. Keeping copied archives leaves the manual step. Publishing the blocks too would need a public registry host, because their addresses point at the local docs app.

**Consequences.** Apps can update with their package manager once a version is published. Versions are close to permanent, so mistakes need a new version. Blocks still install from the local docs host ([ADR 0003](0003-private-registry.md)).
