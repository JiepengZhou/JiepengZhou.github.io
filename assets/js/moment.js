(function () {
  var revealItems = Array.prototype.slice.call(
    document.querySelectorAll('.blog-reveal')
  );

  if (revealItems.length === 0) return;

  if (!('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    revealItems.forEach(function (item) {
      item.classList.add('blog-reveal--in');
    });
    return;
  }

  var revealStartedAt = window.performance.now();
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var item = entry.target;

      if (!entry.isIntersecting) {
        if (item._momentRevealTimer) {
          window.clearTimeout(item._momentRevealTimer);
          item._momentRevealTimer = null;
        }

        if (entry.boundingClientRect.bottom < 0) {
          item.classList.add('blog-reveal--from-above');
        } else {
          item.classList.remove('blog-reveal--from-above');
        }

        if (item.hasAttribute('data-moment-revealed')) {
          item.classList.remove('blog-reveal--in');
        }
        return;
      }

      var firstReveal = !item.hasAttribute('data-moment-revealed');
      var itemIndex = revealItems.indexOf(item);
      var isInitialBatch = firstReveal &&
        window.performance.now() - revealStartedAt < 1800;
      var delay = isInitialBatch ? 120 + Math.min(itemIndex, 4) * 240 : 0;

      item.style.setProperty('--moment-reveal-delay', '0ms');
      item.setAttribute('data-moment-revealed', 'true');

      var showItem = function () {
        item._momentRevealTimer = null;
        item.classList.add('blog-reveal--in');
      };

      if (delay > 0) {
        item._momentRevealTimer = window.setTimeout(function () {
          window.requestAnimationFrame(showItem);
        }, delay);
      } else {
        window.requestAnimationFrame(showItem);
      }
    });
  }, {
    threshold: 0.08,
    rootMargin: '40px 0px 40px 0px'
  });

  revealItems.forEach(function (item) {
    observer.observe(item);
  });
})();
