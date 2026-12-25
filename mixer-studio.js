
(function () {
  "use strict";
  if (document.getElementById("mixerStudioApp")) return;

  var id = function (value) { return document.getElementById(value); };
  var app = document.createElement("div");
  var toastTimer = null;
  var zoomFactor = 1;
  var selectedSource = null;
  var iconPaths = {
    studio:'<path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z"/><path d="m4.5 8 7.5 4.3L19.5 8M12 12.3V21"/>',
    panels:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16M8 9h13"/>',
    tools:'<path d="m4 19 8-8m2-7 5 5-7.5 7.5a2 2 0 0 1-2.8-2.8L17 5"/>',
    chat:'<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8 11h8M8 14h5"/>',
    invite:'<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M17 8v6M14 11h6"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="m19 14 2 1-2 4-2-1a8 8 0 0 1-2 1l-.5 2h-5L9 19a8 8 0 0 1-2-1l-2 1-2-4 2-1a8 8 0 0 1 0-3L3 10l2-4 2 1a8 8 0 0 1 2-1l.5-2h5l.5 2a8 8 0 0 1 2 1l2-1 2 4-2 1a8 8 0 0 1 0 3Z"/>',
    add:'<path d="M12 5v14M5 12h14"/>',
    edit:'<path d="m4 16.5-.8 3.3 3.3-.8L19 6.5 15.5 3 4 16.5Z"/><path d="m13.5 5 3.5 3.5"/>',
    layout:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M10 10v10"/>',
    board:'<path d="M4 4h16v12H4zM8 20l4-4 4 4M12 16v4"/>',
    screen:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    grid:'<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
    pip:'<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="13" y="12" width="6" height="5" rx="1"/>',
    fit:'<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3M21 16v3a2 2 0 0 1-2 2h-3"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (iconPaths[name] || iconPaths.studio) + '</svg>';
  }
  function headerButton(btnId, iconName, label, action, extra) {
    return '<button type="button" id="' + btnId + '" class="ms-icon-button ' + (extra || '') +
      '" data-ms-action="' + action + '" aria-label="' + label + '" title="' + label + '">' +
      icon(iconName) + '<span>' + label + '</span></button>';
  }

  app.id = "mixerStudioApp";
  app.dir = "rtl";
  app.lang = "fa";
  app.innerHTML =
    '<header class="ms-header">' +
      '<div class="ms-brand"><div class="ms-brand-mark">' + icon("studio") + '</div>' +
      '<div class="ms-brand-copy"><strong>استودیوی تصویری مدرس</strong><span>ساخت و مدیریت صحنه‌های کلاس</span></div></div>' +
      '<div class="ms-header-room"><span id="msStatusDot" class="ms-status-dot"></span>' +
        '<span id="msStatusText">در انتظار راه‌اندازی اتاق</span><strong id="msRoomName">—</strong></div>' +
      '<nav class="ms-header-actions" aria-label="عملیات اصلی">' +
        headerButton("msSourcesToggle", "panels", "منابع", "sources", "ms-mobile-only") +
        headerButton("msToolsToggle", "tools", "ابزارها", "tools", "ms-mobile-only") +
        headerButton("msChatToggle", "chat", "گفتگو", "chat", "") +
        headerButton("msInviteToggle", "invite", "دعوت شاگرد", "invite", "") +
        headerButton("msSettingsToggle", "settings", "تنظیمات", "settings", "") +
      '</nav></header>' +
    '<aside class="ms-panel ms-sources-panel" aria-label="منابع تصویر و جایگاه‌ها">' +
      '<div class="ms-panel-heading"><div><h2>منابع کلاس</h2><p>تصویرها و جریان‌های ورودی</p></div><span id="msSourceCount" class="ms-count">۰</span></div>' +
      '<div class="ms-panel-content"><div class="ms-sources-intro">با ورود شاگردان، منابع تصویری اینجا ظاهر می‌شوند. هر منبع را به جایگاه موردنظر بکشید یا روی آن دوبار کلیک کنید.</div>' +
        '<div><div class="ms-subheading"><span>منابع در دسترس</span><span id="msStreamCount" class="ms-count">۰</span></div><div id="msSourcesMount"></div></div>' +
        '<div><div class="ms-subheading"><span>جایگاه‌های صحنه</span><span class="ms-count">Slot</span></div><div id="msSlotsMount"></div></div>' +
        '<div class="ms-note">تخصیص منبع به جایگاه به‌تنهایی صحنه را منتشر نمی‌کند؛ پس از ساخت یا انتخاب چیدمان، آن را فعال کنید.</div></div></aside>' +
    '<main id="msStage" class="ms-stage" aria-label="پیش‌نمایش صحنه">' +
      '<div class="ms-stage-topline"><span class="ms-stage-chip">پیش‌نمایش و ویرایش خروجی کلاس</span><div class="ms-stage-zoom" aria-label="بزرگ‌نمایی پیش‌نمایش"><button type="button" data-ms-zoom="out" aria-label="کوچک‌نمایی">−</button><span id="msZoomValue">100%</span><button type="button" data-ms-zoom="in" aria-label="بزرگ‌نمایی">+</button><button type="button" data-ms-zoom="fit" aria-label="بازگشت به اندازه متناسب">↺</button></div><span class="ms-stage-fit">LIVE PREVIEW · 16:9</span></div>' +
      '<div class="ms-stage-hint">' + icon("fit") + '<span>برای نمایش صحنه، اتاق را راه‌اندازی کنید. اندازه پیش‌نمایش با فضای موجود تنظیم می‌شود.</span></div></main>' +
    '<aside class="ms-panel ms-inspector-panel" aria-label="ابزارهای ساخت صحنه">' +
      '<div class="ms-panel-heading"><div><h2>ابزارهای استودیو</h2><p>ساخت، تنظیم و انتشار صحنه</p></div></div>' +
      '<div class="ms-panel-content"><div class="ms-action-group">' +
        '<button type="button" class="ms-action ms-action-primary" data-ms-action="new-layout">' + icon("add") + '<span>ساخت چیدمان جدید</span></button>' +
        '<button type="button" class="ms-action" data-ms-action="edit-layout">' + icon("edit") + '<span>ویرایش چیدمان انتخاب‌شده</span></button>' +
        '<button type="button" class="ms-action" data-ms-action="duplicate-scene">' + icon("add") + '<span>تکثیر صحنه انتخاب‌شده</span></button>' +
        '<div class="ms-action-pair"><button type="button" class="ms-action ms-history-button" data-ms-history="undo" disabled>بازگردانی</button><button type="button" class="ms-action ms-history-button" data-ms-history="redo" disabled>تکرار</button></div>' +
        '<button type="button" class="ms-action" data-ms-action="add-element">' + icon("layout") + '<span>افزودن قاب به صحنه</span></button>' +
        '<button type="button" class="ms-action" data-ms-action="settings">' + icon("settings") + '<span>تنظیمات خروجی و صحنه‌ها</span></button></div>' +
        '<div class="ms-divider"></div><div><div class="ms-subheading"><span>شروع سریع با الگو</span><span class="ms-count">۴ الگو</span></div>' +
        '<div class="ms-presets">' +
          '<button type="button" class="ms-preset" data-ms-preset="teacher-board">' + icon("board") + '<span>مدرس و تخته</span></button>' +
          '<button type="button" class="ms-preset" data-ms-preset="presentation">' + icon("screen") + '<span>ارائه و تصویر مدرس</span></button>' +
          '<button type="button" class="ms-preset" data-ms-preset="grid4">' + icon("grid") + '<span>شبکه چهار نفره</span></button>' +
          '<button type="button" class="ms-preset" data-ms-preset="pip">' + icon("pip") + '<span>تصویر در تصویر</span></button></div></div>' +
        '<div class="ms-divider"></div><div class="ms-workflow">' +
          '<div class="ms-workflow-item"><span class="ms-workflow-number">۱</span><div><strong>منبع را وارد کنید</strong><span>دوربین، صفحه یا وب‌سایت را به اتاق اضافه کنید.</span></div></div>' +
          '<div class="ms-workflow-item"><span class="ms-workflow-number">۲</span><div><strong>جایگاه را تعیین کنید</strong><span>منبع را روی یکی از جایگاه‌های پنل منابع قرار دهید.</span></div></div>' +
          '<div class="ms-workflow-item"><span class="ms-workflow-number">۳</span><div><strong>صحنه را فعال کنید</strong><span>صحنه را انتخاب و در صورت نیاز ویرایش کنید.</span></div></div></div>' +
        '<div class="ms-note">الگوها فقط چیدمان را می‌سازند. برای نمایش تخته یا ارائه، منابع متناظر را در جایگاه‌ها قرار دهید.</div></div></aside>' +
    '<section class="ms-scenes-panel" aria-label="صحنه‌های ذخیره‌شده"><div class="ms-scenes-heading"><strong>صحنه‌های کلاس</strong><span>برای فعال‌سازی روی تصویر صحنه بزنید · برای تغییر نام دوبار کلیک کنید</span></div><div id="msScenesMount"></div></section>' +
    '<div id="msToast" class="ms-toast" role="status" aria-live="polite"></div>';

  var sourceMount = app.querySelector("#msSourcesMount");
  var slotsMount = app.querySelector("#msSlotsMount");
  var stage = app.querySelector("#msStage");
  var scenesMount = app.querySelector("#msScenesMount");
  var sourceList = id("sources");
  var slotList = id("col1");
  var mainContainer = id("container");
  var sceneMenu = id("containermenu");
  if (!sourceList || !slotList || !mainContainer || !sceneMenu) return;

  document.documentElement.lang = "fa";
  document.documentElement.dir = "rtl";
  document.body.dir = "rtl";

  sourceMount.appendChild(sourceList);
  slotsMount.appendChild(slotList);
  scenesMount.appendChild(sceneMenu);
  stage.appendChild(mainContainer);

  ["welcomeWindow","chatModule","chatModuleButton","sceneSettings","roomSettings","inviteOptions",
   "exportModal","mediaSearchModal","messagePopup"].forEach(function (elementId) {
    var node = id(elementId);
    if (node) app.appendChild(node);
  });
  document.body.insertBefore(app, document.body.firstChild);
  var welcomeNode = id("welcomeWindow");
  if (welcomeNode && window.roomname) welcomeNode.classList.add("hidden");

  function toast(message) {
    var node = id("msToast");
    if (!node) return;
    node.textContent = message;
    node.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.classList.remove("is-visible"); }, 2300);
  }
  function jsonParse(value, fallback) {
    try { return JSON.parse(value); } catch (error) { return fallback; }
  }
  function getRoomName() {
    var name = window.roomname || "";
    if (!name) {
      var query = new URLSearchParams(window.location.search);
      name = query.get("room") || query.get("r") || query.get("dir") || query.get("director") || "";
    }
    return String(name).trim();
  }
  function updateStatus() {
    var roomName = getRoomName();
    var nameNode = id("msRoomName");
    var statusNode = id("msStatusText");
    var dot = id("msStatusDot");
    if (nameNode) nameNode.textContent = roomName || "—";
    var ready = !!(window.iframe && window.iframe.src);
    if (statusNode) statusNode.textContent = ready ? "اتاق راه‌اندازی شده" : "در انتظار راه‌اندازی اتاق";
    if (dot) dot.classList.toggle("is-ready", ready);
    if (ready) slotList.classList.remove("hidden");
    resizePreview();
  }
  function resizePreview() {
    var frame = id("iframeContainer");
    var stageNode = id("msStage");
    if (!frame || !stageNode) return;
    var styles = window.getComputedStyle(document.documentElement);
    var width = parseFloat(styles.getPropertyValue("--iframe-width")) || 1280;
    var height = parseFloat(styles.getPropertyValue("--iframe-height")) || 720;
    var bounds = stageNode.getBoundingClientRect();
    var usableWidth = Math.max(120, bounds.width - 26);
    var usableHeight = Math.max(90, bounds.height - 52);
    var scale = Math.min(usableWidth / width, usableHeight / height);
    if (!Number.isFinite(scale) || scale <= 0) scale = 1;
    scale *= zoomFactor;
    frame.style.width = width + "px";
    frame.style.height = height + "px";
    frame.style.left = ((bounds.width - width * scale) / 2) + "px";
    frame.style.top = ((bounds.height - height * scale) / 2) + "px";
    frame.style.transform = "scale(" + scale + ")";
    var zoomLabel = id("msZoomValue");
    if (zoomLabel) zoomLabel.textContent = Math.round(zoomFactor * 100) + "%";
  }

  var translations = {
    "Streams IDs appearing above are draggable":"منابع تصویری پس از ورود شاگردان در این قسمت ظاهر می‌شوند.",
    "Remove":"حذف از جایگاه","Switch Modes ↻":"تغییر حالت نمایش","Mixer Settings ⚙︎":"تنظیمات استودیو",
    "Invite Settings":"تنظیمات دعوت","Invite Guest Link 📎":"کپی پیوند دعوت شاگرد","Scene View Link 📎":"پیوند مشاهده صحنه",
    "Publish to Twitch":"انتشار زنده","Publish via WHIP":"انتشار از طریق WHIP","Copy Password 📋":"کپی گذرواژه اتاق",
    "Basic":"عمومی","Appearance":"ظاهر","Text":"متن","Source Options":"تنظیمات منبع","Border & Spacing":"کادر و فاصله",
    "Media Options":"تنظیمات رسانه","Text Settings":"تنظیمات نوشته","Save":"ذخیره",
    "IFrame URL":"نشانی وب‌سایت","Background Image":"تصویر پس‌زمینه","Overlay Image":"تصویر رویی",
    "Default Stream ID":"شناسه منبع پیش‌فرض","Border Thickness":"ضخامت کادر","Border Color":"رنگ کادر",
    "Margin":"فاصله","Rounded Edges":"گردی گوشه‌ها","Media fully cover area":"پوشش کامل قاب",
    "Animated transitions":"گذارهای متحرک","Animation Speed":"سرعت حرکت","Text Overlay":"متن روی تصویر",
    "Text Color":"رنگ متن","Font Size":"اندازه قلم","Font Family":"نوع قلم","Text Position":"موقعیت متن",
    "Text Background":"پس‌زمینه متن"
  };
  function translateRoot(root) {
    if (!root || root.nodeType !== 1) return;
    var candidates = [];
    if (root.matches("button,a,span,div,h2,h3,h4,label,small")) candidates.push(root);
    root.querySelectorAll("button,a,span,div,h2,h3,h4,label,small").forEach(function (node) { candidates.push(node); });
    candidates.forEach(function (node) {
      if (node.children.length) return;
      var label = (node.textContent || "").trim();
      if (translations[label]) node.textContent = translations[label];
    });
    var demo = id("demoDrop");
    if (demo && demo.textContent !== translations["Streams IDs appearing above are draggable"]) {
      demo.textContent = translations["Streams IDs appearing above are draggable"];
    }
    var remove = id("delete");
    if (remove && remove.textContent !== "حذف از جایگاه") remove.textContent = "حذف از جایگاه";
    var chatInput = id("chatInput");
    if (chatInput) chatInput.placeholder = "پیام خود را بنویسید…";
    var send = id("sendChat");
    if (send) send.textContent = "ارسال";
    var welcome = id("welcomeWindow");
    if (welcome) {
      var title = welcome.querySelector(".main-heading");
      var subtitle = welcome.querySelector(".title h2");
      var roomInput = id("roomname");
      var passwordInput = id("roompassword");
      var start = welcome.querySelector("button[onclick='startRoom();']");
      if (title) title.textContent = "استودیوی تصویری مدرس";
      if (subtitle) subtitle.textContent = "صحنه‌های آموزشی خود را بسازید و مدیریت کنید";
      if (roomInput) roomInput.placeholder = "شناسه اتاق کلاس";
      if (passwordInput) passwordInput.placeholder = "گذرواژه اتاق (اختیاری)";
      if (start) start.textContent = "راه‌اندازی استودیو";
      var restore = welcome.querySelector("button[onclick='startLastRoom();']");
      if (restore) restore.textContent = "بازگشت به اتاق قبلی";
    }
    slotList.querySelectorAll(".empty").forEach(function (slot, index) {
      if (/^SLOT/i.test(slot.textContent.trim())) slot.textContent = "جایگاه " + (index + 1);
    });
    var menuLabels = {
      "Link OBS Scene":"اتصال به صحنه خارجی","Save and Close":"ذخیره و بستن","Close":"بستن",
      "Add Element to Layout":"افزودن قاب","Save Layout":"ذخیره چیدمان","Duplicate Layout":"تکثیر چیدمان",
      "Show as JSON":"نمایش داده چیدمان","Remove Layout":"حذف چیدمان","Close Layout Maker":"بستن ویرایشگر"
    };
    app.querySelectorAll("#containerMenu0 button,#containerMenu2 button").forEach(function (buttonNode) {
      var label = (buttonNode.textContent || "").trim();
      Object.keys(menuLabels).forEach(function (key) {
        if (label.indexOf(key) !== -1) buttonNode.textContent = menuLabels[key];
      });
    });
    app.querySelectorAll(".settings").forEach(function (panel) {
      panel.dir = "rtl";
      panel.querySelectorAll(".tab,.settings-section h3,.settings-label,.action-btn,.gallery-btn").forEach(function (node) {
        var label = (node.textContent || "").trim();
        if (translations[label]) node.textContent = translations[label];
        if (label.indexOf("Select a background image") === 0) node.textContent = "انتخاب تصویر از گالری";
      });
    });
  }

  function updateCounts() {
    var list = id("col2");
    var count = list ? list.querySelectorAll(".thing:not(#delete)").length : 0;
    ["msStreamCount","msSourceCount"].forEach(function (countId) {
      var node = id(countId);
      if (node) node.textContent = String(count);
    });
    translateRoot(app);
  }

  function decorateScenes() {
    if (!sceneMenu) return;
    var sceneNumber = 0;
    var labels = window.savedSession && Array.isArray(window.savedSession.studioSceneLabels) ?
      window.savedSession.studioSceneLabels : [];
    Array.prototype.forEach.call(sceneMenu.children, function (card) {
      var canvas = card.querySelector("canvas");
      if (!canvas) return;
      var label;
      var text;
      if (card.id === "automix") text = "چیدمان خودکار";
      else if (canvas.onclick === window.addLayout2) text = "ساخت صحنه";
      else if (canvas.layout === false) text = "خروجی خالی";
      else {
        text = labels[sceneNumber] || ("صحنه " + (sceneNumber + 1));
        card.dataset.msSceneIndex = String(sceneNumber);
        sceneNumber++;
      }
      label = card.querySelector(".ms-scene-label");
      if (!label) {
        label = document.createElement("div");
        label.className = "ms-scene-label";
        card.appendChild(label);
        label.addEventListener("dblclick", function (event) {
          event.preventDefault();
          event.stopPropagation();
          var index = Number(card.dataset.msSceneIndex);
          if (!Number.isInteger(index) || index < 0) return;
          var next = window.prompt("نام این صحنه را وارد کنید", label.textContent || "");
          if (next === null) return;
          next = next.trim().slice(0, 42);
          if (!next) return;
          if (!window.savedSession) window.savedSession = {};
          if (!Array.isArray(window.savedSession.studioSceneLabels)) window.savedSession.studioSceneLabels = [];
          window.savedSession.studioSceneLabels[index] = next;
          label.textContent = next;
          if (typeof window.saveSession === "function") window.saveSession();
          toast("نام صحنه ذخیره شد");
        });
      }
      if (label.textContent !== text) label.textContent = text;
      canvas.setAttribute("aria-label", text);
      canvas.setAttribute("role", "button");
      canvas.setAttribute("tabindex", "0");
      canvas.title = text + "؛ برای فعال‌سازی انتخاب کنید";
    });
  }

  function safeMediaUrl(value, iframeMode) {
    if (!value || typeof value !== "string") return "";
    var raw = value.trim();
    if (!raw || raw.length > 4096) return "";
    try {
      var parsed = new URL(raw, window.location.href);
      if (iframeMode) return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : "";
      if (parsed.protocol === "http:" || parsed.protocol === "https:" || parsed.protocol === "blob:") return parsed.href;
      if (/^data:image\/(png|jpeg|jpg|gif|webp|avif);/i.test(raw)) return raw;
    } catch (error) {}
    return "";
  }

  function applyElementStyle(element) {
    if (!element || !element.style) return;
    var margin = Math.max(0, Math.min(80, parseInt(element.margin, 10) || 0));
    var thickness = Math.max(0, Math.min(24, parseInt(element.borderThickness, 10) || 0));
    var radius = Math.max(0, Math.min(80, parseInt(element.rounded, 10) || 0));
    var borderColor = typeof element.borderColor === "string" ? element.borderColor : "transparent";
    element.style.boxSizing = "border-box";
    element.style.margin = margin ? margin + "px" : "0";
    element.style.border = thickness ? thickness + "px solid " + borderColor : "none";
    element.style.borderRadius = radius ? radius + "px" : "0";
    element.style.overflow = "hidden";
    element.style.position = "relative";

    var backgroundUrl = safeMediaUrl(element.backgroundMedia, false);
    if (backgroundUrl) {
      element.style.backgroundImage = 'url("' + backgroundUrl.replace(/"/g, "%22") + '")';
      element.style.backgroundSize = element.cover === false ? "contain" : "cover";
      element.style.backgroundPosition = "center";
      element.style.backgroundRepeat = "no-repeat";
      element.dataset.msBackgroundMedia = backgroundUrl;
    } else if (element.dataset.msBackgroundMedia) {
      element.style.backgroundImage = "";
      delete element.dataset.msBackgroundMedia;
    }
    var websiteUrl = safeMediaUrl(element.iframeSrc, true);
    if (websiteUrl) {
      if (!element.websiteFrame) {
        element.websiteFrame = document.createElement("iframe");
        element.websiteFrame.className = "ms-element-frame";
        element.websiteFrame.title = "محتوای وب در صحنه";
        element.websiteFrame.loading = "lazy";
        element.websiteFrame.referrerPolicy = "strict-origin-when-cross-origin";
        element.websiteFrame.allow = "autoplay; fullscreen; picture-in-picture";
        element.insertBefore(element.websiteFrame, element.firstChild);
      }
      if (element.websiteFrame.src !== websiteUrl) element.websiteFrame.src = websiteUrl;
    } else if (element.websiteFrame) {
      element.websiteFrame.remove();
      element.websiteFrame = null;
    }
    var overlayUrl = safeMediaUrl(element.foregroundMedia, false);
    if (overlayUrl) {
      if (!element.foregroundImage) {
        element.foregroundImage = document.createElement("img");
        element.foregroundImage.className = "ms-element-overlay";
        element.foregroundImage.alt = "تصویر رویی صحنه";
        element.foregroundImage.loading = "lazy";
        element.appendChild(element.foregroundImage);
      }
      if (element.foregroundImage.src !== overlayUrl) element.foregroundImage.src = overlayUrl;
    } else if (element.foregroundImage) {
      element.foregroundImage.remove();
      element.foregroundImage = null;
    }
    if (element.text) {
      if (!element.textElement) {
        element.textElement = document.createElement("div");
        element.textElement.className = "textOverlay";
        element.appendChild(element.textElement);
      }
      element.textElement.textContent = String(element.text).slice(0, 500);
      element.textElement.style.color = element.textColor || "#fff";
      element.textElement.style.fontSize = element.fontSize || "24px";
      element.textElement.style.fontFamily = element.fontFamily || "Vazirmatn,Tahoma,sans-serif";
      element.textElement.style.textAlign = element.textAlign || "center";
      element.textElement.style.position = "absolute";
      element.textElement.style.width = "100%";
      element.textElement.style.left = "0";
      element.textElement.style.top = element.textPosition || "50%";
      element.textElement.style.transform = "translateY(-50%)";
      element.textElement.style.zIndex = "9";
      element.textElement.style.backgroundColor = element.textBackground || "transparent";
      element.textElement.style.padding = element.textBackground ? "10px" : "0";
    } else if (element.textElement) {
      element.textElement.remove();
      delete element.textElement;
    }
  }

  function openEditor() {
    var active = sceneMenu.querySelector(".editButton[data-state='active']");
    if (active) return true;
    var editButtons = sceneMenu.querySelectorAll(".canvasContainer:not(#automix) .editButton");
    if (editButtons.length) { editButtons[0].click(); return true; }
    var createCanvas = null;
    Array.prototype.some.call(sceneMenu.querySelectorAll("canvas"), function (canvas) {
      if (canvas.onclick === window.addLayout2) { createCanvas = canvas; return true; }
      return false;
    });
    if (createCanvas) { createCanvas.click(); return true; }
    if (typeof window.drawAddNewLayout2 === "function") {
      window.drawAddNewLayout2();
      decorateScenes();
      return openEditor();
    }
    return false;
  }

  function createPreset(name) {
    if (!window.iframe || !window.iframe.contentWindow) {
      toast("ابتدا اتاق کلاس را راه‌اندازی کنید");
      return;
    }
    var presets = {
      "teacher-board":[{slot:0,x:0,y:0,w:34,h:100,z:1},{slot:1,x:34,y:0,w:66,h:100,z:0}],
      "presentation":[{slot:0,x:0,y:0,w:100,h:100,z:0},{slot:1,x:72,y:67,w:27,h:31,z:4}],
      "grid4":[{slot:0,x:0,y:0,w:50,h:50,z:0},{slot:1,x:50,y:0,w:50,h:50,z:0},{slot:2,x:0,y:50,w:50,h:50,z:0},{slot:3,x:50,y:50,w:50,h:50,z:0}],
      "pip":[{slot:0,x:0,y:0,w:100,h:100,z:0},{slot:1,x:70,y:66,w:28,h:32,z:5}]
    };
    var layout = presets[name];
    if (!layout || typeof window.drawLayout !== "function") return;
    var copy = JSON.parse(JSON.stringify(layout));
    var card = window.drawLayout(copy);
    if (typeof window.saveSession === "function") window.saveSession();
    if (card && card.querySelector("canvas")) card.querySelector("canvas").click();
    else if (typeof window.remoteActivate === "function") {
      var fallback = document.createElement("canvas");
      fallback.layout = JSON.stringify(copy);
      window.remoteActivate({target:fallback}, JSON.stringify(copy));
    }
    decorateScenes();
    toast("چیدمان ساخته و فعال شد");
  }


  function duplicateSelectedScene() {
    var cards = Array.prototype.slice.call(sceneMenu.querySelectorAll(".canvasContainer:not(#automix)"));
    var selectedCard = cards.find(function (card) {
      var canvas = card.querySelector("canvas");
      return card.classList.contains("pressed") && canvas && canvas.onclick !== window.addLayout2 && canvas.layout !== false;
    });
    if (!selectedCard) {
      selectedCard = cards.find(function (card) {
        var canvas = card.querySelector("canvas");
        var candidate = canvas ? jsonParse(canvas.layout, canvas.layout) : null;
        return canvas && canvas.onclick !== window.addLayout2 && Array.isArray(candidate);
      });
    }
    var sourceCanvas = selectedCard && selectedCard.querySelector("canvas");
    var layout = sourceCanvas ? jsonParse(sourceCanvas.layout, sourceCanvas.layout) : null;
    if (!Array.isArray(layout)) {
      toast("ابتدا یک صحنه قابل تکثیر انتخاب کنید");
      return;
    }
    var copy = JSON.parse(JSON.stringify(layout));
    var sceneName = sourceCanvas.obsSceneName || "";
    var newCard = window.drawLayout(copy, false, sceneName);
    if (typeof window.saveSession === "function") window.saveSession();
    decorateScenes();
    if (newCard && newCard.querySelector("canvas")) newCard.querySelector("canvas").click();
    toast("یک نسخه از صحنه ساخته شد");
  }


  var originalSaveSession = window.saveSession;
  var sceneHistory = [];
  var sceneHistoryIndex = -1;
  var historyRoom = null;
  var restoringHistory = false;

  function historySnapshot() {
    var current = window.savedSession || {};
    return {
      layouts:Array.isArray(current.layouts) ? JSON.parse(JSON.stringify(current.layouts)) : [],
      obsScenes:Array.isArray(current.obsScenes) ? JSON.parse(JSON.stringify(current.obsScenes)) : [],
      labels:Array.isArray(current.studioSceneLabels) ? JSON.parse(JSON.stringify(current.studioSceneLabels)) : []
    };
  }

  function updateHistoryButtons() {
    var undoButton = app.querySelector('[data-ms-history="undo"]');
    var redoButton = app.querySelector('[data-ms-history="redo"]');
    if (undoButton) undoButton.disabled = sceneHistoryIndex <= 0;
    if (redoButton) redoButton.disabled = sceneHistoryIndex < 0 || sceneHistoryIndex >= sceneHistory.length - 1;
  }

  function captureHistory() {
    var currentRoom = getRoomName();
    if (currentRoom !== historyRoom) {
      sceneHistory = [];
      sceneHistoryIndex = -1;
      historyRoom = currentRoom;
    }
    if (!window.savedSession || !Array.isArray(window.savedSession.layouts)) return;
    var snapshot = historySnapshot();
    var fingerprint = JSON.stringify(snapshot);
    if (sceneHistoryIndex >= 0 && sceneHistory[sceneHistoryIndex].fingerprint === fingerprint) return;
    sceneHistory = sceneHistory.slice(0, sceneHistoryIndex + 1);
    sceneHistory.push({fingerprint:fingerprint,data:snapshot});
    if (sceneHistory.length > 30) sceneHistory.shift();
    sceneHistoryIndex = sceneHistory.length - 1;
    updateHistoryButtons();
  }

  function restoreHistory(index) {
    if (index < 0 || index >= sceneHistory.length || !originalSaveSession) return;
    var snapshot = sceneHistory[index].data;
    restoringHistory = true;
    window.savedSession.layouts = JSON.parse(JSON.stringify(snapshot.layouts));
    window.savedSession.obsScenes = JSON.parse(JSON.stringify(snapshot.obsScenes));
    window.savedSession.studioSceneLabels = JSON.parse(JSON.stringify(snapshot.labels));
    sceneMenu.innerHTML = "";
    if (typeof window.drawAddNewLayout2 === "function") window.drawAddNewLayout2();
    if (typeof window.drawAddNewLayout3 === "function") window.drawAddNewLayout3();
    snapshot.layouts.forEach(function (layout, layoutIndex) {
      var obsName = snapshot.obsScenes[layoutIndex] || "";
      if (typeof window.drawLayout === "function") window.drawLayout(layout,false,obsName);
    });
    originalSaveSession.apply(window, []);
    restoringHistory = false;
    sceneHistoryIndex = index;
    decorateScenes();
    updateHistoryButtons();
    toast("تاریخچه صحنه‌ها بازگردانی شد");
  }

  if (typeof originalSaveSession === "function") {
    window.saveSession = function () {
      var result = originalSaveSession.apply(this, arguments);
      if (!restoringHistory) captureHistory();
      return result;
    };
  }

  function openSettings() {
    if (typeof window.showSettings === "function") window.showSettings();
    else toast("تنظیمات در دسترس نیست");
  }
  function openInvites() {
    if (typeof window.showInviteOptions === "function") window.showInviteOptions();
    else if (id("inviteOptions")) id("inviteOptions").classList.remove("hidden");
  }
  function toggleChat(force) {
    var panel = id("chatModule");
    if (!panel) return;
    var open = typeof force === "boolean" ? force : panel.classList.contains("hidden");
    if (open) panel.classList.remove("hidden","fadeout");
    else panel.classList.add("hidden");
  }
  window.toggleChat = toggleChat;

  function addElement() {
    if (typeof window.addElement !== "function") { toast("ویرایشگر در دسترس نیست"); return; }
    var canvas = id("canvas");
    if (!canvas || canvas.classList.contains("hidden")) {
      if (!openEditor()) { toast("ابتدا یک صحنه ایجاد کنید"); return; }
      setTimeout(function () { window.addElement(); resizePreview(); }, 220);
      return;
    }
    window.addElement();
    resizePreview();
  }

  function handleAction(action) {
    if (action === "sources") {
      app.classList.toggle("ms-sources-open");
      app.classList.remove("ms-inspector-open");
    } else if (action === "tools") {
      app.classList.toggle("ms-inspector-open");
      app.classList.remove("ms-sources-open");
    } else if (action === "chat") toggleChat(true);
    else if (action === "invite") openInvites();
    else if (action === "settings") openSettings();
    else if (action === "edit-layout") toast(openEditor() ? "ویرایشگر صحنه باز شد" : "ابتدا یک صحنه ایجاد کنید");
    else if (action === "duplicate-scene") duplicateSelectedScene();
    else if (action === "add-element") addElement();
    else if (action === "new-layout") {
      var canvas = null;
      Array.prototype.some.call(sceneMenu.querySelectorAll("canvas"), function (item) {
        if (item.onclick === window.addLayout2) { canvas = item; return true; }
        return false;
      });
      if (canvas) canvas.click();
      else if (typeof window.drawAddNewLayout2 === "function") {
        window.drawAddNewLayout2();
        decorateScenes();
      }
      toast("ویرایشگر ساخت صحنه باز شد");
    }
  }

  app.addEventListener("click", function (event) {
    var sourceElement = event.target.closest("#col2 .thing:not(#delete),#col1 .thing");
    if (sourceElement) {
      if (selectedSource && sourceElement !== selectedSource && sourceElement.parentNode && sourceElement.parentNode.id === "col1" && typeof window.drop === "function") {
        var movingToSlot = selectedSource;
        selectedSource = null;
        movingToSlot.classList.remove("ms-selected-source");
        window.drop({
          preventDefault:function () {},
          dataTransfer:{getData:function () { return movingToSlot.id; },setData:function () {}},
          target:sourceElement
        });
        toast("منابع در جایگاه‌ها جابه‌جا شدند");
      } else if (selectedSource === sourceElement) {
        selectedSource.classList.remove("ms-selected-source");
        selectedSource = null;
      } else {
        if (selectedSource) selectedSource.classList.remove("ms-selected-source");
        selectedSource = sourceElement;
        selectedSource.classList.add("ms-selected-source");
        toast("حالا جایگاه مقصد را لمس کنید");
      }
      return;
    }
    var slotTarget = event.target.closest("#col1 .empty");
    if (slotTarget && selectedSource && typeof window.drop === "function") {
      var movingSource = selectedSource;
      selectedSource = null;
      movingSource.classList.remove("ms-selected-source");
      window.drop({
        preventDefault:function () {},
        dataTransfer:{getData:function () { return movingSource.id; },setData:function () {}},
        target:slotTarget
      });
      toast("منبع به جایگاه اختصاص یافت");
      return;
    }
    var historyControl = event.target.closest("[data-ms-history]");
    if (historyControl) {
      var direction = historyControl.getAttribute("data-ms-history");
      restoreHistory(sceneHistoryIndex + (direction === "undo" ? -1 : 1));
      return;
    }
    var zoomControl = event.target.closest("[data-ms-zoom]");
    if (zoomControl) {
      var zoomAction = zoomControl.getAttribute("data-ms-zoom");
      if (zoomAction === "in") zoomFactor = Math.min(1.45, +(zoomFactor + 0.1).toFixed(2));
      else if (zoomAction === "out") zoomFactor = Math.max(0.65, +(zoomFactor - 0.1).toFixed(2));
      else zoomFactor = 1;
      resizePreview();
      return;
    }
    var action = event.target.closest("[data-ms-action]");
    if (action) { handleAction(action.getAttribute("data-ms-action")); return; }
    var preset = event.target.closest("[data-ms-preset]");
    if (preset) createPreset(preset.getAttribute("data-ms-preset"));
  });

  if (typeof window.importSession === "function") {
    window.importSession = function (event) {
      var file = event && event.target && event.target.files && event.target.files[0];
      if (!file) return;
      if (file.size > 2097152) {
        window.alert("حجم فایل نشست بیشتر از ۲ مگابایت است.");
        event.target.value = "";
        return;
      }
      var reader = new FileReader();
      reader.onload = function (loadEvent) {
        var session = jsonParse(loadEvent.target.result, null);
        var valid = !!session && typeof session === "object" && !Array.isArray(session) &&
          Array.isArray(session.layouts) && session.layouts.length <= 80 &&
          (!session.obsScenes || (Array.isArray(session.obsScenes) && session.obsScenes.length <= 80)) &&
          (!session.settings || (typeof session.settings === "object" && !Array.isArray(session.settings))) &&
          (session.version === undefined || Number(session.version) <= 2);
        if (valid) valid = session.layouts.every(function (layout) {
          if (!Array.isArray(layout) || layout.length > 64) return false;
          return layout.every(function (element) {
            if (element === null) return true;
            if (!element || typeof element !== "object" || Array.isArray(element)) return false;
            var numeric = ["slot","x","y","w","h","xp","yp","wp","hp","z","zIndex","borderThickness","margin","rounded"];
            var strings = ["iframeSrc","backgroundMedia","foregroundMedia","defaultStreamID","text","textColor","fontFamily","fontSize","textPosition","textBackground","borderColor"];
            for (var i=0;i<numeric.length;i++) {
              var key = numeric[i];
              if (element[key] !== undefined && (!Number.isFinite(Number(element[key])) || Math.abs(Number(element[key])) > 50000)) return false;
            }
            for (var j=0;j<strings.length;j++) {
              var textKey = strings[j];
              if (element[textKey] !== undefined && (typeof element[textKey] !== "string" || element[textKey].length > 4096)) return false;
            }
            return true;
          });
        });
        if (!valid) {
          window.alert("ساختار فایل نشست معتبر نیست یا از محدودیت اندازه فراتر رفته است.");
          event.target.value = "";
          return;
        }
        if (!window.confirm("نشست فعلی با اطلاعات این فایل جایگزین شود؟")) { event.target.value = ""; return; }
        window.savedSession = session;
        sceneMenu.innerHTML = "";
        if (typeof window.drawAddNewLayout2 === "function") window.drawAddNewLayout2();
        if (typeof window.drawAddNewLayout3 === "function") window.drawAddNewLayout3();
        session.layouts.forEach(function (layout, index) {
          var sceneName = session.obsScenes && session.obsScenes[index] ? session.obsScenes[index] : "";
          if (typeof window.drawLayout === "function") window.drawLayout(layout,false,sceneName);
        });
        if (typeof window.saveSession === "function") window.saveSession();
        decorateScenes();
        toast("نشست با موفقیت وارد شد");
        event.target.value = "";
      };
      reader.onerror = function () {
        window.alert("خواندن فایل نشست ممکن نشد.");
        event.target.value = "";
      };
      reader.readAsText(file);
    };
  }

  window.updateElementStyle = applyElementStyle;

  var sourceObserver = new MutationObserver(updateCounts);
  var sourceListMount = id("col2");
  if (sourceListMount) sourceObserver.observe(sourceListMount,{childList:true,subtree:true});
  var scenesObserver = new MutationObserver(function () { decorateScenes(); resizePreview(); });
  scenesObserver.observe(sceneMenu,{childList:true,subtree:true});
  var translationObserver = new MutationObserver(function (records) {
    records.forEach(function (record) {
      (record.addedNodes || []).forEach(function (node) {
        if (node.nodeType === 1) translateRoot(node);
      });
    });
  });
  translationObserver.observe(app,{childList:true,subtree:true});

  function initialize() {
    var chatPanel = id("chatModule");
    captureHistory();
    if (chatPanel) chatPanel.classList.add("hidden");
    translateRoot(app);
    updateCounts();
    decorateScenes();
    updateStatus();
    resizePreview();
    if (window.ResizeObserver) {
      var observer = new ResizeObserver(resizePreview);
      observer.observe(stage);
    }
    window.addEventListener("resize",resizePreview);
    window.addEventListener("keydown",function (event) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      var target = event.target;
      if (target && (target.matches("input,textarea,select") || target.isContentEditable)) return;
      if (event.key.toLowerCase() === "z") {
        event.preventDefault();
        restoreHistory(sceneHistoryIndex + (event.shiftKey ? 1 : -1));
      } else if (event.key.toLowerCase() === "y") {
        event.preventDefault();
        restoreHistory(sceneHistoryIndex + 1);
      }
    });
    window.addEventListener("orientationchange",function () { setTimeout(resizePreview,120); });
    setTimeout(updateStatus,300);
    setTimeout(function () { translateRoot(app);updateCounts();decorateScenes();resizePreview(); },750);
  }
  initialize();
})();
