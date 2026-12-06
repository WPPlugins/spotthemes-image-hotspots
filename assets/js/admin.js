/* SpotThemes Image Hotspots: builder. Click to add, drag to move, edit in the side panel. */
(function () {
	'use strict';
	var A = window.SpotThemesHsAdmin, T = A.i18n;
	var ta = document.getElementById('spotthemes-hs-data');
	var root = document.getElementById('spotthemes-builder');
	if (!ta || !root) { return; }

	var st;
	try { st = JSON.parse(ta.value); } catch (e) { st = {}; }
	st.image_id = st.image_id || 0;
	st.theme = st.theme || 'light';
	st.spots = Array.isArray(st.spots) ? st.spots : [];
	var img = A.image, sel = -1, frame = null;

	function sync() { ta.value = JSON.stringify(st); }
	/* Add-ons add builder panels: window.SpotThemesHsBuilderAddons = [{ top, side, spot, preview, newSpot, name }]. */
	var H = {};
	function addon(name) {
		var args = Array.prototype.slice.call(arguments, 1);
		(window.SpotThemesHsBuilderAddons || []).forEach(function (a) {
			if (typeof a[name] === 'function') { try { a[name].apply(null, args.concat([H])); } catch (err) { if (window.console) { window.console.error(err); } } }
		});
	}
	/* First answer an add-on gives (null when none). */
	function ask(name) {
		var args = Array.prototype.slice.call(arguments, 1), out = null;
		(window.SpotThemesHsBuilderAddons || []).some(function (a) {
			if (typeof a[name] !== 'function') { return false; }
			try { out = a[name].apply(null, args.concat([H])); } catch (err) { out = null; }
			return out != null;
		});
		return out;
	}
	function el(tag, attrs, kids) {
		var e = document.createElement(tag);
		Object.keys(attrs || {}).forEach(function (k) {
			var v = attrs[k];
			if (k === 'text') { e.textContent = v; } else if (k === 'class') { e.className = v; } else if (k.indexOf('on') === 0) { e.addEventListener(k.slice(2), v); } else if (v === true) { e.setAttribute(k, ''); } else if (v !== false && v != null) { e.setAttribute(k, v); }
		});
		(kids || []).forEach(function (c) { if (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); } });
		return e;
	}
	function btn(text, cls, fn, label) { return el('button', { type: 'button', class: 'button ' + (cls || ''), text: text, onclick: fn, 'aria-label': label || null }); }
	function noEnter(e) { if (e.key === 'Enter') { e.preventDefault(); } }
	function field(label, input) { return el('label', { class: 'spotthemes-b-field' }, [el('span', { text: label }), input]); }
	function pad(n) { return String(n).padStart(2, '0'); }
	function name(s) { return s.title || ask('name', s) || T.untitled; }

	root.textContent = '';
	var top = el('div', { class: 'spotthemes-b-top' });
	var main = el('div', { class: 'spotthemes-b-main' });
	var prev = el('div', { class: 'spotthemes-b-preview' });
	var side = el('div', { class: 'spotthemes-b-side' });
	main.appendChild(prev); main.appendChild(side);
	root.appendChild(top); root.appendChild(main);

	function drawTop() {
		top.textContent = '';
		top.appendChild(btn(st.image_id ? T.replace : T.choose, st.image_id ? '' : 'button-primary', pick));
		addon('top', top, st);
	}

	function pick() {
		if (!window.wp || !wp.media) { return; }
		if (!frame) {
			frame = wp.media({ title: T.choose, button: { text: T.useImage }, library: { type: 'image' }, multiple: false });
			frame.on('select', function () {
				var a = frame.state().get('selection').first().toJSON();
				var size = (a.sizes && (a.sizes.large || a.sizes.full)) || a;
				st.image_id = a.id;
				img = { url: size.url, w: size.width, h: size.height };
				sync(); drawTop(); draw(); panel();
			});
		}
		frame.open();
	}

	/* ---------- stage ---------- */
	var stage = null;
	function draw() {
		prev.textContent = '';
		prev.className = 'spotthemes-b-preview spotthemes-hs spotthemes-t-' + st.theme.replace(/[^a-z0-9_-]/g, '') + ' is-ready';
		if (!st.image_id || !img) {
			prev.appendChild(el('div', { class: 'spotthemes-b-empty' }, [el('p', { text: T.noImage }), btn(T.choose, 'button-primary', pick)]));
			return;
		}
		stage = el('div', { class: 'spotthemes-hs-stage spotthemes-b-stage' });
		var im = el('img', { class: 'spotthemes-hs-img', src: img.url, alt: '', draggable: 'false' });
		if (img.w && img.h) { im.width = img.w; im.height = img.h; }
		stage.appendChild(im);
		st.spots.forEach(function (s, i) {
			var d = el('button', { type: 'button', class: 'spotthemes-hs-dot' + (i === sel ? ' is-on' : ''), style: 'left:' + s.x + '%;top:' + s.y + '%', 'aria-label': s.title || ask('name', s) || T.untitled + ' ' + (i + 1) }, [el('span', { class: 'spotthemes-b-num', text: String(i + 1) })]);
			d.dataset.i = i;
			stage.appendChild(d);
		});
		prev.appendChild(stage);
		prev.appendChild(el('p', { class: 'spotthemes-b-hint', text: T.hint }));
		addon('preview', prev, st);
		bindStage();
	}

	function focusDot(i) {
		var d = stage && stage.querySelector('.spotthemes-hs-dot[data-i="' + i + '"]');
		if (d) { d.focus({ preventScroll: true }); }
	}

	function pct(e) {
		var r = stage.getBoundingClientRect();
		return {
			x: Math.round(Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)) * 100) / 100,
			y: Math.round(Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100)) * 100) / 100
		};
	}

	var justUp = false; // A click fires right after pointerup; never turn a drag/select into a new dot.
	function bindStage() {
		var drag = null;
		stage.addEventListener('pointerdown', function (e) {
			var dot = e.target.closest('.spotthemes-hs-dot');
			if (!dot) { return; }
			e.preventDefault();
			drag = { i: +dot.dataset.i, el: dot, x: e.clientX, y: e.clientY, moved: false };
			dot.setPointerCapture(e.pointerId);
		});
		stage.addEventListener('pointermove', function (e) {
			if (!drag) { return; }
			if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) { return; }
			drag.moved = true;
			var p = pct(e);
			st.spots[drag.i].x = p.x; st.spots[drag.i].y = p.y;
			drag.el.style.left = p.x + '%'; drag.el.style.top = p.y + '%';
		});
		stage.addEventListener('pointerup', function () {
			if (!drag) { return; }
			var d = drag; drag = null;
			justUp = true;
			setTimeout(function () { justUp = false; }, 0);
			sel = d.i;
			sync(); draw(); panel(); focusDot(sel);
		});
		stage.addEventListener('click', function (e) {
			// Add-ons may use clicks themselves (H.busy).
			if (justUp || e.target.closest('.spotthemes-hs-dot') || (H.busy && H.busy(e))) { return; }
			var p = pct(e);
			st.spots.push({ x: p.x, y: p.y, title: '', html: '', url: '' });
			addon('newSpot', st.spots[st.spots.length - 1]);
			sel = st.spots.length - 1;
			sync(); draw(); panel();
		});
		stage.addEventListener('keydown', function (e) {
			var dot = e.target.closest('.spotthemes-hs-dot');
			if (!dot) { return; }
			if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel = +dot.dataset.i; draw(); panel(); focusDot(sel); return; }
			var i = +dot.dataset.i, s = st.spots[i], step = e.shiftKey ? 2 : 0.5, moved = true;
			if (e.key === 'ArrowLeft') { s.x = Math.max(0, s.x - step); } else if (e.key === 'ArrowRight') { s.x = Math.min(100, s.x + step); } else if (e.key === 'ArrowUp') { s.y = Math.max(0, s.y - step); } else if (e.key === 'ArrowDown') { s.y = Math.min(100, s.y + step); } else { moved = false; }
			if (moved) {
				e.preventDefault();
				s.x = Math.round(s.x * 100) / 100; s.y = Math.round(s.y * 100) / 100;
				dot.style.left = s.x + '%'; dot.style.top = s.y + '%';
				sync();
			}
		});
	}

	/* ---------- side panel ---------- */
	function panel() {
		side.textContent = '';
		if (sel >= 0 && st.spots[sel]) { return editPanel(sel); }
		sel = -1;
		side.appendChild(el('h3', { text: T.dots + ' · ' + st.spots.length }));
		if (!st.spots.length) { side.appendChild(el('p', { class: 'description', text: T.noDots })); }
		addon('side', side, st);
		if (!st.spots.length) { return; }
		var ol = el('ol', { class: 'spotthemes-b-list' });
		st.spots.forEach(function (s, i) {
			ol.appendChild(el('li', {}, [el('button', { type: 'button', class: 'spotthemes-b-row', onclick: function () { sel = i; draw(); panel(); } }, [
				el('span', { class: 'n', text: pad(i + 1) }), el('span', { class: 'x', text: name(s) })
			])]));
		});
		side.appendChild(ol);
	}

	function text(label, value, set, multi) {
		var i = multi ? el('textarea', { rows: 4, class: 'widefat' }) : el('input', { type: 'text', class: 'widefat', onkeydown: noEnter });
		i.value = value || '';
		i.addEventListener('input', function () { set(i.value); sync(); });
		return field(label, i);
	}

	function editPanel(i) {
		var s = st.spots[i];
		side.appendChild(el('h3', { text: T.dots + ' · ' + pad(i + 1) }));
		side.appendChild(text(T.title, s.title, function (v) { s.title = v; }));
		side.appendChild(text(T.popup, s.html, function (v) { s.html = v; }, true));
		side.appendChild(text(T.link, s.url, function (v) { s.url = v; }));
		addon('spot', side, s, i);
		function move(to) {
			if (to < 0 || to >= st.spots.length) { return; }
			st.spots.splice(to, 0, st.spots.splice(i, 1)[0]);
			sel = to; sync(); draw(); panel();
		}
		side.appendChild(el('div', { class: 'spotthemes-b-actions' }, [
			btn(T.done, 'button-primary', function () { sel = -1; draw(); panel(); }),
			btn('↑', '', function () { move(i - 1); }, T.up),
			btn('↓', '', function () { move(i + 1); }, T.down),
			btn(T.delete, 'button-link-delete', function () { st.spots.splice(i, 1); sel = -1; sync(); draw(); panel(); })
		]));
	}

	H.el = el; H.field = field; H.text = text; H.btn = btn; H.noEnter = noEnter; H.sync = sync; H.draw = draw; H.panel = panel; H.drawTop = drawTop; H.T = T; H.A = A;
	H.state = function () { return st; };
	H.stage = function () { return stage; };
	H.select = function (i) { sel = i; draw(); panel(); };
	H.image = function () { return img; };
	H.setImage = function (v) { img = v; };
	function start() { drawTop(); draw(); panel(); sync(); }
	// Wait until every footer script (including add-ons) has loaded.
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
