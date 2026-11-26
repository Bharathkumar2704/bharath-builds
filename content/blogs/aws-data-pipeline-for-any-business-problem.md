---
title: "How to design an AWS data pipeline for any business problem"
slug: "aws-data-pipeline-for-any-business-problem"
type: "blog"
category: "AWS Solutions Architect"
tags: ["AWS", "S3", "Glue", "Athena", "Redshift", "Data Engineering"]
summary: "A six-stage framework (sources, ingest, raw storage, transform, serve, consume) and the five questions that tell you which AWS services to use at each stage."
date: "2026-11-26"
published: false
---

Most data pipelines on AWS follow the same six stages. What changes from one business to another is the sources at the start and the decisions at the end. In this post I'll walk through each stage using one example: an e-commerce company that wants a daily dashboard of sales, top products and customer churn.

[TODO: add a line on where you've used this pattern yourself]

## The six stages

```mermaid
flowchart LR
    A[Sources<br/>RDS, clickstream, APIs] --> B[Ingest<br/>DMS, Kinesis, Lambda]
    B --> C[(Raw storage<br/>S3 bronze)]
    C --> D[Transform<br/>Glue PySpark]
    D --> E[(Serve<br/>Athena / Redshift)]
    E --> F[Consume<br/>QuickSight, SageMaker]
```

Around all of them: Step Functions or MWAA (Airflow) for orchestration, CloudWatch for monitoring, and IAM, Lake Formation and KMS for security.

## 1. Sources: start from the question

List every system that holds data about the business question: the orders database, website clicks, the payment gateway, vendor spreadsheets. For each, note the format, volume, update frequency and owner.

Work backwards from the decision ("why did sales drop last week?") to the data that answers it. Collecting everything "just in case" is how lakes turn into swamps.

## 2. Ingest: copy, don't query production

Analytics queries on the live orders database slow down the website, so copy the data out and analyse the copy.

- **DMS with CDC** copies only changed rows from RDS.
- **Kinesis Data Streams** captures clickstream events.
- A scheduled **Lambda** pulls a third-party API.
- **Firehose** buffers it all into S3.

## 3. Raw storage: keep an untouched copy

Land everything in S3 exactly as received, partitioned by date, for example `s3://lake/raw/orders/dt=2026-11-26/`. If a transformation has a bug, you can reprocess from raw. Turn on versioning and add lifecycle rules that move old raw data to cheaper storage classes.

## 4. Transform: clean, model, compress

Glue jobs (PySpark) deduplicate, fix types and join the data, then write **Parquet** back to S3:

- **Silver:** cleaned, typed, deduplicated tables.
- **Gold:** business tables such as `fact_orders`, `dim_customer` and `daily_sales_by_category`.

Parquet is columnar and compressed, so queries scan far less data than CSV. Add data quality checks here so bad data stops before it reaches a dashboard.

Here's the kind of daily check a gold table makes possible. Press ▶ Run to try it in your browser:

```python run
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(7)
days = pd.date_range("2026-10-01", periods=56, freq="D")
sales = 1000 + 120 * np.sin(np.arange(56) * 2 * np.pi / 7) + rng.normal(0, 40, 56)
sales[45:] *= 0.82  # a drop we want to catch
df = pd.DataFrame({"day": days, "revenue": sales.round(0)})

# Compare each day with the same weekday's average over the previous 4 weeks
df["baseline"] = df["revenue"].shift(7).rolling(4 * 7, min_periods=14).mean()
df["change_pct"] = ((df["revenue"] / df["baseline"] - 1) * 100).round(1)
alerts = df[df["change_pct"] < -10]
print(alerts[["day", "revenue", "change_pct"]].to_string(index=False))

plt.figure(figsize=(8, 3))
plt.plot(df["day"], df["revenue"], label="revenue")
plt.plot(df["day"], df["baseline"], "--", label="baseline")
plt.scatter(alerts["day"], alerts["revenue"], color="red", zorder=3, label="alert")
plt.legend(); plt.title("Daily revenue vs baseline"); plt.tight_layout()
```

## 5. Serve: pick the query engine by usage

- **Athena** is serverless and pay-per-query. Good for occasional queries and a first version.
- **Redshift Serverless** suits many users running dashboard queries all day.

Start with Athena on the Glue Data Catalog and move to Redshift when usage justifies it. Check current pricing in the AWS docs before you decide.

## 6. Consume: answer the original question

QuickSight dashboards refreshed daily, a SageMaker churn model trained on the gold tables, and an EventBridge + SNS alert when revenue drops below the baseline. This is where the pipeline earns its keep.

## Five questions that pick the services

1. **What decision does the business need to make?** That defines the output: dashboard, alert or prediction.
2. **What data answers it, and where is it?** Those are your sources.
3. **How fresh must it be?** Daily is batch (Glue, DMS). Seconds is streaming (Kinesis, Lambda, Managed Flink).
4. **How much data, queried how often?** Athena or Redshift; Glue or EMR.
5. **Who can see what?** IAM, Lake Formation permissions, KMS encryption.

## Key takeaways

- The six stages stay the same; the sources and the decisions change.
- Never analyse production directly; copy with CDC.
- Keep raw data untouched, transform into Parquet, and test data quality before it reaches users.
- Choose services by answering the five questions, not by habit.
