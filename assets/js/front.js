/* SpotThemes Image Hotspots: front-end. Vanilla JS, no dependencies.
 * Dots are real links to the card list (works without JS). With JS, a card opens next to the dot
 * (below the image on phones), closes with Esc / outside click, and keeps focus order sane. */
(function () {
	'use strict';

	function mount(fig) {
		if (fig.classList.contains('is-ready')) { return; }
		var t = {};
		try { t = JSON.parse(fig.getAttribute('data-spotthemes-hs')) || {}; } catch (e) { /* defaults */ }
		var stage = fig.querySelector('.spotthemes-hs-stage');
		var card = fig.querySelector('.spotthemes-hs-card');
		var dots = fig.querySelectorAll('.spotthemes-hs-dot');
		var items = fig.querySelectorAll('.spotthemes-hs-item');
		if (!stage || !card) { return; }
		fig.classList.add('is-ready');
		var open = -1;
		// An add-on may show the details somewhere else on the page (api.detailsElsewhere()); then no card opens on the image.
		var nocard = false;
		var phone = window.matchMedia ? window.matchMedia('(max-width: 640px)') : { matches: false };

		function place() {
			if (open < 0) { return; }
			if (phone.matches) { card.style.left = ''; card.style.top = ''; return; }
			var d = dots[open], W = stage.clientWidth, H = stage.clientHeight;
			var x = d.offsetLeft, y = d.offsetTop, cw = card.offsetWidth, ch = card.offsetHeight, gap = 48; // Design 01 spacing.
			var left = x + gap;
			if (left + cw > W - 8) { left = x - gap - cw; }
			if (left < 8) { left = Math.max(8, Math.min(W - cw - 8, x - cw / 2)); }
			var top = y - ch - 20; // Design 01: card sits above and to the side of the dot.
			if (top < 8) { top = y - ch / 2; }
			top = Math.max(8, Math.min(top, H - ch - 8));
			if (ch > H - 16) { top = 8; }
			card.style.left = left + 'px';
			card.style.top = top + 'px';
		}

		function show(i, focusCard) {
			if (nocard) {
				if (open >= 0) { setDot(open, false); }
				open = i;
				setDot(i, true);
				fig.dispatchEvent(new CustomEvent('spotthemes:hotspot', { bubbles: true, detail: { index: i, focus: !!focusCard } }));
				return;
			}
			if (open === i) { hide(true); return; }
			if (open >= 0) { setDot(open, false); }
			open = i;
			card.textContent = '';
			var src = items[i];
			if (src) {
				for (var k = 0; k < src.childNodes.length; k++) { card.appendChild(src.childNodes[k].cloneNode(true)); }
			}
			var x = document.createElement('button');
			x.type = 'button';
			x.className = 'spotthemes-hs-x';
			x.setAttribute('aria-label', t.close || 'Close');
			x.textContent = '×';
			x.addEventListener('click', function () { hide(true); });
			card.appendChild(x);
			card.setAttribute('aria-label', dots[i].getAttribute('aria-label') || '');
			card.hidden = false;
			setDot(i, true);
			place();
			if (focusCard) {
				var f = card.querySelector('a,button:not(.spotthemes-hs-x)') || x;
				f.focus({ preventScroll: true });
			}
			if (phone.matches && card.getBoundingClientRect().bottom > window.innerHeight) {
				card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
			}
			fig.dispatchEvent(new CustomEvent('spotthemes:hotspot', { bubbles: true, detail: { index: i } }));
		}

		function hide(refocus) {
			if (open < 0 || nocard) { return; }
			var d = dots[open];
			setDot(open, false);
			open = -1;
			card.hidden = true;
			card.textContent = '';
			if (refocus && d) { d.focus({ preventScroll: true }); }
			fig.dispatchEvent(new CustomEvent('spotthemes:hotspot-close', { bubbles: true }));
		}

		function setDot(i, on) {
			dots[i].classList.toggle('is-on', on);
			dots[i].setAttribute('aria-expanded', on ? 'true' : 'false');
		}

		Array.prototype.forEach.call(dots, function (d, i) {
			d.addEventListener('click', function (e) { e.preventDefault(); show(i, e.detail === 0); });
			d.addEventListener('keydown', function (e) {
				if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); show(i, true); }
				if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); dots[(i + 1) % dots.length].focus(); }
				if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); dots[(i - 1 + dots.length) % dots.length].focus(); }
			});
		});
		document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open >= 0) { e.preventDefault(); hide(fig.contains(document.activeElement) || document.activeElement === document.body); } });
		document.addEventListener('click', function (e) { if (open >= 0 && !fig.contains(e.target)) { hide(false); } });
		window.addEventListener('resize', place);
		if (phone.addEventListener) { phone.addEventListener('change', place); }
		var img = fig.querySelector('img');
		if (img && !img.complete) { img.addEventListener('load', place); }

		var api = { show: function (i) { if (dots[i]) { show(i, false); } }, hide: function () { hide(false); }, place: place, current: function () { return open; }, count: dots.length, dots: dots, items: items, card: card, stage: stage,
			detailsElsewhere: function () { if (open >= 0 && !nocard) { hide(false); } nocard = true; } };
		fig.__spotthemesHs = api;
		for (var a = 0; a < addons.length; a++) { try { addons[a](fig, api); } catch (err) { if (window.console) { window.console.error(err); } } }
	}

	var addons = [];
	/* Add-ons register here: fn(figure, api) runs for every hotspot image, also ones already mounted. */
	function use(fn) {
		addons.push(fn);
		var ready = document.querySelectorAll('[data-spotthemes-hs].is-ready');
		for (var i = 0; i < ready.length; i++) { if (ready[i].__spotthemesHs) { try { fn(ready[i], ready[i].__spotthemesHs); } catch (err) { /* ignore */ } } }
	}

	function scan() {
		var list = document.querySelectorAll('[data-spotthemes-hs]:not(.is-ready)');
		for (var i = 0; i < list.length; i++) { mount(list[i]); }
	}
	window.SpotThemesHotspots = { scan: scan, use: use };

	function init() {
		scan();
		if ('MutationObserver' in window) {
			var q = false;
			new MutationObserver(function () {
				if (q) { return; }
				q = true;
				(window.requestAnimationFrame || setTimeout)(function () { q = false; scan(); });
			}).observe(document.documentElement, { childList: true, subtree: true }); // Not body: in the block editor frame it may not exist yet.
		}
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
