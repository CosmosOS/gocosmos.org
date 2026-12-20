---
title: Hello world!
description: The Cosmos blog is open. What we'll write about here, and the program every OS starts with.
date: 2026-12-20
authors:
  - valentinbreiz
tags:
  - announcement
---

![A green terminal on an old screen typing "Hello world!"](/assets/blog/hello-world.webp)

**Hello** and **welcome** to the Cosmos blog! This is where we'll write about the project: what lands in Gen3, how the kernel works under the hood, new releases, and the operating systems the community builds with Cosmos 💻

Every OS starts by printing a hello world, so this blog does too. Here's ours, as a Cosmos kernel:

```csharp
using System;
using Sys = Cosmos.Kernel.System;

namespace HelloWorld;

public class Kernel : Sys.Kernel
{
    protected override void Run()
    {
        Console.WriteLine("Hello world!");
        Stop();
    }
}
```

This post is the first of many, and we're glad to have you along for the ride 🌌

Stay tuned,

valentinbreiz
