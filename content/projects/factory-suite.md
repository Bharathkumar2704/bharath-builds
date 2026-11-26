---
title: "Factory Suite: a digital twin of a small factory"
slug: "factory-suite"
type: "project"
category: "Simulation"
tags: ["SimPy", "Digital Twin", "Supabase", "Agents", "dbt", "Next.js"]
summary: "Workers log repairs by voice, the twin learns how each machine really fails, and owners test machine purchases against their own downtime before spending money."
date: "2026-11-18"
published: true
status: "Building"
---

## The problem

Small factory owners make big purchase decisions ("a second CNC or a new lathe?") on gut feel, because nobody records how machines actually fail. Factory Suite captures that knowledge from the shop floor and turns it into a simulation the owner can test decisions against.

Industries in scope: machining (CNC, lathe, press), garments, and PLC-controlled lines (filling, packaging, assembly).

## How it works

```mermaid
flowchart LR
    A[Voice repair logs<br/>Tamil / English] --> B[LLM structures events]
    T[Telemetry<br/>synthetic + Azure PdM] --> C[(Bronze)]
    B --> C
    C --> D[Learned MTBF / MTTR<br/>per machine]
    D --> E[SimPy twin<br/>run_scenario]
    E --> F[What-if purchases<br/>+ payback]
    E --> G[Finance / production / energy<br/>agents argue from results]
    E --> H[Animated replay<br/>current vs upgraded line]
```

- A discrete-event simulation (SimPy) models cycle times, power, operators, failure (MTBF) and repair (MTTR) rates.
- Workers log repairs by voice; the LLM structures each log and updates the machine's real failure profile.
- Owners test purchases against real downtime. The agents call the simulator as a tool, so they argue from results, not opinion.

## Ground truth without a real factory

A synthetic factory with hidden "true" cycle times and failure rates generates the telemetry, repair logs and output. The twin has to recover those parameters from the logs, so every evaluation has exact ground truth. Machining failure patterns are seeded from the public Azure Predictive Maintenance dataset.

## Data engineering and analysis

- Telemetry and repair logs land in bronze tables; dbt builds machine reliability and daily OEE tables.
- OEE dashboard (availability, performance, quality), downtime Pareto by cause, MTBF/MTTR trends and bottleneck analysis.

## Evaluation plan

- Repair-log extraction accuracy
- Recovered vs true MTBF/MTTR on synthetic ground truth
- Simulated vs actual weekly output error
- Scenario payback stability across random seeds

## Status

Done: the FactoryMind front end (setup form, cost analysis, three-agent debate, animated line), the Supabase project with schema, row-level security and a demo 5-machine line, and the Next.js web app. Next: the SimPy engine.
