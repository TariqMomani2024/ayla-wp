(function () {
    // Storage can be blocked (private mode, strict browser settings) and then every access throws.
    var store = {
        get: function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
        set: function (key, value) { try { localStorage.setItem(key, value); } catch (e) { /* the chat still works for this page */ } },
        remove: function (key) { try { localStorage.removeItem(key); } catch (e) { /* nothing to remove */ } }
    };

    // Each visitor needs their own id: a shared one would put different people into the same conversation.
    function newId() {
        if (window.crypto && crypto.randomUUID) { return crypto.randomUUID(); }
        var bytes = new Uint8Array(16);
        if (window.crypto && crypto.getRandomValues) { crypto.getRandomValues(bytes); }
        else { for (var i = 0; i < 16; i++) { bytes[i] = Math.floor(Math.random() * 256); } }
        bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
        var hex = Array.prototype.map.call(bytes, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
    }

    var ICONS = {
        expand: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
        shrink: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>',
        close: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>',
        compose: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
        chat: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 20.5l1.6-5.3A8.4 8.4 0 1 1 21 11.5z"/></svg>',
        whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 7c0 5.45-4.44 9.89-9.88 9.89zm8.41-18.3A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.9-11.89 0-3.18-1.24-6.16-3.49-8.41z"/></svg>'
    };

    if (store.get('aylaChatFlowVersion') !== '3') {
        store.remove('aylaVisitorId');
        store.remove('aylaConversationId');
        store.remove('aylaVisitorProfileComplete');
        store.remove('aylaVisitorDetailsSaved');
        store.set('aylaChatFlowVersion', '3');
    }

    var copy = AylaWebChat.i18n || {};

    // The widget speaks the language the visitor is reading on the page (the <html lang> of the site, which every
    // language switcher updates), not the language of the Ayla account.
    function pageLang() {
        var html = document.documentElement;
        var lang = (html.getAttribute('lang') || '').toLowerCase().slice(0, 2);
        if (copy[lang]) { return lang; }
        if ((html.getAttribute('dir') || '').toLowerCase() === 'rtl' && copy.ar) { return 'ar'; }
        return null;
    }

    var state = {
        visitorId: store.get('aylaVisitorId'),
        conversationId: store.get('aylaConversationId'),
        lang: pageLang() || (copy[AylaWebChat.lang] ? AylaWebChat.lang : 'en'),
        large: false,
        chatHere: false,
        // True after "new conversation": the next message must open a fresh conversation, not return to the old one.
        fresh: false,
        hasMessages: false,
        // True while a person is handling this conversation: only then does the window ask the service for new answers.
        human: false,
        shown: 0
    };
    if (!state.visitorId) {
        state.visitorId = newId();
        store.set('aylaVisitorId', state.visitorId);
    }

    // Every label follows the language the visitor is writing in, not the site language.
    function L(key) { return (copy[state.lang] && copy[state.lang][key]) || (copy.en && copy.en[key]) || ''; }

    function detect(text) {
        if (/[\u0600-\u06FF]/.test(text)) { return 'ar'; }
        if (/[A-Za-z]/.test(text)) { return 'en'; }
        return null;
    }

    var widget = AylaWebChat.widget || {};
    var mode = ['both', 'chat', 'whatsapp'].indexOf(widget.mode) > -1 ? widget.mode : 'both';
    var style = ['bubble', 'card', 'pair', 'stack', 'dial'].indexOf(widget.style) > -1 ? widget.style : 'bubble';
    var position = ['br', 'bl', 'tr', 'tl'].indexOf(widget.position) > -1 ? widget.position : 'br';
    var whatsappUrl = AylaWebChat.whatsappUrl || null;
    var hasChat = mode !== 'whatsapp';
    var hasWhatsApp = mode !== 'chat' && !!whatsappUrl;
    // WhatsApp-only without a WhatsApp link (not switched on in the Ayla service) leaves nothing to show.
    if (!hasChat && !hasWhatsApp) { return; }
    // The speed dial and the stacked icons need two choices; with one channel they are a plain button.
    if ((style === 'dial' || style === 'stack') && !(hasChat && hasWhatsApp)) { style = 'bubble'; }

    var root = document.createElement('section');
    root.className = 'ayla-chat ayla-chat--style-' + style + ' ayla-chat--pos-' + position;
    // A blank offset keeps the automatic spacing (which also adapts to small screens); a number is used as typed.
    if (widget.offsetX !== null && widget.offsetX !== undefined && widget.offsetX !== '') {
        root.classList.add('ayla-chat--cx'); root.style.setProperty('--ayla-x', (parseInt(widget.offsetX, 10) || 0) + 'px');
    }
    if (widget.offsetY !== null && widget.offsetY !== undefined && widget.offsetY !== '') {
        root.classList.add('ayla-chat--cy'); root.style.setProperty('--ayla-y', (parseInt(widget.offsetY, 10) || 0) + 'px');
    }

    function mk(tag, cls, html, attrs) {
        var node = document.createElement(tag);
        if (cls) { node.className = cls; }
        if (html) { node.innerHTML = html; }
        Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
        return node;
    }
    function chatButton(cls, html, label) { return mk('button', cls + ' ayla-chat__opener', html, label ? { type: 'button', 'data-chat-open': '1', 'data-la': label } : { type: 'button', 'data-chat-open': '1' }); }
    function whatsappLink(cls, html, label) { var attrs = { href: whatsappUrl, target: '_blank', rel: 'noopener noreferrer', 'data-wa': '1' }; if (label) { attrs['data-la'] = label; } return mk('a', cls, html, attrs); }
    var logo = '<img src="' + AylaWebChat.logoUrl + '" alt="">';
    function pill(cls, icon, key) { return '<span class="ayla-chat__pill-ico">' + icon + '</span><span data-l="' + key + '"></span>'; }

    // The launcher: what the visitor sees before opening anything. The chat window itself is the same in every style.
    var launch = mk('div', 'ayla-chat__launch');
    if (style === 'bubble') {
        if (hasChat) { launch.appendChild(chatButton('ayla-chat__toggle', logo + '<span class="ayla-chat__pulse"></span>', 'title')); }
        else { launch.appendChild(whatsappLink('ayla-chat__toggle ayla-chat__toggle--wa', ICONS.whatsapp + '<span class="ayla-chat__pulse"></span>', 'whatsapp')); }
    } else if (style === 'pair') {
        var pair = mk('div', 'ayla-chat__pair');
        if (hasChat) { pair.appendChild(chatButton('ayla-chat__pill ayla-chat__pill--chat', pill('', ICONS.chat, 'chatNow'))); }
        if (hasWhatsApp) { pair.appendChild(whatsappLink('ayla-chat__pill ayla-chat__pill--wa', pill('', ICONS.whatsapp, 'whatsappShort'))); }
        launch.appendChild(pair);
    } else if (style === 'card') {
        // Just a container holding the two choices; the window replaces it while it is open.
        var card = mk('div', 'ayla-chat__card');
        if (hasChat) { card.appendChild(chatButton('ayla-chat__cardbtn ayla-chat__cardbtn--chat', pill('', ICONS.chat, 'chatNow'))); }
        if (hasWhatsApp) { card.appendChild(whatsappLink('ayla-chat__cardbtn ayla-chat__cardbtn--wa', pill('', ICONS.whatsapp, 'whatsappShort'))); }
        launch.appendChild(card);
    } else if (style === 'stack') {
        // Two round icon buttons, one above the other.
        var stack = mk('div', 'ayla-chat__stack');
        if (hasChat) { stack.appendChild(chatButton('ayla-chat__roundbtn ayla-chat__roundbtn--chat', ICONS.chat, 'chatNow')); }
        if (hasWhatsApp) { stack.appendChild(whatsappLink('ayla-chat__roundbtn ayla-chat__roundbtn--wa', ICONS.whatsapp, 'whatsappShort')); }
        launch.appendChild(stack);
    } else if (style === 'dial') {
        var menu = mk('div', 'ayla-chat__dialmenu');
        menu.appendChild(chatButton('ayla-chat__pill ayla-chat__pill--chat', pill('', ICONS.chat, 'chatNow')));
        menu.appendChild(whatsappLink('ayla-chat__pill ayla-chat__pill--wa', pill('', ICONS.whatsapp, 'whatsappShort')));
        launch.appendChild(menu);
        launch.appendChild(mk('button', 'ayla-chat__toggle', logo + '<span class="ayla-chat__pulse"></span>', { type: 'button', 'data-dial': '1', 'aria-expanded': 'false', 'data-la': 'openMenu' }));
    }
    root.appendChild(launch);

    var panelHTML =
        '<div class="ayla-chat__panel" role="dialog" aria-modal="false" hidden>' +
        '<div class="ayla-chat__head">' +
        '<span class="ayla-chat__avatar"><img src="' + AylaWebChat.logoUrl + '" alt=""><span class="ayla-chat__dot"></span></span>' +
        '<div class="ayla-chat__id"><h2 class="ayla-chat__title"></h2><span class="ayla-chat__status"></span></div>' +
        '<button class="ayla-chat__icon" type="button" data-new hidden></button>' +
        '<button class="ayla-chat__icon" type="button" data-size-toggle></button>' +
        '<button class="ayla-chat__icon ayla-chat__icon--close" type="button" data-close>' + ICONS.close + '</button>' +
        '</div>' +
        '<div class="ayla-chat__messages" aria-live="polite"></div>' +
        '<form class="ayla-chat__form"><label class="ayla-chat__label" for="ayla-chat-input"></label>' +
        '<div class="ayla-chat__row"><input id="ayla-chat-input" name="message" maxlength="2000" required dir="auto" autocomplete="off">' +
        '<button type="submit" class="ayla-chat__send"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3.4 20.4l17.8-7.6c.9-.4.9-1.7 0-2.1L3.4 3.1c-.7-.3-1.5.2-1.5 1l0 4.7c0 .5.4.9.9 1l11.2 2.2L2.8 14.2c-.5.1-.9.5-.9 1l0 4.2c0 .8.8 1.3 1.5 1z"></path></svg></button></div></form>' +
        '<small class="ayla-chat__brand"><a href="https://promyra.ae" target="_blank" rel="noopener noreferrer">Ayla by Promyra Digital Solutions</a></small></div>';
    if (hasChat) { root.insertAdjacentHTML('beforeend', panelHTML); }
    document.body.appendChild(root);

    // Static labels of the launcher follow the visitor's language like the rest of the widget.
    function labelLauncher() {
        Array.prototype.forEach.call(root.querySelectorAll('[data-l]'), function (n) { n.textContent = L(n.getAttribute('data-l')); });
        Array.prototype.forEach.call(root.querySelectorAll('[data-la]'), function (n) { n.setAttribute('aria-label', L(n.getAttribute('data-la'))); n.setAttribute('title', L(n.getAttribute('data-la'))); });
        launch.setAttribute('dir', state.lang === 'ar' ? 'rtl' : 'ltr');
    }

    // Nothing but WhatsApp: no window, no conversation, no polling.
    if (!hasChat) {
        adoptTheme();
        labelLauncher();
        return;
    }

    var toggle = root.querySelector('[data-chat-open]'), panel = root.querySelector('.ayla-chat__panel'), messages = root.querySelector('.ayla-chat__messages'), form = root.querySelector('form');
    var openers = root.querySelectorAll('[data-chat-open]');
    var focusTarget = root.querySelector('.ayla-chat__toggle') || toggle;
    var input = form.elements.message, submit = form.querySelector('button[type=submit]'), sizeButton = root.querySelector('[data-size-toggle]'), closeButton = root.querySelector('[data-close]'), newButton = root.querySelector('[data-new]');
    var lastWhatsApp = null;
    // The channel choice inside the window belongs to the round button; the other styles show both channels up front.
    var offerWhatsApp = hasWhatsApp && style === 'bubble';
    var chooser = null;

    // Reads the host page's own styles (buttons, links, fonts) so the widget matches the site exactly.
    function adoptTheme() {
        var probe = document.createElement('div');
        probe.style.cssText = 'position:absolute!important;left:-9999px;top:-9999px;visibility:hidden;pointer-events:none;';
        var link = document.createElement('a'); link.href = '#'; link.textContent = 'a';
        var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'wp-block-button__link wp-element-button button btn'; btn.textContent = 'b';
        probe.appendChild(link); probe.appendChild(btn);
        document.body.appendChild(probe);

        function parse(c) {
            var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)/.exec(c || '');
            if (!m) { return null; }
            var a = m[4] === undefined ? 1 : parseFloat(m[4]) / (String(m[4]).indexOf('%') > -1 ? 100 : 1);
            return { r: +m[1], g: +m[2], b: +m[3], a: a };
        }
        function luma(c) { return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255; }
        function css(c) { return 'rgb(' + Math.round(c.r) + ',' + Math.round(c.g) + ',' + Math.round(c.b) + ')'; }
        function usable(c) { return c && c.a > 0.5 && luma(c) < 0.9; }

        var bodyStyle = getComputedStyle(document.body);
        var btnStyle = getComputedStyle(btn);
        var accent = parse(btnStyle.backgroundColor);
        if (!usable(accent)) { accent = parse(getComputedStyle(link).color); }
        var radius = parseFloat(btnStyle.borderRadius);
        probe.parentNode.removeChild(probe);

        if (usable(accent)) {
            root.style.setProperty('--ayla-accent', css(accent));
            root.style.setProperty('--ayla-on-accent', luma(accent) > 0.62 ? '#17212f' : '#ffffff');
        }
        var text = parse(bodyStyle.color);
        if (text && text.a > 0.5 && luma(text) < 0.55) { root.style.setProperty('--ayla-text', css(text)); }
        if (bodyStyle.fontFamily) { root.style.setProperty('--ayla-font', bodyStyle.fontFamily); }
        if (!isNaN(radius)) { root.style.setProperty('--ayla-radius', Math.max(6, Math.min(radius, 18)) + 'px'); }
    }
    adoptTheme();

    function applyLanguage() {
        root.querySelector('.ayla-chat__title').textContent = L('title');
        root.querySelector('.ayla-chat__status').textContent = L('online');
        root.querySelector('.ayla-chat__label').textContent = L('messageLabel');
        input.placeholder = L('messagePlaceholder');
        submit.setAttribute('aria-label', L('send'));
        labelLauncher();
        panel.setAttribute('aria-label', L('title'));
        sizeButton.setAttribute('aria-label', state.large ? L('shrink') : L('expand'));
        sizeButton.setAttribute('title', state.large ? L('shrink') : L('expand'));
        newButton.setAttribute('aria-label', L('newChat'));
        newButton.setAttribute('title', L('newChat'));
        closeButton.setAttribute('aria-label', L('close'));
        closeButton.setAttribute('title', L('close'));
        panel.setAttribute('dir', state.lang === 'ar' ? 'rtl' : 'ltr');
    }

    function setLanguage(lang) {
        if (lang && lang !== state.lang && copy[lang]) { state.lang = lang; applyLanguage(); }
    }
    sizeButton.innerHTML = ICONS.expand;
    newButton.innerHTML = ICONS.compose;
    applyLanguage();

    function setOpen(open) {
        panel.hidden = !open;
        if (style === 'bubble') { toggle.setAttribute('aria-expanded', String(open)); }
        root.classList.toggle('ayla-chat--open', open);
        if (open) {
            root.classList.remove('ayla-chat--unread');
            root.classList.remove('ayla-chat--dial-open');
            // A visitor coming back sees the conversation they left, including what the team answered meanwhile.
            if (state.conversationId && !state.hasMessages) { poll(); }
            showChooser();
            // With the channel choice on screen, do not pop the keyboard up before the visitor chooses.
            if (!chooser) { input.focus(); }
        } else if (focusTarget) {
            focusTarget.focus();
        }
    }

    Array.prototype.forEach.call(openers, function (opener) {
        opener.addEventListener('click', function () { setOpen(panel.hidden); });
    });

    // Speed dial: the round button opens the two choices; a second press (or Escape, or a click elsewhere) closes them.
    var dial = root.querySelector('[data-dial]');
    function setDial(open) {
        root.classList.toggle('ayla-chat--dial-open', open);
        if (dial) { dial.setAttribute('aria-expanded', String(open)); }
    }
    if (dial) {
        dial.addEventListener('click', function () {
            if (!panel.hidden) { setOpen(false); return; }
            setDial(!root.classList.contains('ayla-chat--dial-open'));
        });
        document.addEventListener('click', function (event) { if (!root.contains(event.target)) { setDial(false); } });
        root.addEventListener('click', function (event) { if (event.target.closest && event.target.closest('[data-wa]')) { setDial(false); } });
    }

    closeButton.addEventListener('click', function () { setOpen(false); });
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && !panel.hidden) { setOpen(false); }
        if (event.key === 'Escape' && root.classList.contains('ayla-chat--dial-open')) { setDial(false); }
    });
    sizeButton.addEventListener('click', function () {
        state.large = root.classList.toggle('ayla-chat--large');
        sizeButton.innerHTML = state.large ? ICONS.shrink : ICONS.expand;
        applyLanguage();
        messages.scrollTop = messages.scrollHeight;
    });
    input.addEventListener('input', function () { setLanguage(detect(input.value)); });

    // Sites that switch language without reloading the page change <html lang>; follow it while nothing has been typed.
    if (window.MutationObserver) {
        new MutationObserver(function () {
            var lang = pageLang();
            if (lang && !messages.querySelector('.ayla-chat__message--in')) { setLanguage(lang); }
        }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] });
    }

    // Only plain http(s) links become clickable; everything else stays text. Punctuation that ends a sentence
    // (including the Arabic comma and question mark) is not part of the link. A written link [label](address) shows its label.
    function linkify(parent, text) {
        text.split(/(\[[^\]\n]{1,80}\]\(https?:\/\/[^\s)]+\))/).forEach(function (chunk, c) {
            if (c % 2 === 1) {
                var m = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(chunk);
                if (m) {
                    var named = document.createElement('a');
                    named.className = 'ayla-chat__link';
                    named.href = m[2]; named.target = '_blank'; named.rel = 'noopener noreferrer';
                    named.textContent = m[1];
                    parent.appendChild(named);
                    return;
                }
            }
            chunk.split(/(https?:\/\/[^\s<>"']+)/).forEach(function (part, i) {
                if (i % 2 === 0) { if (part) { parent.appendChild(document.createTextNode(part)); } return; }
                var url = part.replace(/[.,;:!?)\]}\u060C\u061B\u061F\u00BB\u201D]+$/, '');
                var rest = part.slice(url.length);
                var a = document.createElement('a');
                a.className = 'ayla-chat__link';
                a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
                a.textContent = url;
                parent.appendChild(a);
                if (rest) { parent.appendChild(document.createTextNode(rest)); }
            });
        });
    }

    function inline(parent, text, links) {
        text.split(/(\*\*[^*]+\*\*)/).forEach(function (part) {
            if (/^\*\*[^*]+\*\*$/.test(part)) { var strong = document.createElement('strong'); strong.textContent = part.slice(2, -2); parent.appendChild(strong); }
            else if (part) { if (links === false) { parent.appendChild(document.createTextNode(part)); } else { linkify(parent, part); } }
        });
    }

    // Builds the message from plain text with DOM nodes only, so site visitors and the model can never inject HTML.
    function fill(el, text, interactive) {
        var list = null;
        String(text).split('\n').forEach(function (line) {
            // A line that is only [Label](address) is an order button.
            var cta = /^\s*\[([^\]\n]{1,80})\]\((https?:\/\/[^\s)]+)\)\s*$/.exec(line);
            if (cta) {
                list = null;
                var link = document.createElement('a');
                link.className = 'ayla-chat__cta';
                link.href = cta[2]; link.target = '_blank'; link.rel = 'noopener noreferrer';
                link.textContent = cta[1];
                el.appendChild(link);
                return;
            }
            var choice = /^\s*\d+[).]\s+(.+)$/.exec(line);
            var bullet = /^\s*[\u2022*-]\s+(.+)$/.exec(line);
            if (choice && interactive) {
                list = null;
                var button = document.createElement('button');
                button.type = 'button'; button.className = 'ayla-chat__choice';
                inline(button, choice[1], false);
                button.addEventListener('click', function () { if (!submit.disabled) { send(choice[1].replace(/\*\*/g, '')); } });
                el.appendChild(button);
                return;
            }
            if (bullet || choice) {
                if (!list) { list = document.createElement('ul'); list.className = 'ayla-chat__list'; el.appendChild(list); }
                var li = document.createElement('li'); inline(li, (bullet || choice)[1]); list.appendChild(li);
                return;
            }
            list = null;
            if (!line.trim()) { return; }
            var row = document.createElement('div'); row.className = 'ayla-chat__line'; inline(row, line); el.appendChild(row);
        });
    }

    function bubble(direction, text, options) {
        var el = document.createElement('div');
        el.className = 'ayla-chat__message ayla-chat__message--' + direction + (options && options.kind ? ' ayla-chat__message--' + options.kind : '');
        el.setAttribute('dir', 'auto');
        if (options && options.typing) { el.classList.add('ayla-chat__message--typing'); el.innerHTML = '<span></span><span></span><span></span>'; }
        else {
            fill(el, text, options && options.interactive);
            if (options && options.intakeForm) { renderIntakeForm(el, options.intakeForm); }
        }
        messages.appendChild(el);
        messages.scrollTop = messages.scrollHeight;
        return el;
    }

    function renderIntakeForm(message, schema) {
        var allowedTypes = ['text', 'textarea', 'email', 'url', 'number', 'select'];
        if (!schema || !Array.isArray(schema.fields) || schema.fields.length < 2 || schema.fields.length > 6) { return; }

        var leadForm = document.createElement('form');
        leadForm.className = 'ayla-chat__intake';
        leadForm.setAttribute('dir', 'auto');

        var title = document.createElement('div');
        title.className = 'ayla-chat__intake-title';
        title.textContent = String(schema.title || '');
        leadForm.appendChild(title);

        var controls = [];
        schema.fields.forEach(function (field) {
            if (!field || typeof field.name !== 'string' || !/^[a-z][a-z0-9_]{0,31}$/.test(field.name) ||
                allowedTypes.indexOf(field.type) === -1 || typeof field.label !== 'string') { return; }

            var label = document.createElement('label');
            label.className = 'ayla-chat__intake-field';
            label.textContent = field.label;

            var control;
            if (field.type === 'textarea') {
                control = document.createElement('textarea');
                control.maxLength = 1000;
                control.rows = 3;
            } else if (field.type === 'select') {
                control = document.createElement('select');
                var empty = document.createElement('option');
                empty.value = '';
                empty.textContent = '';
                empty.disabled = true;
                empty.selected = true;
                control.appendChild(empty);
                (Array.isArray(field.options) ? field.options.slice(0, 8) : []).forEach(function (optionText) {
                    if (typeof optionText !== 'string') { return; }
                    var option = document.createElement('option');
                    option.value = optionText;
                    option.textContent = optionText;
                    control.appendChild(option);
                });
                if (control.options.length < 3) { return; }
            } else {
                control = document.createElement('input');
                control.type = field.type;
                control.maxLength = 250;
                if (field.type === 'number') { control.step = 'any'; }
            }

            control.name = field.name;
            control.required = field.required === true;
            control.autocomplete = 'off';
            control.setAttribute('aria-label', field.label);
            if (typeof field.placeholder === 'string') { control.placeholder = field.placeholder; }
            label.appendChild(control);
            leadForm.appendChild(label);
            controls.push({ field: field, control: control });
        });

        if (controls.length < 2) { return; }
        var button = document.createElement('button');
        button.type = 'submit';
        button.className = 'ayla-chat__intake-submit';
        button.textContent = String(schema.submit_label || L('send'));
        leadForm.appendChild(button);

        leadForm.addEventListener('submit', function (event) {
            event.preventDefault();
            var lines = [String(schema.title || '')];
            controls.forEach(function (item) {
                var value = String(item.control.value || '').trim();
                if (value) { lines.push(item.field.label + ': ' + value); }
            });
            if (lines.length < 2) { return; }
            button.disabled = true;
            send(lines.join('\n'));
        });

        message.appendChild(leadForm);
    }

    function render(items, whatsappUrl) {
        messages.innerHTML = '';
        chooser = null;
        state.shown = items.length;
        state.hasMessages = items.length > 0;
        updateNewButton();
        items.forEach(function (item, index) {
            var isLastOutgoing = item.direction === 'out' && index === items.length - 1;
            var intakeForm = isLastOutgoing && item.meta && item.meta.intake_form ? item.meta.intake_form : null;
            bubble(item.direction, item.body, { interactive: isLastOutgoing, intakeForm: intakeForm });
        });
        lastWhatsApp = offerWhatsApp ? (whatsappUrl || lastWhatsApp) : null;
        if (lastWhatsApp) { var link = document.createElement('a'); link.className = 'ayla-chat__choice ayla-chat__choice--whatsapp'; link.href = lastWhatsApp; link.target = '_blank'; link.rel = 'noopener'; link.textContent = L('whatsapp'); messages.appendChild(link); }
        messages.scrollTop = messages.scrollHeight;
    }

    function hideChooser() { if (chooser) { chooser.remove(); chooser = null; } }

    // Shown once there is a conversation to leave (messages on screen, or one remembered from an earlier visit).
    function updateNewButton() { newButton.hidden = !(state.hasMessages || state.conversationId); }
    updateNewButton();

    // "New conversation": forget the stored conversation, empty the window, and make the next message open a fresh one.
    // The visitor keeps their identity, so the team still sees it is the same person.
    newButton.addEventListener('click', function () {
        state.conversationId = null;
        store.remove('aylaConversationId');
        state.fresh = true;
        state.hasMessages = false;
        state.chatHere = false;
        lastWhatsApp = null;
        chooser = null;
        messages.innerHTML = '';
        updateNewButton();
        showChooser();
        if (!chooser) { input.focus(); }
    });

    // Offered once per page load when the panel opens on an empty chat.
    function showChooser() {
        if (chooser || !offerWhatsApp || state.chatHere || messages.childElementCount) { return; }
        chooser = document.createElement('div');
        chooser.className = 'ayla-chat__chooser';

        var title = document.createElement('div');
        title.className = 'ayla-chat__message ayla-chat__message--prompt';
        title.textContent = L('chooseTitle');

        var whatsapp = document.createElement('a');
        whatsapp.className = 'ayla-chat__choice ayla-chat__choice--whatsapp';
        whatsapp.href = whatsappUrl; whatsapp.target = '_blank'; whatsapp.rel = 'noopener';
        whatsapp.textContent = L('whatsapp');

        var chat = document.createElement('button');
        chat.type = 'button'; chat.className = 'ayla-chat__choice';
        chat.textContent = L('chatHere');
        chat.addEventListener('click', function () { state.chatHere = true; hideChooser(); input.focus(); });

        chooser.appendChild(title); chooser.appendChild(whatsapp); chooser.appendChild(chat);
        messages.appendChild(chooser);
        messages.scrollTop = messages.scrollHeight;
    }

    function request(path, payload) {
        var data = new FormData();
        data.append('action', 'ayla_web_chat'); data.append('nonce', AylaWebChat.nonce); data.append('method', 'POST'); data.append('path', path);
        Object.keys(payload).forEach(function (key) { data.append(key, payload[key]); });

        // The server may take up to about a minute; after that the visitor gets the error message instead of waiting for ever.
        var controller = window.AbortController ? new AbortController() : null;
        var timer = controller ? setTimeout(function () { controller.abort(); }, 75000) : null;
        return fetch(AylaWebChat.ajaxUrl, { method: 'POST', credentials: 'same-origin', body: data, signal: controller ? controller.signal : undefined })
            .then(function (response) { return response.json(); })
            .finally(function () { if (timer) { clearTimeout(timer); } });
    }

    function send(value) {
        value = String(value).trim();
        if (!value) { return; }
        setLanguage(detect(value));
        hideChooser();
        state.chatHere = true;
        submit.disabled = true;
        bubble('in', value);
        state.hasMessages = true;
        updateNewButton();
        var typing = bubble('out', '', { typing: true });
        input.value = '';

        request('/web-chat/conversations/' + (state.conversationId || 0) + '/messages', { visitor_id: state.visitorId, message: value, conversation_id: state.conversationId || '', fresh: state.fresh ? '1' : '' }).then(function (response) {
            if (!response.success) { throw new Error('failed'); }
            state.fresh = false;
            state.conversationId = response.data.conversation_id; store.set('aylaConversationId', state.conversationId);
            state.human = !!response.data.human;
            render(response.data.messages, response.data.whatsapp_url);
        }).catch(function () {
            if (typing.parentNode) { typing.parentNode.removeChild(typing); }
            bubble('out', L('genericError'), { kind: 'error' });
        }).finally(function () { submit.disabled = false; input.focus(); });
    }

    form.addEventListener('submit', function (event) { event.preventDefault(); send(input.value); });

    // Asks the service what is new. Never while a message is being sent (its answer is about to be drawn anyway).
    var polling = false;
    function poll() {
        if (polling || submit.disabled || !state.conversationId) { return; }
        polling = true;
        var data = new FormData();
        data.append('action', 'ayla_web_chat_poll'); data.append('nonce', AylaWebChat.nonce);
        data.append('visitor_id', state.visitorId); data.append('conversation_id', state.conversationId);
        fetch(AylaWebChat.ajaxUrl, { method: 'POST', credentials: 'same-origin', body: data })
            .then(function (response) { return response.json(); })
            .then(function (response) {
                if (submit.disabled) { return; }
                if (!response.success) {
                    // The conversation is gone or was closed by the team: the next message starts a new one.
                    if (response.data && response.data.gone) { state.conversationId = null; store.remove('aylaConversationId'); state.human = false; updateNewButton(); }
                    return;
                }
                state.human = !!response.data.human;
                var items = response.data.messages || [];
                if (items.length !== state.shown) {
                    var fresh = items.length > state.shown && state.shown > 0;
                    render(items, null);
                    if (fresh && panel.hidden) { root.classList.add('ayla-chat--unread'); }
                }
            })
            .catch(function () { /* the next poll tries again */ })
            .finally(function () { polling = false; });
    }

    // Only while a person is answering this conversation; every 6 seconds with the window open, every 20 otherwise.
    var lastPoll = 0;
    setInterval(function () {
        if (document.hidden || !state.human || !state.conversationId) { return; }
        var now = Date.now();
        if (now - lastPoll < (panel.hidden ? 20000 : 6000) - 500) { return; }
        lastPoll = now;
        poll();
    }, 3000);
}());
