<?php
if (!defined('ABSPATH')) {
    exit;
}

function getaddshare_current_options() {
    $options = get_option(GETADDSHARE_OPTION, getaddshare_default_options());
    return is_array($options) ? array_merge(getaddshare_default_options(), $options) : getaddshare_default_options();
}

function getaddshare_request_path() {
    $uri = isset($_SERVER['REQUEST_URI']) ? sanitize_text_field(wp_unslash((string) $_SERVER['REQUEST_URI'])) : '';
    $path = (string) wp_parse_url($uri, PHP_URL_PATH);
    $home_path = (string) wp_parse_url(home_url('/'), PHP_URL_PATH);
    if ('' !== $home_path && '/' !== $home_path && 0 === strpos($path, untrailingslashit($home_path))) {
        $path = substr($path, strlen(untrailingslashit($home_path)));
    }
    return '/' . trim($path, '/');
}

function getaddshare_is_excluded($exclude) {
    $rules = preg_split('/\R/', (string) $exclude);
    if (!is_array($rules)) {
        return false;
    }
    $object_id = (int) get_queried_object_id();
    $path = getaddshare_request_path();
    foreach ($rules as $rule) {
        $rule = trim($rule);
        if ('' === $rule) {
            continue;
        }
        if (ctype_digit($rule)) {
            if ($object_id && (int) $rule === $object_id) {
                return true;
            }
            continue;
        }
        $wildcard = '*' === substr($rule, -1);
        $rule_path = '/' . trim($wildcard ? substr($rule, 0, -1) : $rule, '/');
        if ($wildcard ? 0 === strpos($path . '/', $rule_path . '/') : $path === $rule_path) {
            return true;
        }
    }
    return false;
}

function getaddshare_should_display() {
    $options = getaddshare_current_options();
    $show = isset($options['show_on']) && is_array($options['show_on']) ? $options['show_on'] : array();

    if (!empty($options['hide_for_editors']) && current_user_can('edit_posts')) {
        $display = false;
    } elseif (is_front_page() || is_home()) {
        $display = !empty($show['home']);
    } elseif (is_singular('post')) {
        $display = !empty($show['posts']);
    } elseif (is_page()) {
        $display = !empty($show['pages']);
    } else {
        $display = !empty($show['other']);
    }

    if ($display && getaddshare_is_excluded($options['exclude'])) {
        $display = false;
    }

    return (bool) apply_filters('getaddshare_should_display', $display);
}

function getaddshare_frame_src($mode, $widget) {
    if (!getaddshare_app_ready() || !in_array($mode, array('share', 'follow', 'contact'), true)) {
        return '';
    }

    $attributes = isset($widget['attributes']) && is_array($widget['attributes']) ? $widget['attributes'] : array();
    $attributes['mode'] = $mode;
    $url_attributes = array();
    foreach ($attributes as $key => $value) {
        if (is_scalar($value)) {
            $url_attributes[$key] = rawurlencode((string) $value);
        }
    }
    $url_attributes['action'] = 'getaddshare_frame';
    $url_attributes['frame'] = 'embed';
    $url_attributes['v'] = GETADDSHARE_VERSION;
    return add_query_arg($url_attributes, admin_url('admin-ajax.php'));
}

