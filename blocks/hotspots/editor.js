/* Block editor UI for spotthemes/hotspots. Plain JS (no build step), server-side rendered preview. */
(function (wp) {
	var el = wp.element.createElement, __ = wp.i18n.__;
	var be = wp.blockEditor, C = wp.components;
	var items = (window.SpotThemesHotspotsBlock && window.SpotThemesHotspotsBlock.items) || [];
	wp.blocks.registerBlockType('spotthemes/hotspots', {
		edit: function (props) {
			var id = props.attributes.id;
			var opts = [{ value: 0, label: __('Choose an image', 'spotthemes-image-hotspots') }].concat(items.map(function (m) { return { value: m.id, label: m.title }; }));
			var picker = el(C.SelectControl, { label: __('Hotspot image', 'spotthemes-image-hotspots'), value: id, options: opts, onChange: function (v) { props.setAttributes({ id: parseInt(v, 10) || 0 }); } });
			var bp = be.useBlockProps();
			return el('div', bp,
				el(be.InspectorControls, null, el(C.PanelBody, { title: __('Hotspot image', 'spotthemes-image-hotspots') }, picker,
					items.length ? null : el('p', null, el('a', { href: (window.SpotThemesHotspotsBlock || {}).newUrl }, __('Create your first hotspot image', 'spotthemes-image-hotspots'))))),
				id ? el(wp.serverSideRender, { block: 'spotthemes/hotspots', attributes: { id: id } })
					: el(C.Placeholder, { icon: 'marker', label: __('Image hotspots', 'spotthemes-image-hotspots') }, picker)
			);
		},
		save: function () { return null; }
	});
})(window.wp);
