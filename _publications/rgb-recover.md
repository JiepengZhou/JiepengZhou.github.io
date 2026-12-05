---
permalink: /paper-detail/rgb-recover-en/
publication_id: rgb-recover
order: 22
featured: false
title: "Distill What RGB Can Recover: Privileged 3D Evidence for RGB-Only Vision-Language Models"
title_html: "Distill What RGB Can Recover: Privileged 3D Evidence for RGB-Only Vision-Language Models"
paper_mark: "RGB"
paper_short_name: "Distill What RGB Can Recover"
authors_html: >-
  Yanbin Hu, Jin Cui, Jun Ye, <strong class="pub-card__self">Jiepeng Zhou</strong>, Jiangcheng Song,
  ... <span class="pub-card__more-authors">+2</span>
paper_authors: "Yanbin Hu, Jin Cui, Jun Ye, <strong>Jiepeng Zhou</strong>, Jiangcheng Song, Boran Zhao, Pengju Ren."
venue: "AAAI'27"
rating: "CCF A"
arxiv_url: "https://arxiv.org/abs/2608.00110"
paper_abstract: >-
  3D scene understanding requires reasoning about entity existence, spatial layout, and object relations, yet RGB images alone often provide insufficient 3D cues. Existing 3D-VLMs commonly rely on depth or 3D-position-aware inputs at inference time, introducing additional acquisition, reconstruction, or annotation costs that limit RGB-only deployment. We therefore study how training-time 3D evidence can be converted into spatial reasoning capabilities retained under RGB-only inference. We propose a privileged-evidence distillation framework that constructs a distillable teacher through a unified evidence interface and controlled residual injection, and transfers its knowledge to a deployable student receiving only RGB images and questions through logit and structured representation distillation. To avoid imitating teacher signals unsupported by RGB, we further introduce evidence-sensitivity-guided distillation, which uses corrupted evidence to identify highly evidence-dependent targets and down-weight their supervision. We also define a recoverability decomposition based on the matched baseline, teacher, and student, separating privileged gains into RGB-recoverable improvements and residual teacher advantages. Across four benchmarks, the teacher achieves the best result on 7 of 11 reported metrics among the compared methods. The RGB-only student outperforms its matched baseline on all 11 metrics, including gains of 10.4 ScanQA CIDEr and 19.1 Scan2Cap CIDEr@0.5, without additional inference-time inputs. These results validate the effectiveness of training-time privileged 3D evidence distillation for both teacher performance and deployable RGB-only spatial reasoning. Separately, our matched baseline–teacher–student analysis characterizes privileged-gain transfer across evidence types and spatial skills.
scholar_title: "Distill What RGB Can Recover: Privileged 3D Evidence for RGB-Only Vision-Language Models"
bibtex: ""
paper_topics:
  - "3D Scene Understanding"
  - "Knowledge Distillation"
  - "RGB-Only VLMs"
image: "/images/Papers/RGB-Recover/RGB-Recover.jpg"
image_alt: "Privileged 3D evidence distillation framework for an RGB-only vision-language model"
---

## Overview

This work studies how privileged 3D evidence available during training can improve spatial reasoning while preserving RGB-only inference. A privileged teacher receives RGB together with depth, object, and relation evidence, while the deployable student receives only RGB images and questions.

## Method

- **Unified evidence interface:** converts heterogeneous depth, object, and relation information into a common representation.
- **Controlled residual injection:** constructs a strong teacher while limiting excessive deviation from RGB representations.
- **Logit and structural distillation:** transfers the teacher's spatial knowledge into an RGB-only student.
- **Evidence-sensitivity guidance:** down-weights targets whose teacher predictions depend too heavily on evidence unavailable from RGB.
- **Recoverability decomposition:** separates privileged improvements that RGB can recover from residual teacher-only advantages.

## Results

Across four benchmarks, the privileged teacher achieves the best result on 7 of 11 reported metrics. The RGB-only student improves over its matched baseline on all 11 metrics, including gains of **10.4 ScanQA CIDEr** and **19.1 Scan2Cap CIDEr@0.5**, without requiring additional inputs during inference.