function getaddshare_frame_markup($mode, $widget) {
    $attributes = isset($widget['attributes']) && is_array($widget['attributes']) ? $widget['attributes'] : array();
    $src = getaddshare_frame_src($mode, $widget);
    if (!$src) {
        return '';
    }
    $height = isset($attributes['height']) ? min(2000, max(40, absint($attributes['height']))) : 96;
    $title = array(
        'share' => __('Social sharing bar', 'getaddshare'),
        'follow' => __('Social profile links', 'getaddshare'),
        'contact' => __('Contact Form', 'getaddshare'),
    );
    $style = 'display:block;position:fixed;z-index:2147483000;border:0;overflow:hidden;margin:0;background:transparent;color-scheme:normal;max-width:calc(100vw - 24px);';
    if ('contact' === $mode) {
        $position = isset($attributes['desktop-position']) ? $attributes['desktop-position'] : 'bottom-right';
        $contact_config = isset($attributes['contact']) && is_string($attributes['contact']) ? json_decode($attributes['contact'], true) : array();
        $shows_bubble = !is_array($contact_config) || !array_key_exists('bb', $contact_config) || 0 !== (int) $contact_config['bb'];
        $closed_width = $shows_bubble ? 'min(300px,calc(100vw - 24px))' : '72px';
        $style .= 'width:' . $closed_width . ';height:72px;bottom:12px;' . ('bottom-left' === $position ? 'left:12px;' : 'right:12px;');
    } else {
        $size = isset($attributes['size']) ? $attributes['size'] : 'medium';
        $button_size = 'small' === $size ? 32 : ('large' === $size ? 48 : 40);
        $position = isset($attributes['desktop-position']) ? $attributes['desktop-position'] : 'right-center';
        $style .= 'width:' . (in_array($position, array('left-center', 'right-center'), true) ? ($button_size + 16) . 'px' : 'min(560px,calc(100vw - 40px))') . ';height:' . $height . 'px;';
        if ('left-center' === $position) {
            $style .= 'left:20px;top:50%;transform:translateY(-50%);';
        } elseif ('right-center' === $position) {
            $style .= 'right:20px;top:50%;transform:translateY(-50%);';
        } else {
            $style .= 'bottom:20px;';
            $style .= 'bottom-left' === $position ? 'left:20px;' : ('bottom-right' === $position ? 'right:20px;' : 'left:50%;transform:translateX(-50%);');
        }
    }

    return '<iframe data-getaddshare-widget="1" data-mode="' . esc_attr($mode) . '" title="' . esc_attr($title[$mode]) . '" src="' . esc_url($src) . '" width="100%" height="' . esc_attr((string) $height) . '" loading="eager" referrerpolicy="strict-origin-when-cross-origin" allow="clipboard-write; web-share" style="' . esc_attr($style) . '"></iframe>';
}

function getaddshare_enqueue_frontend() {
    if (is_admin() || is_feed()) {
        return;
    }
    $options = getaddshare_current_options();
    if (!getaddshare_app_ready()) {
        return;
    }
    $has_enabled = false;
    foreach (array('share', 'follow', 'contact') as $mode) {
        if (!empty($options['widgets'][$mode]['enabled'])) {
            $has_enabled = true;
            break;
        }
    }
    $has_enabled = $has_enabled && getaddshare_should_display();
    global $post;
    $has_content_widget = $post instanceof WP_Post && (
        (function_exists('has_block') && has_block('getaddshare/widget', $post)) ||
        has_shortcode($post->post_content, 'getaddshare_widget')
    );
    $has_widgets = $has_enabled || $has_content_widget;
    if (!$has_widgets) {
        return;
    }

    $analytics_enabled = false;
    if (!$has_widgets) {
        return;
    }

    $app_origin = getaddshare_app_origin();
    wp_enqueue_script('getaddshare-frontend', GETADDSHARE_URL . 'assets/frontend.js', array(), GETADDSHARE_VERSION, true);
    wp_add_inline_script('getaddshare-frontend', 'window.GetaddshareFrontend = ' . wp_json_encode(array(
        'appOrigin' => $app_origin,
        'ajaxUrl' => admin_url('admin-ajax.php'),
        'analyticsEnabled' => $analytics_enabled,
        'analyticsEndpoint' => '',
    )) . ';', 'before');
}
add_action('wp_enqueue_scripts', 'getaddshare_enqueue_frontend');

function getaddshare_widget_config_ajax() {
    nocache_headers();
    $options = getaddshare_current_options();
    $saved_widgets = isset($options['widgets']) && is_array($options['widgets']) ? $options['widgets'] : array();
    $widgets = array();
    foreach (array('share', 'follow', 'contact') as $mode) {
        $widget = isset($saved_widgets[$mode]) && is_array($saved_widgets[$mode]) ? $saved_widgets[$mode] : array();
        $src = getaddshare_frame_src($mode, $widget);
        if ($src) {
            $widgets[$mode] = $src;
        }
    }
    wp_send_json_success($widgets);
}
add_action('wp_ajax_getaddshare_widget_config', 'getaddshare_widget_config_ajax');
add_action('wp_ajax_nopriv_getaddshare_widget_config', 'getaddshare_widget_config_ajax');

