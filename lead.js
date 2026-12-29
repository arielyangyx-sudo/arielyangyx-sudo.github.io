(function () {
  "use strict";

  var PRIVACY_VERSION = "2026-12-29";
  var FORM_ENDPOINT = "https://formsubmit.co/ajax/1564596007@qq.com";
  var PHONE = "17782310652";
  var EMAIL = "1564596007@qq.com";
  var INDUSTRIES = ["美业门店", "家居门店", "AI 漫剧/影像", "旅行社", "其他"];
  var CONTACT_TIMES = ["不限", "工作日上午", "工作日下午", "其他时间"];
  var SUCCESS_DIAGNOSIS = "预约已提交，我们将在 1 个工作日内联系您确认时间（提交预约不等于已锁定具体时段）";
  var SUCCESS_LIVE = "报名已提交。平台与入口将在报名后通过企业微信发送。";

  var SURVEY_URL = "https://wj.qq.com/s2/29227949/in7u/";
  var QR_SRC = "assets/qr-wecom-ariel.png?v=20261229d";
  var diagnosisDialog = document.getElementById("diagnosis-dialog");
  var returnDialog = document.getElementById("advisor-return-dialog");
  var surveyFrame = document.getElementById("diagnosis-survey-frame");
  var surveyFallback = document.getElementById("survey-fallback");
  var liveDialog = document.getElementById("live-dialog");
  var privacyDialog = document.getElementById("privacy-dialog");
  var qrDialog = document.getElementById("qr-dialog");
  var liveSection = document.getElementById("live");
  var liveFloat = document.getElementById("live-float");
  var liveEnded = document.getElementById("live-ended");
  var liveBanner = document.querySelector(".live-banner");
  var planLabel = document.getElementById("diagnosis-plan-label");
  var toast = document.getElementById("toast");

  var state = {
    plan: "",
    industry: "",
    entry: "unknown",
    liveConfig: null,
    submitting: false
  };

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(function () { toast.classList.remove("show"); }, 2400);
  }

  function qs(name) {
    try {
      return new URLSearchParams(window.location.search).get(name) || "";
    } catch (error) {
      return "";
    }
  }

  function clip(value, max) {
    return String(value || "").trim().slice(0, max);
  }

  function captureAttribution() {
    var stored = {};
    try { stored = JSON.parse(sessionStorage.getItem("tl_attr") || "{}"); } catch (error) { stored = {}; }
    var next = {
      landing: stored.landing || (window.location.pathname + window.location.search),
      utm_source: clip(qs("utm_source") || stored.utm_source, 100).toLowerCase(),
      utm_medium: clip(qs("utm_medium") || stored.utm_medium, 100).toLowerCase(),
      utm_campaign: clip(qs("utm_campaign") || stored.utm_campaign, 100).toLowerCase(),
      utm_content: clip(qs("utm_content") || stored.utm_content, 100).toLowerCase()
    };
    if (qs("utm_source") || qs("utm_medium") || qs("utm_campaign") || qs("utm_content")) {
      next.landing = window.location.pathname + window.location.search;
    }
    try { sessionStorage.setItem("tl_attr", JSON.stringify(next)); } catch (error) {}
    return next;
  }

  function shanghaiNow() {
    return new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Shanghai" }));
  }

  function parseShanghai(iso) {
    var time = Date.parse(iso);
    return Number.isFinite(time) ? time : NaN;
  }

  function livePhase(config) {
    if (!config || !config.enabled) return "off";
    var now = Date.now();
    var start = parseShanghai(config.start);
    var end = parseShanghai(config.end);
    var deadline = parseShanghai(config.signupDeadline || config.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(deadline)) return "off";
    if (now >= end) return "ended";
    if (now >= deadline) return "closed";
    if (now >= start) return "live";
    return "open";
  }

  function normalizePhone(value) {
    return String(value || "").replace(/[\s-]/g, "");
  }

  function isMobile(value) {
    return /^1\d{10}$/.test(value);
  }

  function fieldHtml(formType) {
    var diagnosisExtra = formType === "diagnosis"
      ? (
        '<label>门店 / 公司名称<input type="text" name="company" maxlength="80" placeholder="选填"></label>' +
        '<label>所在城市<input type="text" name="city" maxlength="40" placeholder="选填，便于判断是否上门"></label>' +
        '<label>方便联系时间<select name="contact_time">' +
          CONTACT_TIMES.map(function (item) { return '<option value="' + item + '">' + item + "</option>"; }).join("") +
        "</select></label>" +
        '<label class="full-field">想解决的问题<textarea name="problem" rows="4" maxlength="600" placeholder="选填，例如内容产出不稳定、发布效率低"></textarea><span class="char-count" data-char-count>0 / 600</span></label>'
      )
      : "";
    return (
      '<input type="hidden" name="lead_type" value="' + formType + '">' +
      '<input class="hp-field" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<label>称呼<input type="text" name="name" maxlength="40" required placeholder="怎么称呼你"></label>' +
      '<label>手机号<input type="tel" name="phone" inputmode="numeric" autocomplete="tel" maxlength="20" required placeholder="中国大陆 11 位手机号"></label>' +
      '<label class="full-field">所属行业<select name="industry" required><option value="">请选择所属行业</option>' +
        INDUSTRIES.map(function (item) { return '<option value="' + item + '">' + item + "</option>"; }).join("") +
      "</select></label>" +
      diagnosisExtra +
      '<label class="privacy-check full-field"><input type="checkbox" name="privacy" value="yes"> <span>我已阅读并同意 <button class="text-link" type="button" data-privacy-open>隐私说明</button></span></label>' +
      '<p class="field-error full-field" data-form-error hidden></p>' +
      '<div class="diagnosis-submit full-field"><button class="btn btn-primary" type="submit">提交' + (formType === "live" ? "报名" : "预约") + '</button><span>也可以直接拨打 ' + PHONE + "，或添加企业微信。</span></div>"
    );
  }

  function fillForms() {
    document.querySelectorAll('[data-lead-form="live"]').forEach(function (form) {
      if (form.dataset.ready === "1") return;
      form.innerHTML = fieldHtml(form.getAttribute("data-lead-form"));
      form.dataset.ready = "1";
      bindForm(form);
    });
  }

  function setError(form, message, field) {
    var box = form.querySelector("[data-form-error]");
    if (box) {
      box.hidden = !message;
      box.textContent = message || "";
    }
    form.querySelectorAll(".is-invalid").forEach(function (node) { node.classList.remove("is-invalid"); });
    if (field) {
      field.classList.add("is-invalid");
      field.focus();
    }
  }

  function readDraft(form) {
    var data = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      data[el.name] = el.type === "checkbox" ? el.checked : el.value;
    });
    return data;
  }

  function writeDraft(form, data) {
    if (!data) return;
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || data[el.name] == null) return;
      if (el.type === "checkbox") el.checked = Boolean(data[el.name]);
      else el.value = data[el.name];
    });
  }

  function saveDraft(form) {
    try { sessionStorage.setItem("tl_draft_" + form.id, JSON.stringify(readDraft(form))); } catch (error) {}
  }

  function loadDraft(form) {
    try { writeDraft(form, JSON.parse(sessionStorage.getItem("tl_draft_" + form.id) || "null")); } catch (error) {}
  }

  function rateLimited(phone, type) {
    var now = Date.now();
    var key = "tl_rate";
    var records = [];
    try { records = JSON.parse(localStorage.getItem(key) || "[]"); } catch (error) { records = []; }
    records = records.filter(function (item) { return now - item.t < 10 * 60 * 1000; });
    var same = records.filter(function (item) { return item.phone === phone && item.type === type; });
    if (same.length) return "duplicate";
    if (records.length >= 10) return "busy";
    records.push({ phone: phone, type: type, t: now });
    try { localStorage.setItem(key, JSON.stringify(records)); } catch (error) {}
    return "";
  }

  function successMarkup(type, leadId) {
    var title = type === "live" ? SUCCESS_LIVE : SUCCESS_DIAGNOSIS;
    return (
      '<div class="success-panel">' +
        "<h3>" + title + "</h3>" +
        "<p>线索编号 " + leadId + "。请添加企业微信，方便我们确认时间或发送直播入口。</p>" +
        '<img src="' + QR_SRC + '" alt="企业微信二维码，添加商务顾问" width="228" height="228" data-wecom-qr>' +
        '<p class="qr-fallback" data-qr-fallback hidden>二维码暂时无法显示，请拨打 ' + PHONE + " 或发送邮件至 " + EMAIL + "。</p>" +
        '<div class="success-actions">' +
          '<a class="btn btn-primary" href="tel:' + PHONE + '">拨打 ' + PHONE + "</a>" +
          '<a class="btn btn-ghost" href="mailto:' + EMAIL + '">发送邮件</a>' +
        "</div>" +
      "</div>"
    );
  }

  function markQrMissing(img) {
    img.hidden = true;
    var host = img.closest(".advisor-block, .wecom-box, .success-panel, .qr-dialog, .advisor-qr") || img.parentNode;
    var box = host.querySelector("[data-qr-fallback]") || (host.parentNode && host.parentNode.querySelector("[data-qr-fallback]"));
    if (box) box.hidden = false;
  }

  function bindQrFallback(root) {
    (root || document).querySelectorAll("[data-wecom-qr]").forEach(function (img) {
      img.addEventListener("error", function () { markQrMissing(img); });
      if (img.complete && img.naturalWidth === 0) markQrMissing(img);
    });
  }

  function leadSummary(payload) {
    return [
      "线索类型：" + payload.线索类型,
      "称呼：" + payload.称呼,
      "手机号：" + payload.手机号,
      "所属行业：" + payload.所属行业,
      payload.门店公司 ? "门店/公司：" + payload.门店公司 : "",
      payload.所在城市 ? "城市：" + payload.所在城市 : "",
      payload.所选套餐 ? "套餐：" + payload.所选套餐 : "",
      payload.直播场次 ? "直播场次：" + payload.直播场次 : ""
    ].filter(Boolean).join("\n");
  }

  function classicSubmit(payload) {
    var form = document.createElement("form");
    form.method = "POST";
    form.action = "https://formsubmit.co/1564596007@qq.com";
    form.style.display = "none";
    Object.keys(payload).forEach(function (key) {
      var input = document.createElement("input");
      input.type = "hidden";
      input.name = key;
      input.value = payload[key];
      form.appendChild(input);
    });
    var next = document.createElement("input");
    next.type = "hidden";
    next.name = "_next";
    next.value = window.location.origin + window.location.pathname + window.location.search + "#contact";
    form.appendChild(next);
    document.body.appendChild(form);
    form.submit();
  }

  function showFallback(form, payload) {
    var existing = form.parentNode.querySelector("[data-lead-fallback]");
    if (existing) existing.remove();
    var box = document.createElement("div");
    box.className = "lead-fallback";
    box.setAttribute("data-lead-fallback", "1");
    box.innerHTML = '<p>如果多次提交仍失败，请复制下方信息，通过电话、邮件或企业微信发给我们。</p><textarea readonly rows="6"></textarea><div class="success-actions"><button class="btn btn-ghost" type="button" data-copy-lead>复制预约信息</button><button class="btn btn-primary" type="button" data-classic-submit>改用备用通道提交</button><a class="btn btn-ghost" href="tel:' + PHONE + '">拨打电话</a></div>';
    box.querySelector("textarea").value = leadSummary(payload);
    form.parentNode.appendChild(box);
    box.querySelector("[data-copy-lead]").addEventListener("click", function () {
      var text = box.querySelector("textarea").value;
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { showToast("已复制预约信息"); }).catch(function () { showToast("复制失败，请手动复制"); });
      } else {
        box.querySelector("textarea").select();
        showToast("请手动复制预约信息");
      }
    });
    box.querySelector("[data-classic-submit]").addEventListener("click", function () {
      classicSubmit(payload);
    });
  }

  function showSuccess(form, type, leadId) {
    var successId = type === "live" ? "live-success" : (form.id === "diagnosis-form" ? "diagnosis-success" : "");
    var panel = successId ? document.getElementById(successId) : null;
    if (panel) {
      form.hidden = true;
      panel.hidden = false;
      panel.innerHTML = successMarkup(type, leadId);
      bindQrFallback(panel);
    } else {
      form.innerHTML = successMarkup(type, leadId);
      bindQrFallback(form);
    }
    try { sessionStorage.removeItem("tl_draft_" + form.id); } catch (error) {}
  }

  function validate(form, type) {
    var nameField = form.elements.namedItem("name");
    var phoneField = form.elements.namedItem("phone");
    var industryField = form.elements.namedItem("industry");
    var name = clip(nameField && nameField.value, 40);
    var phone = normalizePhone(phoneField && phoneField.value);
    if (phoneField) phoneField.value = phone;
    var industry = industryField ? industryField.value : "";
    if (!name) return { message: "请填写称呼", field: nameField };
    if (!isMobile(phone)) return { message: "请填写中国大陆 11 位手机号", field: phoneField };
    if (!industry) return { message: "请选择所属行业", field: industryField };
    if (type === "diagnosis") {
      var companyField = form.elements.namedItem("company");
      var cityField = form.elements.namedItem("city");
      var problemField = form.elements.namedItem("problem");
      if (companyField && clip(companyField.value, 80) !== companyField.value.trim()) return { message: "门店 / 公司名称最多 80 字", field: companyField };
      if (cityField && clip(cityField.value, 40) !== cityField.value.trim()) return { message: "所在城市最多 40 字", field: cityField };
      if (problemField && (problemField.value || "").length > 600) return { message: "想解决的问题最多 600 字", field: problemField };
    }
    var privacyField = form.elements.namedItem("privacy");
    if (!privacyField || !privacyField.checked) return { message: "请先勾选同意隐私说明", field: privacyField };
    var honeyField = form.elements.namedItem("website");
    if (honeyField && honeyField.value) return { message: "提交失败，请稍后重试", field: nameField };
    return { name: name, phone: phone, industry: industry };
  }

  function payloadFrom(form, type, checked) {
    var attr = captureAttribution();
    var leadId = "TL" + Date.now().toString(36).toUpperCase();
    var submittedAt = new Date().toISOString();
    return {
      _subject: type === "live" ? "三行官网直播报名 " + leadId : "三行官网诊断预约 " + leadId,
      _template: "table",
      _captcha: "false",
      _honey: "",
      线索编号: leadId,
      线索类型: type === "live" ? "直播" : "诊断",
      称呼: checked.name,
      手机号: checked.phone,
      所属行业: checked.industry,
      门店公司: type === "diagnosis" ? clip((form.elements.namedItem("company") || {}).value, 80) : "",
      所在城市: type === "diagnosis" ? clip((form.elements.namedItem("city") || {}).value, 40) : "",
      方便联系时间: type === "diagnosis" ? (((form.elements.namedItem("contact_time") || {}).value) || "不限") : "",
      想解决的问题: type === "diagnosis" ? clip((form.elements.namedItem("problem") || {}).value, 600) : "",
      所选套餐: state.plan || "",
      入口位置: state.entry || "",
      来源行业: state.industry || checked.industry,
      直播场次: type === "live" && state.liveConfig ? state.liveConfig.sessionId : "",
      提交时间: submittedAt,
      隐私同意版本: PRIVACY_VERSION,
      隐私同意时间: submittedAt,
      落地页: attr.landing,
      utm_source: attr.utm_source,
      utm_medium: attr.utm_medium,
      utm_campaign: attr.utm_campaign,
      utm_content: attr.utm_content
    };
  }

  function postLead(payload) {
    var controller = new AbortController();
    var timer = window.setTimeout(function () { controller.abort(); }, 15000);
    return fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    }).then(function (response) {
      return response.text().then(function (text) {
        var data = {};
        try { data = JSON.parse(text); } catch (error) { data = { raw: text }; }
        if (!response.ok) throw new Error("submit_failed");
        if (data.success === "false" || data.success === false) throw new Error(data.message || "submit_failed");
        return data;
      });
    }).finally(function () {
      window.clearTimeout(timer);
    });
  }

  function bindForm(form) {
    var type = form.getAttribute("data-lead-form");
    loadDraft(form);
    form.addEventListener("input", function () {
      saveDraft(form);
      var counter = form.querySelector("[data-char-count]");
      var problemField = form.elements.namedItem("problem");
      if (counter && problemField) counter.textContent = String(problemField.value.length) + " / 600";
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (state.submitting) return;
      var checked = validate(form, type);
      if (checked.message) {
        setError(form, checked.message, checked.field);
        return;
      }
      if (type === "live") {
        var phase = livePhase(state.liveConfig);
        if (phase !== "open" && phase !== "live") {
          setError(form, "本场报名已截止", form.querySelector("[type=submit]"));
          return;
        }
      }
      var limit = rateLimited(checked.phone, type);
      if (limit === "busy") {
        setError(form, "提交过于频繁，请稍后再试，或直接拨打 " + PHONE, form.elements.namedItem("phone"));
        return;
      }
      var submitBtn = form.querySelector("[type=submit]");
      var payload = payloadFrom(form, type, checked);
      if (limit === "duplicate") {
        showSuccess(form, type, payload.线索编号);
        showToast(type === "live" ? SUCCESS_LIVE : SUCCESS_DIAGNOSIS);
        return;
      }
      state.submitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "提交中";
      }
      setError(form, "");
      postLead(payload).then(function () {
        showSuccess(form, type, payload.线索编号);
        showToast(type === "live" ? "报名已提交" : "预约已提交");
      }).catch(function () {
        setError(form, "提交未成功，内容已保留。请重试，或直接拨打 " + PHONE + " / 添加企业微信。", submitBtn);
        showToast("提交失败，请重试或改用电话联系");
        showFallback(form, payload);
      }).finally(function () {
        state.submitting = false;
        if (submitBtn && !form.hidden) {
          submitBtn.disabled = false;
          submitBtn.textContent = type === "live" ? "提交报名" : "提交预约";
        }
      });
    });
  }

  function openDialog(dialog) {
    if (!dialog) return;
    document.body.classList.add("dialog-open");
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    updateFloat();
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === "function") {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
    if (!document.querySelector("dialog[open]")) document.body.classList.remove("dialog-open");
    updateFloat();
  }

  function applyIndustry(form, industry) {
    var industryField = form && form.elements ? form.elements.namedItem("industry") : null;
    if (industryField && industry) industryField.value = industry;
  }

  function isWeChat() {
    return /MicroMessenger/i.test(navigator.userAgent || "");
  }

  function isMobileBrowser() {
    return window.matchMedia && window.matchMedia("(max-width: 900px)").matches;
  }

  function advisorMarkup() {
    return (
      '<figure class="advisor-qr">' +
        '<img src="' + QR_SRC + '" alt="企业微信二维码，添加商务顾问" width="228" height="228" data-wecom-qr>' +
        "<figcaption>长按识别二维码添加商务顾问，备注“诊断+门店名”</figcaption>" +
      "</figure>" +
      '<p class="advisor-hint advisor-hint-pc">请用微信扫码添加商务顾问</p>' +
      '<p class="advisor-hint advisor-hint-mobile">如无法长按识别，请保存二维码后用微信扫一扫，或复制下方微信号添加</p>' +
      '<p class="qr-fallback" data-qr-fallback hidden>企业微信二维码暂时无法显示，请拨打 17782310652 或复制微信号添加。</p>' +
      '<p class="advisor-phone">电话 / 微信同号 <b>17782310652</b></p>' +
      '<div class="success-actions">' +
        '<button class="btn btn-ghost" type="button" data-copy="17782310652">复制微信号</button>' +
        '<a class="btn btn-primary" href="tel:17782310652">一键拨打</a>' +
      "</div>"
    );
  }

  function renderAdvisorBlocks() {
    document.querySelectorAll("[data-advisor-block]").forEach(function (node) {
      node.innerHTML = advisorMarkup();
    });
    bindQrFallback(document);
    bindAdvisorCopy(document);
    document.body.classList.toggle("is-wechat", isWeChat());
    document.body.classList.toggle("is-mobile", isMobileBrowser());
  }

  function bindAdvisorCopy(root) {
    (root || document).querySelectorAll("[data-advisor-block] [data-copy]").forEach(function (button) {
      if (button.dataset.copyBound === "1") return;
      button.dataset.copyBound = "1";
      button.addEventListener("click", async function () {
        var text = button.getAttribute("data-copy") || "";
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
          } else {
            var input = document.createElement("textarea");
            input.value = text;
            input.setAttribute("readonly", "");
            input.style.position = "fixed";
            input.style.opacity = "0";
            document.body.appendChild(input);
            input.select();
            document.execCommand("copy");
            input.remove();
          }
          showToast("已复制微信号");
        } catch (error) {
          showToast("复制失败，请手动复制");
        }
      });
    });
  }

  function markSurveyLeft() {
    try { sessionStorage.setItem("tl_survey_left", "1"); } catch (error) {}
  }

  function leaveToSurvey() {
    markSurveyLeft();
    window.location.href = SURVEY_URL;
  }

  function showReturnPanel() {
    var left = false;
    try {
      left = sessionStorage.getItem("tl_survey_left") === "1" || sessionStorage.getItem("tl_survey_pending_return") === "1";
    } catch (error) {}
    if (!left) return;
    if (document.visibilityState && document.visibilityState !== "visible") return;
    try {
      sessionStorage.removeItem("tl_survey_left");
      sessionStorage.removeItem("tl_survey_pending_return");
    } catch (error) {}
    renderAdvisorBlocks();
    openDialog(returnDialog);
  }

  function loadSurveyFrame() {
    if (!surveyFrame) return;
    if (surveyFallback) surveyFallback.hidden = true;
    var settled = false;
    var timer = window.setTimeout(function () {
      if (settled) return;
      settled = true;
      if (surveyFallback) surveyFallback.hidden = false;
      leaveToSurvey();
    }, 8000);
    surveyFrame.onload = function () {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
    };
    surveyFrame.onerror = function () {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (surveyFallback) surveyFallback.hidden = false;
      leaveToSurvey();
    };
    surveyFrame.src = SURVEY_URL;
  }

  function openDiagnosis(options) {
    options = options || {};
    state.plan = options.plan || "";
    state.industry = options.industry || "";
    state.entry = options.entry || "unknown";
    if (planLabel) {
      planLabel.hidden = !state.plan;
      planLabel.textContent = state.plan ? "已选套餐：" + state.plan : "";
    }
    renderAdvisorBlocks();
    if (isWeChat()) {
      leaveToSurvey();
      return;
    }
    openDialog(diagnosisDialog);
    loadSurveyFrame();
  }

  function openLive() {
    var phase = livePhase(state.liveConfig);
    if (phase === "off" || phase === "ended" || phase === "closed") {
      scrollToId("live");
      return;
    }
    fillForms();
    var form = document.getElementById("live-form");
    var success = document.getElementById("live-success");
    if (form) {
      form.hidden = false;
      loadDraft(form);
    }
    if (success) success.hidden = true;
    state.entry = state.entry || "live";
    openDialog(liveDialog);
  }

  function headerOffset() {
    var header = document.querySelector(".site-header");
    return (header ? header.offsetHeight : 76) + 20;
  }

  function scrollToId(id, instant) {
    var el = document.getElementById(id);
    if (!el || el.hidden) return;
    var top = Math.max(el.getBoundingClientRect().top + window.pageYOffset - headerOffset(), 0);
    var root = document.documentElement;
    var previous = root.style.scrollBehavior;
    if (instant) root.style.scrollBehavior = "auto";
    window.scrollTo(0, top);
    root.style.scrollBehavior = previous;
    el.classList.add("anchor-flash");
    window.setTimeout(function () { el.classList.remove("anchor-flash"); }, 1800);
  }

  function handleHash() {
    var id = decodeURIComponent((window.location.hash || "").replace(/^#/, ""));
    if (!id) return;
    [80, 300, 700, 1200].forEach(function (delay) {
      window.setTimeout(function () { scrollToId(id, true); }, delay);
    });
  }

  function keyboardOpen() {
    if (!window.visualViewport) return false;
    return window.visualViewport.height < window.innerHeight - 120;
  }

  function formFieldFocused() {
    var active = document.activeElement;
    if (!active) return false;
    var tag = (active.tagName || "").toLowerCase();
    return tag === "input" || tag === "select" || tag === "textarea";
  }

  function contactInView() {
    var el = document.getElementById("contact");
    if (!el) return false;
    var rect = el.getBoundingClientRect();
    return rect.top < window.innerHeight - 80 && rect.bottom > 80;
  }

  function videoFullscreen() {
    return Boolean(document.fullscreenElement);
  }

  function updateFloat() {
    if (!liveFloat) return;
    var phase = livePhase(state.liveConfig);
    var closed = false;
    try { closed = sessionStorage.getItem("tl_live_float_closed") === "1"; } catch (error) {}
    var hide = closed || (phase !== "open" && phase !== "live") || document.body.classList.contains("dialog-open") || keyboardOpen() || videoFullscreen() || formFieldFocused() || contactInView();
    liveFloat.hidden = hide;
    document.body.classList.toggle("live-float-visible", !hide);
  }

  function applyLiveConfig(config) {
    state.liveConfig = config;
    var phase = livePhase(config);
    var showPromo = phase === "open" || phase === "live";
    document.querySelectorAll("[data-live-nav]").forEach(function (node) {
      node.hidden = phase === "off";
    });
    if (liveSection) liveSection.hidden = phase === "off";
    document.body.classList.toggle("live-float-visible", phase === "open" || phase === "live");
    if (liveBanner) liveBanner.hidden = !showPromo;
    if (liveEnded) liveEnded.hidden = showPromo || phase === "off";
    if (config) {
      var title = document.getElementById("live-banner-title");
      var meta = document.getElementById("live-banner-meta");
      var note = document.getElementById("live-banner-note");
      var dialogCopy = document.getElementById("live-dialog-copy");
      if (title) title.textContent = config.title;
      if (meta) meta.textContent = "2026 年 12 月 30 日（周三）18:00–19:15 · " + config.durationMinutes + " 分钟 · 主讲三行 FDE 团队 · " + config.audience;
      if (note) note.textContent = config.platformNote;
      if (dialogCopy) dialogCopy.textContent = "2026 年 12 月 30 日（周三）18:00–19:15（北京时间），时长 " + config.durationMinutes + " 分钟，免费预约。主题：" + config.title + "。 " + config.platformNote + "。";
    }
    updateFloat();
    if ((window.location.hash || "") === "#live") handleHash();
  }

  function loadLiveConfig() {
    return fetch("live-config.json", { cache: "no-store" }).then(function (response) {
      if (!response.ok) throw new Error("no config");
      return response.json();
    }).then(applyLiveConfig).catch(function () {
      applyLiveConfig({
        enabled: true,
        sessionId: "live_20261230",
        title: "美业与家居门店的 AI 获客实操",
        audience: "美业门店 / 家居门店",
        durationMinutes: 75,
        start: "2026-12-30T18:00:00+08:00",
        end: "2026-12-30T19:15:00+08:00",
        signupDeadline: "2026-12-30T19:15:00+08:00",
        platformNote: "平台与入口将在报名后通过企业微信发送"
      });
    });
  }

  fillForms();
  captureAttribution();
  renderAdvisorBlocks();
  bindQrFallback(document);
  loadLiveConfig();
  document.addEventListener("visibilitychange", showReturnPanel);
  window.addEventListener("pageshow", showReturnPanel);
  window.addEventListener("pagehide", function () {
    try {
      if (sessionStorage.getItem("tl_survey_left") === "1") sessionStorage.setItem("tl_survey_pending_return", "1");
    } catch (error) {}
  });
  handleHash();
  window.addEventListener("hashchange", handleHash);
  document.addEventListener("focusin", updateFloat);
  document.addEventListener("focusout", function () { window.setTimeout(updateFloat, 50); });
  window.addEventListener("resize", updateFloat);
  window.addEventListener("scroll", updateFloat, { passive: true });
  document.addEventListener("fullscreenchange", updateFloat);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", updateFloat);
  window.setInterval(function () {
    if (state.liveConfig) applyLiveConfig(state.liveConfig);
  }, 30000);

  document.querySelectorAll("[data-diagnosis-open]").forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      openDiagnosis({
        plan: trigger.getAttribute("data-plan") || "",
        industry: trigger.getAttribute("data-industry") || "",
        entry: trigger.getAttribute("data-entry") || "unknown"
      });
    });
  });

  document.querySelectorAll("[data-plan]").forEach(function (button) {
    button.addEventListener("click", function () {
      openDiagnosis({
        plan: button.getAttribute("data-plan") || "",
        entry: button.getAttribute("data-entry") || "pricing"
      });
    });
  });

  document.querySelectorAll("[data-live-open]").forEach(function (button) {
    button.addEventListener("click", function () {
      state.entry = button.getAttribute("data-entry") || "live";
      openLive();
    });
  });

  document.querySelectorAll("[data-diagnosis-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeDialog(diagnosisDialog); });
  });
  document.querySelectorAll("[data-return-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeDialog(returnDialog); });
  });
  var surveyOpenLink = document.getElementById("survey-open-link");
  if (surveyOpenLink) {
    surveyOpenLink.addEventListener("click", function () { markSurveyLeft(); });
  }
  document.querySelectorAll("[data-live-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeDialog(liveDialog); });
  });
  document.querySelectorAll("[data-privacy-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeDialog(privacyDialog); });
  });
  document.querySelectorAll("[data-qr-open]").forEach(function (btn) {
    btn.addEventListener("click", function () { openDialog(qrDialog); });
  });
  document.querySelectorAll("[data-qr-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeDialog(qrDialog); });
  });
  document.querySelectorAll("[data-live-float-close]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      try { sessionStorage.setItem("tl_live_float_closed", "1"); } catch (error) {}
      updateFloat();
    });
  });

  document.addEventListener("click", function (event) {
    var privacyBtn = event.target.closest("[data-privacy-open]");
    if (privacyBtn) {
      event.preventDefault();
      openDialog(privacyDialog);
    }
  });

  [diagnosisDialog, returnDialog, liveDialog, privacyDialog, qrDialog].forEach(function (dialog) {
    if (!dialog) return;
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeDialog(dialog);
    });
    dialog.addEventListener("close", function () {
      if (!document.querySelector("dialog[open]")) document.body.classList.remove("dialog-open");
      updateFloat();
    });
  });

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function () {
      var id = (link.getAttribute("href") || "").slice(1);
      if (id) window.setTimeout(function () { scrollToId(id, false); }, 20);
    });
  });
})();
