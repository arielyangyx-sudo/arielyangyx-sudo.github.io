(function () {
  "use strict";

  const fallbackNews = {
    verifiedAt: "2026-12-16",
    autoSources: [
      {
        name: "OpenAI News",
        proxy: "https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fopenai.com%2Fnews%2Frss.xml"
      },
      {
        name: "Google AI",
        proxy: "https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fblog.google%2Ftechnology%2Fai%2Frss%2F"
      }
    ],
    items: [
      {
        id: "google-flow-agent-20261215",
        title: "Google Flow 推出创作 Agent：一次对话完成 60 秒多镜头视频",
        summary: "新 Agent 可在同一会话中规划分镜、生成画面与配音、同步音乐，并针对单个镜头或字幕做局部修改；目前向符合条件的 Google AI Ultra 订阅用户开放早期体验。",
        date: "2026-12-15",
        source: "Google 官方博客",
        url: "https://blog.google/innovation-and-ai/models-and-research/google-labs/google-flow-agent-preview",
        tag: "AI 视频",
        featured: true
      },
      {
        id: "kling-45-20261214",
        title: "可灵 Kling 4.5 Preview 发布，单次最长生成 45 秒",
        summary: "模型升级复杂提示词理解、角色表演、多语言对白与音乐音效，并新增 480p 样片模式，便于先验证创意再生成 1080p 正片。",
        date: "2026-12-14",
        source: "可灵 AI 官方",
        url: "https://kling.ai/feature/kling-4-5-preview",
        tag: "AI 视频",
        featured: true
      },
      {
        id: "happywan-20261208",
        title: "阿里云 HappyWan 上线：45 秒直出与 70 组多模态参考",
        summary: "HappyWan 支持单次生成最长 45 秒视频，最多输入 50 张图片、10 个视频和 10 段音频参考，并支持按时间戳进行视频编辑。",
        date: "2026-12-08",
        source: "阿里云官方",
        url: "https://www.alibabacloud.com/blog/from-brief-to-final-cut-happywan-is-now-available_603885",
        tag: "模型发布",
        featured: true
      },
      {
        id: "gpt63-astra-20261211",
        title: "OpenAI 发布 GPT-6.3 Astra，强化音视频理解与持续创作",
        summary: "新模型可直接理解音频与视频中的动作、语气和场景关系，并支持长时间持续处理同一任务，适用于网页设计、软件构建和内容分析。",
        date: "2026-12-11",
        source: "OpenAI 官方",
        url: "https://openai.com/zh-Hans-CN/index/introducing-gpt-6-3-astra/",
        tag: "多模态",
        featured: false
      },
      {
        id: "nano-banana-3-20261208",
        title: "Nano Banana 3 进入 Google Search，提升局部编辑与角色一致性",
        summary: "Google 表示新图片模型在指令遵循、角色一致性和真实世界知识方面提升，并支持透明背景与更精细的图像编辑。",
        date: "2026-12-08",
        source: "Google 官方博客",
        url: "https://blog.google/products-and-platforms/products/search/nano-banana-3-search/",
        tag: "图像生成",
        featured: false
      },
      {
        id: "ai-longfilm-20261207",
        title: "AI 动画长片《疍家风云》上线，专业流程与 AI 制作深度结合",
        summary: "影片由传统动画主创主导、可灵 AI 提供核心动态影像生成能力，保留了剧本、美术、分镜、三维规划与人工剪辑等专业环节。",
        date: "2026-12-07",
        source: "央广网",
        url: "https://tech.cnr.cn/techgd/20261207/t20261207_527895797.shtml",
        tag: "行业案例",
        featured: false
      }
    ]
  };

  const menuToggle = document.querySelector(".menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const toast = document.getElementById("toast");
  const scrollProgress = document.getElementById("scroll-progress");
  let toastTimer;

  // 顶部滚动进度条：随页面滚动推进，requestAnimationFrame 节流
  if (scrollProgress) {
    let progressTicking = false;
    function updateScrollProgress() {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const ratio = max > 0 ? (window.pageYOffset || doc.scrollTop || 0) / max : 0;
      const clamped = ratio < 0 ? 0 : ratio > 1 ? 1 : ratio;
      scrollProgress.style.width = (clamped * 100).toFixed(2) + "%";
      progressTicking = false;
    }
    window.addEventListener("scroll", function () {
      if (!progressTicking) {
        progressTicking = true;
        window.requestAnimationFrame(updateScrollProgress);
      }
    }, { passive: true });
    window.addEventListener("resize", updateScrollProgress);
    updateScrollProgress();
  }

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("show");
    }, 2200);
  }

  function closeMenu() {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "打开导航菜单");
    mobileNav.hidden = true;
  }

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", function () {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "打开导航菜单" : "关闭导航菜单");
      mobileNav.hidden = isOpen;
    });
    mobileNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) closeMenu();
    });
  }

  document.querySelectorAll("[data-copy]").forEach(function (button) {
    button.addEventListener("click", async function () {
      const text = button.getAttribute("data-copy") || "";
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const input = document.createElement("textarea");
          input.value = text;
          input.setAttribute("readonly", "");
          input.style.position = "fixed";
          input.style.opacity = "0";
          document.body.appendChild(input);
          input.select();
          document.execCommand("copy");
          input.remove();
        }
        showToast("已复制：" + text);
      } catch (error) {
        showToast("复制失败，请手动复制：" + text);
      }
    });
  });

  // 证书大图灯箱
  const certDialog = document.getElementById("cert-dialog");
  if (certDialog) {
    document.querySelectorAll("[data-cert-open]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        if (typeof certDialog.showModal === "function") {
          certDialog.showModal();
        } else {
          window.open(trigger.querySelector("img") ? trigger.querySelector("img").src : "assets/workbuddy-cert.webp", "_blank");
        }
      });
    });
    certDialog.querySelectorAll("[data-cert-close]").forEach(function (btn) {
      btn.addEventListener("click", function () { certDialog.close(); });
    });
    certDialog.addEventListener("click", function (event) {
      if (event.target === certDialog) certDialog.close();
    });
  }

  // 免费预约诊断弹窗与套餐选择
  const diagnosisDialog = document.getElementById("diagnosis-dialog");
  const diagnosisForm = document.getElementById("diagnosis-form");
  const diagnosisPlan = document.getElementById("diagnosis-plan");

  function openDiagnosis(plan) {
    if (!diagnosisDialog) return;
    if (diagnosisPlan) diagnosisPlan.value = plan || "";
    if (typeof diagnosisDialog.showModal === "function") {
      if (!diagnosisDialog.open) diagnosisDialog.showModal();
    } else {
      diagnosisDialog.setAttribute("open", "");
    }
  }

  function closeDiagnosis() {
    if (!diagnosisDialog) return;
    if (typeof diagnosisDialog.close === "function") {
      if (diagnosisDialog.open) diagnosisDialog.close();
    } else {
      diagnosisDialog.removeAttribute("open");
    }
  }

  document.querySelectorAll("[data-diagnosis-open]").forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      openDiagnosis(trigger.getAttribute("data-plan") || "");
    });
  });

  document.querySelectorAll("[data-plan]").forEach(function (button) {
    if (button.hasAttribute("data-diagnosis-open")) return;
    button.addEventListener("click", function () {
      openDiagnosis(button.getAttribute("data-plan") || "");
    });
  });

  document.querySelectorAll("[data-diagnosis-close]").forEach(function (btn) {
    btn.addEventListener("click", closeDiagnosis);
  });

  if (diagnosisDialog) {
    diagnosisDialog.addEventListener("click", function (event) {
      if (event.target === diagnosisDialog) closeDiagnosis();
    });
  }

  if (diagnosisForm) {
    diagnosisForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const data = new FormData(diagnosisForm);
      const plan = String(diagnosisPlan && diagnosisPlan.value ? diagnosisPlan.value : "免费预约诊断");
      const subject = "三行 Thirdline 预约诊断：" + plan;
      const lines = [
        "咨询方向：" + plan,
        "姓名：" + (data.get("name") || ""),
        "手机 / 微信：" + (data.get("contact") || ""),
        "公司 / 团队：" + (data.get("company") || "未填写"),
        "感兴趣的方向：" + (data.get("interest") || ""),
        "当前最想解决的问题：" + (data.get("message") || "未填写")
      ];
      const mailto = "mailto:1564596007@qq.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
      showToast("正在打开邮件客户端，请发送预约邮件");
      closeDiagnosis();
      window.location.href = mailto;
    });
  }

  // 稳定视频播放器：统一播放/暂停、进度、音量、全屏，并在源失败时自动切换备用格式
  const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
  const PAUSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z" fill="currentColor"/></svg>';
  const VOLUME_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.06A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z" fill="currentColor"/></svg>';
  const MUTED_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3 2.5-2.5-1.4-1.4L15.1 10.6 12.6 8.1 11.2 9.5l2.5 2.5-2.5 2.5 1.4 1.4 2.5-2.5 2.5 2.5 1.4-1.4L16.5 12z" fill="currentColor"/></svg>';
  const FULLSCREEN_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" fill="currentColor"/></svg>';

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const total = Math.floor(seconds);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0
      ? h + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0")
      : m + ":" + String(s).padStart(2, "0");
  }

  function setupStablePlayer(video) {
    const wrapper = document.createElement("div");
    wrapper.className = "stable-player";
    video.parentNode.insertBefore(wrapper, video);
    wrapper.appendChild(video);

    video.controls = false;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("preload", "metadata");

    const bigPlay = document.createElement("button");
    bigPlay.className = "stable-big-play";
    bigPlay.type = "button";
    bigPlay.setAttribute("aria-label", "播放视频");
    bigPlay.innerHTML = PLAY_ICON;

    const controls = document.createElement("div");
    controls.className = "stable-controls";

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "stable-play-btn";
    playBtn.setAttribute("aria-label", "播放 / 暂停");
    playBtn.innerHTML = '<span class="icon-play">' + PLAY_ICON + '</span><span class="icon-pause">' + PAUSE_ICON + "</span>";

    const muteBtn = document.createElement("button");
    muteBtn.type = "button";
    muteBtn.className = "stable-mute-btn";
    muteBtn.setAttribute("aria-label", "静音 / 取消静音");
    muteBtn.innerHTML = '<span class="icon-volume">' + VOLUME_ICON + '</span><span class="icon-muted">' + MUTED_ICON + "</span>";

    const timeEl = document.createElement("span");
    timeEl.className = "stable-time";
    timeEl.textContent = "0:00 / 0:00";

    const progress = document.createElement("input");
    progress.className = "stable-progress";
    progress.type = "range";
    progress.min = "0";
    progress.max = "100";
    progress.step = "0.1";
    progress.value = "0";
    progress.setAttribute("aria-label", "播放进度");

    const fullBtn = document.createElement("button");
    fullBtn.type = "button";
    fullBtn.className = "stable-full-btn";
    fullBtn.setAttribute("aria-label", "全屏播放");
    fullBtn.innerHTML = FULLSCREEN_ICON;

    controls.appendChild(playBtn);
    controls.appendChild(muteBtn);
    controls.appendChild(timeEl);
    controls.appendChild(progress);
    controls.appendChild(fullBtn);

    wrapper.appendChild(bigPlay);
    wrapper.appendChild(controls);

    function syncTime() {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const current = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      timeEl.textContent = formatTime(current) + " / " + formatTime(duration);
      if (!progress.matches(":active")) {
        progress.value = duration > 0 ? String((current / duration) * 100) : "0";
      }
    }

    function tryPlay() {
      wrapper.classList.remove("has-error");
      const promise = video.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(function (error) {
          if (error && error.name === "AbortError") return;
          wrapper.classList.add("has-error");
          bigPlay.setAttribute("aria-label", "重试播放视频");
          showToast("播放未启动，请再点一次播放按钮");
        });
      }
    }

    function togglePlay() {
      if (video.paused || video.ended) {
        tryPlay();
      } else {
        video.pause();
      }
    }

    function fallbackSource() {
      if (video.dataset.fallbackTried === "1") return false;
      video.dataset.fallbackTried = "1";
      const sources = Array.from(video.querySelectorAll("source"));
      if (sources.length < 2) return false;
      const first = sources[0];
      first.remove();
      video.appendChild(first);
      video.load();
      return true;
    }

    bigPlay.addEventListener("click", function (event) {
      event.stopPropagation();
      tryPlay();
    });
    playBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      togglePlay();
    });
    video.addEventListener("click", togglePlay);
    muteBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      video.muted = !video.muted;
    });
    progress.addEventListener("input", function () {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      if (duration > 0) video.currentTime = (Number(progress.value) / 100) * duration;
      syncTime();
    });
    fullBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      if (document.fullscreenElement === wrapper) {
        if (document.exitFullscreen) document.exitFullscreen();
      } else if (wrapper.requestFullscreen) {
        wrapper.requestFullscreen();
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    });

    video.addEventListener("play", function () {
      wrapper.classList.remove("has-error");
      wrapper.classList.add("is-playing");
    });
    video.addEventListener("pause", function () {
      wrapper.classList.remove("is-playing");
    });
    video.addEventListener("ended", function () {
      wrapper.classList.remove("is-playing");
      syncTime();
    });
    video.addEventListener("timeupdate", syncTime);
    video.addEventListener("durationchange", syncTime);
    video.addEventListener("loadedmetadata", syncTime);
    video.addEventListener("volumechange", function () {
      wrapper.classList.toggle("is-muted", Boolean(video.muted || video.volume === 0));
    });
    video.addEventListener("error", function () {
      if (fallbackSource()) {
        showToast("已切换备用视频格式，请点击播放");
        return;
      }
      wrapper.classList.add("has-error");
      bigPlay.setAttribute("aria-label", "重试播放视频");
      showToast("视频加载失败，请检查网络后重试");
    });

    syncTime();
  }

  document.querySelectorAll("video[data-stable-player]").forEach(setupStablePlayer);

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function formatDate(value) {
    const raw = String(value || "").trim();
    const iso = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return iso[1] + "." + iso[2] + "." + iso[3];
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return raw || "日期待核验";
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return y + "." + m + "." + d;
  }

  function renderCurated(items) {
    const target = document.getElementById("curated-news");
    if (!target) return;
    target.innerHTML = items.map(function (item) {
      const title = escapeHtml(item.title);
      const summary = escapeHtml(item.summary);
      const source = escapeHtml(item.source);
      const url = escapeHtml(item.url);
      const tag = escapeHtml(item.tag || "AI 动态");
      const date = escapeHtml(formatDate(item.date));
      return (
        '<article class="news-card reveal">' +
          '<div class="news-meta"><span class="news-tag">' + tag + '</span><time datetime="' + escapeHtml(item.date) + '">' + date + "</time></div>" +
          "<h3>" + title + "</h3>" +
          "<p>" + summary + "</p>" +
          '<div class="news-source"><span>' + source + "</span>" +
            '<a href="' + url + '" target="_blank" rel="noopener">查看来源 <svg><use href="#i-up-right"/></svg></a>' +
          "</div>" +
        "</article>"
      );
    }).join("");
    observeReveals(target.querySelectorAll(".reveal"));
  }

  async function fetchJson(url, timeout) {
    const controller = new AbortController();
    const timer = window.setTimeout(function () { controller.abort(); }, timeout || 12000);
    try {
      const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await response.json();
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function loadNewsData() {
    try {
      const data = await fetchJson("news.json", 7000);
      if (!data || !Array.isArray(data.items) || !data.items.length) throw new Error("empty news");
      return data;
    } catch (error) {
      return fallbackNews;
    }
  }

  function normalizeFeedItem(item, feedName) {
    return {
      title: item.title || "未命名动态",
      link: item.link || "#",
      pubDate: item.pubDate || "",
      description: item.description || item.content || "",
      source: feedName
    };
  }

  async function loadLiveNews(sources) {
    const target = document.getElementById("live-news");
    const updated = document.getElementById("live-updated");
    const status = document.getElementById("sync-status");
    if (!target || !updated || !status) return;

    if (!Array.isArray(sources) || !sources.length) {
      status.classList.add("offline");
      status.innerHTML = "<i></i> 实时源未配置";
      updated.textContent = "已展示核验快照";
      target.innerHTML = '<a><time>—</time><b>暂无实时源</b><em>请查看上方已核验新闻</em></a>';
      return;
    }

    const results = await Promise.allSettled(sources.map(async function (source) {
      const data = await fetchJson(source.proxy, 12000);
      if (!data || data.status !== "ok" || !Array.isArray(data.items)) throw new Error("invalid feed");
      const relevantKeywords = /(ai|gemini|flow|video|image|model|creative|audio|content|marketing|agent|gpt|nano|veo|imagen|lyria|generat|创作|视频|图像|模型|营销|智能体)/i;
      const normalized = data.items.map(function (item) { return normalizeFeedItem(item, source.name); });
      const relevant = normalized.filter(function (item) {
        return relevantKeywords.test(item.title || "");
      });
      return {
        name: source.name,
        items: (relevant.length ? relevant : normalized).slice(0, 4)
      };
    }));

    const seen = new Set();
    const merged = [];
    results.forEach(function (result) {
      if (result.status !== "fulfilled") return;
      result.value.items.forEach(function (item) {
        const key = item.link;
        if (seen.has(key)) return;
        seen.add(key);
        merged.push(item);
      });
    });

    if (!merged.length) {
      status.classList.add("offline");
      status.innerHTML = "<i></i> 实时源暂不可用";
      updated.textContent = "已展示核验快照";
      target.innerHTML = '<a><time>—</time><b>官方 RSS 暂时无法同步</b><em>上方内容已核验</em></a>';
      return;
    }

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    updated.textContent = "最近同步 " + hh + ":" + mm;
    status.classList.remove("offline");
    status.innerHTML = "<i></i> 官方 RSS 已同步";
    target.innerHTML = merged.slice(0, 8).map(function (item) {
      const link = escapeHtml(item.link);
      const title = escapeHtml(item.title);
      const source = escapeHtml(item.source);
      const date = escapeHtml(formatDate(item.pubDate));
      const safeLink = item.link && item.link !== "#" ? link : "#news";
      return (
        '<a href="' + safeLink + '" target="_blank" rel="noopener">' +
          "<time>" + date + "</time><b>" + title + "</b><em>" + source + "</em>" +
        "</a>"
      );
    }).join("");
  }

  let revealObserver;
  function observeReveals(nodes) {
    if (!("IntersectionObserver" in window)) {
      nodes.forEach(function (node) { node.classList.add("is-visible"); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
    }
    nodes.forEach(function (node) { revealObserver.observe(node); });
  }

  document.querySelectorAll(".reveal").forEach(function (node) { observeReveals([node]); });

  loadNewsData().then(function (data) {
    renderCurated(data.items);
    return loadLiveNews(data.autoSources);
  }).catch(function () {
    renderCurated(fallbackNews.items);
    loadLiveNews(fallbackNews.autoSources);
  });
})();
