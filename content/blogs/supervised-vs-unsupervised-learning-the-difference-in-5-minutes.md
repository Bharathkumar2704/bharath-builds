---
title: "Supervised vs Unsupervised Learning: The Difference in 5 Minutes"
slug: "supervised-vs-unsupervised-learning-the-difference-in-5-minutes"
type: "blog"
category: "AI Engineering"
tags: ["Machine Learning", "Scikit-learn", "Classification", "Clustering", "Python"]
summary: "Supervised learning learns from labelled answers; unsupervised learning finds structure on its own. A short guide with a diagram and two Python examples you can run in your browser."
date: "2026-12-04"
published: true
cover: "/uploads/2026/12/mx97l00i-untitled-cover.webp"
---

Almost every machine learning problem starts with one question: **do you already know the right answers for your training data?** If yes, you're doing supervised learning. If no, you're doing unsupervised learning. That single difference changes the algorithms you use, how you measure success, and what the model gives you back.

## The core idea

```mermaid
flowchart LR
    subgraph S[Supervised]
        A[Data + labels<br/>e.g. emails marked spam / not spam] --> B[Train model] --> C[Predict label<br/>for new data]
    end
    subgraph U[Unsupervised]
        D[Data only<br/>no labels] --> E[Find patterns] --> F[Groups, structure<br/>or anomalies]
    end
```

- **Supervised learning** learns a mapping from inputs to a known output. You show it thousands of examples *with the answer attached*, and it learns to produce the answer for new examples.
- **Unsupervised learning** gets no answers. It looks for structure in the data itself: which points are similar, which are unusual, which features move together.

## Side by side

| | Supervised | Unsupervised |
| :--- | :--- | :--- |
| Training data | Inputs **and** labels | Inputs only |
| Goal | Predict a known target | Discover hidden structure |
| Typical tasks | Classification, regression | Clustering, dimensionality reduction, anomaly detection |
| Example algorithms | Logistic regression, random forest, XGBoost | K-Means, DBSCAN, PCA, Isolation Forest |
| How you measure success | Accuracy, precision/recall, RMSE against true labels | Harder: silhouette score, business sense, manual review |
| Real example | Predict if a customer will churn | Group customers into segments |

## Example 1: Supervised (classification)

A bank knows which past customers repaid their loans. It trains a model on that history so it can score new applicants. Below, two features stand in for income and credit score, and the label is *repaid* or *defaulted*. The model learns the boundary between them.

Press **▶ Run** to train it in your browser:

```python run
import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import make_blobs
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

# Labelled data: X = features, y = the known answer (0 = defaulted, 1 = repaid)
X, y = make_blobs(n_samples=300, centers=2, cluster_std=2.8, random_state=7)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=0)

model = LogisticRegression().fit(X_train, y_train)
print(f"Accuracy on unseen data: {model.score(X_test, y_test):.0%}")

# Draw the learned decision boundary
xx, yy = np.meshgrid(np.linspace(X[:, 0].min() - 1, X[:, 0].max() + 1, 200),
                     np.linspace(X[:, 1].min() - 1, X[:, 1].max() + 1, 200))
zz = model.predict(np.c_[xx.ravel(), yy.ravel()]).reshape(xx.shape)

plt.figure(figsize=(6, 4))
plt.contourf(xx, yy, zz, alpha=0.15, cmap="cool")
plt.scatter(X[:, 0], X[:, 1], c=y, cmap="cool", edgecolor="k", s=25)
plt.title("Supervised: the model learns the line between known labels")
plt.xlabel("feature 1 (e.g. income)"); plt.ylabel("feature 2 (e.g. credit score)")
plt.tight_layout()
```

The colours were given to the model during training. Its job was to learn where to draw the line, and we can check it against answers it never saw (the accuracy printed above).

## Example 2: Unsupervised (clustering)

An online store has purchase data but no labels. It wants to know which kinds of customers it has, without deciding the groups in advance. K-Means looks only at the data and finds the groups itself.

```python run
import matplotlib.pyplot as plt
from sklearn.datasets import make_blobs
from sklearn.cluster import KMeans

# Unlabelled data: we deliberately ignore the true groups
X, _ = make_blobs(n_samples=300, centers=3, cluster_std=1.1, random_state=42)

kmeans = KMeans(n_clusters=3, n_init=10, random_state=0).fit(X)
labels = kmeans.labels_

for k in range(3):
    print(f"Segment {k}: {sum(labels == k)} customers")

plt.figure(figsize=(6, 4))
plt.scatter(X[:, 0], X[:, 1], c=labels, cmap="viridis", s=25, edgecolor="k")
plt.scatter(*kmeans.cluster_centers_.T, c="red", marker="X", s=200, label="segment centre")
plt.title("Unsupervised: K-Means discovers 3 groups with no labels")
plt.xlabel("feature 1 (e.g. order frequency)"); plt.ylabel("feature 2 (e.g. basket size)")
plt.legend(); plt.tight_layout()
```

Nobody told the algorithm what the groups mean. A human still has to look at each segment and name it, for example "frequent small-basket buyers".

## How to choose

1. **Do you have reliable labels?** Use supervised learning. If labels are expensive, label a small sample first.
2. **No labels, and you want to explore?** Use unsupervised learning to find segments, outliers or patterns.
3. **Both are common in one pipeline:** cluster customers first (unsupervised), then train a churn model per segment (supervised).

> There's also a middle ground: **semi-supervised** learning (a few labels, lots of unlabelled data) and **reinforcement learning** (learning from rewards). Those are topics for another post.

## Key takeaways

- The difference is **labels**: supervised learns from known answers, unsupervised finds structure without them.
- Supervised models are easy to evaluate against the truth; unsupervised results need human judgement.
- Classification and regression are supervised; clustering and dimensionality reduction are unsupervised.
- Real projects often combine both.
