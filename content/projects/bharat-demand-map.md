---
title: "Bharat Demand Map: what sells where in India"
slug: "bharat-demand-map"
type: "project"
category: "Data Analysis"
tags: ["Geo-analytics", "Text-to-SQL", "dbt", "Supabase", "pgvector", "Next.js"]
summary: "Upload sales data and see which products over-index in every state, city and pincode, find new areas that behave like your best markets, and ask questions in plain English."
date: "2026-11-18"
published: true
status: "Building"
---

## The problem

Raw order counts mostly tell you where people live. A brand that wants to expand needs to know which products sell *unusually well* in an area, and which new areas look like its best markets.

## What it does

- An India map that drills down from state to city to pincode (H3 hexes), with a time slider.
- Products ranked by **lift**, not raw counts, with smoothing for sparse pincodes and confidence badges.
- An area market card: top products by lift, price band, cancel and return rates, peak days. Compare two areas side by side.
- Plain-English questions become safe SQL and a chart.
- "Areas like this one", using purchase-profile vectors, plus AI-written area briefs.

## Architecture

```mermaid
flowchart LR
    A[Sales CSV upload] --> B[(Bronze<br/>Supabase Storage)]
    B --> C[Python cleaning<br/>pincode validation]
    C --> D[(Silver)]
    D --> E[dbt gold models + tests<br/>H3 aggregates, lift]
    E --> F[Map UI<br/>MapLibre + deck.gl]
    E --> G[Claude text-to-SQL agent<br/>read-only gold views]
    E --> H[pgvector<br/>similar areas]
```

## Data engineering and analysis

- Raw CSV → Supabase Storage (bronze) → Python cleaning (silver) → dbt gold models with tests.
- Pincode validation, latitude/longitude and census joins, H3 aggregation.
- Lift with empirical-Bayes smoothing, coverage analysis, return and cancel rates, basket analysis.

## The AI layer

A Claude agent writes SQL against read-only gold views, writes area briefs, maps the columns of uploaded files, and explains similar-area matches. The statistics are computed in SQL and Python; the LLM explains them.

## Evaluation plan

- Text-to-SQL accuracy on a 30-question set
- Lift stability via bootstrap
- Sanity checks on similar-area results

## Demo data

The demo runs on a public Kaggle dataset of a real Amazon India seller's orders (about 128k orders), joined with the India Post pincode directory and Census 2011 district data. Brands can bring their own data.

## Status

Building v1: demo data, map drill-down, lift and smoothing, market card, and the agent with evals, deployed on Vercel.
