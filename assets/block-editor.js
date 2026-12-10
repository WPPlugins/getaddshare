(() => {
  const { registerBlockType } = wp.blocks
  const { createElement: el } = wp.element
  const { InspectorControls } = wp.blockEditor
  const { PanelBody, SelectControl, Notice } = wp.components
  const labels = window.GetaddshareBlock || {}

  registerBlockType('getaddshare/widget', {
    apiVersion: 2,
    title: 'getaddshare Widget',
    description: labels.description || 'Insert a widget configured in getaddshare Studio.',
    icon: el('img', { src: labels.icon, alt: '', width: 20, height: 20 }),
    category: 'widgets',
    attributes: { mode: { type: 'string', default: 'share' } },
    edit: ({ attributes, setAttributes }) => el('div', { className: 'getaddshare-block-editor' },
      el(InspectorControls, {},
        el(PanelBody, { title: labels.settings || 'Widget settings', initialOpen: true },
          el(SelectControl, {
            label: labels.widgetType || 'Widget type',
            value: attributes.mode,
            options: [
              { label: labels.share || 'Share', value: 'share' },
              { label: labels.follow || 'Follow', value: 'follow' },
              { label: labels.contact || 'Contact Form', value: 'contact' },
            ],
            onChange: (mode) => setAttributes({ mode }),
          }),
        ),
      ),
      el(Notice, { status: 'info', isDismissible: false }, labels.note || 'This widget uses the current configuration from getaddshare Studio and appears as a floating element on your website.'),
    ),
    save: () => null,
  })
})()
