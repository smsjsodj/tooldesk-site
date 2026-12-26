/* ToolDesk PWA — Single-file Vanilla SPA */
(() => {
  "use strict";

  /**
   * Единая конфигурация проекта.
   * Замените "PLACEHOLDER" на ваш реальный Zone ID из кабинета Monetag.
   */
  const Config = {
    MONETAG_ZONE_ID: "PLACEHOLDER",
    MONETAG_SLOTS: {
      topBannerZoneId: "PLACEHOLDER",
      inFeedZoneId: "PLACEHOLDER",
      stickyBottomZoneId: "PLACEHOLDER"
    },
    CURRENCY_API_URL: "https://open.er-api.com/v6/latest/USD",
    CURRENCY_CACHE_TTL_MS: 6 * 60 * 60 * 1000, // 6 часов
    QR_API_BASE: "https://api.qrserver.com/v1/create-qr-code/",
    STORAGE_KEYS: {
      currencyCache: "tooldesk_currency_cache_v1",
      todos: "tooldesk_todos_v1",
      cookieConsent: "tooldesk_cookie_consent_v1",
      theme: "tooldesk_theme_v1",
      streak: "tooldesk_streak_v1"
    },
    OFFLINE_FALLBACK_RATES: {
      USD: 1.0,
      EUR: 0.92,
      RUB: 96.5,
      GBP: 0.79,
      CNY: 7.24,
      JPY: 154.2,
      CHF: 0.88,
      KZT: 495.0,
      BYN: 3.28,
      TRY: 34.4,
      AED: 3.67,
      INR: 84.4
    },
    CURRENCY_NAMES: {
      USD: "Доллар США",
      EUR: "Евро",
      RUB: "Российский рубль",
      GBP: "Фунт стерлингов",
      CNY: "Китайский юань",
      JPY: "Японская иена",
      CHF: "Швейцарский франк",
      KZT: "Казахстанский тенге",
      BYN: "Белорусский рубль",
      TRY: "Турецкая лира",
      AED: "Дирхам ОАЭ",
      INR: "Индийская рупия"
    }
  };

  const TOOLS = [
    { route: "/currency", icon: "💱", title: "Конвертер валют", desc: "Курсы open.er-api.com, кэш localStorage 6 ч и оффлайн-резерв" },
    { route: "/units", icon: "📏", title: "Конвертер единиц", desc: "Длина, вес, температура, площадь и объём полностью оффлайн" },
    { route: "/qr", icon: "🔳", title: "Генератор QR", desc: "Создание QR-кодов через api.qrserver.com с настройкой и PNG" },
    { route: "/password", icon: "🔐", title: "Генератор паролей", desc: "Настройка алфавита, длины и точный расчёт энтропии в битах" },
    { route: "/tip", icon: "🧾", title: "Калькулятор чаевых", desc: "Процент чаевых, деление счёта на компанию и округление" },
    { route: "/todo", icon: "✅", title: "Список дел", desc: "Быстрые задачи с приоритетами и фильтрами в localStorage" },
    { route: "/text", icon: "✍️", title: "Текстовые инструменты", desc: "Счётчик слов, регистр, Base64, URL-код, очистка дублей и slug" }
  ];

  // Safe DOM factory
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, val] of Object.entries(attrs)) {
      if (val === null || val === undefined) continue;
      if (key === "className") {
        node.className = val;
      } else if (key === "text") {
        node.textContent = String(val);
      } else if (key === "value") {
        node.value = val;
      } else if (key === "checked") {
        node.checked = Boolean(val);
      } else if (key === "disabled") {
        node.disabled = Boolean(val);
      } else if (key.startsWith("on") && typeof val === "function") {
        node.addEventListener(key.slice(2).toLowerCase(), val);
      } else {
        node.setAttribute(key, String(val));
      }
    }
    const list = Array.isArray(children) ? children : [children];
    for (const child of list) {
      if (child === null || child === undefined) continue;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return node;
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.add("hidden"), 2500);
  }

  function copyText(text) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast("Скопировано в буфер")).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const area = el("textarea", { style: "position:fixed;opacity:0;" });
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    document.body.removeChild(area);
    showToast("Скопировано в буфер");
  }

  // Monetag integration & 3 JS ad slots
  function syncMonetagHeadScript() {
    const tag = document.getElementById("monetag-tag");
    if (tag && Config.MONETAG_ZONE_ID) {
      tag.setAttribute("data-zone", Config.MONETAG_ZONE_ID);
    }
  }

  function mountAdSlot(container, slotName, zoneId, dismissible = false) {
    if (!container) return;
    container.innerHTML = "";
    const isConfigured = zoneId && zoneId !== "PLACEHOLDER";

    const box = el("div", {
      className: slotName === "infeed" ? "ad-slot ad-infeed" : "ad-slot",
      "data-monetag-slot": slotName,
      "data-zone": zoneId
    });

    const info = el("div", {}, [
      el("strong", { text: "Реклама • Monetag" }),
      el("div", {
        text: isConfigured
          ? `Активная зона #${zoneId}`
          : "Слот готов (укажите Zone ID в Config в app.js)"
      })
    ]);
    box.appendChild(info);

    if (isConfigured) {
      const slotScript = document.createElement("script");
      slotScript.async = true;
      slotScript.setAttribute("data-cfasync", "false");
      slotScript.setAttribute("data-zone", zoneId);
      slotScript.src = "https://fpyf8.com/88/tag.min.js";
      box.appendChild(slotScript);
    }

    if (dismissible) {
      const closeBtn = el("button", {
        type: "button",
        className: "btn btn-secondary",
        "aria-label": "Скрыть рекламу",
        text: "✕",
        onClick: () => container.classList.add("hidden")
      });
      box.appendChild(closeBtn);
    }

    container.appendChild(box);
  }

  function initAdSlots() {
    syncMonetagHeadScript();
    mountAdSlot(document.getElementById("ad-slot-top"), "top-header", Config.MONETAG_SLOTS.topBannerZoneId);
    mountAdSlot(
      document.getElementById("ad-slot-sticky-mobile"),
      "sticky-mobile",
      Config.MONETAG_SLOTS.stickyBottomZoneId,
      true
    );
  }

  // Cookie banner & Theme & Streak
  function initCookieBanner() {
    const banner = document.getElementById("cookie-banner");
    if (!banner) return;
    if (localStorage.getItem(Config.STORAGE_KEYS.cookieConsent)) {
      banner.classList.add("hidden");
      return;
    }
    banner.classList.remove("hidden");
    const saveChoice = (level) => {
      localStorage.setItem(Config.STORAGE_KEYS.cookieConsent, JSON.stringify({ level, ts: Date.now() }));
      banner.classList.add("hidden");
    };
    document.getElementById("cookie-accept")?.addEventListener("click", () => saveChoice("all"));
    document.getElementById("cookie-essential")?.addEventListener("click", () => saveChoice("essential"));
  }

  function initTheme() {
    const saved = localStorage.getItem(Config.STORAGE_KEYS.theme);
    if (saved === "light") document.body.classList.add("light-theme");
    document.getElementById("theme-toggle")?.addEventListener("click", () => {
      const isLight = document.body.classList.toggle("light-theme");
      localStorage.setItem(Config.STORAGE_KEYS.theme, isLight ? "light" : "dark");
    });
  }

  function updateDailyStreak() {
    const today = Math.floor(Date.now() / 86400000);
    let data = { days: 1, lastDay: today };
    try {
      const raw = localStorage.getItem(Config.STORAGE_KEYS.streak);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.lastDay === today) {
          data = parsed;
        } else if (parsed.lastDay === today - 1) {
          data = { days: (parsed.days || 1) + 1, lastDay: today };
        }
      }
    } catch (_) {}
    localStorage.setItem(Config.STORAGE_KEYS.streak, JSON.stringify(data));
    const badge = document.getElementById("streak-badge");
    if (badge) badge.textContent = `🔥 ${data.days} дн.`;
  }

  // Tool of the day
  function getToolOfTheDay() {
    const day = Math.floor(Date.now() / 86400000);
    return TOOLS[day % TOOLS.length];
  }

  // 1. Home view
  function renderHome(root) {
    const featured = getToolOfTheDay();
    const hero = el("section", { className: "hero-card" }, [
      el("div", {}, [
        el("span", { className: "hero-badge", text: "Инструмент дня" }),
        el("h1", { text: `${featured.icon} ${featured.title}` }),
        el("p", { text: featured.desc })
      ]),
      el("a", {
        href: `#${featured.route}`,
        className: "btn btn-primary",
        text: "Открыть →"
      })
    ]);

    const grid = el("section", { className: "grid-tools" });
    TOOLS.forEach((tool, idx) => {
      if (idx === 3) {
        const infeedWrap = el("div", { className: "ad-infeed" });
        mountAdSlot(infeedWrap, "between-cards", Config.MONETAG_SLOTS.inFeedZoneId);
        grid.appendChild(infeedWrap);
      }
      const card = el("a", { href: `#${tool.route}`, className: "card tool-card" }, [
        el("div", { className: "row" }, [
          el("span", { className: "tool-icon", text: tool.icon }),
          el("div", {}, [
            el("h2", { text: tool.title }),
            el("p", { text: tool.desc })
          ])
        ]),
        el("span", { className: "status-pill", text: "Открыть инструмент →" })
      ]);
      grid.appendChild(card);
    });

    root.appendChild(hero);
    root.appendChild(grid);
  }

  // 2. Currency Converter (#/currency)
  function renderCurrency(root) {
    let rates = { ...Config.OFFLINE_FALLBACK_RATES };
    let sourceText = "Оффлайн-фолбэк";
    let fromCode = "USD";
    let toCode = "RUB";
    let amount = "100";

    const statusPill = el("span", { className: "status-pill", text: "Загрузка курсов..." });
    const amountInput = el("input", { type: "number", step: "any", value: amount, "aria-label": "Сумма" });
    const fromSelect = el("select", { "aria-label": "Из валюты" });
    const toSelect = el("select", { "aria-label": "В валюту" });
    const resultVal = el("div", { className: "result-value" });
    const unitRateText = el("div", { style: "margin-top:6px;color:var(--muted);font-size:0.88rem;" });
    const popularGrid = el("div", { className: "grid-tools", style: "margin-top:14px;" });

    function populateSelects() {
      const codes = Object.keys(rates);
      [fromSelect, toSelect].forEach((sel, idx) => {
        sel.innerHTML = "";
        codes.forEach((code) => {
          const name = Config.CURRENCY_NAMES[code] ? `${code} — ${Config.CURRENCY_NAMES[code]}` : code;
          sel.appendChild(el("option", { value: code, text: name }));
        });
        sel.value = idx === 0 ? fromCode : toCode;
      });
    }

    function recalc() {
      const val = parseFloat(amountInput.value) || 0;
      const rFrom = rates[fromCode] || 1;
      const rTo = rates[toCode] || 1;
      const converted = (val / rFrom) * rTo;
      const oneUnit = rTo / rFrom;
      resultVal.textContent = `${converted.toLocaleString("ru-RU", { maximumFractionDigits: 4 })} ${toCode}`;
      unitRateText.textContent = `1 ${fromCode} = ${oneUnit.toLocaleString("ru-RU", { maximumFractionDigits: 4 })} ${toCode}`;

      popularGrid.innerHTML = "";
      ["USD", "EUR", "RUB", "GBP", "CNY", "KZT"].filter((c) => c !== fromCode && rates[c]).forEach((code) => {
        const res = (val / rFrom) * rates[code];
        popularGrid.appendChild(
          el("div", {
            className: "card",
            style: "cursor:pointer;",
            onClick: () => {
              toCode = code;
              toSelect.value = code;
              recalc();
            }
          }, [
            el("div", { style: "font-weight:700;", text: code }),
            el("div", { className: "mono", style: "color:var(--primary);font-size:1.1rem;margin-top:4px;", text: res.toLocaleString("ru-RU", { maximumFractionDigits: 3 }) })
          ])
        );
      });
    }

    async function loadRates(force = false) {
      try {
        const raw = localStorage.getItem(Config.STORAGE_KEYS.currencyCache);
        if (!force && raw) {
          const cached = JSON.parse(raw);
          if (cached?.rates && Date.now() - cached.ts < Config.CURRENCY_CACHE_TTL_MS) {
            rates = cached.rates;
            sourceText = `Кэш localStorage (${new Date(cached.ts).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })})`;
            statusPill.textContent = sourceText;
            populateSelects();
            recalc();
            return;
          }
        }

        const resp = await fetch(Config.CURRENCY_API_URL);
        if (!resp.ok) throw new Error("HTTP error");
        const json = await resp.json();
        if (json?.rates) {
          rates = json.rates;
          localStorage.setItem(Config.STORAGE_KEYS.currencyCache, JSON.stringify({ rates, ts: Date.now() }));
          sourceText = "Онлайн-курс (open.er-api.com)";
        }
      } catch (_) {
        const raw = localStorage.getItem(Config.STORAGE_KEYS.currencyCache);
        if (raw) {
          const cached = JSON.parse(raw);
          if (cached?.rates) {
            rates = cached.rates;
            sourceText = "Оффлайн-кэш";
          }
        } else {
          sourceText = "Оффлайн-фолбэк";
        }
      }
      statusPill.textContent = sourceText;
      populateSelects();
      recalc();
    }

    amountInput.addEventListener("input", recalc);
    fromSelect.addEventListener("change", () => { fromCode = fromSelect.value; recalc(); });
    toSelect.addEventListener("change", () => { toCode = toSelect.value; recalc(); });

    const card = el("div", { className: "card stack" }, [
      el("div", { className: "row", style: "justify-content:space-between;" }, [
        statusPill,
        el("button", { type: "button", className: "btn btn-secondary", text: "🔄 Обновить", onClick: () => loadRates(true) })
      ]),
      el("div", { className: "field" }, [el("label", { text: "Сумма" }), amountInput]),
      el("div", { className: "row" }, [
        el("div", { className: "field" }, [el("label", { text: "Из валюты" }), fromSelect]),
        el("button", {
          type: "button",
          className: "btn btn-secondary",
          style: "margin-top:20px;",
          text: "⇄",
          onClick: () => {
            [fromCode, toCode] = [toCode, fromCode];
            fromSelect.value = fromCode;
            toSelect.value = toCode;
            recalc();
          }
        }),
        el("div", { className: "field" }, [el("label", { text: "В валюту" }), toSelect])
      ]),
      el("div", { className: "result-box" }, [resultVal, unitRateText])
    ]);

    root.appendChild(el("div", { className: "page-header" }, [
      el("h1", { text: "💱 Конвертер валют" }),
      el("a", { href: "#/", className: "btn btn-secondary", text: "← Назад" })
    ]));
    root.appendChild(card);
    root.appendChild(popularGrid);
    loadRates(false);
  }

  // 3. Unit Converter (#/units)
  function renderUnits(root) {
    const CATEGORIES = {
      length: {
        label: "Длина",
        units: [
          { id: "mm", name: "Миллиметр (мм)", f: 0.001 },
          { id: "cm", name: "Сантиметр (см)", f: 0.01 },
          { id: "m", name: "Метр (м)", f: 1 },
          { id: "km", name: "Километр (км)", f: 1000 },
          { id: "in", name: "Дюйм (in)", f: 0.0254 },
          { id: "ft", name: "Фут (ft)", f: 0.3048 },
          { id: "mi", name: "Миля (mi)", f: 1609.344 }
        ]
      },
      weight: {
        label: "Вес",
        units: [
          { id: "g", name: "Грамм (г)", f: 0.001 },
          { id: "kg", name: "Килограмм (кг)", f: 1 },
          { id: "t", name: "Тонна (т)", f: 1000 },
          { id: "oz", name: "Унция (oz)", f: 0.0283495 },
          { id: "lb", name: "Фунт (lb)", f: 0.45359237 }
        ]
      },
      temp: {
        label: "Температура",
        units: [
          { id: "c", name: "Цельсий (°C)" },
          { id: "f", name: "Фаренгейт (°F)" },
          { id: "k", name: "Кельвин (K)" }
        ]
      },
      area: {
        label: "Площадь",
        units: [
          { id: "cm2", name: "см²", f: 0.0001 },
          { id: "m2", name: "м²", f: 1 },
          { id: "ha", name: "Гектар (га)", f: 10000 },
          { id: "km2", name: "км²", f: 1000000 },
          { id: "acre", name: "Акр", f: 4046.856 }
        ]
      },
      volume: {
        label: "Объём",
        units: [
          { id: "ml", name: "Миллилитр (мл)", f: 0.001 },
          { id: "l", name: "Литр (л)", f: 1 },
          { id: "m3", name: "Куб. метр (м³)", f: 1000 },
          { id: "gal", name: "Галлон (US)", f: 3.78541 }
        ]
      }
    };

    let activeCat = "length";
    const input = el("input", { type: "number", step: "any", value: "1" });
    const fromSel = el("select");
    const toSel = el("select");
    const outVal = el("div", { className: "result-value" });
    const chipRow = el("div", { className: "chip-row" });
    const allList = el("div", { className: "grid-tools", style: "margin-top:14px;" });

    function convertValue(val, fromId, toId) {
      if (activeCat === "temp") {
        let c = val;
        if (fromId === "f") c = (val - 32) * (5 / 9);
        if (fromId === "k") c = val - 273.15;
        if (toId === "f") return c * (9 / 5) + 32;
        if (toId === "k") return c + 273.15;
        return c;
      }
      const list = CATEGORIES[activeCat].units;
      const uFrom = list.find((u) => u.id === fromId);
      const uTo = list.find((u) => u.id === toId);
      return (val * uFrom.f) / uTo.f;
    }

    function update() {
      const val = parseFloat(input.value) || 0;
      const res = convertValue(val, fromSel.value, toSel.value);
      outVal.textContent = `${res.toLocaleString("ru-RU", { maximumFractionDigits: 6 })}`;
      allList.innerHTML = "";
      CATEGORIES[activeCat].units.forEach((u) => {
        const v = convertValue(val, fromSel.value, u.id);
        allList.appendChild(
          el("div", { className: "card" }, [
            el("div", { style: "font-size:0.86rem;color:var(--muted);", text: u.name }),
            el("div", { className: "mono", style: "font-size:1.1rem;font-weight:700;margin-top:4px;", text: v.toLocaleString("ru-RU", { maximumFractionDigits: 5 }) })
          ])
        );
      });
    }

    function setCategory(cat) {
      activeCat = cat;
      chipRow.querySelectorAll(".chip").forEach((c) => {
        c.classList.toggle("active", c.dataset.cat === cat);
      });
      const list = CATEGORIES[cat].units;
      [fromSel, toSel].forEach((sel) => {
        sel.innerHTML = "";
        list.forEach((u) => sel.appendChild(el("option", { value: u.id, text: u.name })));
      });
      fromSel.value = list[0].id;
      toSel.value = (list[1] || list[0]).id;
      update();
    }

    Object.entries(CATEGORIES).forEach(([key, cfg]) => {
      chipRow.appendChild(el("button", {
        type: "button",
        className: "chip",
        "data-cat": key,
        text: cfg.label,
        onClick: () => setCategory(key)
      }));
    });

    input.addEventListener("input", update);
    fromSel.addEventListener("change", update);
    toSel.addEventListener("change", update);

    root.appendChild(el("div", { className: "page-header" }, [
      el("h1", { text: "📏 Конвертер единиц" }),
      el("a", { href: "#/", className: "btn btn-secondary", text: "← Назад" })
    ]));
    root.appendChild(el("div", { className: "card stack" }, [
      chipRow,
      el("div", { className: "field" }, [el("label", { text: "Значение" }), input]),
      el("div", { className: "row" }, [
        el("div", { className: "field" }, [el("label", { text: "Из" }), fromSel]),
        el("button", {
          type: "button",
          className: "btn btn-secondary",
          style: "margin-top:20px;",
          text: "⇄",
          onClick: () => {
            const tmp = fromSel.value;
            fromSel.value = toSel.value;
            toSel.value = tmp;
            update();
          }
        }),
        el("div", { className: "field" }, [el("label", { text: "В" }), toSel])
      ]),
      el("div", { className: "result-box" }, [outVal])
    ]));
    root.appendChild(allList);
    setCategory("length");
  }

  // 4. QR Generator (#/qr)
  function renderQr(root) {
    const textInput = el("textarea", { placeholder: "Введите URL, текст или Wi-Fi данные..." });
    textInput.value = "https://github.com";
    const sizeSelect = el("select");
    ["240x240", "360x360", "512x512"].forEach((s) => sizeSelect.appendChild(el("option", { value: s, text: s })));
    sizeSelect.value = "360x360";

    const colorSelect = el("select");
    [
      { label: "Классический (чёрный)", val: "0f172a" },
      { label: "Кобальт", val: "1d4ed8" },
      { label: "Изумруд", val: "047857" }
    ].forEach((c) => colorSelect.appendChild(el("option", { value: c.val, text: c.label })));

    const img = el("img", { alt: "QR-код" });
    const statusNote = el("div", { style: "font-size:0.84rem;color:var(--muted);" });
    const downloadLink = el("a", { className: "btn btn-primary", download: "tooldesk-qr.png", text: "⬇ Скачать PNG" });

    function updateQr() {
      const text = textInput.value.trim();
      if (!text) {
        img.classList.add("hidden");
        statusNote.textContent = "Введите текст для генерации QR-кода";
        return;
      }
      const url = `${Config.QR_API_BASE}?size=${encodeURIComponent(sizeSelect.value)}&color=${encodeURIComponent(colorSelect.value)}&data=${encodeURIComponent(text)}`;
      img.classList.remove("hidden");
      img.src = url;
      downloadLink.href = url;
      statusNote.textContent = navigator.onLine
        ? "Сгенерировано через api.qrserver.com"
        : "Нет сети — требуется подключение к api.qrserver.com";
    }

    textInput.addEventListener("input", updateQr);
    sizeSelect.addEventListener("change", updateQr);
    colorSelect.addEventListener("change", updateQr);

    root.appendChild(el("div", { className: "page-header" }, [
      el("h1", { text: "🔳 Генератор QR-кодов" }),
      el("a", { href: "#/", className: "btn btn-secondary", text: "← Назад" })
    ]));
    root.appendChild(el("div", { className: "card stack" }, [
      el("div", { className: "qr-preview-box" }, [img, statusNote, downloadLink]),
      el("div", { className: "field" }, [el("label", { text: "Содержимое" }), textInput]),
      el("div", { className: "row" }, [
        el("div", { className: "field" }, [el("label", { text: "Размер" }), sizeSelect]),
        el("div", { className: "field" }, [el("label", { text: "Цвет" }), colorSelect])
      ])
    ]));
    updateQr();
  }

  // 5. Password Generator (#/password)
  function renderPassword(root) {
    let length = 16;
    const opts = { upper: true, lower: true, digits: true, symbols: true, noAmbiguous: false };
    const passBox = el("div", { className: "result-value" });
    const entropyLabel = el("div", { className: "mono", style: "font-size:0.9rem;color:var(--muted);" });
    const meterFill = el("div", { className: "meter-fill" });
    const lengthLabel = el("label", { text: `Длина: ${length}` });
    const range = el("input", { type: "range", min: "6", max: "64", value: String(length) });

    function generate() {
      const clean = (s) => (opts.noAmbiguous ? s.replace(/[0O1lI]/g, "") : s);
      const pools = [];
      if (opts.upper) pools.push(clean("ABCDEFGHIJKLMNOPQRSTUVWXYZ"));
      if (opts.lower) pools.push(clean("abcdefghijklmnopqrstuvwxyz"));
      if (opts.digits) pools.push(clean("0123456789"));
      if (opts.symbols) pools.push("!@#$%^&*()-_=+[]{};:,.?/");
      if (!pools.length) return;

      const fullPool = pools.join("");
      const bytes = new Uint32Array(length);
      crypto.getRandomValues(bytes);
      const chars = Array.from(bytes, (n) => fullPool[n % fullPool.length]);
      const password = chars.join("");
      passBox.textContent = password;

      const entropy = length * Math.log2(fullPool.length);
      let label = "Криптостойкий";
      let color = "var(--primary)";
      let pct = 100;
      if (entropy < 45) { label = "Слабый"; color = "var(--danger)"; pct = 28; }
      else if (entropy < 65) { label = "Средний"; color = "var(--accent)"; pct = 58; }
      else if (entropy < 90) { label = "Надёжный"; color = "var(--success)"; pct = 82; }
      entropyLabel.textContent = `Энтропия: ${entropy.toFixed(1)} бит • ${label}`;
      meterFill.style.width = `${pct}%`;
      meterFill.style.background = color;
    }

    range.addEventListener("input", () => {
      length = parseInt(range.value, 10);
      lengthLabel.textContent = `Длина: ${length}`;
      generate();
    });

    function checkboxRow(key, label) {
      const cb = el("input", { type: "checkbox", checked: opts[key] });
      cb.addEventListener("change", () => {
        const next = { ...opts, [key]: cb.checked };
        if (!next.upper && !next.lower && !next.digits && !next.symbols) {
          cb.checked = true;
          return;
        }
        opts[key] = cb.checked;
        generate();
      });
      return el("label", { className: "row", style: "justify-content:space-between;cursor:pointer;" }, [
        el("span", { text: label }),
        cb
      ]);
    }

    root.appendChild(el("div", { className: "page-header" }, [
      el("h1", { text: "🔐 Генератор паролей" }),
      el("a", { href: "#/", className: "btn btn-secondary", text: "← Назад" })
    ]));
    root.appendChild(el("div", { className: "card stack" }, [
      el("div", { className: "result-box stack" }, [
        passBox,
        entropyLabel,
        el("div", { className: "meter" }, [meterFill])
      ]),
      el("div", { className: "row" }, [
        el("button", { type: "button", className: "btn btn-primary", text: "📋 Копировать", onClick: () => copyText(passBox.textContent) }),
        el("button", { type: "button", className: "btn btn-secondary", text: "🔄 Новый пароль", onClick: generate })
      ]),
      el("div", { className: "field" }, [lengthLabel, range]),
      checkboxRow("upper", "Заглавные (A-Z)"),
      checkboxRow("lower", "Строчные (a-z)"),
      checkboxRow("digits", "Цифры (0-9)"),
      checkboxRow("symbols", "Спецсимволы (!@#$)"),
      checkboxRow("noAmbiguous", "Исключить похожие (0O1lI)")
    ]));
    generate();
  }

  // 6. Tip Calculator (#/tip)
  function renderTip(root) {
    const billInput = el("input", { type: "number", step: "any", value: "2500" });
    const tipInput = el("input", { type: "number", min: "0", max: "100", value: "10" });
    const peopleInput = el("input", { type: "number", min: "1", max: "50", value: "2" });
    const roundCheck = el("input", { type: "checkbox" });
    const perPersonEl = el("div", { className: "result-value" });
    const totalEl = el("div", { className: "mono", style: "color:var(--muted);margin-top:6px;" });

    function calc() {
      const bill = Math.max(0, parseFloat(billInput.value) || 0);
      const tipPct = Math.max(0, parseFloat(tipInput.value) || 0);
      const people = Math.max(1, parseInt(peopleInput.value, 10) || 1);
      const tipAmount = bill * (tipPct / 100);
      let total = bill + tipAmount;
      let perPerson = total / people;
      if (roundCheck.checked) {
        perPerson = Math.ceil(perPerson);
        total = perPerson * people;
      }
      perPersonEl.textContent = `${perPerson.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ₽ / чел.`;
      totalEl.textContent = `Итого: ${total.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ₽ (чаевые: ${tipAmount.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ₽)`;
    }

    const presets = el("div", { className: "chip-row" });
    [5, 10, 15, 20].forEach((p) => {
      presets.appendChild(el("button", {
        type: "button",
        className: "chip",
        text: `${p}%`,
        onClick: () => { tipInput.value = String(p); calc(); }
      }));
    });

    [billInput, tipInput, peopleInput, roundCheck].forEach((n) => n.addEventListener("input", calc));
    roundCheck.addEventListener("change", calc);

    root.appendChild(el("div", { className: "page-header" }, [
      el("h1", { text: "🧾 Калькулятор чаевых" }),
      el("a", { href: "#/", className: "btn btn-secondary", text: "← Назад" })
    ]));
    root.appendChild(el("div", { className: "card stack" }, [
      el("div", { className: "row" }, [
        el("div", { className: "field" }, [el("label", { text: "Сумма счёта" }), billInput]),
        el("div", { className: "field" }, [el("label", { text: "Чаевые (%)" }), tipInput]),
        el("div", { className: "field" }, [el("label", { text: "Человек" }), peopleInput])
      ]),
      presets,
      el("label", { className: "row", style: "cursor:pointer;" }, [roundCheck, el("span", { text: "Округлить сумму на человека вверх" })]),
      el("div", { className: "result-box" }, [perPersonEl, totalEl])
    ]));
    calc();
  }

  // 7. Todo List (#/todo)
  function renderTodo(root) {
    let filter = "all";
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(Config.STORAGE_KEYS.todos) || "[]");
    } catch (_) { items = []; }

    const input = el("input", { type: "text", placeholder: "Новая задача..." });
    const prioritySel = el("select");
    [
      { val: "high", label: "Высокий приоритет" },
      { val: "medium", label: "Средний приоритет" },
      { val: "low", label: "Низкий приоритет" }
    ].forEach((p) => prioritySel.appendChild(el("option", { value: p.val, text: p.label })));
    prioritySel.value = "medium";

    const listEl = el("div", { className: "stack" });
    const filterRow = el("div", { className: "chip-row" });

    function save() {
      localStorage.setItem(Config.STORAGE_KEYS.todos, JSON.stringify(items));
    }

    function renderList() {
      listEl.innerHTML = "";
      filterRow.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.f === filter));
      const visible = items.filter((item) => {
        if (filter === "active") return !item.done;
        if (filter === "done") return item.done;
        return true;
      });
      if (!visible.length) {
        listEl.appendChild(el("div", { className: "result-box", style: "color:var(--muted);text-align:center;", text: "Список пуст — добавьте задачу выше" }));
        return;
      }
      visible.forEach((item) => {
        const cb = el("input", { type: "checkbox", checked: item.done });
        cb.addEventListener("change", () => {
          item.done = cb.checked;
          save();
          renderList();
        });
        const badgeText = item.priority === "high" ? "🔴" : item.priority === "medium" ? "🟡" : "🟢";
        listEl.appendChild(el("div", { className: `todo-item ${item.done ? "done" : ""}` }, [
          el("label", { className: "row", style: "cursor:pointer;flex:1;" }, [
            cb,
            el("span", { text: badgeText }),
            el("span", { className: "todo-title", text: item.title })
          ]),
          el("button", {
            type: "button",
            className: "btn btn-danger",
            text: "✕",
            onClick: () => {
              items = items.filter((t) => t.id !== item.id);
              save();
              renderList();
            }
          })
        ]));
      });
    }

    [
      { f: "all", label: "Все" },
      { f: "active", label: "Активные" },
      { f: "done", label: "Выполненные" }
    ].forEach((cfg) => {
      filterRow.appendChild(el("button", {
        type: "button",
        className: "chip",
        "data-f": cfg.f,
        text: cfg.label,
        onClick: () => { filter = cfg.f; renderList(); }
      }));
    });

    function addTask() {
      const title = input.value.trim();
      if (!title) return;
      items.unshift({ id: Date.now(), title, priority: prioritySel.value, done: false });
      input.value = "";
      save();
      renderList();
    }

    input.addEventListener("keydown", (e) => { if (e.key === "Enter") addTask(); });

    root.appendChild(el("div", { className: "page-header" }, [
      el("h1", { text: "✅ Список дел" }),
      el("a", { href: "#/", className: "btn btn-secondary", text: "← Назад" })
    ]));
    root.appendChild(el("div", { className: "card stack" }, [
      el("div", { className: "row" }, [
        el("div", { className: "field", style: "flex:2;" }, [input]),
        el("div", { className: "field" }, [prioritySel]),
        el("button", { type: "button", className: "btn btn-primary", text: "Добавить", onClick: addTask })
      ]),
      el("div", { className: "row", style: "justify-content:space-between;" }, [
        filterRow,
        el("button", {
          type: "button",
          className: "btn btn-secondary",
          text: "Очистить выполненные",
          onClick: () => { items = items.filter((t) => !t.done); save(); renderList(); }
        })
      ]),
      listEl
    ]));
    renderList();
  }

  // 8. Text Tools (#/text)
  function renderTextTools(root) {
    const area = el("textarea", { placeholder: "Вставьте или введите текст для обработки..." });
    const statsEl = el("div", { className: "mono", style: "font-size:0.9rem;color:var(--primary);" });

    function updateStats() {
      const txt = area.value;
      const chars = txt.length;
      const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      const lines = txt ? txt.split(/\r?\n/).length : 0;
      const readSec = Math.ceil((words / 200) * 60);
      statsEl.textContent = `Символов: ${chars} • Слов: ${words} • Строк: ${lines} • Чтение: ~${readSec} сек`;
    }

    function applyTransform(fn) {
      try {
        area.value = fn(area.value);
        updateStats();
      } catch (_) {
        showToast("Неверный формат для декодирования");
      }
    }

    const actions = [
      { label: "ВЕРХНИЙ", fn: (s) => s.toUpperCase() },
      { label: "нижний", fn: (s) => s.toLowerCase() },
      { label: "С Заглавной", fn: (s) => s.replace(/\S+/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase()) },
      { label: "Убрать пробелы", fn: (s) => s.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim() },
      { label: "Убрать дубли строк", fn: (s) => Array.from(new Set(s.split(/\r?\n/))).join("\n") },
      { label: "Развернуть", fn: (s) => Array.from(s).reverse().join("") },
      { label: "Slug", fn: (s) => s.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") },
      { label: "Base64 →", fn: (s) => btoa(unescape(encodeURIComponent(s))) },
      { label: "← Base64", fn: (s) => decodeURIComponent(escape(atob(s.trim()))) },
      { label: "URL Encode", fn: (s) => encodeURIComponent(s) },
      { label: "URL Decode", fn: (s) => decodeURIComponent(s) }
    ];

    const btnRow = el("div", { className: "chip-row" }, actions.map((a) =>
      el("button", { type: "button", className: "chip", text: a.label, onClick: () => applyTransform(a.fn) })
    ));

    area.addEventListener("input", updateStats);

    root.appendChild(el("div", { className: "page-header" }, [
      el("h1", { text: "✍️ Текстовые инструменты" }),
      el("a", { href: "#/", className: "btn btn-secondary", text: "← Назад" })
    ]));
    root.appendChild(el("div", { className: "card stack" }, [
      statsEl,
      area,
      btnRow,
      el("div", { className: "row" }, [
        el("button", { type: "button", className: "btn btn-primary", text: "📋 Копировать результат", onClick: () => copyText(area.value) }),
        el("button", { type: "button", className: "btn btn-secondary", text: "Очистить", onClick: () => { area.value = ""; updateStats(); } })
      ])
    ]));
    updateStats();
  }

  // Router
  const ROUTES = {
    "/": renderHome,
    "/currency": renderCurrency,
    "/units": renderUnits,
    "/qr": renderQr,
    "/password": renderPassword,
    "/tip": renderTip,
    "/todo": renderTodo,
    "/text": renderTextTools
  };

  function navigate() {
    const rawHash = window.location.hash || "#/";
    const route = rawHash.startsWith("#") ? rawHash.slice(1) : "/";
    const normalized = ROUTES[route] ? route : "/";

    document.querySelectorAll(".nav-links a").forEach((a) => {
      a.classList.toggle("active", a.getAttribute("data-route") === normalized);
    });

    const appRoot = document.getElementById("app");
    if (!appRoot) return;
    appRoot.innerHTML = "";
    ROUTES[normalized](appRoot);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./service-worker.js").catch(() => {});
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const yearEl = document.getElementById("year-now");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    initTheme();
    updateDailyStreak();
    initCookieBanner();
    initAdSlots();
    registerServiceWorker();
    window.addEventListener("hashchange", navigate);
    navigate();
  });
})();
