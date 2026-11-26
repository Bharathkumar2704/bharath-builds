---
title: "RoadWatch: crowd-sourced pothole detection and mapping"
slug: "roadwatch"
type: "project"
category: "Computer Vision"
tags: ["YOLO", "Computer Vision", "PostGIS", "MLflow", "ONNX", "MapLibre"]
summary: "Snap a photo or video of a bad road. A vision model detects the pothole, pins it on a map, merges repeat reports from different people, and surfaces the worst hotspots."
date: "2026-11-26"
published: true
status: "Building"
---

## The problem

Potholes get reported many times by many people, in many places, and nothing connects the reports. RoadWatch turns scattered photos into one ranked, de-duplicated map of what needs fixing first.

## What it does

- Upload a photo or video. You get detection boxes, a severity score and a confidence.
- Location comes from the photo's GPS data, or you pick it on the map.
- Reports of the same pothole within roughly 15–25 m merge into one record, so the report count goes up instead of a new pin appearing.
- A "Most reported" tab ranks potholes flagged by many independent people.
- Ward-level hotspots and trends over time. Status moves from reported to verified to fixed.

## Architecture

```mermaid
flowchart LR
    A[Photo / video upload] --> B[(Bronze<br/>raw media + metadata)]
    B --> C[YOLO detector<br/>ONNX on CPU]
    C --> D[(Silver<br/>detections + clean GPS)]
    D --> E[Duplicate merge<br/>PostGIS ST_DWithin + H3]
    E --> F[dbt gold<br/>potholes, ward hotspots, trends]
    F --> G[Map + Most reported]
    F --> H[Claude agent<br/>questions + complaint drafts]
```

## Model and data

- YOLO (Ultralytics) fine-tuned on a public Kaggle pothole dataset, exported to ONNX for cheap CPU inference.
- Training runs and model artefacts tracked in MLflow.
- Data-quality checks for missing GPS, blurry images and duplicate uploads (image hashing).

## The AI layer

The vision model detects; the LLM explains and routes. A Claude agent answers questions like "worst roads in my ward this month" over the gold tables and drafts complaint letters to the municipality.

## Evaluation plan

- Detection: mAP@50, precision and recall on a held-out test set, ideally from a different source than training
- Duplicate merge: precision and recall on hand-labelled repeat reports
- Text-to-SQL accuracy on about 20 questions
- Inference latency and cost per upload

## Status

Model training has started. v1 scope: trained and evaluated detector, photo upload to map pin, duplicate merge and the "Most reported" tab, all on a free-tier stack (Vercel, Supabase, MapLibre with OpenStreetMap tiles).
