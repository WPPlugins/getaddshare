<?php

if (!defined('ABSPATH')) {
    exit;
}

function getaddshare_render_frame() {
    // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- The frame selector is read-only and editor access is checked below.
    $type = isset($_GET['frame']) ? sanitize_key(wp_unslash($_GET['frame'])) : '';
    if (!in_array($type, array('studio', 'embed'), true)) {
        wp_die(esc_html__('Invalid widget frame.', 'getaddshare'), '', array('response' => 400));
    }
    if ('studio' === $type && !current_user_can('manage_options')) {
        wp_die(esc_html__('You do not have permission to access the editor.', 'getaddshare'), '', array('response' => 403));
    }
    if (!getaddshare_app_ready()) {
        wp_die(esc_html__('Widget files are missing.', 'getaddshare'), '', array('response' => 503));
    }

    $manifest = json_decode((string) file_get_contents(GETADDSHARE_PATH . 'app/manifest.json'), true);
    $classes = isset($manifest['htmlClass']) && is_string($manifest['htmlClass']) ? $manifest['htmlClass'] : 'bg-background';
    $stylesheets = isset($manifest['stylesheets']) && is_array($manifest['stylesheets']) ? $manifest['stylesheets'] : array();
    $style_handles = array();
    foreach ($stylesheets as $index => $stylesheet) {
        if (is_string($stylesheet) && preg_match('/^_next\/static\/chunks\/[a-zA-Z0-9_-]+\.css$/', $stylesheet)) {
            $handle = 'getaddshare-frame-style-' . absint($index);
            wp_enqueue_style($handle, getaddshare_app_url() . '/' . $stylesheet, array(), GETADDSHARE_VERSION);
            $style_handles[] = $handle;
        }
    }
    wp_enqueue_script('getaddshare-frame', getaddshare_app_url() . '/widget.js', array('react', 'react-dom'), GETADDSHARE_VERSION, false);
    wp_add_inline_script('getaddshare-frame', 'window.__GETADDSHARE_APP_URL__ = ' . wp_json_encode(getaddshare_app_url(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ';', 'before');
    header('Content-Type: text/html; charset=' . get_option('blog_charset'));
    ?>
    <!doctype html>
    <html lang="<?php echo esc_attr('studio' === $type ? 'en' : get_bloginfo('language')); ?>" class="<?php echo esc_attr($classes); ?>" data-getaddshare-frame="<?php echo esc_attr($type); ?>">
    <head>
        <meta charset="<?php bloginfo('charset'); ?>">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title><?php echo esc_html('studio' === $type ? __('Widget Studio', 'getaddshare') : __('Social widget', 'getaddshare')); ?></title>
        <?php wp_print_styles($style_handles); ?>
    </head>
    <body class="min-h-screen bg-background font-sans antialiased">
        <div id="getaddshare-app"></div>
        <?php wp_print_scripts('getaddshare-frame'); ?>
    </body>
    </html>
    <?php
    exit;
}
add_action('wp_ajax_getaddshare_frame', 'getaddshare_render_frame');
add_action('wp_ajax_nopriv_getaddshare_frame', 'getaddshare_render_frame');
