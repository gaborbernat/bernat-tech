+++
title = "Now"
description = "What Bernát Gábor is working on right now."
date = "2026-12-13"
+++

My [now page](https://nownownow.com/about), updated December 13, 2026.

## Building

How much HTML can I throw away and still get the same document back? In November I taught
[**turbohtml**](https://github.com/tox-dev/turbohtml/pull/2511) when it can leave an ampersand alone. In `fish & chips`,
for example, the space after `&` rules out a character reference. I checked the new minifier against 55,180 documents.
About 70% got smaller. All of them parsed back to the same tree as before.

I’m also working on [**simplint**](https://github.com/gaborbernat/simplint), a Python linter I wrote in Rust to run
alongside Ruff. It catches things I look for in code review, like a public function missing from `__all__`. I spent part
of November [removing checks that Ruff already does](https://github.com/gaborbernat/simplint/pull/126).

## Maintaining

On Python 3.15, [deferring imports in virtualenv](https://github.com/pypa/virtualenv/pull/3580) brought the time for
`import virtualenv` down from 73.6 ms to 7.2 ms in my benchmark.

I released [**python-sbom**](https://github.com/tox-dev/python-sbom) in November. Open a
[pipdeptree](https://github.com/tox-dev/pipdeptree/pull/883) or [peryx](https://github.com/tox-dev/peryx/pull/2411)
wheel as a zip file and look in `.dist-info/sboms/`. You’ll find a software bill of materials that tells you what went
into the wheel and which tools built it.

My [Open Source](/oss/) page lists the other projects I maintain.

## Writing and talks

In October at [PyBeach in Santa Monica](/posts/pybeach-2026-recap/) I talked about what I found while reviewing
virtualenv’s code and release pipeline. [My slides](https://gaborbernat.github.io/pybeach-2026/) cover nine findings.

## Elsewhere

I’m a software engineer at Bloomberg in Los Angeles.

_Inspired by [Derek Sivers](https://sive.rs/nowff)'s /now movement. Out of date?
[Tell me](mailto:gaborjbernat@gmail.com)._
