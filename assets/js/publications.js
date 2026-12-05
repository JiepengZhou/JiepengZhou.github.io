(function () {
  'use strict';

  var dialog = document.getElementById('publication-dialog');
  var dataElement = document.getElementById('publication-data');
  if (!dialog || !dataElement) return;

  var papers;
  try {
    papers = JSON.parse(dataElement.textContent);
  } catch (error) {
    return;
  }
  if (!Array.isArray(papers) || !papers.length) return;

  var content = dialog.querySelector('[data-publication-content]');
  var status = dialog.querySelector('[data-publication-status]');
  var scrollArea = dialog.querySelector('[data-publication-scroll]');
  var dialogClose = dialog.querySelector('[data-publication-close]');
  var label = document.getElementById('publication-dialog-label');
  var baseurl = dialog.getAttribute('data-baseurl') || '';
  var paperById = {};
  var articleCache = {};
  var requestSequence = 0;
  var returnFocus = null;
  var reader = document.getElementById('paper-reader');
  var readerViewport = reader && reader.querySelector('[data-paper-reader-viewport]');
  var readerCanvas = reader && reader.querySelector('[data-paper-reader-canvas]');
  var readerMessage = reader && reader.querySelector('[data-paper-reader-message]');
  var readerMessageText = reader && reader.querySelector('[data-paper-reader-message-text]');
  var readerRetry = reader && reader.querySelector('[data-paper-reader-retry]');
  var readerMessageOpen = reader && reader.querySelector('[data-paper-reader-message-open]');
  var readerLoading = reader && reader.querySelector('[data-paper-reader-loading]');
  var readerPageStatus = reader && reader.querySelector('[data-paper-reader-page]');
  var readerPrevious = reader && reader.querySelector('[data-paper-reader-previous]');
  var readerNext = reader && reader.querySelector('[data-paper-reader-next]');
  var readerZoomOut = reader && reader.querySelector('[data-paper-reader-zoom-out]');
  var readerZoomIn = reader && reader.querySelector('[data-paper-reader-zoom-in]');
  var readerReset = reader && reader.querySelector('[data-paper-reader-reset]');
  var readerFit = reader && reader.querySelector('[data-paper-reader-fit]');
  var readerOpen = reader && reader.querySelector('[data-paper-reader-open]');
  var readerTitle = reader && reader.querySelector('[data-paper-reader-title]');
  var pdfJsPromise = null;
  var readerLoadingTask = null;
  var readerDocument = null;
  var readerRenderTask = null;
  var readerPaper = null;
  var readerReturnFocus = null;
  var readerPage = 1;
  var readerZoom = 1;
  var readerFitMode = 'width';
  var readerSequence = 0;
  var readerRenderSequence = 0;
  var readerResizeTimer = null;
  var readerAbortController = null;
  var readerWatchdog = null;
  var readerSources = [];
  var readerSourceIndex = 0;
  var readerPdfUrl = '';
  var readerProgress = { loaded: 0, at: 0 };
  var paperAssetDatabase = null;
  var paperAssetTtl = 24 * 60 * 60 * 1000;
  var paperAssetBudget = 128 * 1024 * 1024;
  var pdfMemoryCache = new Map();
  var pdfMemoryBudget = 24 * 1024 * 1024;
  var pdfMemorySize = 0;
  var pdfJsUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs';
  var pdfJsWorkerUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';

  papers.forEach(function (paper, index) {
    paperById[paper.id] = { paper: paper, index: index };
  });

  function sitePath(path) {
    if (!path || /^(?:[a-z]+:)?\/\//i.test(path)) return path;
    return (baseurl.replace(/\/$/, '') + '/' + path.replace(/^\//, '')).replace(/\/{2,}/g, '/');
  }

  function resolvePdfUrl(paper) {
    var arxivMatch;
    var arxivId;

    if (paper.pdf_url) return sitePath(paper.pdf_url);
    if (!paper.arxiv_url) return '';

    arxivMatch = String(paper.arxiv_url).match(
      /(?:export\.)?arxiv\.org\/(?:abs|pdf)\/([^?#]+?)(?:\.pdf)?(?:[?#].*)?$/i
    );
    if (!arxivMatch) return '';

    arxivId = arxivMatch[1].replace(/\.pdf$/i, '').replace(/v\d+$/i, '');
    return 'https://arxiv.org/pdf/' + arxivId;
  }

  // Ported from the reference repository's paper reader. PDF files remain
  // remote, while byte ranges and completed documents are cached in-browser.
  function openPaperAssetDatabase() {
    if (!window.indexedDB) return Promise.resolve(null);
    if (!paperAssetDatabase) {
      paperAssetDatabase = new Promise(function (resolve) {
        var request = window.indexedDB.open('paper-assets-v1', 1);
        request.onupgradeneeded = function () {
          request.result.createObjectStore('assets', { keyPath: 'key' });
        };
        request.onsuccess = function () { resolve(request.result); };
        request.onerror = function () { resolve(null); };
        request.onblocked = function () { resolve(null); };
      });
    }
    return paperAssetDatabase;
  }

  async function readPaperAsset(key) {
    try {
      var database = await openPaperAssetDatabase();
      if (!database) return null;
      return await new Promise(function (resolve) {
        var transaction = database.transaction('assets', 'readonly');
        var request = transaction.objectStore('assets').get(key);
        request.onsuccess = function () {
          var row = request.result;
          var isCurrent = row &&
            row.expires > Date.now() &&
            row.created + paperAssetTtl > Date.now();
          resolve(isCurrent ? row.value : null);
        };
        request.onerror = function () { resolve(null); };
        transaction.onabort = function () { resolve(null); };
      });
    } catch (error) {
      return null;
    }
  }

  async function writePaperAsset(key, value, size, expires) {
    var expiry = expires || Date.now() + paperAssetTtl;
    if (size > paperAssetBudget || expiry <= Date.now()) return;

    try {
      var database = await openPaperAssetDatabase();
      if (!database) return;
      await new Promise(function (resolve) {
        var transaction = database.transaction('assets', 'readwrite');
        var store = transaction.objectStore('assets');
        var request = store.getAll();

        request.onsuccess = function () {
          var total = size;
          var rows = request.result.sort(function (a, b) { return b.created - a.created; });
          rows.forEach(function (row) {
            if (row.key === key) return;
            if (row.expires <= Date.now() || total + row.size > paperAssetBudget) {
              store.delete(row.key);
            } else {
              total += row.size;
            }
          });
          store.put({
            key: key,
            value: value,
            size: size,
            expires: expiry,
            created: Date.now()
          });
        };
        transaction.oncomplete = resolve;
        transaction.onabort = resolve;
        transaction.onerror = resolve;
      });
    } catch (error) {
      // Private browsing or a full disk must not block paper reading.
    }
  }

  function cachedPdfBytes(url) {
    var bytes = pdfMemoryCache.get(url);
    // PDF.js may transfer ownership to its worker, so always return a copy.
    return bytes ? bytes.slice() : null;
  }

  function cachePdfBytes(url, bytes) {
    var copy = bytes.slice();
    void writePaperAsset(
      'pdf-full:' + url,
      copy.slice(),
      copy.byteLength,
      Date.now() + paperAssetTtl
    );

    if (copy.byteLength > pdfMemoryBudget) return;
    if (pdfMemoryCache.has(url)) {
      pdfMemorySize -= pdfMemoryCache.get(url).byteLength;
      pdfMemoryCache.delete(url);
    }
    while (pdfMemorySize + copy.byteLength > pdfMemoryBudget && pdfMemoryCache.size) {
      var oldestKey = pdfMemoryCache.keys().next().value;
      pdfMemorySize -= pdfMemoryCache.get(oldestKey).byteLength;
      pdfMemoryCache.delete(oldestKey);
    }
    pdfMemoryCache.set(url, copy);
    pdfMemorySize += copy.byteLength;
  }

  function pdfSources(url) {
    try {
      var parsed = new URL(url, window.location.href);
      var isArxiv = ['arxiv.org', 'export.arxiv.org'].indexOf(parsed.hostname) !== -1;
      if (!isArxiv || !/^\/pdf\//.test(parsed.pathname)) return [url];
      return ['https://arxiv.org', 'https://export.arxiv.org'].map(function (origin) {
        return origin + parsed.pathname + parsed.search;
      });
    } catch (error) {
      return [url];
    }
  }

  async function pdfRangeSource(url, Transport, options) {
    var signal = options.signal;
    var onError = options.onError;
    var onProgress = options.onProgress;
    var key = 'pdf:' + url;
    var metadata = await readPaperAsset(key);
    var head;

    if (!metadata) {
      var headController = new AbortController();
      var headTimer = window.setTimeout(function () { headController.abort(); }, 8000);
      var abortHead = function () { headController.abort(); };
      signal.addEventListener('abort', abortHead, { once: true });

      try {
        head = await fetch(url, { method: 'HEAD', signal: headController.signal });
      } catch (error) {
        if (signal.aborted) throw error;
        return url;
      } finally {
        window.clearTimeout(headTimer);
        signal.removeEventListener('abort', abortHead);
      }

      var contentLength = Number(head.headers.get('Content-Length'));
      if (!head.ok || !Number.isSafeInteger(contentLength) || contentLength <= 65536) {
        return url;
      }
      metadata = {
        length: contentLength,
        generation: Date.now(),
        expires: Date.now() + paperAssetTtl
      };
      await writePaperAsset(key, metadata, 256, metadata.expires);
    }

    var length = metadata.length;
    var initialEnd = Math.min(length, 65536);
    var received = 0;
    var requests = new Set();

    async function chunk(begin, end) {
      if (signal.aborted) throw new Error('Aborted');

      var chunkKey = key + ':' + metadata.generation + ':' + begin + ':' + end;
      var saved = await readPaperAsset(chunkKey);
      if (saved instanceof Uint8Array && saved.length === end - begin) {
        received += saved.length;
        if (onProgress) onProgress({ loaded: received, total: length });
        return saved;
      }

      var requestController = new AbortController();
      var abortRequest = function () { requestController.abort(); };
      var timer = window.setTimeout(abortRequest, 30000);
      requests.add(requestController);
      signal.addEventListener('abort', abortRequest, { once: true });

      try {
        var response = await fetch(url, {
          headers: { Range: 'bytes=' + begin + '-' + (end - 1) },
          signal: requestController.signal
        });
        if (response.status !== 206) {
          if (response.body) await response.body.cancel();
          throw new Error('PDF server did not honor the byte range');
        }

        var data;
        if (response.body && response.body.getReader) {
          var reader = response.body.getReader();
          var parts = [];
          var size = 0;
          while (true) {
            var result = await reader.read();
            if (result.done) break;
            window.clearTimeout(timer);
            timer = window.setTimeout(abortRequest, 30000);
            parts.push(result.value);
            size += result.value.length;
            received += result.value.length;
            if (onProgress) onProgress({ loaded: received, total: length });
          }
          data = new Uint8Array(size);
          var offset = 0;
          parts.forEach(function (part) {
            data.set(part, offset);
            offset += part.length;
          });
        } else {
          data = new Uint8Array(await response.arrayBuffer());
          received += data.length;
          if (onProgress) onProgress({ loaded: received, total: length });
        }

        if (data.length !== end - begin) throw new Error('Incomplete PDF range');
        await writePaperAsset(chunkKey, data, data.byteLength, metadata.expires);
        return data;
      } finally {
        requests.delete(requestController);
        window.clearTimeout(timer);
        signal.removeEventListener('abort', abortRequest);
      }
    }

    var initial;
    try {
      initial = await chunk(0, initialEnd);
    } catch (error) {
      if (signal.aborted) throw error;
      return url;
    }

    var stopped = false;
    class RangeSource extends Transport {
      requestDataRange(begin, end) {
        var read = async function () {
          for (var attempt = 0; attempt < 2; attempt += 1) {
            try {
              return await chunk(begin, end);
            } catch (error) {
              if (attempt || stopped || signal.aborted) throw error;
            }
          }
          return null;
        };

        read().then(function (data) {
          if (!data || stopped || signal.aborted) return;
          this.onDataRange(begin, data);
        }.bind(this)).catch(function (error) {
          if (!stopped && !signal.aborted && onError) onError(error);
        });
      }

      abort() {
        stopped = true;
        requests.forEach(function (request) { request.abort(); });
      }
    }

    return new RangeSource(length, initial);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function setStatus(message, state) {
    status.hidden = !message;
    status.classList.toggle('is-error', state === 'error');
    status.textContent = message || '';
  }

  function fallbackDetail(paper) {
    var summary = paper.abstract || 'Detailed information will be added soon.';
    return {
      abstractText: summary,
      heroHtml: paper.image
        ? '<figure class="paper-detail-hero"><img src="' + escapeHtml(sitePath(paper.image)) + '" alt="' + escapeHtml(paper.image_alt || paper.title) + '"></figure>'
        : '',
      contentHtml: '<div class="paper-detail-content"><h2>Overview</h2><p>' + escapeHtml(summary) + '</p></div>'
    };
  }

  function fetchArticle(paper) {
    if (!paper.detail_url) return Promise.resolve(fallbackDetail(paper));

    var url = sitePath(paper.detail_url);
    if (articleCache[url]) return articleCache[url];

    articleCache[url] = fetch(url, { credentials: 'same-origin' })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.text();
      })
      .then(function (html) {
        var parsed = new DOMParser().parseFromString(html, 'text/html');
        var hero = parsed.querySelector('.paper-detail-hero');
        var detailContent = parsed.querySelector('.paper-detail-content');
        var firstParagraph = detailContent && detailContent.querySelector('p');
        if (!detailContent) throw new Error('Paper detail content was not found');
        return {
          abstractText: firstParagraph ? firstParagraph.textContent.trim() : '',
          heroHtml: hero ? hero.outerHTML : '',
          contentHtml: detailContent.outerHTML
        };
      })
      .catch(function (error) {
        delete articleCache[url];
        throw error;
      });

    return articleCache[url];
  }

  function previewSubtitle(paper) {
    var shortName = paper.short_name || '';
    var title = paper.title || '';
    var prefix = shortName + ': ';
    if (!shortName || title === shortName) return '';
    return title.indexOf(prefix) === 0 ? title.slice(prefix.length) : title;
  }

  function abbreviatedAuthors(html) {
    var wrapper = document.createElement('div');
    var walker;
    var node;

    wrapper.innerHTML = html || '';
    walker = document.createTreeWalker(wrapper, NodeFilter.SHOW_TEXT);
    while ((node = walker.nextNode())) {
      node.nodeValue = node.nodeValue.replace(
        /\b([A-Z])[A-Za-z'’-]+\s+([A-Z][A-Za-z'’-]+)(\*?)/g,
        '$1. $2$3'
      );
    }
    return wrapper.innerHTML;
  }

  function loadPdfJs() {
    if (!pdfJsPromise) {
      pdfJsPromise = import(pdfJsUrl).then(function (pdfjs) {
        pdfjs.GlobalWorkerOptions.workerSrc = pdfJsWorkerUrl;
        return pdfjs;
      });
    }
    return pdfJsPromise;
  }

  function loadPdfJsWithTimeout() {
    return Promise.race([
      loadPdfJs(),
      new Promise(function (resolve, reject) {
        window.setTimeout(function () {
          reject(new Error('PDF reader module timed out'));
        }, 15000);
      })
    ]);
  }

  function reportReaderProgress(progress) {
    if (progress && progress.loaded > readerProgress.loaded) {
      readerProgress = { loaded: progress.loaded, at: Date.now() };
    }
  }

  async function prepareReaderSource(pdfjs, sourceUrl, signal, sequence) {
    var memoryBytes = cachedPdfBytes(readerPdfUrl);
    if (memoryBytes) return { data: memoryBytes };

    var storedBytes = await readPaperAsset('pdf-full:' + readerPdfUrl);
    if (sequence !== readerSequence || signal.aborted) throw new Error('Aborted');
    if (storedBytes instanceof Uint8Array) return { data: storedBytes };

    if (!/^https:\/\/(?:export\.)?arxiv\.org\/pdf\//.test(sourceUrl)) return sourceUrl;
    return pdfRangeSource(sourceUrl, pdfjs.PDFDataRangeTransport, {
      signal: signal,
      onProgress: reportReaderProgress,
      onError: function (error) {
        handleReaderSourceFailure(error, sequence);
      }
    });
  }

  function readerDocumentOptions(source) {
    var shared = {
      cMapUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/cmaps/',
      cMapPacked: true
    };

    if (typeof source === 'string') {
      shared.url = source;
    } else if (source && source.data) {
      shared.data = source.data;
    } else {
      shared.range = source;
      shared.disableAutoFetch = true;
      shared.disableStream = true;
      shared.rangeChunkSize = 262144;
    }
    return shared;
  }

  function clearReaderWatchdog() {
    if (readerWatchdog) {
      window.clearInterval(readerWatchdog);
      readerWatchdog = null;
    }
  }

  function setReaderLoading(isLoading) {
    if (!readerLoading) return;
    readerLoading.hidden = !isLoading;
  }

  function setReaderMessage(message, isError) {
    if (!readerMessage) return;

    readerMessage.hidden = !message;
    readerMessage.classList.toggle('is-error', Boolean(isError));
    if (readerMessageText) readerMessageText.textContent = message || '';
    if (readerRetry) readerRetry.hidden = !isError;
    if (readerMessageOpen) readerMessageOpen.hidden = !isError;
    if (readerCanvas) readerCanvas.hidden = Boolean(message);
  }

  function updateReaderControls() {
    var pageCount = readerDocument ? readerDocument.numPages : 0;

    if (readerPageStatus) {
      readerPageStatus.textContent = pageCount ? readerPage + ' / ' + pageCount : '— / —';
    }
    if (readerPrevious) readerPrevious.disabled = !pageCount || readerPage <= 1;
    if (readerNext) readerNext.disabled = !pageCount || readerPage >= pageCount;
    if (readerZoomOut) readerZoomOut.disabled = readerZoom <= 0.5;
    if (readerZoomIn) readerZoomIn.disabled = readerZoom >= 2;
    if (readerReset) {
      readerReset.textContent = Math.round(readerZoom * 100) + '%';
      readerReset.setAttribute(
        'aria-label',
        'Reset zoom, currently ' + Math.round(readerZoom * 100) + ' percent'
      );
    }
    if (readerFit) {
      var fitLabel = readerFitMode === 'width' ? 'Fit whole page' : 'Fit to width';
      readerFit.setAttribute('aria-label', fitLabel);
      readerFit.setAttribute('title', fitLabel);
    }
  }

  function cancelReaderWork() {
    readerSequence += 1;
    readerRenderSequence += 1;
    clearReaderWatchdog();

    if (readerAbortController) {
      readerAbortController.abort();
      readerAbortController = null;
    }

    if (readerRenderTask) {
      try {
        readerRenderTask.cancel();
      } catch (error) {}
      readerRenderTask = null;
    }
    if (readerLoadingTask) {
      try {
        readerLoadingTask.destroy();
      } catch (error) {}
      readerLoadingTask = null;
    } else if (readerDocument) {
      try {
        readerDocument.destroy();
      } catch (error) {}
    }
    readerDocument = null;
  }

  function renderReaderPage() {
    var sequence;

    if (!readerDocument || !readerViewport || !readerCanvas) return;

    sequence = ++readerRenderSequence;
    if (readerRenderTask) {
      try {
        readerRenderTask.cancel();
      } catch (error) {}
      readerRenderTask = null;
    }

    setReaderLoading(true);
    updateReaderControls();

    readerDocument.getPage(readerPage)
      .then(function (page) {
        var baseViewport;
        var availableWidth;
        var availableHeight;
        var fitScale;
        var displayScale;
        var viewport;
        var pixelRatio;
        var context;

        if (sequence !== readerRenderSequence) return null;

        baseViewport = page.getViewport({ scale: 1 });
        availableWidth = Math.max(220, readerViewport.clientWidth - 32);
        availableHeight = Math.max(220, readerViewport.clientHeight - 32);
        fitScale = readerFitMode === 'page'
          ? Math.min(availableWidth / baseViewport.width, availableHeight / baseViewport.height)
          : availableWidth / baseViewport.width;
        displayScale = Math.max(0.2, fitScale * readerZoom);
        viewport = page.getViewport({ scale: displayScale });
        pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

        readerCanvas.width = Math.floor(viewport.width * pixelRatio);
        readerCanvas.height = Math.floor(viewport.height * pixelRatio);
        readerCanvas.style.width = Math.floor(viewport.width) + 'px';
        readerCanvas.style.height = Math.floor(viewport.height) + 'px';
        readerCanvas.hidden = false;
        if (readerMessage) readerMessage.hidden = true;

        context = readerCanvas.getContext('2d', { alpha: false });
        readerRenderTask = page.render({
          canvasContext: context,
          viewport: viewport,
          transform: pixelRatio === 1 ? null : [pixelRatio, 0, 0, pixelRatio, 0, 0]
        });
        return readerRenderTask.promise;
      })
      .then(function (result) {
        if (result === null || sequence !== readerRenderSequence) return;
        readerRenderTask = null;
        setReaderLoading(false);
      })
      .catch(function (error) {
        if (error && error.name === 'RenderingCancelledException') return;
        if (sequence !== readerRenderSequence) return;
        readerRenderTask = null;
        setReaderLoading(false);
        setReaderMessage('This PDF page could not be rendered.', true);
      });
  }

  function handleReaderSourceFailure(error, sequence) {
    if (sequence !== readerSequence) return;

    var moduleFailure = error && /PDF reader module/.test(error.message || '');
    if (!moduleFailure && readerSourceIndex + 1 < readerSources.length) {
      readerSourceIndex += 1;
      startReaderSource(true);
      return;
    }

    cancelReaderWork();
    setReaderLoading(false);
    setReaderMessage('The PDF could not be loaded in the reader.', true);
  }

  function startReaderSource(isFallback) {
    var sequence;
    var sourceUrl;
    var activePdfJs;
    var cacheUrl = readerPdfUrl;

    if (!readerPaper || !readerSources.length) return;
    sourceUrl = readerSources[readerSourceIndex];

    cancelReaderWork();
    sequence = ++readerSequence;
    readerAbortController = new AbortController();
    readerProgress = { loaded: 0, at: Date.now() };
    updateReaderControls();
    setReaderLoading(true);
    setReaderMessage(isFallback ? 'Trying the alternate arXiv source…' : 'Loading PDF…', false);

    readerWatchdog = window.setInterval(function () {
      var idleTime;
      if (sequence !== readerSequence) return;

      idleTime = Date.now() - readerProgress.at;
      if (idleTime < 20000) return;

      if (readerSourceIndex + 1 < readerSources.length) {
        handleReaderSourceFailure(new Error('PDF source timed out'), sequence);
      } else if (idleTime > 60000) {
        handleReaderSourceFailure(new Error('PDF source stopped responding'), sequence);
      } else {
        setReaderMessage('The PDF is taking longer to respond.', true);
      }
    }, 1000);

    loadPdfJsWithTimeout()
      .then(function (pdfjs) {
        if (sequence !== readerSequence) return null;
        activePdfJs = pdfjs;
        return prepareReaderSource(
          pdfjs,
          sourceUrl,
          readerAbortController.signal,
          sequence
        );
      })
      .then(function (source) {
        if (!source || sequence !== readerSequence) return null;
        readerLoadingTask = activePdfJs.getDocument(readerDocumentOptions(source));
        readerLoadingTask.onProgress = reportReaderProgress;
        return readerLoadingTask.promise;
      })
      .then(function (pdf) {
        if (!pdf || sequence !== readerSequence) {
          if (pdf) pdf.destroy();
          return;
        }

        clearReaderWatchdog();
        readerDocument = pdf;
        setReaderMessage('', false);
        updateReaderControls();
        window.requestAnimationFrame(renderReaderPage);

        pdf.getDownloadInfo()
          .then(function () { return pdf.getData(); })
          .then(function (bytes) { cachePdfBytes(cacheUrl, bytes); })
          .catch(function () {});
      })
      .catch(function (error) {
        handleReaderSourceFailure(error, sequence);
      });
  }

  function loadReaderDocument() {
    if (!readerPaper) return;

    readerPdfUrl = resolvePdfUrl(readerPaper);
    if (!readerPdfUrl) return;

    readerSources = pdfSources(readerPdfUrl);
    readerSourceIndex = 0;
    readerPage = 1;
    readerZoom = 1;
    readerFitMode = 'width';
    startReaderSource(false);
  }

  function openReader(paper, trigger) {
    var pdfUrl;

    if (!reader) return;
    pdfUrl = resolvePdfUrl(paper);
    if (!pdfUrl) return;

    readerPaper = paper;
    readerReturnFocus = trigger || null;
    if (readerTitle) readerTitle.textContent = (paper.title || 'Paper') + ' — Paper PDF';
    if (readerOpen) readerOpen.href = pdfUrl;
    if (readerMessageOpen) readerMessageOpen.href = pdfUrl;

    if (!reader.open) {
      if (typeof reader.showModal === 'function') {
        reader.showModal();
      } else {
        reader.setAttribute('open', '');
      }
    }
    document.documentElement.classList.add('has-paper-reader');
    loadReaderDocument();
  }

  function closeReader() {
    if (!reader) return;
    if (typeof reader.close === 'function') {
      reader.close();
    } else {
      reader.removeAttribute('open');
      reader.dispatchEvent(new Event('close'));
    }
  }

  function turnReaderPage(offset) {
    var nextPage;

    if (!readerDocument) return;
    nextPage = Math.max(1, Math.min(readerDocument.numPages, readerPage + offset));
    if (nextPage === readerPage) return;

    readerPage = nextPage;
    readerViewport.scrollTo({ top: 0, left: 0 });
    renderReaderPage();
  }

  function changeReaderZoom(offset) {
    var nextZoom = Math.max(0.5, Math.min(2, readerZoom + offset));
    if (nextZoom === readerZoom) return;

    readerZoom = nextZoom;
    updateReaderControls();
    renderReaderPage();
  }

  function buildPreviewArticle(paper, detail) {
    var shortName = paper.short_name || paper.title || 'Research Paper';
    var subtitle = previewSubtitle(paper);
    var topics = Array.isArray(paper.topics) ? paper.topics.filter(Boolean) : [];
    var category = topics.length ? topics.slice(0, 2).join(' · ') : 'Research Paper';
    var primaryUrl = paper.paper_url || paper.arxiv_url;
    var pdfUrl = resolvePdfUrl(paper);
    var linkAttributes = primaryUrl
      ? ' target="_blank" rel="noopener"'
      : '';
    var paperHref = primaryUrl || window.location.href;
    var paperControl = pdfUrl
      ? '<button class="publication-preview__paper" type="button" data-paper-reader-open="' +
          escapeHtml(paper.id) + '">' +
          '<i class="fas fa-file-alt" aria-hidden="true"></i><span>Paper</span>' +
        '</button>'
      : '<a class="publication-preview__paper' + (primaryUrl ? '' : ' is-fallback') + '" href="' +
          escapeHtml(paperHref) + '"' + linkAttributes + '>' +
          '<i class="fas fa-file-alt" aria-hidden="true"></i><span>Paper</span>' +
        '</a>';
    var abstractText = paper.abstract || detail.abstractText || 'Abstract not provided.';
    var abstractParagraphs = String(abstractText)
      .split(/\n\s*\n/)
      .filter(Boolean)
      .map(function (paragraph) {
        return '<p>' + escapeHtml(paragraph) + '</p>';
      })
      .join('');

    return '' +
      '<article class="publication-dialog__article">' +
        '<header class="publication-preview__heading">' +
          '<p class="publication-preview__eyebrow">' + escapeHtml(category) + '</p>' +
          '<div class="publication-preview__title-row">' +
            '<h2>' + escapeHtml(shortName) + '</h2>' +
            '<p class="publication-preview__venue">' + escapeHtml(paper.venue || '') + '</p>' +
          '</div>' +
          (subtitle ? '<p class="publication-preview__subtitle">' + escapeHtml(subtitle) + '</p>' : '') +
          '<div class="publication-preview__byline">' +
            '<p class="publication-preview__authors">' + abbreviatedAuthors(paper.authors_html) + '</p>' +
            '<div class="publication-preview__resources">' +
              paperControl +
            '</div>' +
          '</div>' +
        '</header>' +
        '<div class="publication-preview__body">' +
          '<details class="publication-preview__abstract">' +
            '<summary>Original Abstract <span aria-hidden="true">+</span></summary>' +
            '<div>' + abstractParagraphs + '</div>' +
          '</details>' +
          '<div class="publication-preview__detail">' +
            (detail.heroHtml || '') +
            (detail.contentHtml || '') +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function enhanceGallery(gallery) {
    var items = Array.prototype.slice.call(gallery.children);
    if (items.length < 2 || gallery.classList.contains('is-enhanced')) return;

    var shell = document.createElement('div');
    shell.className = 'paper-gallery-shell';
    gallery.parentNode.insertBefore(shell, gallery);
    shell.appendChild(gallery);
    gallery.classList.add('is-enhanced');

    var controls = document.createElement('div');
    controls.className = 'paper-gallery-controls';
    var galleryStatus = document.createElement('span');
    galleryStatus.className = 'paper-gallery-status';
    var actions = document.createElement('span');
    actions.className = 'paper-gallery-actions';
    var previous = document.createElement('button');
    var next = document.createElement('button');

    previous.type = 'button';
    previous.className = 'paper-gallery-control';
    previous.setAttribute('aria-label', 'Show previous figure');
    previous.textContent = '‹';
    next.type = 'button';
    next.className = 'paper-gallery-control';
    next.setAttribute('aria-label', 'Show next figure');
    next.textContent = '›';

    actions.appendChild(previous);
    actions.appendChild(next);
    controls.appendChild(galleryStatus);
    controls.appendChild(actions);
    shell.appendChild(controls);

    var activeIndex = 0;
    var framePending = false;

    function update(index) {
      activeIndex = Math.max(0, Math.min(items.length - 1, index));
      galleryStatus.textContent = 'Figure ' + (activeIndex + 1) + ' / ' + items.length;
      previous.disabled = activeIndex === 0;
      next.disabled = activeIndex === items.length - 1;
      gallery.style.height = items[activeIndex].offsetHeight + 'px';
    }

    function goTo(index) {
      var targetIndex = Math.max(0, Math.min(items.length - 1, index));
      gallery.scrollTo({
        left: items[targetIndex].offsetLeft,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
      update(targetIndex);
    }

    previous.addEventListener('click', function () { goTo(activeIndex - 1); });
    next.addEventListener('click', function () { goTo(activeIndex + 1); });
    gallery.addEventListener('scroll', function () {
      if (framePending) return;
      framePending = true;
      window.requestAnimationFrame(function () {
        var nearestIndex = 0;
        var nearestDistance = Infinity;
        framePending = false;
        items.forEach(function (item, index) {
          var distance = Math.abs(item.offsetLeft - gallery.scrollLeft);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestIndex = index;
          }
        });
        update(nearestIndex);
      });
    }, { passive: true });

    items.forEach(function (item) {
      var image = item.querySelector('img');
      if (image && !image.complete) {
        image.addEventListener('load', function () { update(activeIndex); }, { once: true });
      }
    });

    window.requestAnimationFrame(function () { update(0); });
  }

  function enhanceContent() {
    Array.prototype.slice.call(content.querySelectorAll('.paper-gallery')).forEach(enhanceGallery);
    Array.prototype.slice.call(content.querySelectorAll('img')).forEach(function (image) {
      image.setAttribute('loading', 'lazy');
      image.setAttribute('decoding', 'async');
    });

    if (window.MathJax && window.MathJax.Hub && window.MathJax.Hub.Queue) {
      window.MathJax.Hub.Queue(['Typeset', window.MathJax.Hub, content]);
    }
  }

  function renderError(paper) {
    var detailLink = paper.detail_url
      ? '<a href="' + escapeHtml(sitePath(paper.detail_url)) + '">Open the detailed page</a>'
      : '';
    content.innerHTML = '' +
      '<div class="publication-dialog__error">' +
        '<h3>Unable to load this preview</h3>' +
        '<p>The detailed content could not be loaded. Please try again or open the paper page directly.</p>' +
        detailLink +
      '</div>';
  }

  function renderPaper(paper) {
    var sequence;

    sequence = ++requestSequence;
    label.textContent = 'Paper preview: ' + paper.title;
    content.innerHTML = '';
    setStatus('Loading paper details…');
    scrollArea.scrollTop = 0;

    fetchArticle(paper)
      .then(function (detail) {
        if (sequence !== requestSequence) return;
        content.innerHTML = buildPreviewArticle(paper, detail);
        setStatus('');
        enhanceContent();
      })
      .catch(function () {
        if (sequence !== requestSequence) return;
        setStatus('The paper preview could not be loaded.', 'error');
        renderError(paper);
      });
  }

  function openPaper(id, trigger) {
    var match = paperById[id];
    if (!match) return;

    returnFocus = trigger || returnFocus;
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      document.documentElement.classList.add('has-publication-dialog');
    }
    renderPaper(match.paper);
  }

  function closeDialog() {
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      document.documentElement.classList.remove('has-publication-dialog');
      if (returnFocus) returnFocus.focus({ preventScroll: true });
    }
  }

  function copyText(value) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(value);
    }

    return new Promise(function (resolve, reject) {
      var textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        resolve();
      } catch (error) {
        reject(error);
      }
      textarea.remove();
    });
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-publication-open]')).forEach(function (trigger) {
    var id = trigger.getAttribute('data-publication-open');
    var match = paperById[id];

    trigger.addEventListener('click', function () { openPaper(id, trigger); });
    if (match && match.paper.detail_url) {
      trigger.addEventListener('pointerenter', function () {
        fetchArticle(match.paper).catch(function () {});
      }, { once: true });
      trigger.addEventListener('focus', function () {
        fetchArticle(match.paper).catch(function () {});
      }, { once: true });
    }
  });

  content.addEventListener('click', function (event) {
    var trigger = event.target.closest('[data-paper-reader-open]');
    var match;

    if (!trigger) return;
    match = paperById[trigger.getAttribute('data-paper-reader-open')];
    if (!match) return;
    openReader(match.paper, trigger);
  });

  if (reader) {
    readerPrevious.addEventListener('click', function () { turnReaderPage(-1); });
    readerNext.addEventListener('click', function () { turnReaderPage(1); });
    readerZoomOut.addEventListener('click', function () { changeReaderZoom(-0.25); });
    readerZoomIn.addEventListener('click', function () { changeReaderZoom(0.25); });
    readerReset.addEventListener('click', function () {
      readerZoom = 1;
      updateReaderControls();
      renderReaderPage();
    });
    readerFit.addEventListener('click', function () {
      readerFitMode = readerFitMode === 'width' ? 'page' : 'width';
      readerZoom = 1;
      readerViewport.scrollTo({ top: 0, left: 0 });
      updateReaderControls();
      renderReaderPage();
    });
    readerRetry.addEventListener('click', loadReaderDocument);
    reader.querySelector('[data-paper-reader-close]').addEventListener('click', closeReader);

    reader.addEventListener('click', function (event) {
      if (event.target === reader) closeReader();
    });
    reader.addEventListener('cancel', function (event) {
      event.preventDefault();
      closeReader();
    });
    reader.addEventListener('keydown', function (event) {
      if (!readerDocument || event.target.closest('a, button')) return;
      if (event.key === 'PageDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        turnReaderPage(1);
      } else if (event.key === 'PageUp' || event.key === 'ArrowLeft') {
        event.preventDefault();
        turnReaderPage(-1);
      }
    });
    reader.addEventListener('close', function () {
      document.documentElement.classList.remove('has-paper-reader');
      window.clearTimeout(readerResizeTimer);
      cancelReaderWork();
      readerPaper = null;
      setReaderLoading(false);
      if (readerReturnFocus) {
        readerReturnFocus.focus({ preventScroll: true });
        readerReturnFocus = null;
      }
    });

    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        if (!reader.open || !readerDocument) return;
        window.clearTimeout(readerResizeTimer);
        readerResizeTimer = window.setTimeout(renderReaderPage, 120);
      }).observe(readerViewport);
    } else {
      window.addEventListener('resize', function () {
        if (!reader.open || !readerDocument) return;
        window.clearTimeout(readerResizeTimer);
        readerResizeTimer = window.setTimeout(renderReaderPage, 120);
      });
    }

    updateReaderControls();
    setReaderLoading(false);
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-publication-cite]')).forEach(function (button) {
    var match = paperById[button.getAttribute('data-publication-cite')];
    var wrapper = button.closest('.pub-card__cite-wrap');
    var preview = wrapper && wrapper.querySelector('.pub-card__citation-preview');
    var closeTimer = null;

    function showCitation() {
      window.clearTimeout(closeTimer);
      if (wrapper) wrapper.classList.add('is-citation-open');
    }

    function scheduleCitationClose() {
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(function () {
        if (wrapper) wrapper.classList.remove('is-citation-open');
      }, 140);
    }

    if (wrapper && preview) {
      wrapper.addEventListener('mouseenter', showCitation);
      wrapper.addEventListener('mouseleave', scheduleCitationClose);
      preview.addEventListener('mouseenter', showCitation);
      preview.addEventListener('mouseleave', scheduleCitationClose);
    }

    if (!match || !match.paper.bibtex) return;

    button.addEventListener('click', function () {
      copyText(match.paper.bibtex).then(function () {
        var icon = button.querySelector('i');
        var citeLabel = button.querySelector('[data-cite-label]');
        button.classList.add('is-copied');
        button.setAttribute('aria-label', 'Citation copied');
        if (citeLabel) citeLabel.textContent = 'Copied';
        if (icon) {
          icon.classList.remove('fa-copy');
          icon.classList.add('fa-check');
        }
        window.setTimeout(function () {
          button.classList.remove('is-copied');
          button.setAttribute('aria-label', 'Copy citation for ' + match.paper.title);
          if (citeLabel) citeLabel.textContent = 'Cite';
          if (icon) {
            icon.classList.remove('fa-check');
            icon.classList.add('fa-copy');
          }
        }, 1400);
      }).catch(function () {});
    });
  });

  if (dialogClose) {
    dialogClose.addEventListener('click', closeDialog);
  }
  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) closeDialog();
  });
  dialog.addEventListener('cancel', function (event) {
    event.preventDefault();
    closeDialog();
  });
  dialog.addEventListener('close', function () {
    document.documentElement.classList.remove('has-publication-dialog');
    requestSequence += 1;
    if (returnFocus) {
      returnFocus.focus({ preventScroll: true });
      returnFocus = null;
    }
  });
})();
