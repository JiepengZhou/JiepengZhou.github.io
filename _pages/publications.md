---
permalink: /publications/
title: "Publications"
author_profile: true
---

{% comment %}
Publication metadata and detail content live together in _publications/*.md.
This page renders the full publication and intellectual-property archive.
{% endcomment %}

# 📝 Research Outputs

{% assign publications = site.publications | sort: "order" %}
<div class="publication-archive">
  <section class="publication-archive__section" aria-labelledby="archive-publications-title">
    <header class="publication-archive__header">
      <div>
        <h2 id="archive-publications-title">📚 Publications</h2>
      </div>
    </header>

    <div class="pub-list">
      {% for publication in publications %}
        {% include publication-card.html publication=publication interactive=false %}
      {% endfor %}
    </div>
  </section>

  <section class="publication-archive__section" aria-labelledby="archive-patents-title">
    <header class="publication-archive__header">
      <div>
        <h2 id="archive-patents-title">💡 Patents</h2>
      </div>
    </header>

    <article class="intellectual-property-card intellectual-property-card--single">
      <h3><a href="{{ '/paper-detail/bhl-en/' | relative_url }}">BHL: A Method for Identifying Generative Long Text</a></h3>
      <p>A hierarchical attention mechanism distinguishes AI-generated long text from human-written text.</p>
      <p class="intellectual-property-card__meta">
        <span>Granted</span>
        <span>First Author</span>
        <span>Patent No. ZL202410848653.9</span>
      </p>
    </article>
  </section>

  <section class="publication-archive__section" aria-labelledby="archive-copyrights-title">
    <header class="publication-archive__header">
      <div>
        <h2 id="archive-copyrights-title">💾 Software Copyrights</h2>
      </div>
    </header>

    <div class="intellectual-property-list">
      <article class="intellectual-property-card">
        <h3>Hospice Care Platform Based on Front-End and Back-End Separation</h3>
        <p>A one-stop hospice-care platform built with Spring Boot and Vue 3.</p>
        <p class="intellectual-property-card__meta">
          <span>First Author</span>
          <span>Registration No. 2024SR0577013</span>
        </p>
      </article>

      <article class="intellectual-property-card">
        <h3>WordWorld Vocabulary Software</h3>
        <p>A personalized Windows vocabulary-learning application built with C#.</p>
        <p class="intellectual-property-card__meta">
          <span>First Author</span>
          <span>Registration No. 2024SR1130897</span>
        </p>
      </article>
    </div>
  </section>
</div>

{% include publication-modal.html publications=publications %}
