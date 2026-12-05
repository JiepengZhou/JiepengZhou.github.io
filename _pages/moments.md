---
permalink: /blog/
title: "Moments"
author_profile: false
layout: moment-index
---

{% comment %}
Moment metadata and post content live together in _moments/*.md.
This page only renders the collection index.
{% endcomment %}

<section class="moment-profile" aria-label="Jiepeng Zhou">
  <img
    class="moment-profile__avatar"
    src="{{ site.author.avatar | relative_url }}"
    alt="{{ site.author.name }}"
  >
  <p class="moment-profile__name">{{ site.author.name }}</p>
  <p class="moment-profile__bio">{{ site.author.bio }}</p>
</section>

{% assign all_moments = site.moments | sort: "moment_date" | reverse %}
{% if jekyll.environment == "production" %}
  {% assign moments = all_moments | where: "moment_public", true %}
{% else %}
  {% assign moments = all_moments %}
{% endif %}

{% if moments.size > 0 %}
{% assign moment_years = moments | group_by_exp: "moment", "moment.moment_date | date: '%Y'" %}
<div class="moment-years" id="moment-list">
  {% for moment_year in moment_years %}
  <section class="moment-year" aria-labelledby="moment-year-{{ moment_year.name }}">
    <h2 class="moment-year__title" id="moment-year-{{ moment_year.name }}">{{ moment_year.name }}</h2>
    <div class="moment-list">
    {% for moment in moment_year.items %}
    <article
      class="moment-entry blog-reveal"
      data-moment-card
      data-moment-tags="{{ moment.moment_tags | join: '|' | downcase | escape }}"
      data-moment-year="{{ moment.moment_date | date: '%Y' }}"
      data-moment-month="{{ moment.moment_date | date: '%m' }}"
    >
      <time
        class="moment-entry__date"
        datetime="{{ moment.moment_date | date_to_xmlschema }}"
        aria-label="{% if moment.moment_location %}{{ moment.moment_location }}, {% endif %}{{ moment.moment_date | date: '%B %-d, %Y' }}"
      >
        <span class="moment-entry__day" aria-hidden="true">{{ moment.moment_date | date: "%d" }}</span>
        <span class="moment-entry__month" aria-hidden="true">{{ moment.moment_date | date: "%b" }}</span>
        {% if moment.moment_location %}
        <span class="moment-entry__location" aria-hidden="true">{{ moment.moment_location }}</span>
        {% endif %}
      </time>

      <div
        class="moment-card"
        style="--moment-cover-position: {{ moment.moment_cover_position | default: 'center center' | escape }};"
      >
        <a
          class="moment-card__link"
          href="{{ moment.url }}"
          aria-label="Open moment: {{ moment.title | escape }}"
        >
          <span class="moment-card__photo">
            {% if moment.moment_cover %}
            <img
              src="{{ moment.moment_cover | prepend: site.baseurl }}"
              alt="{{ moment.moment_cover_alt | default: moment.title }}"
              loading="lazy"
            >
            {% else %}
            <span class="moment-card__cover-placeholder" aria-hidden="true">M</span>
            {% endif %}

            <h3 class="moment-card__title{% unless moment.moment_card_title %} moment-card__title--fallback{% endunless %}">
              {% if moment.moment_card_title %}
                {% for title_line in moment.moment_card_title %}
                <span class="moment-card__title-line{% if title_line.italic %} is-italic{% endif %}">
                  {{ title_line.text }}
                </span>
                {% endfor %}
              {% else %}
                <span class="moment-card__title-line">{{ moment.title }}</span>
              {% endif %}
            </h3>

            {% if moment.moment_demo %}
            <span class="moment-card__demo">LOCAL PREVIEW</span>
            {% endif %}
          </span>

          <span class="moment-card__body">
            {% if moment.moment_summary %}
            <span class="moment-card__summary">{{ moment.moment_summary }}</span>
            {% endif %}
            <span class="moment-card__arrow" aria-hidden="true">↗</span>
          </span>
        </a>
      </div>
    </article>
    {% endfor %}
    </div>
  </section>
  {% endfor %}
</div>
{% else %}
<div class="moment-index-empty">
  <span>🌱</span>
  <h2>The first moment is on the way.</h2>
  <p>This space will collect everyday observations, milestones, and memories beyond a formal CV.</p>
</div>
{% endif %}
