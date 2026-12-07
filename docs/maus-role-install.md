# Install a pstack role on an OpenMausBot canary

Use a separate, idle bot to try a release before installing it on any bot you rely on. The role installer targets one existing bot on a **local, owner-operated OpenMausBot v0.1.198 server**. It uses OpenMausBot's local-folder import and skill switches; it doesn't create bots, change profiles, assign permissions, publish skills to all bots, or install scripts.

| Role | Enabled entrypoint | SOUL guidance |
| --- | --- | --- |
| Lead | `poteto-mode` | Use the skill for work that is not small. |
| Reviewer | `thermo-nuclear-review` | Review and report findings without editing. This is not a read-only permission. |

The installer follows the bundle manifest's dependency graph from the entrypoint. Dependencies stay installed but disabled, including cross-skill references at their original paths. The [manual full-bundle install](maus-install.md) and [separate script setup](../plugins/pstack/skills/setup-pstack/maus-scripts.md) are unchanged.

## Preview and install

Build and scan a trusted bundle as in the [install guide](maus-install.md). Keep each release in a separate directory: rollback needs the previous bundle and re-verifies it before changing the bot. Use releases compatible with this checkout's package layout.

Run the CLI as the operator on the server machine, with the loopback URL, actual data directory, and exact bot ID. Use a private state directory **outside** OpenMausBot data that the bot cannot modify. Keep one state file per bot and use the same file for every upgrade. Don't run chats, routines, other installers, or edit this bot's skills during a change.

```bash
mkdir -p "$HOME/.pstack-role-state"
chmod 700 "$HOME/.pstack-role-state"
role_cli() {
  bun tools/maus-role.mjs "$@" --url "$OMB_URL" --data-dir "$OMB_DATA" \
    --bot "$CANARY_BOT_ID" --state "$HOME/.pstack-role-state/$CANARY_BOT_ID.json"
}
role_cli diff --bundle /path/to/release-a --role lead
role_cli install --bundle /path/to/release-a --role lead --apply
```

Review the skill names, file hashes, and switches in the preview. `install` and `rollback` don't write without `--apply`. The profile diff shows the current title and working folder, and suggests a routing line only if it's missing. Copy the routing line into the bot's existing standing instructions in **Bot Settings** if you want it; keep the bot's personal instructions and any custom title. `bun tools/maus-role.mjs template --role reviewer` prints the Reviewer template without connecting to a server.

On an app that requires sign-in, make a pairing code in **Settings → Devices** and use the [native OpenMausBot CLI](https://github.com/milind-soni/OpenMausBot/blob/68e42e6e6138fa13affaf955be5907c447b95e39/docs/headless-cli.md#which-workspace-and-as-whom) to save the approved operator token: `openmausbot connect "$OMB_URL" --code "$PAIR_CODE" --out "$TOKEN_FILE"`. Then pass `--token-file "$TOKEN_FILE"` to the role command. A chat-only token cannot change skills. Keep the token private; the role installer never writes it to its journal or sends it to another origin. Shared/Cloud servers are not in scope.

## Upgrade, verify, and roll back

1. Preview the next bundle against the same canary. Stop if a name is already in use, a managed skill was edited or re-imported, or a switch changed. The installer doesn't take ownership of a name that was already in use.
2. Run `role_cli install --bundle /path/to/release-b --role lead --apply`. Then preview the same release again: `changedSkills` should be empty. Check a fresh ordinary chat and a fresh `/poteto-mode` chat on Lead: the model should open the entrypoint and read a disabled principle and a cross-skill reference. Verify the Reviewer only on work it has permission to see.
3. Run `role_cli rollback` to preview the previous release and `role_cli rollback --apply` to restore it. Rollback restores pstack files and switches only, including removal of skills added by the upgrade. It never restores the whole data directory or rewrites SOUL, chats, or notes.

If a write fails, the installer attempts to restore the pre-change skill state. If it can't, keep the state and both bundles; leave the bot idle and retry with `role_cli recover --apply` after the server is reachable. If a killed installer left the state file's `.lock`, remove only that lock after confirming no installer is running. If recovery reports unexpected files or a collision, stop and inspect the canary in the app rather than deleting the state, moving user files, or forcing a reinstall.
