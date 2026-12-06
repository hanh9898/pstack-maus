# OpenMausBot folder-reader fixture

The two JS modules are unmodified copies of the OpenMausBot v0.1.198
[desktop folder reader and planner](https://github.com/milind-soni/OpenMausBot/tree/68e42e6e6138fa13affaf955be5907c447b95e39/electron).
The release tests use them without Electron or network access to compare every
packaged skill against the files the desktop reader admits. This tests the
reader, not server installation or execution in a bot.

To update the compatibility target, refresh both files from the same upstream
commit, review any license or notice changes, and update the version in the
packager, tests, and install guide.
