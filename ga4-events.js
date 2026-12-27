(function () {
  if (window.__ga4EventsInit) return;
  window.__ga4EventsInit = true;

  // セクションid → GA4 button_locationラベル
  var SECTION_LABELS = {
    sale: 'セール欄',
    'line-coupon': 'LINE友だち追加欄',
    pickup: '無料集配欄',
    services: 'サービス一覧欄',
    corporate: '法人向け欄',
    faq: 'FAQ欄',
    company: '会社紹介欄',
    shops: '店舗・アクセス欄',
    contact: 'お問い合わせCTA欄',
    // 法人ページ（/b2b/）
    'b2b-hero': '法人ページ:冒頭',
    'b2b-who': '法人ページ:対象企業',
    'b2b-record': '法人ページ:取引実績',
    'b2b-strength': '法人ページ:特長',
    'b2b-items': '法人ページ:対応品目',
    'b2b-area': '法人ページ:対応エリア',
    'b2b-flow': '法人ページ:ご相談の流れ',
    'b2b-faq': '法人ページ:FAQ',
    'b2b-contact': '法人ページ:相談窓口',
    'b2b-company': '法人ページ:会社情報'
  };

  function getButtonLocation(el) {
    if (el.closest('header')) return 'ヘッダー';
    if (el.closest('footer')) return 'フッター';
    var section = el.closest('section[id]');
    if (section && SECTION_LABELS[section.id]) return SECTION_LABELS[section.id];
    if (el.closest('.cta-section')) return 'お問い合わせCTA欄';
    return 'その他';
  }

  // 法人向けの問い合わせか？
  //  - /b2b/ 配下のページ、または data-inquiry="b2b" が付いた要素の中のクリック
  //  - 既存の一般向けページ・ボタンは data-inquiry を付けない限り、従来どおり（挙動は変わらない）
  function isB2b(el) {
    if (el.closest('[data-inquiry="b2b"]')) return true;
    return /^\/b2b(\/|$)/.test(window.location.pathname);
  }

  function getStoreName(el) {
    var card = el.closest('.main-shop-card, .local-shop-item');
    if (!card) return undefined;
    var nameEl = card.querySelector('.main-shop__name, .local-shop__name');
    return nameEl ? nameEl.textContent.trim() : undefined;
  }

  function getLinkText(el) {
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) text = el.getAttribute('aria-label') || '';
    return text;
  }

  function sendEvent(name, params) {
    if (typeof gtag !== 'function') return;
    var payload = {
      link_url: params.link_url || '',
      link_text: params.link_text || '',
      page_location: window.location.href,
      button_location: params.button_location
    };
    if (params.store_name) payload.store_name = params.store_name;
    if (params.contact_method) payload.contact_method = params.contact_method;
    if (params.inquiry_type) payload.inquiry_type = params.inquiry_type;
    gtag('event', name, payload);
  }

  function handleClick(e) {
    var el = e.target.closest('a, button');
    if (!el) return;

    var href = el.getAttribute('href') || '';
    var isLine = /lin\.ee/i.test(href);
    var isTel = /^tel:/i.test(href);
    var isMap = /maps\.app\.goo\.gl|google\.com\/maps|maps\.google\.com|goo\.gl\/maps/i.test(href) ||
                el.classList.contains('map-lightbox-trigger');

    if (!isLine && !isTel && !isMap) return;

    // 法人向けの電話・LINEは専用イベントだけを送る（一般向けの tel_click / line_click / reservation_click には混ぜない）
    // ※ 数えているのは「ボタンを押した回数」。実際の問い合わせ件数ではない
    if (isB2b(el) && (isLine || isTel)) {
      sendEvent(isTel ? 'b2b_tel_click' : 'b2b_line_click', {
        link_url: href,
        link_text: getLinkText(el),
        button_location: getButtonLocation(el),
        inquiry_type: 'b2b'
      });
      return;
    }

    var buttonLocation = getButtonLocation(el);
    var storeName = getStoreName(el);
    var linkText = getLinkText(el);
    var isReservation = isLine || isTel ? !!el.closest('#pickup') : false;

    if (isLine) {
      sendEvent('line_click', { link_url: href, link_text: linkText, button_location: buttonLocation, store_name: storeName });
    }
    if (isTel) {
      sendEvent('tel_click', { link_url: href, link_text: linkText, button_location: buttonLocation, store_name: storeName });
    }
    if (isMap) {
      var mapUrl = href || el.getAttribute('data-map-src') || '';
      sendEvent('map_click', { link_url: mapUrl, link_text: linkText, button_location: buttonLocation, store_name: storeName });
    }
    if (isReservation) {
      sendEvent('reservation_click', {
        link_url: href,
        link_text: linkText,
        button_location: buttonLocation,
        store_name: storeName,
        contact_method: isLine ? 'line' : 'tel'
      });
    }
  }

  document.addEventListener('click', handleClick, true);
})();