function getaddshare_render_enabled_widgets() {
    if (is_admin() || is_feed()) {
        return;
    }
    $options = getaddshare_current_options();
    if (empty($options['widgets']) || !is_array($options['widgets']) || !getaddshare_should_display()) {
        return;
    }
    $rendered = isset($GLOBALS['getaddshare_rendered_modes']) && is_array($GLOBALS['getaddshare_rendered_modes'])
        ? $GLOBALS['getaddshare_rendered_modes']
        : array();
    foreach (array('share', 'follow', 'contact') as $mode) {
        if (!empty($options['widgets'][$mode]['enabled']) && empty($rendered[$mode])) {
            echo getaddshare_frame_markup($mode, $options['widgets'][$mode]); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
            $rendered[$mode] = true;
        }
    }
    $GLOBALS['getaddshare_rendered_modes'] = $rendered;
}
add_action('wp_body_open', 'getaddshare_render_enabled_widgets', 5);
add_action('wp_footer', 'getaddshare_render_enabled_widgets', 5);

function getaddshare_register_block() {
    if (!function_exists('register_block_type')) {
        return;
    }

    wp_register_script(
        'getaddshare-block-editor',
        GETADDSHARE_URL . 'assets/block-editor.js',
        array('wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components'),
        GETADDSHARE_VERSION,
        true
    );

    register_block_type('getaddshare/widget', array(
        'api_version' => 2,
        'editor_script' => 'getaddshare-block-editor',
        'render_callback' => 'getaddshare_render_block',
        'attributes' => array(
            'mode' => array(
                'type' => 'string',
                'default' => 'share',
            ),
        ),
    ));
}

function getaddshare_render_block($attributes) {
    $mode = isset($attributes['mode']) ? sanitize_key($attributes['mode']) : 'share';
    if (!in_array($mode, array('share', 'follow', 'contact'), true)) {
        return '';
    }
    if (!empty($GLOBALS['getaddshare_rendered_modes'][$mode])) {
        return '';
    }
    $options = getaddshare_current_options();
    $widget = isset($options['widgets'][$mode]) && is_array($options['widgets'][$mode]) ? $options['widgets'][$mode] : array();
    if (empty($widget['attributes'])) {
        return '';
    }
    $GLOBALS['getaddshare_rendered_modes'][$mode] = true;
    return getaddshare_frame_markup($mode, $widget);
}
add_action('init', 'getaddshare_register_block');

function getaddshare_enqueue_block_editor_data() {
    wp_add_inline_script('getaddshare-block-editor', 'window.GetaddshareBlock = ' . wp_json_encode(array(
        'icon' => GETADDSHARE_URL . 'assets/menu-icon.png',
        'description' => __('Insert a widget configured in getaddshare Studio.', 'getaddshare'),
        'settings' => __('Widget settings', 'getaddshare'),
        'widgetType' => __('Widget type', 'getaddshare'),
        'share' => __('Share', 'getaddshare'),
        'follow' => __('Follow', 'getaddshare'),
        'contact' => __('Contact Form', 'getaddshare'),
        'note' => __('This widget uses the current configuration from getaddshare Studio and appears as a floating element on your website.', 'getaddshare'),
    )) . ';', 'before');
}
add_action('enqueue_block_editor_assets', 'getaddshare_enqueue_block_editor_data');

function getaddshare_shortcode($attributes) {
    $attributes = shortcode_atts(array('type' => 'share'), $attributes, 'getaddshare_widget');
    $mode = sanitize_key($attributes['type']);
    if (!in_array($mode, array('share', 'follow', 'contact'), true)) {
        return '';
    }
    if (!empty($GLOBALS['getaddshare_rendered_modes'][$mode])) {
        return '';
    }
    $options = getaddshare_current_options();
    $widget = isset($options['widgets'][$mode]) && is_array($options['widgets'][$mode]) ? $options['widgets'][$mode] : array();
    if (empty($widget['attributes'])) {
        return '';
    }
    $GLOBALS['getaddshare_rendered_modes'][$mode] = true;
    return getaddshare_frame_markup($mode, $widget);
}
add_shortcode('getaddshare_widget', 'getaddshare_shortcode');

