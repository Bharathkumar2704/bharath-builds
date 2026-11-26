---
title: "PipelinePilot: data platform design and cost estimation"
slug: "pipelinepilot"
type: "project"
category: "AI Engineering"
tags: ["AWS", "Databricks", "Snowflake", "Claude", "React Flow", "MCP"]
summary: "Describe a business problem and PipelinePilot drafts AWS-native, Databricks and Snowflake architectures, prices every component from sourced list prices, and lets you rework the design on an interactive canvas while cost and design review update live."
date: "2026-11-18"
published: true
featured: true
status: "Prototype"
---

## The problem

Estimating a data platform usually means a spreadsheet of guesses. Teams pick services first and find out the monthly bill later. PipelinePilot starts from the workload (sources, volume, freshness, users) and shows what each design costs and why, before anything is built.

It does design and estimation only. Nothing is deployed.

## How it works

```mermaid
flowchart LR
    A[Business problem] -->|Claude fills requirements| B[Requirements model]
    B --> C[3 starting designs<br/>AWS / Databricks / Snowflake]
    C --> D[Interactive canvas]
    D --> E[Price book<br/>63 sourced unit prices]
    D --> F[Design review<br/>10 rule families]
    E --> G[Live cost ribbon]
    F --> H[Findings + one-click fixes]
    D --> I[Markdown design doc<br/>with Mermaid]
```

- **Requirements model:** sources, GB/day, events/s, freshness, retention, BI users, data scientists, connectors, PII, region, platform preference and budget. Claude can fill it in from a plain-English problem description.
- **Component catalog (52 components):** AWS (S3, Glue, EMR Serverless, Kinesis, Firehose, MSK, Flink, DMS, Athena, Redshift Serverless, MWAA, Step Functions, QuickSight, Lake Formation and more), Databricks, Snowflake, Airflow options, dbt, Fivetran, Airbyte, Power BI and Tableau.
- **Price book:** 63 unit prices, each with its source and a verified / to-verify status. AWS prices refresh live from the AWS Price List API, and you can override any price.
- **Editing:** drag and drop on the canvas, plain-English commands, or one-click fixes from review findings. Every change becomes a version with a diff, a cost delta and a revert button.
- **Design review:** checks such as unconnected sources, incompatible components (with a suggested bridge), freshness bottlenecks, missing orchestration or data quality, PII handling and budget hotspots, each with an explainable score.

## The AI layer

Claude turns the problem description into structured requirements and handles free-form edit commands. The numbers never come from the LLM: costs come from the price book and formulas, and the review comes from deterministic rules. An MCP server exposes the design tools (with no deploy tool).

## Evaluation

| Eval | Result |
| :--- | :--- |
| Vendor worked pricing examples | 8 / 8 match |
| Coverage across 192 generated workloads | 100% (caught 3 modelling bugs) |
| Requirements extraction (5 cases) | Not yet run |
| Free-form edit commands (6 cases) | Not yet run |

## Status and next steps

v0.2 is built: React + React Flow UI, CLI (`pp`), MCP server, GitHub Actions CI and 43 passing tests.

Next: publish the repo, run the Claude evals and publish the numbers, deploy a demo, record a 2-minute walkthrough, then add GCP/Azure and a reserved-pricing toggle.
