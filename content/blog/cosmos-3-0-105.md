---
title: "Cosmos 3.0.105: a faster network stack"
description: "Twelve pull requests on TCP and sockets: a download over a lossy link went from 30 s to 0.07 s. The other figures, and what's still slow."
date: 2026-12-21
authors:
  - valentinbreiz
category: releases
---

**Cosmos 3.0.105** is out, and almost all of it is networking: twelve pull requests on TCP and on the sockets behind `System.Net` 📡

We ran the same benchmark kernel before and after, in QEMU:

![Bar chart on a log scale, before and after the network work. 1 MiB download with 2 % of frames lost: 30.0 s before, 0.07 s after, 410 times faster. TCP echo round trip, slowest 1 %: 10.3 ms before, 0.26 ms after, 39 times faster. 16 KiB page served: 15.5 ms before, 1.6 ms after, 9.5 times faster. Memory allocated per page: 101 KB before, 12.6 KB after, 8.1 times less. 16 MiB upload: 4.5 MiB/s before, 14.8 MiB/s after, 3.3 times faster. 32 MiB download: 9.0 MiB/s before, 20.6 MiB/s after, 2.3 times faster.](/assets/blog/cosmos-3-0-105-network-dark.webp "Medians of 4 boots each, x64 under QEMU/KVM, e1000e card.")

Three changes do most of it:

- A lost frame no longer stalls a download. TCP used to drop everything that arrived after the missing segment, then wait for the sender's timer. It now keeps those segments.
- A socket wakes up when its packet arrives. It used to look every 10 ms.
- Buffers come from pools, and each segment is copied once.

A server also takes several clients at once now. Six at the same time used to wait up to 54 seconds.

## What's still slow

Any link with real latency. Our TCP window is 32 KiB and nothing scales it, so a 50 ms round trip gives 0.5 MiB/s, where a Linux guest on the same virtual machine gets more than 20. Window scaling and congestion control come next, then selective acknowledgments and the e1000e driver, which spends about 40 µs on every frame it sends (virtio-net takes 4).

`cosmos update` gets you the release, and the full list of changes is in the [release notes](https://github.com/CosmosOS/Cosmos/releases/tag/v3.0.105).

Stay tuned,

valentinbreiz
