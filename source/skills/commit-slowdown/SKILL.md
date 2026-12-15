---
name: commit-slowdown
description: Investigate a broad Kafka consumer commit slowdown when ingress is steady.
---
# Kafka commit slowdown

In the slowdown fixture, all three log ends advance by 120 offsets per minute throughout. Committed offsets advance by 120 in the baseline minute and 60 per partition in each incident minute. Each partition adds 60 lag offsets per minute. Group lag reaches 450 from 90 after two minutes.

Steady ingress with falling commit progress points to the consumer side. Compare processed-record counters, handler latency, downstream errors and retries with commit timing and failures. Check group assignment changes, pause time and rebalances. If processing is steady while commits become less frequent, check batching or delayed asynchronous commits before calling it a processing stall. If processed throughput also fell, inspect which handler stage lost time.
