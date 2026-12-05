---
permalink: /paper-detail/mmsearch-opd-en/
publication_id: mmsearch-opd
order: 25
featured: true
title: "MMSearch-OPD: Easy Made Hard, Hard Made Learnable for Long-Horizon Multimodal Search Agents"
title_html: "MMSearch-OPD: Easy Made Hard, Hard Made Learnable for Long-Horizon Multimodal Search Agents"
paper_mark: "OPD"
paper_short_name: "MMSearch-OPD"
authors_html: >-
  Huanyao Zhang*, <strong class="pub-card__self">Jiepeng Zhou*</strong>, Jiaye Lin*, Ontai Tang,
  Jingtian Hao, ... <span class="pub-card__more-authors">+7</span>
paper_authors: "Huanyao Zhang*, <strong>Jiepeng Zhou*</strong>, Jiaye Lin*, Ontai Tang, Jingtian Hao, Mugeng Liu, Ru Peng, Lang Mei, Xiaohan Yu, Liyan Liu, Chong Chen†, Wentao Zhang†."
venue: "Arxiv Preprint"
preprint: true
year: 2026
arxiv_url: "https://arxiv.org/abs/2610.22240"
paper_abstract: >-
  Multimodal deep search is moving from short queries to long-horizon investigations that continually acquire evidence. However, training such agents remains constrained by limited challenging training questions and insufficient process feedback. We introduce MMSearch-OPD, combining controllable data refinement with joint reinforcement learning (RL) and on-policy distillation (OPD). Our Refine pipeline performs targeted expansion of reasoning chains derived from existing simple multimodal questions. Parameterized transformations control search depth and cross-modal evidence requirements while reusing existing image–question pairs. For training, answer rewards and lightweight behavior penalties guide RL, while the reward gap modulates token-level teacher guidance on imperfect student trajectories. An exponentially decaying distillation coefficient reduces teacher dependence as training proceeds. Experiments show gains from data refinement and further improvements from joint training after SFT, indicating stronger long-horizon multimodal deep search capabilities.
scholar_title: "MMSearch-OPD: Easy Made Hard, Hard Made Learnable for Long-Horizon Multimodal Search Agents"
bibtex: |-
  @article{zhang2026mmsearch,
    title={MMSearch-OPD: Easy Made Hard, Hard Made Learnable for Long-Horizon Multimodal Search Agents},
    author={Zhang, Huanyao and Zhou, Jiepeng and Lin, Jiaye and Tang, Ontai and Hao, Jingtian and Liu, Mugeng and Peng, Ru and Mei, Lang and Yu, Xiaohan and Liu, Liyan and others},
    journal={arXiv preprint arXiv:2610.22240},
    year={2026}
  }
paper_topics:
  - "Multimodal Search"
  - "Reinforcement Learning"
  - "On-Policy Distillation"
image: "/images/Papers/MMSearch-OPD/MMSearch-OPD.jpg"
image_alt: "MMSearch-OPD data refinement and long-horizon multimodal search example"
image_fit: "contain"
---

## Overview

MMSearch-OPD is a long-horizon multimodal-search framework that combines controllable data refinement with joint reinforcement learning and on-policy distillation.

> **Author notes:** * Equal contribution · † Corresponding authors

## Refine Pipeline

The Refine pipeline turns existing simple multimodal questions into more demanding training tasks by expanding their reasoning chains and controlling both search depth and cross-modal evidence requirements. It reuses existing image–question pairs, reducing the cost of constructing challenging questions from scratch.

## Joint RL and On-Policy Distillation

- **Outcome guidance:** answer rewards and lightweight behavior penalties guide reinforcement learning.
- **Adaptive teacher guidance:** the reward gap controls token-level supervision on imperfect student trajectories.
- **Progressive independence:** an exponentially decaying distillation coefficient gradually reduces dependence on the teacher.

## Results

Experiments show consistent gains from controllable data refinement and additional improvements from joint RL–OPD training after supervised fine-tuning, demonstrating stronger long-horizon multimodal deep-search capabilities.
