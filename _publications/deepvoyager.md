---
permalink: /paper-detail/deepvoyager-en/
publication_id: deepvoyager
order: 20
featured: true
title: "DeepVoyager-VL: Incentivizing Vision-in-the-Loop Search for Long-Horizon Multimodal Agents"
title_html: "DeepVoyager-VL: Incentivizing Vision-in-the-Loop Search for Long-Horizon Multimodal Agents"
paper_mark: "DV"
paper_short_name: "DeepVoyager-VL"
authors_html: >-
  Huanyao Zhang*, <strong class="pub-card__self">Jiepeng Zhou*</strong>, Runhao Zhao*, Yanzhe Shan,
  Jiaoyang Chen, ... <span class="pub-card__more-authors">+9</span>
paper_authors: "Huanyao Zhang*, <strong>Jiepeng Zhou*</strong>, Runhao Zhao*, Yanzhe Shan, Jiaoyang Chen, Bowen Zhou, Bo Li, Fang Wang, Jialong Wu, Zhengwei Tao, Lang Mei, Xiaohan Yu, Chong Chen, Wentao Zhang"
venue: "AAAI'27"
rating: "CCF A"
arxiv_url: "https://arxiv.org/abs/2608.01827"
paper_abstract: >-
  Multimodal large language models (MLLMs) have advanced visual understanding and reasoning, yet their static parametric knowledge limits their ability to address knowledge-intensive and dynamically evolving open-world problems. To move beyond this limitation, multimodal deep search has emerged as a key direction for open-world information access, evolving from single-turn factual retrieval toward long-horizon, multi-turn search guided by visual evidence. However, existing methods typically confine vision to the input or answer stage, overlooking its role in intermediate reasoning, and lack designs tailored to long-horizon interaction. Consequently, visual evidence rarely drives continued retrieval, constraining both interaction depth and reasoning span. To address these limitations, we propose DeepVoyager-VL, a long-horizon multimodal deep-search framework for vision-in-the-loop search. Specifically, we construct a multimodal event graph to drive data synthesis, yielding problems with intermediate visual dependencies and long reasoning chains. We then design an agent framework for active visual acquisition and on-demand image loading. Finally, we fine-tune models on the synthesized data without reinforcement learning. Extensive experiments across ten multimodal search benchmarks demonstrate the effectiveness of our method.
scholar_title: "DeepVoyager-VL: Incentivizing Vision-in-the-Loop Search for Long-Horizon Multimodal Agents"
bibtex: |-
  @article{zhang2026deepvoyager,
    title={DeepVoyager-VL: Incentivizing vision-in-the-loop search for long-horizon multimodal agents},
    author={Zhang, Huanyao and Zhou, Jiepeng and Zhao, Runhao and Shan, Yanzhe and Chen, Jiaoyang and Zhou, Bowen and Li, Bo and Wang, Fang and Wu, Jialong and Tao, Zhengwei and others},
    journal={arXiv preprint arXiv:2608.01827},
    year={2026}
  }
paper_topics:
  - "Multimodal Agent"
  - "Deep Search"
  - "Vision-in-the-Loop"
image: "/images/Papers/DeepVoyager/DeepVoyager.png"
image_alt: "DeepVoyager-VL long-horizon multimodal search framework"
---

## Overview

DeepVoyager-VL is a long-horizon multimodal deep-search framework that places visual evidence inside the search and reasoning loop. Unlike methods that use vision only at the input or answer stage, it allows intermediate visual observations to guide subsequent retrieval.

## Method

- **Multimodal event graph:** drives data synthesis and produces questions with intermediate visual dependencies and long reasoning chains.
- **Active visual acquisition:** enables the agent to seek additional visual evidence during multi-turn search.
- **On-demand image loading:** loads relevant images when needed instead of fixing all visual inputs in advance.
- **Supervised fine-tuning:** trains models on the synthesized trajectories without reinforcement learning.

## Results

Experiments across ten multimodal search benchmarks demonstrate that DeepVoyager-VL consistently improves long-horizon visual search and reasoning, showing the value of integrating vision throughout the retrieval process.
