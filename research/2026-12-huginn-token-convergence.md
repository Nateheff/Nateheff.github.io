---
title: "Huginn Token Convergence Pilot: Interactive Results"
date: "2026-12-17"
tags: ["Research", "Huginn", "Interpretability", "Recurrent LLM"]
summary: "Exploring how early predictive uncertainty relates to token settling across 64 recurrent loops on GSM8K."
---

**[Explore the full interactive report & all 40 token-trajectory visualizations →](https://nateheff.github.io/huginn-token-convergence/)**

**How is a computation distributed across token positions and recurrences, and what determines when information at one position influences a dependent prediction?**

- What task-relevant information does its state contain?
- Which other positions use that information?
- At which recurrences does that influence matter?
- Does the model revisit and revise information, or mainly reuse an already established representation?

## First Experiment

Using **Huginn 3.5B with `n_steps=64` on the GSM8K dataset**, between each recurrent loop we capture the *output hidden state* and pass it through the *coda* to calculate the *prediction distribution at this point*:

$$
H^{(r)} \longrightarrow \text{coda} \longrightarrow \text{output normalization/projection} \longrightarrow \text{logits} \longrightarrow \text{softmax probabilities}
$$

Using these hidden states and prediction distributions, we take the following measurements:

1. How far is the current prediction distribution from the final (loop 64) distribution? **JS (Jensen-Shannon) distance to loop 64**
2. How much has the prediction distribution changed since the previous loop? **JS distance to adjacent loop**
3. How spread out / "uncertain" is the current distribution? **Entropy**
4. What is the current top token and what is its probability/confidence?

In addition, we compute *hidden-state distances, cosine distances, and norms* directly from the hidden states.

To calculate these, we pass each example (from the GSM8K dataset) through the model and record the initial state, and then we replay each example using the saved initial states.

## Results

![](https://nateheff.github.io/huginn-token-convergence/population_convergence.png)

*Figure 1: Population convergence ([vector PDF](https://nateheff.github.io/huginn-token-convergence/population_convergence.pdf)). "Fraction confirmed settled" is the proportion of hidden states that "settled" (coda output predicts the eventual chosen output token as the top token and doesn't change, and hidden states don't change much after this point) for a single example. Cap is 64 loops.*

Prediction settling depth is the earliest recurrence after which:

1. JS divergence to loop 64 stays below the threshold (0.001 nats).
2. Adjacent-loop JS divergence also stays below the threshold.
3. At least five recurrence observations remain to confirm that stability.

If a token satisfies those requirements starting at loop 18, its settling depth is 18.

If we cannot confirm settling within the observation window, its true settling depth remains unknown. For certain descriptive plots and correlations, we assign it **65**.

**That 65 is a placeholder, not an observed convergence time.** This is why the plot says "capped settling score."

![](https://nateheff.github.io/huginn-token-convergence/roles_and_difficulty.png)

*Figure 2: Token roles and difficulty correlations ([vector PDF](https://nateheff.github.io/huginn-token-convergence/roles_and_difficulty.pdf)). Left: How settling point varies across different "types" of tokens in a response; each point is the mean of each category within a response. Right: Correlation between mean within-example settling score and different metrics. Surprisal (how unexpected is the generated/chosen token?) is measured as $\text{Surprisal}(T) = -\ln(\text{prob}(Y))$, where low surprisal means high predicted probability. Entropy (how spread out the whole next-token probability distribution is) averages the surprisal across all possible tokens weighted by their probability.*

## One Example: GSM8K 297

**[Inspect GSM8K 297 interactively →](https://nateheff.github.io/huginn-token-convergence/example_0297.html)**

![](https://nateheff.github.io/huginn-token-convergence/example_0297_heatmap.png)

*Figure 3: GSM8K 297 convergence heatmap ([vector PDF](https://nateheff.github.io/huginn-token-convergence/example_0297_heatmap.pdf)). Top: For each token in the output (~210 tokens), how each token's prediction distribution JS distance changes as recurrence increases. Middle: Say we have the output "The answer" and then the model predicts the next token to be "is", so now we have "The answer is". The model takes the embedding of "is", processes that position using the previous context, and after 64 recurrences produces a distribution over the next token ("96" in this example). The "prediction-position hidden state" for each token is the hidden state for "is" during the forward pass that predicts "96"; the distance is between each of those hidden states and the final loop-64 hidden state used to predict "96". Bottom: The hidden state of each token's own computation (the newest token) compared to its final-recurrence hidden state.*

![](https://nateheff.github.io/huginn-token-convergence/example_0297_trajectories.png)

*Figure 4: GSM8K 297 token trajectories ([vector PDF](https://nateheff.github.io/huginn-token-convergence/example_0297_trajectories.pdf)).*