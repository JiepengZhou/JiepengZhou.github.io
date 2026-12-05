---
permalink: /
title: ""
excerpt: ""
author_profile: true
redirect_from: 
  - /about/
  - /about.html
---

{% if site.google_scholar_stats_use_cdn %}
{% assign gsDataBaseUrl = "https://cdn.jsdelivr.net/gh/" | append: site.repository | append: "@" %}
{% else %}
{% assign gsDataBaseUrl = "https://raw.githubusercontent.com/" | append: site.repository | append: "/" %}
{% endif %}
{% assign url = gsDataBaseUrl | append: "google-scholar-stats/gs_data_shieldsio.json" %}

<section class="home-section" id="about-me">
  <h2 class="home-section__title home-intro__title">👋 Hi, I’m Jiepeng <em>(Jaypern)</em>.</h2>
  <div class="home-section__body home-intro__body">
    <p>I am a second-year MPhil student in Data Science at the Hong Kong University of Science and Technology (Guangzhou). My research interests include agentic AI and Vision Understanding &amp; Generation.</p>
    <p>I am currently a research intern in <strong>Tencent Hunyuan</strong>. If you are interested in my life beyond research, feel free to check out my Moments.</p>
  </div>
  <div class="about-actions">
    <a href="{{ site.baseurl }}/blog/" class="about-btn about-btn--post">
      <span>Moments</span>
      <span class="about-btn__arrow" aria-hidden="true">↗</span>
    </a>
    <div class="about-contact">
      <button type="button" class="about-btn about-btn--secondary">Contact</button>
      <div class="about-contact-card">
        <div class="about-contact-card__row">
          <span class="about-contact-card__label">Phone</span>
          <span class="about-contact-card__value">{{ site.author.phone }}</span>
        </div>
        <div class="about-contact-card__row">
          <span class="about-contact-card__label">WeChat</span>
          <span class="about-contact-card__value">{{ site.author.wechat }}</span>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="home-section" id="publications">
  <div class="home-section__heading">
    <h2 class="home-section__title">📝 Publications</h2>
    <a
      class="publication-view-all"
      href="{{ '/publications/' | relative_url }}"
      aria-label="View all publications and intellectual property"
    >
      <span>More</span>
      <span class="publication-view-all__chevron" aria-hidden="true"></span>
    </a>
  </div>
  <div class="home-section__body">
    {% assign featured_publications = site.publications | where: "featured", true | sort: "order" %}
    <div class="pub-list">
      {% for publication in featured_publications %}
        {% include publication-card.html publication=publication interactive=true %}
      {% endfor %}
    </div>
    {% include publication-modal.html publications=featured_publications %}
  </div>
</section>

<section class="home-section" id="educations">
  <h2 class="home-section__title">📖 Educations</h2>
  <div class="home-section__body" markdown="1">

    {% capture _education_raw %}{% include_relative education.md %}{% endcapture %}
    {% assign _education_body = _education_raw | split: '---' | last %}
    {% assign _education_body = _education_body | replace_first: '# 📖 Educations', '' %}
    {{ _education_body | markdownify }}

  </div>
</section>

<section class="home-section" id="internships">
  <h2 class="home-section__title">💻 Internships</h2>
  <div class="home-section__body" markdown="1">

    {% capture _internships_raw %}{% include_relative internships.md %}{% endcapture %}
    {% assign _internships_body = _internships_raw | split: '---' | last %}
    {% assign _internships_body = _internships_body | replace_first: '# 💻 Internships', '' %}
    {{ _internships_body | markdownify }}

  </div>
</section>

<section class="home-section" id="honors-and-awards">
  <h2 class="home-section__title">🎖 Honors and Awards</h2>
  <div class="home-section__body" markdown="1">

    {% capture _honors_raw %}{% include_relative honors.md %}{% endcapture %}
    {% assign _honors_body = _honors_raw | split: '---' | last %}
    {% assign _honors_body = _honors_body | replace_first: '# 🎖 Honors and Awards', '' %}
    {{ _honors_body | markdownify }}

  </div>
</section>

<section class="home-section" id="competitions">
  <h2 class="home-section__title">💬 Competitions</h2>
  <div class="home-section__body" markdown="1">

    {% capture _competitions_raw %}{% include_relative competitions.md %}{% endcapture %}
    {% assign _competitions_body = _competitions_raw | split: '---' | last %}
    {% assign _competitions_body = _competitions_body | replace_first: '# 💬 Competitions', '' %}
    {{ _competitions_body | markdownify }}

  </div>
</section>

<section class="home-section home-section--closing" id="closing">
  <div class="closing-card">
    <div class="closing-card__message">
      <h2 class="closing-card__greeting">Thanks for stopping by!</h2>
      <p class="closing-card__text">I am actively seeking <span class="closing-highlight">Ph.D. opportunities</span> for Fall 2027 / Spring 2028.</p>
      <p class="closing-card__sub">Feel free to reach out if you'd like to collaborate.</p>
    </div>

    <aside class="closing-quote" aria-label="Personal motto">
      <div class="home-quote-card__content">
        <span class="home-quote-card__icon" aria-hidden="true"></span>
        <blockquote class="home-quote-card__body">
          <p class="home-quote-card__text">Embrace all that unfolds, and keep striving to become better.</p>
        </blockquote>
      </div>
      <div class="home-quote-card__meta">
        <span>&copy; {{ site.time | date: "%Y" }} {{ site.author.name | default: site.title }}</span>
        <span>Last updated: {{ site.time | date: "%b %-d, %Y" }}</span>
      </div>
    </aside>
  </div>
</section>
