(() => {
  const steps = [...document.querySelectorAll(".story-step")];
  if (!steps.length) return;

  const previousButton = document.querySelector("#prev-step");
  const nextButton = document.querySelector("#next-step");
  const progressLabel = document.querySelector("#progress-label");
  const progressBar = document.querySelector(".progress-track");
  const progressFill = document.querySelector(".progress-fill");
  const storySection = document.querySelector(".story-list");
  const copyLinkButton = document.querySelector("#copy-link");
  const shareCardButton = document.querySelector("#share-card-action");
  const copySummaryButton = document.querySelector("#copy-summary");
  const status = document.querySelector("#copy-status");
  const fallback = document.querySelector("#copy-fallback");
  const fallbackInput = document.querySelector("#share-url");
  const pageProgress = document.querySelector("#page-progress");

  let activeStep = 0;
  let progressFrame = 0;
  let bookIsOpen = false;

  // Add a few soft, short-lived star glints for mouse users.
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Reveal each section as it enters view, without hiding content when motion is reduced.
  const revealSections = document.querySelectorAll(
    ".hero, .story-nav, .story-step, .reflection-section, .closing-quote, .closing, .site-footer"
  );
  if (!reducedMotion && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });

    revealSections.forEach((section) => {
      section.classList.add("section-reveal");
      revealObserver.observe(section);
    });
  }

  if (finePointer && !reducedMotion) {
    let lastX = 0;
    let lastY = 0;
    let starCount = 0;

    document.addEventListener("pointermove", (event) => {
      const distance = Math.hypot(event.clientX - lastX, event.clientY - lastY);
      if (distance < 28 || starCount > 8) return;

      lastX = event.clientX;
      lastY = event.clientY;
      const star = document.createElement("span");
      star.className = "cursor-star";
      star.setAttribute("aria-hidden", "true");
      star.textContent = Math.random() > 0.45 ? "✦" : "✧";
      star.style.left = `${event.clientX + (Math.random() * 18 - 9)}px`;
      star.style.top = `${event.clientY + (Math.random() * 18 - 9)}px`;
      star.style.setProperty("--star-size", `${10 + Math.random() * 11}px`);
      star.style.setProperty("--star-drift", `${-18 + Math.random() * 36}px`);
      star.style.setProperty("--star-color", Math.random() > 0.5 ? "#C85A32" : "#E3A857");
      document.body.appendChild(star);
      starCount++;

      star.addEventListener("animationend", () => {
        star.remove();
        starCount--;
      }, { once: true });
    });
  }

  function updateProgress() {
    const current = activeStep + 1;
    if (progressLabel) {
      progressLabel.textContent = `Chapter ${current} of ${steps.length}`;
    }
    if (progressFill) progressFill.style.width = `${(current / steps.length) * 100}%`;
    if (progressBar) progressBar.setAttribute("aria-valuenow", String(current));
    if (previousButton) previousButton.disabled = activeStep === 0;
    if (nextButton) nextButton.disabled = activeStep === steps.length - 1;
  }

  function updatePageProgress() {
    if (!pageProgress) return;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percent = scrollable > 0 ? Math.round((window.scrollY / scrollable) * 100) : 0;
    pageProgress.style.setProperty("--page-progress", `${percent}%`);
    pageProgress.setAttribute("aria-valuenow", String(percent));
  }

  function schedulePageProgress() {
    if (progressFrame) return;
    progressFrame = window.requestAnimationFrame(() => {
      updatePageProgress();
      progressFrame = 0;
    });
  }

  window.addEventListener("scroll", schedulePageProgress, { passive: true });
  window.addEventListener("resize", schedulePageProgress);
  updatePageProgress();

  function goToStep(index, moveFocus = false) {
    activeStep = Math.max(0, Math.min(index, steps.length - 1));
    const target = steps[activeStep];
    target.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "center"
    });
    if (moveFocus) target.focus({ preventScroll: true });
    updateProgress();
    const address = new URL(window.location.href);
    address.hash = `step-${activeStep + 1}`;
    window.history.replaceState(null, "", address);
  }

  previousButton?.addEventListener("click", () => goToStep(activeStep - 1, true));
  nextButton?.addEventListener("click", () => goToStep(activeStep + 1, true));

  function drawChapterIllustration(step) {
    if (reducedMotion || step.dataset.illustrationDrawn) return;
    step.dataset.illustrationDrawn = "true";
    step.querySelectorAll(".story-art svg path, .story-art svg line, .story-art svg polyline").forEach((line) => {
      const length = line.getTotalLength();
      line.style.strokeDasharray = String(length);
      line.style.strokeDashoffset = String(length);
      window.requestAnimationFrame(() => {
        line.style.strokeDashoffset = "0";
      });
    });
  }

  steps.forEach((step, index) => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        steps.forEach((item) => item.classList.remove("is-active"));
        step.classList.add("is-active", "is-visible");
        drawChapterIllustration(step);
        activeStep = index;
        updateProgress();
      }
    }, { threshold: 0.45 });
    observer.observe(step);
  });

  // Draw the story path in step with the reader's scroll position.
  const storyPath = document.querySelector(".story-path path");
  if (storyPath && storySection) {
    const pathLength = storyPath.getTotalLength();
    storyPath.style.strokeDasharray = String(pathLength);
    storyPath.style.strokeDashoffset = reducedMotion ? "0" : String(pathLength);

    const updateStoryPath = () => {
      if (reducedMotion) return;
      const bounds = storySection.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1,
        (window.innerHeight * 0.55 - bounds.top) / bounds.height
      ));
      storyPath.style.strokeDashoffset = String(pathLength * (1 - progress));
    };

    window.addEventListener("scroll", updateStoryPath, { passive: true });
    window.addEventListener("resize", updateStoryPath);
    updateStoryPath();
  }

  document.addEventListener("keydown", (event) => {
    if (bookIsOpen) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "A") return;
    if (event.key === "ArrowDown" || event.key === "PageDown") {
      event.preventDefault();
      goToStep(activeStep + 1);
    }
    if (event.key === "ArrowUp" || event.key === "PageUp") {
      event.preventDefault();
      goToStep(activeStep - 1);
    }
  });

  function setStatus(message) {
    if (status) status.textContent = message;
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return false;
  }

  copyLinkButton?.addEventListener("click", async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.hash = "summary";
    fallbackInput.value = shareUrl.toString();

    try {
      const copied = await copyText(shareUrl.toString());
      if (copied) {
        const originalLabel = "Copy link";
        copyLinkButton.textContent = "Copied";
        copyLinkButton.setAttribute("aria-label", "Copied");
        window.setTimeout(() => {
          copyLinkButton.textContent = originalLabel;
          copyLinkButton.removeAttribute("aria-label");
        }, 1800);
        setStatus("Copied. Your link is ready to share.");
        fallback.hidden = true;
      } else {
        fallback.hidden = false;
        fallbackInput.focus();
        fallbackInput.select();
        setStatus("Couldn’t copy automatically. Select and copy the link.");
      }
    } catch {
      fallback.hidden = false;
      fallbackInput.focus();
      fallbackInput.select();
      setStatus("Couldn’t copy automatically. Select and copy the link.");
    }
  });

  shareCardButton?.addEventListener("click", async () => {
    const card = document.querySelector("#share-card");
    if (!card) return;

    const shareUrl = new URL(window.location.href);
    shareUrl.hash = "summary";

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Plot Twist Year · 2026",
          text: card.innerText.trim(),
          url: shareUrl.toString()
        });
        setStatus("Your share card is ready to share.");
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    document.body.classList.add("printing-share-card");
    window.print();
    window.addEventListener("afterprint", () => {
      document.body.classList.remove("printing-share-card");
    }, { once: true });
    setStatus("Choose Save as PDF to keep a copy of the card.");
  });

  copySummaryButton?.addEventListener("click", async () => {
    const summary = document.querySelector("#share-card")?.innerText.trim();
    if (!summary || !fallback || !fallbackInput) return;
    try {
      const copied = await copyText(summary);
      if (copied) {
        setStatus("Summary copied.");
      } else {
        fallback.hidden = false;
        fallbackInput.value = summary;
        fallbackInput.focus();
        fallbackInput.select();
        setStatus("Select and copy the text shown.");
      }
    } catch {
      fallback.hidden = false;
      fallbackInput.value = summary;
      fallbackInput.focus();
      fallbackInput.select();
      setStatus("Couldn’t copy automatically. Select and copy the text shown.");
    }
  });

  // Book Mode uses the same chapter text and sharing actions as the scroll page.
  const bookCover = document.querySelector("#book-cover");
  const bookViewer = document.querySelector("#book-viewer");
  const bookSpread = document.querySelector("#book-spread");
  const bookPages = [...document.querySelectorAll("[data-book-page]")];
  const bookCounter = document.querySelector("#book-counter");
  const bookRibbon = document.querySelector("#book-ribbon");
  const openBookButton = document.querySelector("#open-book");
  const closeBookButton = document.querySelector("#close-book");
  const bookPreviousButton = document.querySelector("#book-prev");
  const bookNextButton = document.querySelector("#book-next");
  const bookMobile = window.matchMedia("(max-width: 680px)");
  let bookPage = 1;
  let swipeStartX = null;

  function renderBookPages(animate = false) {
    if (!bookSpread || !bookPages.length) return;

    const lastStart = bookMobile.matches ? 7 : 6;
    bookPage = Math.max(1, Math.min(bookPage, lastStart));
    if (!bookMobile.matches && bookPage % 2 === 0) bookPage -= 1;

    bookPages.forEach((page) => {
      const pageNumber = Number(page.dataset.bookPage);
      const visible = pageNumber === bookPage ||
        (!bookMobile.matches && pageNumber === bookPage + 1);
      page.hidden = !visible;
      page.classList.remove("is-entering");
      if (visible && animate) {
        void page.offsetWidth;
        page.classList.add("is-entering");
      }
    });

    if (bookCounter) {
      bookCounter.textContent = `${String(bookPage + 1).padStart(2, "0")}/08`;
    }
    if (bookRibbon) {
      bookRibbon.style.setProperty("--book-progress", String((bookPage - 1) / 6));
    }
    if (bookPreviousButton) bookPreviousButton.disabled = bookPage <= 1;
    if (bookNextButton) bookNextButton.disabled = bookPage >= lastStart;

    if (animate) {
      const activePage = bookPages.find((page) => Number(page.dataset.bookPage) === bookPage);
      const pageHeading = activePage?.querySelector("h3, blockquote");
      if (pageHeading) {
        window.requestAnimationFrame(() => {
          pageHeading.scrollIntoView({
            behavior: reducedMotion ? "auto" : "smooth",
            block: "start"
          });
        });
      }
    }
  }

  function moveBook(direction) {
    const amount = bookMobile.matches ? 1 : 2;
    bookPage += direction * amount;
    renderBookPages(true);
  }

  openBookButton?.addEventListener("click", () => {
    bookIsOpen = true;
    bookCover.hidden = true;
    bookViewer.hidden = false;
    bookPage = 1;
    renderBookPages(true);
    bookNextButton?.focus({ preventScroll: true });
  });

  closeBookButton?.addEventListener("click", () => {
    bookIsOpen = false;
    bookViewer.hidden = true;
    bookCover.hidden = false;
    openBookButton?.focus();
  });

  bookPreviousButton?.addEventListener("click", () => moveBook(-1));
  bookNextButton?.addEventListener("click", () => moveBook(1));

  bookMobile.addEventListener?.("change", () => renderBookPages());

  bookSpread?.addEventListener("pointerdown", (event) => {
    swipeStartX = event.clientX;
  });
  bookSpread?.addEventListener("pointerup", (event) => {
    if (!bookIsOpen || swipeStartX === null) return;
    const distance = event.clientX - swipeStartX;
    swipeStartX = null;
    if (Math.abs(distance) < 48) return;
    moveBook(distance < 0 ? 1 : -1);
  });
  bookSpread?.addEventListener("pointercancel", () => {
    swipeStartX = null;
  });

  document.addEventListener("keydown", (event) => {
    if (!bookIsOpen || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") {
      closeBookButton?.click();
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveBook(1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveBook(-1);
    }
  });

  document.querySelectorAll("[data-book-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.bookAction;
      if (action === "copy-link") copyLinkButton?.click();
      if (action === "save-card") shareCardButton?.click();
      if (action === "copy-summary") copySummaryButton?.click();
    });
  });

  renderBookPages();

  const initialHash = window.location.hash.match(/^#step-(\d+)$/);
  if (initialHash) {
    activeStep = Math.max(0, Math.min(Number(initialHash[1]) - 1, steps.length - 1));
  }
  updateProgress();
})();
