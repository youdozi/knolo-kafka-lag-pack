---
name: partition-skew
description: Diagnose Kafka partition skew with partition-aligned log-end and commit trends.
---
# Kafka partition skew

In the skew fixture, log ends advance by 120 offsets per partition in the baseline minute. In each incident minute partition 1 advances by 300, while partitions 0 and 2 still advance by 120. All committed offsets continue advancing by 120. Partition 1 accounts for all 360 offsets of group lag growth. Group lag again ends at 450.

Growing lag on one partition warrants comparing both rates on that partition with its peers. Here the log-end increase points first to uneven ingress. Check the distribution of produced records per partition and sample key frequencies in a privacy-safe way. Inspect partitioner changes and explicit routing before attributing the skew to a hot key. If log-end progress had stayed even and only that partition's commits had slowed, check assignment, fetch behavior and handler latency for that partition first. Extra consumers cannot split one partition within this group.

For all three fixtures, lag means log-end offset minus group committed offset (the next offset to consume), sampled together every 60 seconds on the same partitions. In production align timestamps and compare several windows. Missing commits, offset resets, truncation and changing assignments need investigation before interpreting rates. Offset distance differs from record count and end-to-end latency.
