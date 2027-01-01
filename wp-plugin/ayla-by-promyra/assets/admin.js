/* Ayla by Promyra Digital Solutions: dashboard UI. Every number and list comes from the Ayla service via the PHP proxy. */
(function () {
	'use strict';

	var D = window.AylaData || {};
	var T = D.i18n || {};
	var DAYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];
	var ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

	function t(key) { return T[key] || key; }

	function esc(value) {
		return String(value === null || value === undefined ? '' : value)
			.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;').replace(/'/g, '&#039;');
	}

	function api(route, method, payload, query) {
		var body = new FormData();
		body.append('action', 'ayla_proxy');
		body.append('nonce', D.nonce);
		body.append('route', route);
		body.append('method', method || 'GET');
		if (payload) { body.append('payload', JSON.stringify(payload)); }
		if (query) { body.append('query', JSON.stringify(query)); }

		return fetch(D.ajaxUrl, { method: 'POST', credentials: 'same-origin', body: body })
			.then(function (r) { return r.json(); })
			.catch(function () { return { ok: false, error: { code: 'unreachable', message: t('error_generic') } }; });
	}

	function el(id) { return document.getElementById(id); }

	function inline(text) {
		return esc(text)
			.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
			.replace(/\[([^\]]{1,80})\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
	}

	/* Text is escaped first, so only the markers below can ever become markup. */
	function rich(text) {
		var out = [], list = [];
		function flush() { if (list.length) { out.push('<ul class="ayla-list">' + list.join('') + '</ul>'); list = []; } }
		String(text || '').split('\n').forEach(function (line) {
			var bullet = /^\s*[\u2022*-]\s+(.+)$/.exec(line);
			if (bullet) { list.push('<li>' + inline(bullet[1]) + '</li>'); return; }
			flush();
			if (/^\s*\d+[).]\s+/.test(line)) { out.push('<div class="ayla-opt">' + inline(line.trim()) + '</div>'); return; }
			if (line.trim()) { out.push('<div>' + inline(line) + '</div>'); }
		});
		flush();
		return out.join('');
	}

	function plain(text) { return String(text || '').replace(/\*\*/g, '').replace(/^\s*[\u2022*-]\s+/gm, '').replace(/\s*\n+\s*/g, ' '); }

	function notice(root, message, type) {
		var box = document.createElement('div');
		box.className = 'notice notice-' + (type || 'error') + ' is-dismissible ayla-notice';
		box.innerHTML = '<p>' + esc(message) + '</p>';
		root.insertBefore(box, root.firstChild);
		setTimeout(function () { if (box.parentNode) { box.parentNode.removeChild(box); } }, 6000);
	}

	function table(headers, rows) {
		if (!rows.length) { return '<p class="ayla-empty">' + esc(t('empty')) + '</p>'; }
		var head = headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('');
		return '<table class="widefat striped ayla-table"><thead><tr>' + head + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>';
	}

	function pager(res, key) {
		if (!res || res.pages <= 1) { return ''; }
		return '<div class="ayla-pager">' +
			(res.page > 1 ? '<button class="button" data-page="' + (res.page - 1) + '" data-pager="' + key + '">' + esc(t('prev')) + '</button> ' : '') +
			'<span>' + res.page + ' / ' + res.pages + '</span> ' +
			(res.page < res.pages ? '<button class="button" data-page="' + (res.page + 1) + '" data-pager="' + key + '">' + esc(t('next')) + '</button>' : '') +
			'</div>';
	}

	/* ---------- Page ---------- */

	var root;

	function boot() {
		root = el('ayla-app');
		if (root) { initApp(); }
		var status = document.querySelector('[data-view="status"]');
		if (status) { initStatus(status); }
	}

	function initStatus(node) {
		api('account', 'GET').then(function (res) {
			node.textContent = res.ok ? t('connected') : (res.error && res.error.message) || t('error_generic');
			node.className = res.ok ? 'ayla-ok' : 'ayla-bad';
		});
	}

	/* Each dashboard page is its own WordPress page; PHP names the view to draw in data-page. */
	function initApp() {
		var view = el('ayla-view');
		var renderers = { overview: overview, leads: leads, appointments: appointments, conversations: conversations, agenda: agenda, doctors: doctors, business: business, services: services, faqs: faqs };
		var draw = renderers[view.getAttribute('data-page')];
		if (!draw) { return; }
		view.innerHTML = '<p>' + esc(t('loading')) + '</p>';
		draw(view);
	}

	function fail(view, res) {
		view.innerHTML = '<div class="notice notice-error"><p>' + esc((res.error && res.error.message) || t('error_generic')) + '</p></div>';
	}

	/* ---------- Overview ---------- */

	function kpi(label, value) {
		return '<div class="ayla-kpi"><span>' + esc(label) + '</span><b>' + esc(value) + '</b></div>';
	}

	function overview(view) {
		api('dashboard/stats', 'GET', null, { days: 30 }).then(function (res) {
			if (!res.ok) { return fail(view, res); }
			var s = res.data;
			var hours = s.busiest_hours || [];
			var max = Math.max.apply(null, hours.concat([1]));
			var bars = hours.map(function (n, h) {
				return '<div class="ayla-bar" title="' + h + ':00 - ' + n + '"><i style="height:' + Math.round((n / max) * 100) + '%"></i><small>' + h + '</small></div>';
			}).join('');
			var byDoctor = (s.appointments.by_doctor || []).map(function (d) {
				return '<tr><td>' + esc(d.doctor) + '</td><td>' + esc(d.total) + '</td></tr>';
			}).join('');

			// Approved answers sent exactly as written: shown only for a business that has some.
			var fixed = s.fixed_answers || null;
			var fixedCard = '';
			if (fixed && fixed.configured > 0) {
				var days = fixed.by_day || [];
				var fmax = Math.max.apply(null, days.map(function (d) { return d.count; }).concat([1]));
				var fbars = days.map(function (d) {
					return '<div class="ayla-bar" title="' + esc(d.date) + ' - ' + d.count + '"><i style="height:' + Math.round((d.count / fmax) * 100) + '%"></i></div>';
				}).join('');
				var top = (fixed.top || []).map(function (r) {
					return '<tr><td>' + esc(r.title) + '</td><td>' + esc(r.count) + '</td></tr>';
				}).join('');
				fixedCard = '<div class="ayla-card"><h3>' + esc(t('fa_title')) + '</h3><p class="ayla-sub">' + esc(t('fa_help')) + '</p>' +
					'<div class="ayla-kpis">' + kpi(t('fa_total'), fixed.total) + kpi(t('fa_share'), fixed.share + '%') + '</div>' +
					'<h4>' + esc(t('fa_per_day')) + '</h4><div class="ayla-bars ayla-bars--days">' + fbars + '</div>' +
					'<h4>' + esc(t('fa_top')) + '</h4>' + (top ? '<table class="widefat striped"><tbody>' + top + '</tbody></table>' : '<p class="ayla-empty">' + esc(t('empty')) + '</p>') + '</div>';
			}

			view.innerHTML =
				'<p class="ayla-sub">' + esc(t('period_30')) + '</p>' +
				'<div class="ayla-kpis">' +
				kpi(t('k_conversations'), s.conversations.total) +
				kpi(t('k_needs_human'), s.conversations.needs_human) +
				kpi(t('k_messages_in'), s.messages.received) +
				kpi(t('k_messages_out'), s.messages.sent) +
				kpi(t('k_new_leads'), s.leads.new) +
				kpi(t('k_hot_leads'), s.leads.hot) +
				kpi(t('k_conversion'), s.leads.conversion_rate + '%') +
				kpi(t('k_upcoming'), s.appointments.upcoming) +
				kpi(t('k_no_shows'), s.appointments.no_shows) +
				kpi(t('k_reminders'), s.reminders.sent) +
				kpi(t('k_response'), s.avg_response_seconds === null ? '-' : s.avg_response_seconds) +
				'</div>' +
				'<div class="ayla-cols"><div class="ayla-card"><h3>' + esc(t('by_doctor')) + '</h3>' +
				(byDoctor ? '<table class="widefat striped"><tbody>' + byDoctor + '</tbody></table>' : '<p class="ayla-empty">' + esc(t('empty')) + '</p>') +
				'</div><div class="ayla-card"><h3>' + esc(t('busiest_hours')) + '</h3><div class="ayla-bars">' + bars + '</div></div></div>' + fixedCard;
		});
	}

	/* ---------- Leads / Appointments ---------- */

	function leads(view, page) {
		api('leads', 'GET', null, { page: page || 1 }).then(function (res) {
			if (!res.ok) { return fail(view, res); }
			var rows = res.data.items.map(function (l) {
				return '<tr><td>' + esc(l.name || '-') + '</td><td dir="ltr">+' + esc(l.phone) + '</td><td>' + esc(l.lead_score) + '</td><td>' + esc(l.status) + '</td><td>' + esc(plain(l.last_message)) + '</td></tr>';
			});
			view.innerHTML = table([t('name'), t('phone'), t('score'), t('status'), t('last_message')], rows) + pager(res.data, 'leads');
			bindPager(view, function (p) { leads(view, p); });
		});
	}

	function appointments(view, page, flash) {
		api('appointments', 'GET', null, { page: page || 1, order: 'desc' }).then(function (res) {
			if (!res.ok) { return fail(view, res); }

			if (res.data.mode === 'meetings') {
				meetingsView(view, res.data, page || 1);
				if (flash) { notice(view, flash.text, flash.type); }
				return;
			}

			if (res.data.mode === 'requests') {
				var requests = res.data.items.map(function (r) {
					var phone = /^web-/.test(r.phone || '') ? '-' : '+' + (r.phone || '');
					return '<tr><td>' + esc(r.date) + '<br>' + esc(r.time) + '</td><td>' + esc(r.patient || '-') + '</td><td dir="ltr">' + esc(phone) + '<br>' + esc(r.email || '') + '</td><td>' + esc(plain(r.details)) + '</td></tr>';
				});
				view.innerHTML = '<p class="ayla-sub">' + esc(t('requests_help')) + '</p>' +
					table([t('date'), t('patient'), t('phone'), t('details')], requests) + pager(res.data, 'appointments');
				bindPager(view, function (p) { appointments(view, p); });
				return;
			}

			var rows = res.data.items.map(function (a) {
				return '<tr><td>' + esc(a.date) + '</td><td>' + esc(a.time) + '</td><td>' + esc(a.patient || '-') + '</td><td>' + esc(a.doctor || '-') + '</td><td>' + esc(a.service || '-') + '</td><td>' + esc(a.status) + '</td></tr>';
			});
			view.innerHTML = table([t('date'), t('time'), t('patient'), t('doctor'), t('service'), t('status')], rows) + pager(res.data, 'appointments');
			bindPager(view, function (p) { appointments(view, p); });
		});
	}

	/* Meetings of a business without specialists: the team sees the day and time, can move a meeting, and confirms it (which emails the customer). */
	function meetingsView(view, data, page) {
		var rows = data.items.map(function (m) {
			var phone = /^web-/.test(m.phone || '') ? '-' : '+' + (m.phone || '');
			var actions = m.status === 'cancelled' ? '' :
				'<button class="button" data-medit="' + m.id + '">' + esc(t('edit')) + '</button> ' +
				'<button class="button button-primary" data-mconfirm="' + m.id + '">' + esc(m.status === 'confirmed' ? t('resend_confirmation') : t('confirm')) + '</button> ' +
				'<button class="button" data-mcancel="' + m.id + '">' + esc(t('cancel_meeting')) + '</button>';
			var status = '<span class="ayla-badge">' + esc(t('status_' + m.status)) + '</span>' + (m.emailed_at ? '<br><span class="ayla-sub">' + esc(t('email_sent')) + '</span>' : '');

			return '<tr><td>' + esc(m.weekday ? t(m.weekday.slice(0, 3).toLowerCase()) : '') + ' ' + esc(m.date) + '<br><strong>' + esc(m.time) + '</strong> <span class="ayla-sub">(' + esc(m.minutes) + ' ' + esc(t('minutes')) + ')</span></td>' +
				'<td>' + esc(m.patient || '-') + '</td><td dir="ltr">' + esc(phone) + '<br>' + esc(m.email || '') + '</td><td>' + status + '</td><td>' + actions + '</td></tr>' +
				'<tr class="ayla-medit" id="medit-' + m.id + '" hidden><td colspan="5">' +
				'<label>' + esc(t('date')) + ' <input type="date" id="medit-date-' + m.id + '" value="' + esc(m.date) + '"></label> ' +
				'<label>' + esc(t('time')) + ' <input type="time" id="medit-time-' + m.id + '" value="' + esc(m.time) + '" step="300"></label> ' +
				'<button class="button button-primary" data-msave="' + m.id + '">' + esc(t('save')) + '</button> <button class="button" data-mclose="' + m.id + '">' + esc(t('cancel')) + '</button>' +
				'<p class="ayla-sub">' + esc(t('edit_meeting_help')) + '</p></td></tr>';
		});

		var older = (data.requests || []).map(function (r) {
			var phone = /^web-/.test(r.phone || '') ? '-' : '+' + (r.phone || '');
			return '<tr><td>' + esc(r.date) + '<br>' + esc(r.time) + '</td><td>' + esc(r.patient || '-') + '</td><td dir="ltr">' + esc(phone) + '<br>' + esc(r.email || '') + '</td><td>' + esc(plain(r.details)) + '</td></tr>';
		});

		view.innerHTML = '<p class="ayla-sub">' + esc(t('meetings_help')) + '</p>' +
			table([t('date'), t('patient'), t('phone'), t('status'), ''], rows) + pager(data, 'appointments') +
			(older.length ? '<h3>' + esc(t('other_requests')) + '</h3>' + table([t('date'), t('patient'), t('phone'), t('details')], older) : '');
		bindPager(view, function (p) { appointments(view, p); });

		var reload = function (text, type) { appointments(view, page, text ? { text: text, type: type || 'success' } : null); };
		var failed = function (r) { notice(view, (r.error && r.error.message) || t('error_generic')); };
		var byId = function (id) { return data.items.filter(function (m) { return m.id === parseInt(id, 10); })[0]; };

		Array.prototype.forEach.call(view.querySelectorAll('[data-medit]'), function (b) {
			b.addEventListener('click', function () { el('medit-' + b.getAttribute('data-medit')).hidden = false; });
		});
		Array.prototype.forEach.call(view.querySelectorAll('[data-mclose]'), function (b) {
			b.addEventListener('click', function () { el('medit-' + b.getAttribute('data-mclose')).hidden = true; });
		});
		Array.prototype.forEach.call(view.querySelectorAll('[data-msave]'), function (b) {
			b.addEventListener('click', function () {
				var id = b.getAttribute('data-msave');
				api('appointments/' + id, 'PUT', { date: el('medit-date-' + id).value, time: el('medit-time-' + id).value }).then(function (r) {
					if (r.ok) { reload(r.data.status === 'scheduled' ? t('meeting_moved') : t('meeting_saved')); } else { failed(r); }
				});
			});
		});
		Array.prototype.forEach.call(view.querySelectorAll('[data-mconfirm]'), function (b) {
			b.addEventListener('click', function () {
				var id = b.getAttribute('data-mconfirm'), m = byId(id) || {};
				var ask = m.email ? t('confirm_meeting_ask').replace('%s', m.email) : t('confirm_no_email_ask');
				if (!window.confirm(ask)) { return; }
				b.disabled = true;
				api('appointments/' + id + '/confirm', 'POST', {}).then(function (r) {
					if (!r.ok) { b.disabled = false; return failed(r); }
					reload(r.data.emailed ? t('meeting_confirmed') + ' ' + t('email_sent_to').replace('%s', r.data.email) : t('meeting_confirmed') + ' ' + t('no_email_sent'));
				});
			});
		});
		Array.prototype.forEach.call(view.querySelectorAll('[data-mcancel]'), function (b) {
			b.addEventListener('click', function () {
				var id = b.getAttribute('data-mcancel'), m = byId(id) || {};
				if (!window.confirm(m.email && m.status !== 'cancelled' ? t('cancel_meeting_email_ask').replace('%s', m.email) : t('cancel_meeting_ask'))) { return; }
				api('appointments/' + id + '/cancel', 'POST', {}).then(function (r) {
					if (r.ok) { reload(t('meeting_cancelled') + (r.data.emailed ? ' ' + t('email_sent_to').replace('%s', r.data.email) : '')); } else { failed(r); }
				});
			});
		});
	}

	function bindPager(view, fn) {
		Array.prototype.forEach.call(view.querySelectorAll('[data-pager]'), function (b) {
			b.addEventListener('click', function () { fn(parseInt(b.getAttribute('data-page'), 10)); });
		});
	}

	/* ---------- Conversations are cases ---------- */

	/* ---------- Cases: conversations the team runs (reply, meeting, notes, close, hand back) ---------- */

	var caseState = { tab: 'open', deepLink: true };

	function caseBadge(c) {
		var key = c.status === 'human' ? 'cs_st_human' : (c.status === 'closed' ? 'cs_st_closed' : 'cs_st_ai');
		return '<span class="ayla-badge' + (c.status === 'human' ? '' : ' ayla-badge--quiet') + '">' + esc(t(key)) + '</span>';
	}

	function contactLine(c) {
		var bits = [esc(t(c.channel === 'web' ? 'cs_ch_web' : 'cs_ch_whatsapp'))];
		if (c.phone) { bits.push('<a href="tel:+' + esc(c.phone) + '" dir="ltr">+' + esc(c.phone) + '</a>'); }
		if (c.email) { bits.push('<a href="mailto:' + esc(c.email) + '" dir="ltr">' + esc(c.email) + '</a>'); }
		return bits.join(' &middot; ');
	}

	function eventLine(e) {
		return esc(t('ev_' + e.type)) + ': ' + esc(e.title) + (e.date ? ' (' + esc(e.date) + ' ' + esc(e.time) + ')' : '');
	}

	function caseCard(c) {
		// An unread conversation can be ticked, to be marked as read together with others.
		var pick = c.is_unread ? '<input type="checkbox" class="ayla-case__pick" data-pick="' + c.id + '" aria-label="' + esc(t('cs_select_one')) + '"> ' : '';
		return '<div class="ayla-case' + (c.is_unread ? ' ayla-case--unread' : '') + '"><div class="ayla-case__head">' + pick + '<strong>' + esc(c.patient || '-') + '</strong> ' + caseBadge(c) +
			(c.is_unread ? ' <span class="ayla-badge ayla-badge--new">' + esc(t('cs_new_msgs')) + '</span>' : '') +
			(c.unread ? ' <span class="ayla-badge">' + esc(t('cs_unread')) + '</span>' : '') +
			'<button class="button button-primary ayla-case__open" data-open="' + c.id + '">' + esc(t('open')) + '</button></div>' +
			'<div class="ayla-sub">' + contactLine(c) + '</div>' +
			(c.summary ? '<p><strong>' + esc(t('cs_summary')) + ':</strong> ' + esc(plain(c.summary)) + '</p>' : '') +
			(c.last_message ? '<p class="ayla-sub">' + esc(plain(c.last_message)) + '</p>' : '') +
			(c.next_event ? '<p><strong>' + esc(t('cs_next')) + ':</strong> ' + eventLine(c.next_event) + '</p>' : '') + '</div>';
	}

	/* Like an email list: tick some unread conversations (or all on the page) and mark them read; or mark every unread one. */
	function bindBulkRead(view, d, reload) {
		var all = view.querySelector('#cs-selall');
		if (!all) { return; }
		var picks = Array.prototype.slice.call(view.querySelectorAll('[data-pick]'));
		var go = view.querySelector('#cs-markread');
		var label = view.querySelector('#cs-picked');

		function chosen() { return picks.filter(function (p) { return p.checked; }); }
		function refresh() {
			var n = chosen().length;
			go.disabled = n < 1;
			all.checked = n > 0 && n === picks.length;
			all.indeterminate = n > 0 && n < picks.length;
			label.textContent = n > 0 ? n + ' ' + t('cs_selected') : '';
		}
		function done(res) {
			if (res.ok && res.data) { setUnreadBadge(res.data.unread); }
			reload();
		}

		all.addEventListener('change', function () { picks.forEach(function (p) { p.checked = all.checked; }); refresh(); });
		picks.forEach(function (p) { p.addEventListener('change', refresh); });
		go.addEventListener('click', function () {
			var ids = chosen().map(function (p) { return parseInt(p.getAttribute('data-pick'), 10); });
			if (!ids.length) { return; }
			go.disabled = true;
			api('cases/read-many', 'POST', { ids: ids }).then(done);
		});
		view.querySelector('#cs-markall').addEventListener('click', function () {
			if (!window.confirm(t('cs_confirm_all'))) { return; }
			api('cases/read-many', 'POST', { all: true }).then(done);
		});
		refresh();
	}

	function conversations(view, page, tab) {
		var deep = caseState.deepLink ? parseInt(new URLSearchParams(window.location.search).get('case'), 10) : 0;
		caseState.deepLink = false;
		if (deep) { return thread(view, deep); }
		if (tab) { caseState.tab = tab; }
		tab = caseState.tab;

		api('cases', 'GET', null, { tab: tab, page: page || 1 }).then(function (res) {
			if (!res.ok) { return fail(view, res); }
			var d = res.data;
			setUnreadBadge(d.counts.unread || 0);
			var tabs = [['open', t('cs_open') + ' (' + d.counts.open + ')'], ['unread', t('cs_unread_tab') + ' (' + (d.counts.unread || 0) + ')'], ['closed', t('cs_closed') + ' (' + d.counts.closed + ')'], ['all', t('cs_all')]].map(function (x) {
				return '<button class="button' + (x[0] === tab ? ' button-primary' : '') + '" data-tab="' + x[0] + '">' + esc(x[1]) + '</button>';
			}).join(' ');
			var hasUnread = d.items.some(function (c) { return c.is_unread; });
			var bar = hasUnread
				? '<p class="ayla-bulk"><label><input type="checkbox" id="cs-selall"> ' + esc(t('cs_select_all')) + '</label> ' +
					'<button class="button" id="cs-markread" disabled>' + esc(t('cs_mark_read')) + '</button> ' +
					'<button class="button" id="cs-markall">' + esc(t('cs_mark_all_read')) + ' (' + (d.counts.unread || 0) + ')</button> ' +
					'<span class="ayla-sub" id="cs-picked"></span></p>'
				: '';
			view.innerHTML = '<p class="ayla-sub">' + esc(t('cs_help')) + '</p><p class="ayla-tabs">' + tabs + '</p>' + bar +
				(d.items.length ? d.items.map(caseCard).join('') : '<p class="ayla-empty">' + esc(t('cs_no_cases')) + '</p>') + pager(d, 'conversations');
			bindPager(view, function (p) { conversations(view, p); });
			bindBulkRead(view, d, function () { conversations(view, d.page); });
			Array.prototype.forEach.call(view.querySelectorAll('[data-tab]'), function (b) {
				b.addEventListener('click', function () { conversations(view, 1, b.getAttribute('data-tab')); });
			});
			Array.prototype.forEach.call(view.querySelectorAll('[data-open]'), function (b) {
				b.addEventListener('click', function () { thread(view, parseInt(b.getAttribute('data-open'), 10)); });
			});
		});
	}

	function thread(view, id) {
		api('cases/' + id, 'GET').then(function (res) {
			if (!res.ok) { return fail(view, res); }
			renderThread(view, res.data);
			// Opening it reads it, for everybody who manages the site; the menu counter follows.
			if (res.data.is_unread) {
				api('cases/' + id + '/read', 'POST', {}).then(function (r) { if (r.ok && r.data) { setUnreadBadge(r.data.unread); } });
			}
		});
	}

	/* The red counter next to "Conversations" in the WordPress menu: kept in step without reloading the page. */
	function setUnreadBadge(n) {
		n = parseInt(n, 10) || 0;
		var top = document.querySelector('#adminmenu .ayla-unread-top');
		if (top) {
			if (n < 1) { top.parentNode.removeChild(top); } else { top.textContent = String(n); }
		}
		var link = document.querySelector('#adminmenu .wp-submenu a[href*="page=ayla-by-promyra-conversations"]');
		if (!link) { return; }
		var badge = link.querySelector('.ayla-unread-count');
		if (n < 1) { if (badge) { badge.parentNode.removeChild(badge); } return; }
		if (!badge) {
			badge = document.createElement('span');
			badge.className = 'awaiting-mod ayla-unread-count';
			badge.innerHTML = '<span class="ayla-unread-n"></span>';
			link.appendChild(document.createTextNode(' '));
			link.appendChild(badge);
		}
		badge.querySelector('.ayla-unread-n').textContent = String(n);
	}

	function remindOptions(values) {
		return '<option value="">' + esc(t('cs_remind_none')) + '</option>' + values.map(function (v) { return '<option value="' + v + '">' + esc(t('cs_before_' + v)) + '</option>'; }).join('');
	}

	function renderThread(view, c, flash) {
		var events = c.events || [];
		var planned = events.filter(function (e) { return e.type === 'meeting' && e.status === 'planned'; })[0];
		var who = function (m) { return m.direction === 'in' ? t('cs_who_customer') : (m.sender === 'staff' ? t('cs_who_team') : t('cs_who_ayla')); };
		var msgs = (c.messages || []).map(function (m) {
			var voice = '';
			var text = rich(m.body);
			if (m.type === 'audio') {
				var state = m.voice_state || (m.transcribed ? 'text' : 'lost');
				voice = '<div class="ayla-voice"><small>' + esc(t('cs_voice')) + '</small>';
				if (m.audio_url && /^https:\/\//.test(m.audio_url)) {
					voice += '<audio controls preload="none" src="' + esc(m.audio_url) + '"></audio>';
				}
				if (state === 'text') {
					voice += '<small>' + esc(t('cs_voice_text')) + '</small>';
				} else if (state === 'convert' || state === 'fetch') {
					voice += '<small>' + esc(t(state === 'convert' ? 'cs_voice_unconverted' : 'cs_voice_unfetched')) + '</small>' +
						'<button class="button" data-voice="' + m.id + '">' + esc(t(state === 'convert' ? 'cs_voice_convert' : 'cs_voice_fetch')) + '</button> <span class="ayla-sub" data-voice-note="' + m.id + '"></span>';
				} else if (state !== 'deleted') {
					voice += '<small>' + esc(t('cs_voice_gone')) + '</small>';
				}
				voice += '</div>';
				text = state === 'text' ? rich(m.body) : '';
			}
			if (m.type === 'document') {
				var pdf = m.media_url && /^https:\/\//.test(m.media_url);
				voice = '<div class="ayla-media"><small><strong>' + esc(t('cs_document')) + '</strong> ' + esc(m.media_name || '') + '</small>';
				if (pdf) { voice += '<a class="button" href="' + esc(m.media_url) + '" target="_blank" rel="noopener">' + esc(t('cs_open_pdf')) + '</a>'; }
				if (m.media_state === 'unsupported' || m.media_state === 'too_large') { voice += '<small>' + esc(t('cs_file_unsupported')) + '</small>'; }
				if (m.media_description) { voice += '<small><strong>' + esc(t('cs_media_seen')) + ':</strong> ' + esc(m.media_description) + '</small>'; }
				voice += '</div>';
				text = m.body === '[document]' ? '' : rich(m.body);
			}
			if (m.type === 'image' || m.type === 'video') {
				// The picture or video itself, then what Ayla saw in it; "[image]" alone is only a placeholder.
				var safe = m.media_url && /^https:\/\//.test(m.media_url);
				voice = '<div class="ayla-media">';
				if (safe && m.type === 'video') {
					voice += '<video controls preload="metadata" src="' + esc(m.media_url) + '"></video>';
				} else if (safe) {
					voice += '<a href="' + esc(m.media_url) + '" target="_blank" rel="noopener"><img src="' + esc(m.media_url) + '" alt="' + esc(t('cs_picture')) + '"></a>';
				} else if (!m.file_deleted) {
					voice += '<small>' + esc(t(m.type === 'video' ? 'cs_video' : 'cs_picture')) + ': ' + esc(t('cs_media_gone')) + '</small>';
				}
				if (m.media_state === 'too_long') { voice += '<small>' + esc(t('cs_video_long')) + '</small>'; }
				if (m.media_description) { voice += '<small><strong>' + esc(t('cs_media_seen')) + ':</strong> ' + esc(m.media_description) + '</small>'; }
				voice += '</div>';
				text = /^\[(image|video)\]$/.test(m.body || '') ? '' : rich(m.body);
			}
			// The file is removed a while after it arrives: offer to save it first, and say so once it is gone.
			var keep = '';
			if (m.download_url && /^https:\/\//.test(m.download_url)) {
				keep = '<div class="ayla-keep"><a class="button" href="' + esc(m.download_url) + '">' + esc(t('cs_download')) + '</a>' +
					(m.file_deletes_at ? ' <small>' + esc(t('cs_deletes_at')) + ' ' + esc(m.file_deletes_at) + '</small>' : '') + '</div>';
			} else if (m.file_deleted) {
				keep = '<small>' + esc(t('cs_file_deleted')) + '</small>';
			}
			return '<div class="ayla-msg ' + (m.direction === 'in' ? 'in' : 'out') + (m.sender === 'staff' ? ' staff' : '') + '"><small class="ayla-msg__who">' + esc(who(m)) + '</small>' + voice + text + keep +
				'<small>' + esc((m.at || '').replace('T', ' ').slice(0, 16)) + '</small></div>';
		}).join('');

		var eventRows = events.map(function (e) {
			var buttons = e.status === 'planned'
				? '<button class="button" data-evs="' + e.id + '" data-to="done">' + esc(t('cs_mark_done')) + '</button> <button class="button" data-evs="' + e.id + '" data-to="cancelled">' + esc(t('cancel')) + '</button>'
				: '';
			return '<li><strong>' + eventLine(e) + '</strong> <span class="ayla-badge ayla-badge--quiet">' + esc(t('cs_ev_' + e.status)) + '</span>' + (e.body ? '<div class="ayla-sub">' + esc(plain(e.body)) + '</div>' : '') + (buttons ? '<div>' + buttons + '</div>' : '') + '</li>';
		}).join('');

		var closed = c.status === 'closed';
		view.innerHTML =
			'<p><button class="button" id="cs-back">' + esc(t('back')) + '</button></p>' +
			'<div class="ayla-case"><div class="ayla-case__head"><strong>' + esc(c.patient || '-') + '</strong> ' + caseBadge(c) + '</div><div class="ayla-sub">' + contactLine(c) + '</div>' +
			(c.summary ? '<p><strong>' + esc(t('cs_summary')) + ':</strong> ' + esc(plain(c.summary)) + '</p>' : '') + '</div>' +
			'<div class="ayla-thread">' + (msgs || '<p class="ayla-empty">' + esc(t('empty')) + '</p>') + '</div>' +

			'<div class="ayla-card"><h3>' + esc(t('cs_reply')) + '</h3><textarea id="cs-reply" rows="3" class="large-text" placeholder="' + esc(t('cs_reply_ph')) + '"></textarea>' +
			'<p class="ayla-sub">' + esc(t('cs_reply_help')) + '</p><button class="button button-primary" id="cs-send">' + esc(t('cs_send')) + '</button></div>' +

			(c.tools ? '<div class="ayla-card"><h3>' + esc(t('cs_meeting')) + '</h3><p class="ayla-sub">' + esc(t('cs_meeting_help')) + '</p>' +
			'<div class="ayla-row"><label>' + esc(t('date')) + ' <input type="date" id="cs-m-date" value="' + esc(planned ? planned.date : '') + '"></label> ' +
			'<label>' + esc(t('time')) + ' <input type="time" id="cs-m-time" step="300" value="' + esc(planned ? planned.time : '') + '"></label></div>' +
			'<p><button class="button" id="cs-m-suggest">' + esc(t('cs_suggest')) + '</button> <button class="button button-primary" id="cs-m-confirm">' + esc(planned ? t('cs_confirm_planned') : t('cs_confirm_meeting')) + '</button></p></div>' +

			'<div class="ayla-card"><h3>' + esc(t('cs_events')) + '</h3>' + (eventRows ? '<ul class="ayla-events">' + eventRows + '</ul>' : '<p class="ayla-empty">' + esc(t('empty')) + '</p>') +
			'<h4>' + esc(t('cs_add_event')) + '</h4>' +
			'<div class="ayla-row"><label>' + esc(t('cs_type')) + ' <select id="cs-e-type">' + ['note', 'call', 'task', 'agreement'].map(function (k) { return '<option value="' + k + '">' + esc(t('ev_' + k)) + '</option>'; }).join('') + '</select></label> ' +
			'<label>' + esc(t('cs_title')) + ' <input type="text" id="cs-e-title" class="regular-text" maxlength="200"></label></div>' +
			'<p><textarea id="cs-e-body" rows="2" class="large-text" placeholder="' + esc(t('cs_details')) + '"></textarea></p>' +
			'<div class="ayla-row"><label>' + esc(t('date')) + ' <input type="date" id="cs-e-date"></label> <label>' + esc(t('time')) + ' <input type="time" id="cs-e-time" step="300"></label> ' +
			'<label>' + esc(t('cs_remind_team')) + ' <select id="cs-e-rs">' + remindOptions([15, 60, 180, 1440]) + '</select></label> ' +
			'<label>' + esc(t('cs_remind_customer')) + ' <select id="cs-e-rc">' + remindOptions([60, 1440, 2880]) + '</select></label></div>' +
			'<p class="ayla-sub">' + esc(t('cs_date_optional')) + '</p><button class="button" id="cs-e-add">' + esc(t('cs_add')) + '</button></div>' +

			'<div class="ayla-card"><h3>' + esc(t('cs_note')) + '</h3><textarea id="cs-note" rows="2" class="large-text">' + esc(c.note || '') + '</textarea>' +
			'<p><button class="button" id="cs-note-save">' + esc(t('cs_save_note')) + '</button></p>' +
			(closed ? '<p><button class="button button-primary" id="cs-reopen">' + esc(t('cs_reopen')) + '</button></p>'
				: '<p><button class="button button-primary" id="cs-close">' + esc(t('cs_close')) + '</button> ' + (c.status === 'human' ? '<button class="button" id="cs-resume">' + esc(t('cs_resume')) + '</button>' : '') + '</p>') + '</div>'
				/* Basic plan: the reply box above stays, the follow-up tools are part of Growth. */
				: '<div class="ayla-card"><p class="ayla-sub">' + esc(t('cs_growth_note')) + '</p>' +
					(c.status === 'human' ? '<p><button class="button button-primary" id="cs-resume">' + esc(t('cs_resume')) + '</button></p>' : '') + '</div>');

		var box = view.querySelector('.ayla-thread');
		if (box) { box.scrollTop = box.scrollHeight; }
		if (flash) { notice(view, flash.text, flash.type); }

		function val(id) { var node = el(id); return node ? node.value.trim() : ''; }
		function act(button, route, payload, done) {
			button.disabled = true;
			api(route, 'POST', payload).then(function (r) {
				if (!r.ok) { button.disabled = false; return notice(view, (r.error && r.error.message) || t('error_generic')); }
				var undelivered = r.data.delivered === false;
				renderThread(view, r.data, { text: undelivered ? t('cs_not_delivered') : done, type: undelivered ? 'warning' : 'success' });
			});
		}
		function on(id, fn) { var node = el(id); if (node) { node.addEventListener('click', fn); } }

		on('cs-back', function () { conversations(view); });
		Array.prototype.forEach.call(view.querySelectorAll('[data-voice]'), function (b) {
			b.addEventListener('click', function () {
				var id = b.getAttribute('data-voice');
				var note = view.querySelector('[data-voice-note="' + id + '"]');
				b.disabled = true;
				if (note) { note.textContent = t('cs_voice_working'); }
				api('cases/' + c.id + '/messages/' + id + '/transcribe', 'POST', {}).then(function (r) {
					if (r.ok) { return thread(view, c.id); }
					b.disabled = false;
					if (note) { note.textContent = (r.error && r.error.message) || t('cs_voice_failed'); }
				});
			});
		});
		on('cs-send', function () {
			if (!val('cs-reply')) { return; }
			act(this, 'cases/' + c.id + '/reply', { body: val('cs-reply') }, t('cs_sent'));
		});
		on('cs-m-suggest', function () {
			if (!val('cs-m-date') || !val('cs-m-time')) { return notice(view, t('cs_pick_time')); }
			act(this, 'cases/' + c.id + '/meeting', { date: val('cs-m-date'), time: val('cs-m-time') }, t('cs_meeting_suggested'));
		});
		on('cs-m-confirm', function () {
			var payload = { confirm: true };
			if (val('cs-m-date') && val('cs-m-time')) { payload.date = val('cs-m-date'); payload.time = val('cs-m-time'); }
			else if (!planned) { return notice(view, t('cs_pick_time')); }
			act(this, 'cases/' + c.id + '/meeting', payload, t('cs_meeting_confirmed'));
		});
		on('cs-e-add', function () {
			var type = val('cs-e-type');
			if (!val('cs-e-title')) { return; }
			if (type !== 'note' && !val('cs-e-date')) { return notice(view, t('cs_pick_time')); }
			var payload = { type: type, title: val('cs-e-title'), body: val('cs-e-body') || null };
			if (type !== 'note') {
				payload.date = val('cs-e-date');
				payload.time = val('cs-e-time') || '09:00';
				if (val('cs-e-rs')) { payload.remind_staff = parseInt(val('cs-e-rs'), 10); }
				if (val('cs-e-rc')) { payload.remind_customer = parseInt(val('cs-e-rc'), 10); }
			}
			act(this, 'cases/' + c.id + '/events', payload, t('cs_event_saved'));
		});
		on('cs-note-save', function () { act(this, 'cases/' + c.id + '/note', { note: val('cs-note') }, t('cs_note_saved')); });
		on('cs-close', function () {
			if (window.confirm(t('cs_close_ask'))) { act(this, 'cases/' + c.id + '/close', { note: val('cs-note') }, t('cs_closed_ok')); }
		});
		on('cs-resume', function () {
			if (window.confirm(t('cs_resume_ask'))) { act(this, 'cases/' + c.id + '/resume', { note: val('cs-note') }, t('cs_resumed')); }
		});
		on('cs-reopen', function () { act(this, 'cases/' + c.id + '/reopen', {}, t('cs_reopened')); });

		Array.prototype.forEach.call(view.querySelectorAll('[data-evs]'), function (b) {
			b.addEventListener('click', function () {
				b.disabled = true;
				api('case-events/' + b.getAttribute('data-evs') + '/status', 'POST', { status: b.getAttribute('data-to') }).then(function (r) {
					if (r.ok) { thread(view, c.id); } else { b.disabled = false; notice(view, (r.error && r.error.message) || t('error_generic')); }
				});
			});
		});
	}

	/* ---------- Agenda: what is coming up across all cases ---------- */

	function agenda(view) {
		api('cases/agenda', 'GET').then(function (res) {
			if (!res.ok) { return fail(view, res); }
			var rows = function (list) {
				return list.map(function (e) {
					var buttons = e.status === 'planned'
						? '<button class="button" data-evs="' + e.id + '" data-to="done">' + esc(t('cs_mark_done')) + '</button> <button class="button" data-evs="' + e.id + '" data-to="cancelled">' + esc(t('cancel')) + '</button> '
						: '';
					return '<tr><td>' + esc(e.date) + '<br><strong>' + esc(e.time) + '</strong></td><td>' + esc(t('ev_' + e.type)) + '</td><td>' + esc(e.title) +
						(e.body ? '<br><span class="ayla-sub">' + esc(plain(e.body)) + '</span>' : '') + '</td><td>' + esc(e.patient || '-') + '</td>' +
						'<td><span class="ayla-badge ayla-badge--quiet">' + esc(t('cs_ev_' + e.status)) + '</span></td>' +
						'<td>' + buttons + '<a class="button" href="admin.php?page=ayla-by-promyra-conversations&case=' + e.conversation_id + '">' + esc(t('cs_open_case')) + '</a></td></tr>';
				});
			};
			var head = [t('date'), t('cs_type'), t('cs_title'), t('patient'), t('status'), ''];
			var d = res.data;
			view.innerHTML = '<p class="ayla-sub">' + esc(t('cs_agenda_help')) + '</p>' +
				(d.overdue.length ? '<h3>' + esc(t('cs_overdue')) + '</h3>' + table(head, rows(d.overdue)) : '') +
				'<h3>' + esc(t('cs_upcoming')) + '</h3>' + (d.upcoming.length ? table(head, rows(d.upcoming)) : '<p class="ayla-empty">' + esc(t('cs_agenda_empty')) + '</p>');
			Array.prototype.forEach.call(view.querySelectorAll('[data-evs]'), function (b) {
				b.addEventListener('click', function () {
					b.disabled = true;
					api('case-events/' + b.getAttribute('data-evs') + '/status', 'POST', { status: b.getAttribute('data-to') }).then(function (r) {
						if (r.ok) { agenda(view); } else { b.disabled = false; notice(view, (r.error && r.error.message) || t('error_generic')); }
					});
				});
			});
		});
	}

	/* ---------- Hours editor (two ranges per day) ---------- */

	function hoursEditor(prefix, hours) {
		hours = hours || {};
		var rows = ORDER.map(function (d) {
			var r = hours[d] || [];
			var a = r[0] || ['', ''];
			var b = r[1] || ['', ''];
			var hasSecond = !!(b[0] || b[1]);
			return '<div class="ayla-hours-row" data-day="' + d + '"><span class="ayla-hours-day">' + esc(t(d)) + '</span>' +
				'<span class="ayla-hours-range"><input type="time" data-h="' + prefix + d + '-0-0" value="' + esc(a[0]) + '"> - <input type="time" data-h="' + prefix + d + '-0-1" value="' + esc(a[1]) + '"></span>' +
				'<span class="ayla-hours-range ayla-hours-second"' + (hasSecond ? '' : ' hidden') + '><input type="time" data-h="' + prefix + d + '-1-0" value="' + esc(b[0]) + '"> - <input type="time" data-h="' + prefix + d + '-1-1" value="' + esc(b[1]) + '"></span>' +
				'<button type="button" class="button-link ayla-hours-more" data-more title="' + esc(t('second_period_help')) + '"' + (hasSecond ? ' hidden' : '') + '>' + esc(t('second_period')) + '</button>' +
				'<button type="button" class="button-link" data-copy title="' + esc(t('copy_to_all_help')) + '">' + esc(t('copy_to_all')) + '</button>' +
				'<button type="button" class="button-link ayla-hours-clear" data-clear>' + esc(t('clear_day')) + '</button></div>';
		}).join('');
		return '<div class="ayla-hours" data-hours="' + prefix + '">' + rows + '<p class="ayla-sub">' + esc(t('closed_hint')) + '</p></div>';
	}

	/* One handler per editor: second period, copy to all days, clear. */
	document.addEventListener('click', function (e) {
		var button = e.target.closest ? e.target.closest('[data-more],[data-copy],[data-clear]') : null;
		if (!button) { return; }
		var row = button.closest('.ayla-hours-row');
		var box = row.closest('.ayla-hours');
		var inputs = function (r) { return r.querySelectorAll('input[type=time]'); };

		if (button.hasAttribute('data-more')) {
			setSecond(row, true);
			return;
		}
		if (button.hasAttribute('data-clear')) {
			Array.prototype.forEach.call(inputs(row), function (i) { i.value = ''; });
			setSecond(row, false);
			return;
		}

		var source = Array.prototype.map.call(inputs(row), function (i) { return i.value; });
		var showSecond = !!(source[2] || source[3]);
		Array.prototype.forEach.call(box.querySelectorAll('.ayla-hours-row'), function (other) {
			if (other === row) { return; }
			Array.prototype.forEach.call(inputs(other), function (i, n) { i.value = source[n]; });
			setSecond(other, showSecond);
		});
	});

	function setSecond(row, on) {
		row.querySelector('.ayla-hours-second').hidden = !on;
		row.querySelector('[data-more]').hidden = on;
	}

	function readHours(scope, prefix) {
		var out = {};
		ORDER.forEach(function (d) {
			var ranges = [];
			[0, 1].forEach(function (i) {
				var s = scope.querySelector('[data-h="' + prefix + d + '-' + i + '-0"]').value;
				var e = scope.querySelector('[data-h="' + prefix + d + '-' + i + '-1"]').value;
				if (s && e) { ranges.push([s, e]); }
			});
			if (ranges.length) { out[d] = ranges; }
		});
		return out;
	}

	/* Returns a message for the first day whose hours cannot be saved, or '' when all are fine. Before this, a half-filled period was dropped silently. */
	function hoursProblem(scope, prefix) {
		for (var n = 0; n < ORDER.length; n++) {
			var d = ORDER[n], ranges = [];
			for (var i = 0; i < 2; i++) {
				var s = scope.querySelector('[data-h="' + prefix + d + '-' + i + '-0"]').value;
				var e = scope.querySelector('[data-h="' + prefix + d + '-' + i + '-1"]').value;
				if ((s && !e) || (!s && e)) { return t('hours_incomplete') + ' ' + t(d); }
				if (s && e) {
					if (e <= s) { return t('hours_order') + ' ' + t(d); }
					ranges.push([s, e]);
				}
			}
			if (ranges.length === 2 && ranges[1][0] < ranges[0][1]) { return t('hours_overlap') + ' ' + t(d); }
		}
		return '';
	}

	/* Fills only the days that are still empty. Returns how many days were filled. */
	function fillHours(scope, prefix, hours) {
		var filled = 0;
		ORDER.forEach(function (d) {
			var r = hours[d];
			var row = scope.querySelector('.ayla-hours[data-hours="' + prefix + '"] [data-day="' + d + '"]');
			if (!r || !row) { return; }
			var inputs = row.querySelectorAll('input[type=time]');
			if (Array.prototype.some.call(inputs, function (i) { return i.value; })) { return; }
			var flat = [(r[0] || [])[0] || '', (r[0] || [])[1] || '', (r[1] || [])[0] || '', (r[1] || [])[1] || ''];
			Array.prototype.forEach.call(inputs, function (i, n) { i.value = flat[n]; });
			setSecond(row, !!(flat[2] || flat[3]));
			filled++;
		});
		return filled;
	}

	/* ---------- Doctors ---------- */

	function doctors(view) {
		api('doctors', 'GET').then(function (res) {
			if (!res.ok) { return fail(view, res); }
			var d = res.data;
			var rows = d.items.map(function (x) {
				return '<tr><td>' + esc(x.name) + '</td><td>' + esc(x.specialty || '-') + '</td><td>' + esc(x.appointment_duration) + '</td><td>' + (x.is_active ? '&#10003;' : '-') + '</td>' +
					'<td><button class="button" data-edit="' + x.id + '">' + esc(t('edit')) + '</button> <button class="button" data-del="' + x.id + '">' + esc(t('remove')) + '</button></td></tr>';
			});
			view.innerHTML = '<p><strong>' + esc(t('doctors_count')) + ': ' + esc(d.count) + ' ' + esc(t('of')) + ' ' + esc(d.limit) + '</strong> ' +
				'<button class="button button-primary" id="ayla-add">' + esc(t('add_doctor')) + '</button></p>' +
				table([t('name'), t('specialty'), t('duration_min'), t('active'), ''], rows) + '<div id="ayla-form"></div>';

			el('ayla-add').addEventListener('click', function () { doctorForm(view, null); });
			Array.prototype.forEach.call(view.querySelectorAll('[data-edit]'), function (b) {
				b.addEventListener('click', function () {
					var id = parseInt(b.getAttribute('data-edit'), 10);
					doctorForm(view, d.items.filter(function (i) { return i.id === id; })[0]);
				});
			});
			Array.prototype.forEach.call(view.querySelectorAll('[data-del]'), function (b) {
				b.addEventListener('click', function () {
					if (!window.confirm(t('confirm_remove'))) { return; }
					api('doctors/' + b.getAttribute('data-del'), 'DELETE').then(function (r) {
						if (r.ok) { doctors(view); } else { notice(view, (r.error && r.error.message) || t('error_generic')); }
					});
				});
			});
		});
	}

	function doctorForm(view, doc) {
		doc = doc || { name: '', specialty: '', appointment_duration: 30, buffer_minutes: 0, is_active: true, working_hours: {} };
		var box = el('ayla-form');
		box.innerHTML = '<div class="ayla-card"><h3>' + esc(doc.id ? t('edit') : t('add_doctor')) + '</h3>' +
			'<p><label>' + esc(t('name')) + '<br><input type="text" id="d-name" class="regular-text" value="' + esc(doc.name) + '"></label></p>' +
			'<p><label>' + esc(t('specialty')) + '<br><input type="text" id="d-spec" class="regular-text" value="' + esc(doc.specialty || '') + '"></label></p>' +
			'<p><label>' + esc(t('duration_min')) + '<br><input type="number" id="d-dur" min="5" max="480" value="' + esc(doc.appointment_duration) + '"></label> ' +
			'<label>' + esc(t('buffer_min')) + '<br><input type="number" id="d-buf" min="0" max="120" value="' + esc(doc.buffer_minutes) + '"></label></p>' +
			'<p><label><input type="checkbox" id="d-active"' + (doc.is_active ? ' checked' : '') + '> ' + esc(t('active')) + '</label></p>' +
			'<h4>' + esc(t('working_hours')) + '</h4>' + hoursEditor('d', doc.working_hours) +
			'<p><button class="button button-primary" id="d-save">' + esc(t('save')) + '</button> <button class="button" id="d-cancel">' + esc(t('cancel')) + '</button></p></div>';

		el('d-cancel').addEventListener('click', function () { box.innerHTML = ''; });
		el('d-save').addEventListener('click', function () {
			var problem = hoursProblem(box, 'd');
			if (problem) { return notice(box, problem); }
			var payload = {
				name: el('d-name').value, specialty: el('d-spec').value,
				appointment_duration: parseInt(el('d-dur').value, 10) || 30,
				buffer_minutes: parseInt(el('d-buf').value, 10) || 0,
				is_active: el('d-active').checked, working_hours: readHours(box, 'd')
			};
			api(doc.id ? 'doctors/' + doc.id : 'doctors', doc.id ? 'PUT' : 'POST', payload).then(function (r) {
				if (r.ok) { doctors(view); } else { notice(box, (r.error && r.error.message) || t('error_generic')); }
			});
		});
	}

	/* ---------- Business info, services, FAQs ---------- */

	/* Reads the site the plugin runs on (contact details, opening hours, FAQs). Nothing is saved by this. */
	function scanSite() {
		var body = new FormData();
		body.append('action', 'ayla_site_scan');
		body.append('nonce', D.nonce);
		return fetch(D.ajaxUrl, { method: 'POST', credentials: 'same-origin', body: body })
			.then(function (r) { return r.json(); })
			.then(function (res) { return res && res.success ? res.data : null; })
			.catch(function () { return null; });
	}

	/* Which scanned value suits a business field: by its type first, then by its name. */
	function scanKeyFor(spec) {
		var key = String(spec.key || '') + ' ' + String(spec.label || '');
		if (spec.type === 'email' || /mail/i.test(key)) { return 'email'; }
		if (/whats/i.test(key)) { return ''; }
		if (spec.type === 'tel' || /phone|tel\b|mobile|هاتف|جوال/i.test(key)) { return 'phone'; }
		if (spec.type === 'textarea' || /about|desc|intro|summary|نبذة/i.test(key)) { return 'about'; }
		if (spec.type === 'url') { return 'website'; }
		if (/web|site|company|business|name|اسم/i.test(key)) { return 'name'; }
		return '';
	}

	function business(view) {
		api('account', 'GET').then(function (res) {
			if (!res.ok) { return fail(view, res); }
			var a = res.data;
			var fields = (a.category && a.category.field_schema) || [];
			var businessFields = fields.map(function (spec) { return businessField(spec, (a.business || {})[spec.key]); }).join('');
			view.innerHTML =
				'<div class="ayla-card"><h3>' + esc((a.category && a.category.name) || t('clinic_info')) + '</h3>' +
				'<p><button type="button" class="button" id="b-fill">' + esc(t('fill_from_site')) + '</button></p>' +
				businessFields + field('b-staff', t('staff_number'), a.staff_alert_number) +
				((a.category && (a.category.wp_modules || []).indexOf('emergency') !== -1) ? field('b-emerg', t('emergency_contact'), a.emergency_contact) : '') +
				'<p><label>' + esc(t('days_off')) + '<br><textarea id="b-off" rows="3" class="large-text" dir="ltr">' + esc((a.days_off || []).join('\n')) + '</textarea></label></p>' +
				'<h4>' + esc(t('working_hours')) + '</h4>' + hoursEditor('b', a.hours) +
				'<p><button class="button button-primary" id="b-save">' + esc(t('save')) + '</button></p></div>';

			el('b-fill').addEventListener('click', function () {
				var button = el('b-fill');
				button.disabled = true;
				button.textContent = t('scanning');
				scanSite().then(function (data) {
					button.disabled = false;
					button.textContent = t('fill_from_site');
					if (!data) { return notice(view, t('error_generic')); }

					var filled = [];
					fields.forEach(function (spec) {
						var target = scanKeyFor(spec), input = el('b-field-' + spec.key);
						if (target && input && !input.value.trim() && data.business && data.business[target]) {
							input.value = data.business[target];
							filled.push(spec.label || spec.key);
						}
					});
					var days = fillHours(view, 'b', data.hours || {});
					if (days) { filled.push(t('working_hours') + ' (' + days + ')'); }

					notice(view, filled.length ? t('filled_review').replace('%s', filled.join(', ')) : t('nothing_to_fill'), filled.length ? 'success' : 'info');
				});
			});

			el('b-save').addEventListener('click', function () {
				var problem = hoursProblem(view, 'b');
				if (problem) { return notice(view, problem); }
				var off = el('b-off').value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
				var business = {};
				fields.forEach(function (spec) { business[spec.key] = el('b-field-' + spec.key).value; });
				api('account', 'PUT', {
					business: business, staff_alert_number: el('b-staff').value,
					emergency_contact: el('b-emerg') ? el('b-emerg').value : '',
					days_off: off, hours: readHours(view, 'b')
				}).then(function (r) {
					notice(view, r.ok ? t('saved') : ((r.error && r.error.message) || t('error_generic')), r.ok ? 'success' : 'error');
				});
			});
		});
	}

	function services(view) {
		view.innerHTML = '<div class="ayla-card" id="ayla-packages"></div><div class="ayla-card" id="ayla-services"></div>';
		api('account', 'GET').then(function (res) {
			if (!res.ok) { return fail(view, res); }
			var locked = res.data.locks && res.data.locks.prices;
			listPackages(locked);
			listServices(locked);
		});
	}

	/* ---------- Packages and prices ---------- */

	var pkItems = [];

	function pkPrice(p) {
		if (p.price === null || p.price === undefined || p.price === '') { return p.price_type === 'custom' ? t('pk_type_custom') : ''; }
		var money = Number(p.price).toLocaleString('en-US', { maximumFractionDigits: 2 }) + (p.currency ? ' ' + p.currency : '');
		if (p.price_type === 'monthly') { return money + ' / ' + t('pk_type_monthly'); }
		if (p.price_type === 'yearly') { return money + ' / ' + t('pk_type_yearly'); }
		if (p.price_type === 'from') { return t('pk_type_from') + ' ' + money; }
		return money;
	}

	function pkError(r) { return (r && r.error && r.error.message) || t('error_generic'); }

	function listPackages(locked) {
		var box = el('ayla-packages');
		api('packages', 'GET').then(function (res) {
			if (!res.ok) { return fail(box, res); }
			pkItems = res.data.items;
			var groups = [], index = {};
			pkItems.forEach(function (p) {
				var key = (p.lang || '') + '|' + p.category;
				if (!(key in index)) { index[key] = groups.length; groups.push({ lang: p.lang, category: p.category, items: [] }); }
				groups[index[key]].items.push(p);
			});

			var html = '<h3>' + esc(t('pk_title')) + '</h3><p class="ayla-sub">' + esc(t('pk_help')) + '</p>';
			if (locked) {
				html += '<p class="ayla-sub">' + esc(t('prices_locked')) + '</p>';
			} else {
				html += '<p><button type="button" class="button button-primary" id="pk-read">' + esc(t('pk_read')) + '</button> <button type="button" class="button" id="pk-add">' + esc(t('pk_add')) + '</button></p><div id="pk-read-box"></div><div id="pk-form"></div>';
			}
			if (!groups.length) { html += '<p class="ayla-empty">' + esc(t('pk_none')) + '</p>'; }
			groups.forEach(function (g) {
				var rows = g.items.map(function (p) {
					return '<tr><td><strong>' + esc(p.name) + '</strong>' + (p.commitment ? '<br><span class="ayla-sub">' + esc(p.commitment) + '</span>' : '') + '</td>' +
						'<td>' + esc(pkPrice(p)) + (p.price_note ? '<br><span class="ayla-sub">' + esc(p.price_note) + '</span>' : '') + '</td>' +
						'<td>' + (p.features.length ? esc(p.features.length) + ' ' + esc(t('pk_features_count')) : '-') + '</td>' +
						'<td>' + (p.order_url ? '<a href="' + esc(p.order_url) + '" target="_blank" rel="noopener noreferrer">&#8599;</a>' : '-') + '</td>' +
						'<td>' + (locked ? '' : '<button class="button" data-pedit="' + p.id + '">' + esc(t('edit')) + '</button> <button class="button" data-pdel="' + p.id + '">' + esc(t('remove')) + '</button>') + '</td></tr>';
				});
				html += '<h4 class="ayla-pk-cat">' + esc(g.category) + (g.lang ? ' <span class="ayla-badge">' + esc(g.lang.toUpperCase()) + '</span>' : '') + '</h4>' +
					table([t('pk_name'), t('pk_price'), t('pk_features_col'), t('pk_order_url'), ''], rows);
			});
			box.innerHTML = html;
			if (locked) { return; }

			el('pk-add').addEventListener('click', function () { pkForm(null, locked); });
			el('pk-read').addEventListener('click', function () { pkRead(locked); });
			Array.prototype.forEach.call(box.querySelectorAll('[data-pedit]'), function (b) {
				b.addEventListener('click', function () {
					var id = parseInt(b.getAttribute('data-pedit'), 10);
					pkForm(pkItems.filter(function (p) { return p.id === id; })[0], locked);
				});
			});
			Array.prototype.forEach.call(box.querySelectorAll('[data-pdel]'), function (b) {
				b.addEventListener('click', function () {
					if (!window.confirm(t('confirm_remove'))) { return; }
					api('packages/' + b.getAttribute('data-pdel'), 'DELETE').then(function (r) {
						if (r.ok) { listPackages(locked); } else { notice(box, pkError(r)); }
					});
				});
			});
		});
	}

	function pkForm(p, locked) {
		p = p || { category: '', name: '', price: '', currency: pkItems.length ? (pkItems[0].currency || '') : '', price_type: 'monthly', price_note: '', commitment: '', features: [], order_url: '', lang: '', is_active: true };
		var box = el('pk-form');
		var cats = {};
		pkItems.forEach(function (x) { cats[x.category] = true; });
		var types = ['monthly', 'yearly', 'one_time', 'from', 'custom'].map(function (k) {
			return '<option value="' + k + '"' + (p.price_type === k ? ' selected' : '') + '>' + esc(t('pk_type_' + k)) + '</option>';
		}).join('');
		var langs = [['', 'pk_lang_any'], ['ar', 'pk_lang_ar'], ['en', 'pk_lang_en']].map(function (x) {
			return '<option value="' + x[0] + '"' + ((p.lang || '') === x[0] ? ' selected' : '') + '>' + esc(t(x[1])) + '</option>';
		}).join('');
		box.innerHTML = '<div class="ayla-import"><h4>' + esc(p.id ? t('edit') : t('pk_add')) + '</h4>' +
			'<p><label>' + esc(t('pk_category')) + '<br><input type="text" id="pk-category" class="regular-text" list="pk-cats" value="' + esc(p.category) + '"></label>' +
			'<datalist id="pk-cats">' + Object.keys(cats).map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></p>' +
			'<p><label>' + esc(t('pk_name')) + '<br><input type="text" id="pk-name" class="regular-text" value="' + esc(p.name) + '"></label></p>' +
			'<p><label>' + esc(t('pk_price')) + '<br><input type="number" id="pk-price" min="0" step="0.01" style="width:140px" value="' + esc(p.price === null ? '' : p.price) + '"></label> ' +
			'<label>' + esc(t('pk_currency')) + '<br><input type="text" id="pk-currency" maxlength="3" style="width:80px" value="' + esc(p.currency || '') + '"></label> ' +
			'<label>' + esc(t('pk_type')) + '<br><select id="pk-type">' + types + '</select></label></p>' +
			'<p><label>' + esc(t('pk_note')) + '<br><input type="text" id="pk-note" class="large-text" value="' + esc(p.price_note || '') + '"></label></p>' +
			'<p><label>' + esc(t('pk_commitment')) + '<br><input type="text" id="pk-commit" class="large-text" value="' + esc(p.commitment || '') + '"></label></p>' +
			'<p><label>' + esc(t('pk_features')) + '<br><textarea id="pk-features" rows="7" class="large-text">' + esc((p.features || []).join('\n')) + '</textarea></label></p>' +
			'<p><label>' + esc(t('pk_order_url')) + '<br><input type="url" id="pk-order" class="large-text" dir="ltr" placeholder="https://" value="' + esc(p.order_url || '') + '"></label></p>' +
			'<p><label>' + esc(t('pk_language')) + '<br><select id="pk-lang">' + langs + '</select></label> ' +
			'<label><input type="checkbox" id="pk-active"' + (p.is_active ? ' checked' : '') + '> ' + esc(t('active')) + '</label></p>' +
			'<p><button type="button" class="button button-primary" id="pk-save">' + esc(t('save')) + '</button> <button type="button" class="button" id="pk-cancel-form">' + esc(t('cancel')) + '</button></p></div>';

		el('pk-cancel-form').addEventListener('click', function () { box.innerHTML = ''; });
		el('pk-save').addEventListener('click', function () {
			var price = el('pk-price').value;
			var payload = {
				category: el('pk-category').value, name: el('pk-name').value,
				price: price === '' ? null : price, currency: el('pk-currency').value || null, price_type: el('pk-type').value,
				price_note: el('pk-note').value || null, commitment: el('pk-commit').value || null,
				features: el('pk-features').value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean),
				order_url: el('pk-order').value || null, lang: el('pk-lang').value || null, is_active: el('pk-active').checked
			};
			api(p.id ? 'packages/' + p.id : 'packages', p.id ? 'PUT' : 'POST', payload).then(function (r) {
				if (r.ok) { listPackages(locked); } else { notice(box, pkError(r)); }
			});
		});
	}

	/* Reads one page of the site: the plugin fetches the page text, the service finds the packages in it with the AI model,
	   and the owner reviews the draft before anything is saved. */
	function pkRead(locked) {
		var box = el('pk-read-box');
		box.innerHTML = '<div class="ayla-import"><p>' + esc(t('loading')) + '</p></div>';
		var form = new FormData();
		form.append('action', 'ayla_price_pages');
		form.append('nonce', D.nonce);
		fetch(D.ajaxUrl, { method: 'POST', credentials: 'same-origin', body: form })
			.then(function (r) { return r.json(); })
			.catch(function () { return null; })
			.then(function (res) {
				var pages = (res && res.success && res.data.pages) || [];
				var options = pages.map(function (p) {
					return '<option value="' + esc(p.url) + '">' + esc(p.title) + (p.lang ? ' (' + esc(p.lang) + ')' : '') + '</option>';
				}).join('');
				box.innerHTML = '<div class="ayla-import">' +
					'<p><label>' + esc(t('pk_pick_page')) + '<br><select id="pk-page">' + options + '</select></label></p>' +
					'<p><label>' + esc(t('pk_or_url')) + '<br><input type="url" id="pk-url" class="regular-text" dir="ltr" placeholder="https://"></label></p>' +
					'<p><button type="button" class="button button-primary" id="pk-go">' + esc(t('pk_read_go')) + '</button> <button type="button" class="button" id="pk-cancel">' + esc(t('cancel')) + '</button></p>' +
					'<div id="pk-progress"></div></div>';
				el('pk-cancel').addEventListener('click', function () { box.innerHTML = ''; });
				el('pk-go').addEventListener('click', function () {
					var url = el('pk-url').value.trim() || el('pk-page').value;
					if (!url) { return; }
					var progress = el('pk-progress');
					el('pk-go').disabled = true;
					progress.innerHTML = '<p class="ayla-sub">' + esc(t('pk_reading')) + '</p>';
					var fail_ = function (message) { el('pk-go').disabled = false; progress.innerHTML = ''; notice(box, message); };

					var body = new FormData();
					body.append('action', 'ayla_page_text');
					body.append('nonce', D.nonce);
					body.append('url', url);
					fetch(D.ajaxUrl, { method: 'POST', credentials: 'same-origin', body: body })
						.then(function (r) { return r.json(); })
						.catch(function () { return null; })
						.then(function (page) {
							if (!page || !page.success) { return fail_((page && page.data && page.data.message) || t('pk_page_unreadable')); }
							api('packages/extract', 'POST', { text: page.data.text, url: page.data.url }).then(function (start) {
								if (!start.ok) { return fail_(pkError(start)); }
								var token = start.data.token;
								var check = function (n) {
									api('packages/extract/' + token, 'GET').then(function (r) {
										if (!r.ok) { return fail_(pkError(r)); }
										if (r.data.status === 'running') {
											if (n > 90) { return fail_(t('pk_extract_failed')); }
											return setTimeout(function () { check(n + 1); }, 3000);
										}
										if (r.data.status !== 'done') { return fail_(r.data.message || t('pk_extract_failed')); }
										pkDraft(box, page.data.url, r.data, locked);
									});
								};
								check(0);
							});
						});
				});
			});
	}

	function pkDraft(box, url, draft, locked) {
		var items = draft.packages || [];
		if (!items.length) { box.innerHTML = '<div class="ayla-import"><p>' + esc(t('pk_none_found')) + '</p></div>'; return; }
		var replaced = pkItems.filter(function (p) { return p.source_url === url; }).length;
		var last = null;
		var rows = items.map(function (p, i) {
			var head = p.category !== last ? '<h4 class="ayla-pk-cat">' + esc(p.category) + '</h4>' : '';
			last = p.category;
			return head + '<label class="ayla-import-item"><input type="checkbox" data-i="' + i + '" checked> <strong>' + esc(p.name) + '</strong> <span class="ayla-sub">' + esc(pkPrice(p)) +
				(p.features.length ? ' / ' + esc(p.features.length) + ' ' + esc(t('pk_features_count')) : '') + (p.order_url ? ' / ' + esc(t('pk_order_url')) + ' &#10003;' : '') + '</span></label>';
		}).join('');
		box.innerHTML = '<div class="ayla-import"><p>' + esc(t('pk_found')) + '</p>' +
			(replaced ? '<p class="ayla-sub">' + esc(t('pk_replace_note').replace('%d', replaced)) + '</p>' : '') + rows +
			'<p><button type="button" class="button button-primary" id="pk-save-draft">' + esc(t('pk_save_selected')) + '</button> <button type="button" class="button" id="pk-cancel-draft">' + esc(t('cancel')) + '</button></p></div>';

		el('pk-cancel-draft').addEventListener('click', function () { box.innerHTML = ''; });
		el('pk-save-draft').addEventListener('click', function () {
			var picked = Array.prototype.filter.call(box.querySelectorAll('input[data-i]'), function (c) { return c.checked; })
				.map(function (c) { return items[parseInt(c.getAttribute('data-i'), 10)]; });
			if (!picked.length) { return; }
			el('pk-save-draft').disabled = true;
			api('packages/import', 'POST', { lang: draft.lang, source_url: url, packages: picked }).then(function (r) {
				if (!r.ok) { el('pk-save-draft').disabled = false; return notice(box, pkError(r)); }
				listPackages(locked);
				notice(el('ayla-view'), t('pk_saved') + ': ' + r.data.imported, 'success');
			});
		});
	}

	function faqs(view) {
		view.innerHTML = '<div class="ayla-card" id="ayla-faqs"></div>';
		listFaqs();
	}

	function field(id, label, value) {
		return '<p><label>' + esc(label) + '<br><input type="text" id="' + id + '" class="regular-text" value="' + esc(value || '') + '"></label></p>';
	}

	function businessField(spec, value) {
		var type = ['text', 'email', 'tel', 'url', 'textarea'].indexOf(spec.type) !== -1 ? spec.type : 'text';
		var id = 'b-field-' + spec.key;
		if (type === 'textarea') {
			return '<p><label>' + esc(spec.label) + '<br><textarea id="' + esc(id) + '" rows="3" class="large-text">' + esc(value || '') + '</textarea></label></p>';
		}
		return '<p><label>' + esc(spec.label) + '<br><input type="' + esc(type) + '" id="' + esc(id) + '" class="regular-text" value="' + esc(value || '') + '"></label></p>';
	}

	function listServices(locked) {
		var box = el('ayla-services');
		api('services', 'GET').then(function (res) {
			if (!res.ok) { return fail(box, res); }
			var rows = res.data.items.map(function (s) {
				return '<tr><td>' + esc(s.name) + '</td><td>' + esc(s.price === null ? '-' : s.price) + ' ' + esc(s.currency || '') + '</td><td>' + esc(s.duration_minutes || '-') + '</td>' +
					'<td>' + (locked ? '' : '<button class="button" data-sdel="' + s.id + '">' + esc(t('remove')) + '</button>') + '</td></tr>';
			});
			var form = locked ? '<p class="ayla-sub">' + esc(t('prices_locked')) + '</p>' :
				'<p><input type="text" id="s-name" placeholder="' + esc(t('name')) + '"> <input type="number" step="0.01" min="0" id="s-price" placeholder="' + esc(t('price')) + '" style="width:110px"> ' +
				'<input type="text" id="s-cur" maxlength="3" placeholder="' + esc(t('currency')) + '" style="width:70px"> <input type="number" min="5" id="s-dur" placeholder="' + esc(t('duration_min')) + '" style="width:130px"> ' +
				'<button class="button button-primary" id="s-add">' + esc(t('add_service')) + '</button></p>';
			box.innerHTML = '<h3>' + esc(t('pk_other_services')) + '</h3>' + table([t('name'), t('price'), t('duration_min'), ''], rows) + form;

			if (!locked) {
				el('s-add').addEventListener('click', function () {
					var price = el('s-price').value;
					api('services', 'POST', {
						name: el('s-name').value, price: price === '' ? null : price, currency: el('s-cur').value || null,
						duration_minutes: el('s-dur').value ? parseInt(el('s-dur').value, 10) : null
					}).then(function (r) { if (r.ok) { listServices(locked); } else { notice(box, (r.error && r.error.message) || t('error_generic')); } });
				});
				Array.prototype.forEach.call(box.querySelectorAll('[data-sdel]'), function (b) {
					b.addEventListener('click', function () {
						if (!window.confirm(t('confirm_remove'))) { return; }
						api('services/' + b.getAttribute('data-sdel'), 'DELETE').then(function () { listServices(locked); });
					});
				});
			}
		});
	}

	function listFaqs() {
		var box = el('ayla-faqs');
		api('faqs', 'GET').then(function (res) {
			if (!res.ok) { return fail(box, res); }
			var existing = res.data.items.map(function (f) { return String(f.question).trim().toLowerCase(); });
			var rows = res.data.items.map(function (f) {
				return '<tr><td>' + esc(f.question) + '</td><td>' + esc(f.answer) + '</td><td><button class="button" data-fdel="' + f.id + '">' + esc(t('remove')) + '</button></td></tr>';
			});
			box.innerHTML =
				'<p><button type="button" class="button" id="f-import">' + esc(t('import_faqs')) + '</button></p><div id="f-import-box"></div>' +
				table([t('question'), t('answer'), ''], rows) +
				'<p><input type="text" id="f-q" class="regular-text" placeholder="' + esc(t('question')) + '"></p>' +
				'<p><textarea id="f-a" rows="2" class="large-text" placeholder="' + esc(t('answer')) + '"></textarea></p>' +
				'<p><button class="button button-primary" id="f-add">' + esc(t('add_faq')) + '</button></p>';

			el('f-import').addEventListener('click', function () {
				var button = el('f-import');
				button.disabled = true;
				button.textContent = t('scanning');
				scanSite().then(function (data) {
					button.disabled = false;
					button.textContent = t('import_faqs');
					if (!data) { return notice(box, t('error_generic')); }
					var fresh = (data.faqs || []).filter(function (f) { return existing.indexOf(String(f.question).trim().toLowerCase()) === -1; });
					if (!fresh.length) { return notice(box, (data.faqs || []).length ? t('faqs_all_exist') : t('faqs_none'), 'info'); }
					importFaqs(box, fresh, listFaqs);
				});
			});

			el('f-add').addEventListener('click', function () {
				api('faqs', 'POST', { question: el('f-q').value, answer: el('f-a').value }).then(function (r) {
					if (r.ok) { listFaqs(); } else { notice(box, (r.error && r.error.message) || t('error_generic')); }
				});
			});
			Array.prototype.forEach.call(box.querySelectorAll('[data-fdel]'), function (b) {
				b.addEventListener('click', function () {
					if (!window.confirm(t('confirm_remove'))) { return; }
					api('faqs/' + b.getAttribute('data-fdel'), 'DELETE').then(function () { listFaqs(); });
				});
			});
		});
	}

	/* Shows the questions found on the site with a checkbox each; nothing is added until the owner confirms. */
	function importFaqs(box, items, done) {
		var target = el('f-import-box');
		target.innerHTML = '<div class="ayla-import"><h4>' + esc(t('faqs_found')) + ' (' + items.length + ')</h4>' +
			items.map(function (f, i) {
				return '<label class="ayla-import-item"><input type="checkbox" data-i="' + i + '" checked> <strong>' + esc(f.question) + '</strong><br><span class="ayla-sub">' + esc(f.answer.length > 160 ? f.answer.slice(0, 160) + '...' : f.answer) + '</span></label>';
			}).join('') +
			'<p><button type="button" class="button button-primary" id="f-import-go">' + esc(t('import_selected')) + '</button> <button type="button" class="button" id="f-import-cancel">' + esc(t('cancel')) + '</button></p></div>';

		el('f-import-cancel').addEventListener('click', function () { target.innerHTML = ''; });
		el('f-import-go').addEventListener('click', function () {
			var picked = Array.prototype.filter.call(target.querySelectorAll('input[data-i]'), function (c) { return c.checked; })
				.map(function (c) { return items[parseInt(c.getAttribute('data-i'), 10)]; });
			if (!picked.length) { return; }
			el('f-import-go').disabled = true;

			var added = 0, failed = '';
			// One at a time, so the service is not hit with dozens of requests at once.
			picked.reduce(function (chain, f) {
				return chain.then(function () {
					return api('faqs', 'POST', { question: f.question, answer: f.answer }).then(function (r) {
						if (r.ok) { added++; } else if (!failed) { failed = (r.error && r.error.message) || t('error_generic'); }
					});
				});
			}, Promise.resolve()).then(function () {
				done();
				var view = el('ayla-view');
				notice(view, t('faqs_imported') + ': ' + added + (failed ? ' (' + failed + ')' : ''), failed ? 'warning' : 'success');
			});
		});
	}

	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
