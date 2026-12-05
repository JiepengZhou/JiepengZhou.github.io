---
permalink: /paper-detail/v-socrate-en/
publication_id: v-socrate
order: 10
featured: true
title: "V-Socrate: Socratic Multi-Agent Keyframe Selection for Long Video Understanding"
title_html: "V-Socrate: Socratic Multi-Agent Keyframe Selection for Long Video Understanding"
paper_mark: "V-S"
paper_short_name: "V-Socrate"
authors_html: >-
  <strong class="pub-card__self">Jiepeng Zhou*</strong>, Huanyao Zhang*, Jin Cui*, Shen Li, ...
  <span class="pub-card__more-authors">+5</span>
paper_authors: "<strong>Jiepeng Zhou*</strong>, Huanyao Zhang*, Jin Cui*, Shen Li, Jiaye Lin, Yongqiang Zhao, Hongzhen Huang, Linyu Li, Guang Liu."
venue: "AAAI'27"
rating: "CCF A"
arxiv_url: ""
paper_abstract: >-
  Multimodal large language models encode videos as visual tokens, but hour-long inputs quickly exceed practical context and compute budgets, motivating compact, question-relevant keyframe selection as a practical strategy for long-video question answering. Existing methods rely either on one-shot, unverified, duration-agnostic retrieval, which risks overlooking temporally sparse evidence, or on agentic pipelines with proprietary LLMs, which weaken fine-grained visual grounding and limit reproducibility with open-source backbones. We therefore present V-Socrate, a training-free, duration-aware explore-then-verify framework that decouples candidate-frame exploration from full-resolution visual verification. In Phase I, the Selection Agent directly explores the raw video and proposes candidate frame IDs; in Phase II, an independent Reflector Agent inspects the corresponding frames at full resolution and either returns targeted feedback for re-exploration or confirms the set for the frozen downstream VLM. Experiments across three open-source VLMs on LongVideoBench and Video-MME show that V-Socrate generally improves accuracy while passing fewer frames to the downstream VLM. With Qwen3-VL-8B, it reaches 66.19 on LongVideoBench, outperforming the strongest frame-selection baseline by 3.21 points while using 12.5% fewer frames than Uniform. On Video-MME, it reaches 67.22 overall and outperforms Uniform by 1.33 points across the 1,800 medium- and long-video questions. It also outperforms existing video-agent pipelines under matched open-source backbones.
scholar_title: "V-Socrate: Socratic Multi-Agent Keyframe Selection for Long Video Understanding"
bibtex: ""
paper_topics:
  - "Long Video Understanding"
  - "Multi-Agent"
  - "Keyframe Selection"
image: "/images/Papers/V-Socrate/V-Socrate.png"
image_alt: "V-Socrate multi-agent keyframe selection framework"
---

## Overview

V-Socrate is a training-free, duration-aware explore-then-verify framework for long-video question answering. It selects compact, question-relevant keyframes to reduce the visual-token and computational costs of processing hour-long videos.

## Method

- **Selection Agent:** explores the raw video and proposes candidate frame IDs.
- **Reflector Agent:** examines the selected frames at full resolution and either provides targeted feedback for another exploration round or confirms the final set.
- **Frozen downstream VLM:** answers the question using only the verified keyframes.

This separation between coarse exploration and full-resolution verification improves visual grounding while remaining reproducible with open-source VLMs.

## Results

- Evaluated with three open-source VLMs on LongVideoBench and Video-MME.
- With Qwen3-VL-8B, V-Socrate achieves **66.19** on LongVideoBench, exceeding the strongest frame-selection baseline by **3.21 points** while using **12.5% fewer frames** than uniform sampling.
- On Video-MME, it achieves **67.22** overall and outperforms uniform sampling by **1.33 points** across 1,800 medium- and long-video questions.
- It also outperforms existing video-agent pipelines under matched open-source backbones.
