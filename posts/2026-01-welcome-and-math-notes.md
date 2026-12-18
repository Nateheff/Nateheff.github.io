---
title: "[Sample Post] Writing Math & ML Notes in Markdown"
date: "2026-01-15"
tags: ["Math", "Guide"]
summary: "A template post demonstrating clean typography, inline and display LaTeX equations via KaTeX, and syntax-formatted code blocks."
---

This is a **template Markdown post**. Replace or delete this file whenever you are ready to publish your own writing. Any `.md` file you place in the `posts/` folder is rendered directly in the browser with full LaTeX support.

## Inline and Display Equations

Because applied math and machine learning writing relies heavily on notation, this site loads **KaTeX** automatically. You can write inline math like $\theta_{t+1} = \theta_t - \eta \nabla \mathcal{L}(\theta_t)$ or centered display equations:

$$
\mathcal{L}_{\text{ELBO}}(\theta, \phi; x) = \mathbb{E}_{q_\phi(z \mid x)}\!\left[\log p_\theta(x \mid z)\right] - D_{\mathrm{KL}}\!\left(q_\phi(z \mid x) \,\|\, p(z)\right)
$$

## Code Snippets

Share short PyTorch, JAX, or NumPy experiments cleanly:

```python
import numpy as np

def power_iteration(A: np.ndarray, num_steps: int = 50) -> float:
    """Estimate the leading eigenvalue of a symmetric matrix."""
    v = np.random.randn(A.shape[1])
    v /= np.linalg.norm(v)
    for _ in range(num_steps):
        v = A @ v
        v /= np.linalg.norm(v)
    return float(v @ A @ v)
```

> **Tip:** Keep posts focused—short derivations, paper critiques, and clean visualizations are often the most memorable pieces on an undergraduate researcher's site.
