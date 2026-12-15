---
name: producer-surge
description: Diagnose distributed Kafka lag growth during a producer surge.
---
# Kafka producer surge

In the surge fixture, every partition advances its log end by 120 offsets per baseline minute and 180 in each of the two incident minutes. Committed offsets advance by 120 per partition per minute throughout. Lag therefore grows by 60 offsets per minute on each partition. Group lag goes from 90 at the incident boundary to 450 after two minutes.

The offset trend supports a broad increase in writes relative to commit progress. Check producer or broker records-in per second, by topic and partition, across the same minutes. Correlate any batch or deployment change with its start time and check consumer processing and commit cadence independently. Offsets include possible gaps and do not measure payload bytes or application completions. Continued commit progress does not establish spare processing capacity.
