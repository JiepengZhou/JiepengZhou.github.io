---
permalink: /paper-detail/deltaui-en/
publication_id: deltaui
order: 50
title: "DeltaUI: Framework-Normalized UI State Transition Modeling for Multi-Task Front-End Engineering"
title_html: "DeltaUI: Framework-Normalized UI State Transition Modeling for Multi-Task Front-End Engineering"
paper_mark: "ΔUI"
paper_short_name: "DeltaUI"
authors_html: >-
  Jiaye Lin, Zhongxu Guan, Huanyao Zhang, Zonghao Ying, Yuehan Zhang, Bohan Zeng,
  <strong class="pub-card__self">Jiepeng Zhou</strong>, ... <span class="pub-card__more-authors">+2</span>
paper_authors: "Jiaye Lin, Zhongxu Guan, Huanyao Zhang, Zonghao Ying, Yuehan Zhang, Bohan Zeng, <strong>Jiepeng Zhou</strong>, Peilin Zhao, Wentao Zhang"
venue: "ACM MM ’26"
rating: "CCF A"
arxiv_url:
paper_url: "https://dl.acm.org/doi/10.1145/3767308.3835449"
paper_source: "ACM"
doi: "10.1145/3767308.3835449"
isbn: "9798400722134"
pages: "5972–5981"
publisher: "Association for Computing Machinery"
location: "Rio de Janeiro, Brazil"
scholar_title: "DeltaUI: Framework-Normalized UI State Transition Modeling for Multi-Task Front-End Engineering"
bibtex: |-
  @inproceedings{10.1145/3767308.3835449,
  author = {Lin, Jiaye and Guan, Zhongxu and Zhang, Huanyao and Ying, Zonghao and Zhang, Yuehan and Zeng, Bohan and Zhou, Jiepeng and Zhao, Peilin and Zhang, Wentao},
  title = {DeltaUI: Framework-Normalized UI State Transition Modeling for Multi-Task Front-End Engineering},
  year = {2026},
  isbn = {9798400722134},
  publisher = {Association for Computing Machinery},
  address = {New York, NY, USA},
  url = {https://doi.org/10.1145/3767308.3835449},
  doi = {10.1145/3767308.3835449},
  abstract = {Multimodal Large Language Models (MLLMs) are emerging as a foundation for automated front-end engineering because they enable joint reasoning over screenshots and natural-language instructions. However, most front-end assistants treat this workflow as a set of isolated code-generation tasks, directly decoding framework-specific syntax for each request. This direct-decoding paradigm leaves three limitations unresolved: (i) it provides no transferable prediction target across tasks and frameworks, (ii) it offers no stable representation for localized edits and repairs, and (iii) it provides no auditable path from multimodal input to executable outcomes. In this paper, we propose DeltaUI, a unified framework that recasts generation, editing, and repair as predictions of transitions in a shared, framework-normalized UI state space, modeling UI change rather than directly decoding target code. DeltaUI begins by parsing heterogeneous front-end artifacts into a typed UI state graph that separates shared UI semantics from framework-specific surface syntax. It then uses a multimodal transition model to predict structured state operations by encoding the source state and multimodal evidence (e.g., screenshots, instructions, and issues), preserving explicit source-to-update correspondence. A deterministic framework-conditioned realizer converts the resulting state into target-framework code. Finally, an execution-aware critic drives a bounded refinement loop using compiler and render feedback, ensuring the full path remains auditable. Extensive experiments on DesignBench and Design2Code demonstrate that modeling UI-state transitions yields consistent gains over direct code-decoding baselines across multiple MLLM backbones while retaining effective transfer to real-world webpages. The code and implementation of DeltaUI are provided in the supplementary material.},
  booktitle = {Proceedings of the 34th ACM International Conference on Multimedia},
  pages = {5972–5981},
  numpages = {10},
  keywords = {multimodal code generation, front-end engineering, ui state modeling, program repair, multi-task learning},
  location = {Rio de Janeiro, Brazil},
  series = {MM '26}
  }
paper_topics:
  - "Multimodal Front-End"
  - "UI Generation"
  - "Code Agent"
image: "/images/Papers/DeltaUI/DeltaUI.png"
image_alt: "DeltaUI framework-normalized UI state transition framework"
---

## Overview

DeltaUI is a unified framework for multimodal front-end generation, editing, and repair. Instead of directly decoding framework-specific code, it models each task as a structured transition in a shared, framework-normalized UI state space.

## Key Ideas

- **Typed UI state graph:** separates shared UI semantics from framework-specific syntax.
- **Multimodal transition model:** predicts structured state operations from the source UI, screenshots, instructions, and issue descriptions.
- **Deterministic code realization:** converts the updated state into executable code for the target framework.
- **Execution-aware refinement:** uses compiler and rendering feedback to iteratively improve the result through a bounded, auditable loop.

## Results

Experiments on DesignBench and Design2Code show consistent improvements over direct code-decoding baselines across multiple MLLM backbones, together with effective transfer to real-world webpages.