function getaddshare_contact_field_label($key, $contact_config) {
    if (empty($contact_config['f']) || !is_array($contact_config['f'])) {
        return $key;
    }
    foreach ($contact_config['f'] as $field) {
        if (!is_array($field) || empty($field['i']) || empty($field['l'])) {
            continue;
        }
        $id = (string) $field['i'];
        if ($key === $id) {
            return sanitize_text_field($field['l']);
        }
        if (0 === strpos($key, $id . '_')) {
            return sanitize_text_field($field['l']) . ' / ' . sanitize_text_field(substr($key, strlen($id) + 1));
        }
    }
    return $key;
}

function getaddshare_cleanup_uploads($attachments) {
    foreach ($attachments as $attachment) {
        if (is_file($attachment)) {
            wp_delete_file($attachment);
        }
    }
}

/*
 * Public contact form endpoint for anonymous visitors. A WordPress nonce cannot be used here
 * because it breaks on cached pages. The request is protected by a same-origin check,
 * a honeypot, a minimum fill time, an optional captcha, and per-IP rate limiting.
 */
// phpcs:disable WordPress.Security.NonceVerification.Missing
function getaddshare_contact_ajax() {
    $origin = get_http_origin();
    if (!$origin) {
        $referer = wp_get_raw_referer();
        $origin = $referer ? untrailingslashit(esc_url_raw($referer)) : '';
    }
    $origin_parts = $origin ? wp_parse_url($origin) : false;
    $home_parts = wp_parse_url(home_url('/'));
    $origin_scheme = $origin_parts && isset($origin_parts['scheme']) ? strtolower($origin_parts['scheme']) : '';
    $home_scheme = $home_parts && isset($home_parts['scheme']) ? strtolower($home_parts['scheme']) : '';
    $origin_port = $origin_parts && isset($origin_parts['port']) ? absint($origin_parts['port']) : ('https' === $origin_scheme ? 443 : 80);
    $home_port = $home_parts && isset($home_parts['port']) ? absint($home_parts['port']) : ('https' === $home_scheme ? 443 : 80);
    if (!$origin_parts || empty($origin_parts['host']) || empty($home_parts['host']) || strtolower($origin_parts['host']) !== strtolower($home_parts['host']) || $origin_scheme !== $home_scheme || $origin_port !== $home_port) {
        wp_send_json_error(array('error' => 'Invalid origin'), 403);
    }
    $kind = isset($_POST['kind']) && is_string($_POST['kind']) ? sanitize_key(wp_unslash($_POST['kind'])) : '';
    if ('captcha' === $kind) {
        $first = wp_rand(2, 12);
        $second = wp_rand(2, 9);
        $token = wp_generate_password(32, false, false);
        set_transient('getaddshare_captcha_' . $token, (string) ($first + $second), 10 * MINUTE_IN_SECONDS);
        wp_send_json_success(array('ok' => true, 'q' => $first . ' + ' . $second, 't' => $token));
    }
    if ('submit' !== $kind) {
        wp_send_json_error(array('error' => 'Invalid request'), 400);
    }

    $started = isset($_POST['_t']) ? absint($_POST['_t']) : 0;
    if ($started < 1200 || $started > 7200000 || !empty($_POST['_hp'])) {
        wp_send_json_error(array('error' => 'Invalid submission'), 400);
    }
    $options = getaddshare_current_options();
    $contact_json = isset($options['widgets']['contact']['attributes']['contact']) ? $options['widgets']['contact']['attributes']['contact'] : '';
    $contact_config = is_string($contact_json) ? json_decode($contact_json, true) : array();
    $contact_config = is_array($contact_config) ? $contact_config : array();
    if (!empty($contact_config['ce']) && (!isset($_POST['_consent']) || '1' !== sanitize_text_field(wp_unslash((string) $_POST['_consent'])))) {
        wp_send_json_error(array('error' => 'Consent required'), 400);
    }
    if (!empty($contact_config['ca'])) {
        $token = isset($_POST['_cap']) && is_string($_POST['_cap']) ? sanitize_text_field(wp_unslash($_POST['_cap'])) : '';
        $answer = isset($_POST['_capa']) && is_string($_POST['_capa']) ? sanitize_text_field(wp_unslash($_POST['_capa'])) : '';
        $expected = $token ? get_transient('getaddshare_captcha_' . $token) : false;
        if (!$expected || !hash_equals((string) $expected, $answer)) {
            if ($token) {
                delete_transient('getaddshare_captcha_' . $token);
            }
            wp_send_json_error(array('error' => 'Captcha invalid'), 403);
        }
        delete_transient('getaddshare_captcha_' . $token);
    }

    $ip = isset($_SERVER['REMOTE_ADDR']) ? sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR'])) : 'unknown';
    $rate_key = 'getaddshare_rate_' . hash('sha256', $ip);
    if (get_transient($rate_key)) {
        wp_send_json_error(array('error' => 'Please wait before sending another message.'), 429);
    }
    set_transient($rate_key, 1, 15);

    $reserved = array('_hp', '_t', '_page', '_consent', '_cap', '_capa');
    $lines = array();
    foreach ($_POST as $key => $value) {
        $key = sanitize_key(wp_unslash($key));
        if (in_array($key, $reserved, true) || is_array($value)) {
            continue;
        }
        $text = sanitize_textarea_field(wp_unslash((string) $value));
        if ('' !== trim($text)) {
            $lines[] = getaddshare_contact_field_label($key, $contact_config) . ': ' . $text;
        }
    }
    if (isset($_POST['_page']) && is_string($_POST['_page'])) {
        $page = esc_url_raw(wp_unslash($_POST['_page']));
        if ($page) {
            $lines[] = __('Page', 'getaddshare') . ': ' . $page;
        }
    }
    $recipient = sanitize_email($options['recipient']);
    if (!is_email($recipient)) {
        $recipient = sanitize_email(get_option('admin_email'));
    }

    $attachments = array();
    if (!empty($_FILES)) {
        require_once ABSPATH . 'wp-admin/includes/file.php';
        $allowed_mimes = array(
            'jpg|jpeg|jpe' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
            'pdf' => 'application/pdf',
            'txt' => 'text/plain',
        );
        foreach ($_FILES as $upload) {
            if (!isset($upload['error']) || UPLOAD_ERR_NO_FILE === (int) $upload['error']) {
                continue;
            }
            if (UPLOAD_ERR_OK !== (int) $upload['error'] || (int) $upload['size'] > 5 * MB_IN_BYTES) {
                getaddshare_cleanup_uploads($attachments);
                wp_send_json_error(array('error' => 'File upload rejected'), 400);
            }
            $upload['name'] = sanitize_file_name($upload['name']);
            $moved = wp_handle_upload($upload, array('test_form' => false, 'mimes' => $allowed_mimes));
            if (!empty($moved['error']) || empty($moved['file'])) {
                getaddshare_cleanup_uploads($attachments);
                wp_send_json_error(array('error' => 'File upload rejected'), 400);
            }
            $attachments[] = $moved['file'];
            $lines[] = __('Attachment', 'getaddshare') . ': ' . basename($moved['file']);
        }
    }

    $site_name = sanitize_text_field(wp_specialchars_decode(get_bloginfo('name'), ENT_QUOTES));
    /* translators: %s: Site name. */
    $subject = sprintf(__('New contact form message from %s', 'getaddshare'), $site_name);
    $sent = wp_mail($recipient, $subject, implode("\n\n", $lines), array(), $attachments);
    getaddshare_cleanup_uploads($attachments);
    if (!$sent) {
        wp_send_json_error(array('error' => 'Mail delivery failed'), 500);
    }
    wp_send_json_success(array('ok' => true));
}
// phpcs:enable WordPress.Security.NonceVerification.Missing
add_action('wp_ajax_getaddshare_contact', 'getaddshare_contact_ajax');
add_action('wp_ajax_nopriv_getaddshare_contact', 'getaddshare_contact_ajax');
