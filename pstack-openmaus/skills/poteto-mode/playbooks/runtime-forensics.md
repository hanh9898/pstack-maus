### Runtime forensics

**You own the diagnosis. Instrument the live process, don't theorize from source.** The deliverable is a cited diagnosis, not a fix.

1. Capture the live signal on the matching surface via the project's verification skill, local profiler, or mounted OpenMausBot tools: a CPU profile for a spinning process, a heap snapshot for a leak, a trace for a visual glitch. A real artifact, not a guess.
2. Reduce the artifact to the smoking gun: the function on the hot path, the retainer chain from the leaked object to a GC root, the loop firing without input. Keep large artifacts out of the main context (the **principle-guard-the-context-window** skill) by querying them with a local script or delegating parsing via `openmausbot-harness`.
3. Prove the mechanism before believing it. Inject temporary instrumentation or run a focused probe on the running process to confirm the hypothesis cheaply.
4. Map the finding back to source: file, symbol, the line that allocates or schedules.
5. Throughput checkpoint stays one line: `throughput checkpoint: n/a, read-only forensics`.

**Reply:** the signal captured, the reduced finding, how you proved the mechanism, the source location, artifact paths. No fix unless asked. Hand back to Bug fix or Perf once the cause is known.
