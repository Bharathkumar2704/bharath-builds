---
title: "PlanTo3D: house plan to a scaled 3D model"
slug: "planto3d"
type: "project"
category: "Computer Vision"
tags: ["Claude Vision", "Blender", "three.js", "OpenCV", "Geometry"]
summary: "Upload a hand-drawn or scanned house plan. It reads the dimensions, rebuilds the house to scale in 3D, and shows exactly where the drawing doesn't add up."
date: "2026-11-18"
published: true
status: "Concept"
---

## The problem

Most house plans in India are hand-drawn or scanned. The dimensions written on them often don't agree with each other, and nobody notices until construction. PlanTo3D builds a to-scale 3D model and flags the rooms where the drawing is inconsistent.

## How it works

```mermaid
flowchart LR
    A[Plan: DXF / PDF / scan] --> B[Geometry<br/>ezdxf / PyMuPDF / wall segmentation]
    A --> C[Claude vision<br/>room names + dimension labels]
    B --> D[Scale calibration<br/>least squares]
    C --> D
    D --> E[Inconsistency flags]
    D --> F[Floor-model JSON]
    F --> G[Blender build<br/>render + glTF]
    G --> H[three.js viewer]
```

- Geometry comes from vector parsing (DXF, vector PDF) or a wall-segmentation model trained on CubiCasa5K for scans.
- Claude vision reads the semantics: room names, dimension labels like 10'0" x 12'6", doors and windows. It doesn't produce coordinates.
- Scale is solved by matching labelled dimensions to measured geometry with least squares. Rooms that don't fit get flagged.
- The floor model is built in Blender, exported to glTF and viewed in the browser.

## Later

A bill of quantities and a Tamil Nadu building-rules pre-check from the same model, and chat edits like "widen the kitchen door to 1 m".

## Evaluation plan

- Average room-area error across labelled test plans, by plan type (CAD, PDF, scan)
- Wall detection precision and recall

## Status

Design complete. v1 scope: single-floor plans, CAD files and clean scans, walls, doors and windows, browser viewer.
