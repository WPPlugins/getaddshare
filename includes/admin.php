<?php
if (!defined('ABSPATH')) {
    exit;
}

function getaddshare_sanitize_options($input) {
    $current = get_option(GETADDSHARE_OPTION, getaddshare_default_options());
    $current = is_array($current) ? $current : getaddshare_default_options();
    $input = is_array($input) ? $input : array();
    $current = array_merge(getaddshare_default_options(), $current);
    $from_form = !empty($input['_form']);

    $recipient = isset($input['recipient']) && is_string($input['recipient']) ? sanitize_email($input['recipient']) : '';
    if (!$recipient || !is_email($recipient)) {
        $recipient = sanitize_email(get_option('admin_email'));
    }

    $show_on = array();
    foreach (array('home', 'posts', 'pages', 'other') as $area) {
        if ($from_form) {
            $show_on[$area] = !empty($input['show_on'][$area]) ? 1 : 0;
        } else {
            $show_on[$area] = !empty($current['show_on'][$area]) ? 1 : 0;
        }
    }

    $exclude = $from_form ? sanitize_textarea_field(substr(isset($input['exclude']) && is_string($input['exclude']) ? $input['exclude'] : '', 0, 5000)) : sanitize_textarea_field(is_string($current['exclude']) ? $current['exclude'] : '');

    return array(
        'recipient' => $recipient,
        'show_on' => $show_on,
        'exclude' => $exclude,
        'hide_for_editors' => $from_form ? (!empty($input['hide_for_editors']) ? 1 : 0) : (int) !empty($current['hide_for_editors']),
        'delete_data' => $from_form ? (!empty($input['delete_data']) ? 1 : 0) : (int) !empty($current['delete_data']),
        'state' => getaddshare_sanitize_state(isset($input['state']) && is_array($input['state']) ? $input['state'] : (is_array($current['state']) ? $current['state'] : array())),
        'widgets' => getaddshare_sanitize_widgets(isset($input['widgets']) && is_array($input['widgets']) ? $input['widgets'] : (is_array($current['widgets']) ? $current['widgets'] : array())),
    );
}

function getaddshare_register_admin() {
    register_setting('getaddshare_settings', GETADDSHARE_OPTION, array(
        'type' => 'array',
        'sanitize_callback' => 'getaddshare_sanitize_options',
        'default' => getaddshare_default_options(),
    ));

    add_menu_page(
        __('getaddshare Widgets', 'getaddshare'),
        __('getaddshare', 'getaddshare'),
        'manage_options',
        'getaddshare',
        'getaddshare_render_admin_page',
        GETADDSHARE_URL . 'assets/menu-icon.png',
        58
    );
}
add_action('admin_menu', 'getaddshare_register_admin');

function getaddshare_enqueue_admin_assets($hook) {
    wp_enqueue_style('getaddshare-menu', GETADDSHARE_URL . 'assets/menu.css', array(), GETADDSHARE_VERSION);
    if ('toplevel_page_getaddshare' !== $hook) {
        return;
    }
    wp_enqueue_style('getaddshare-admin', GETADDSHARE_URL . 'assets/admin.css', array(), GETADDSHARE_VERSION);
    wp_enqueue_script('getaddshare-studio-resize', GETADDSHARE_URL . 'assets/studio-resize.js', array(), GETADDSHARE_VERSION, true);
    wp_add_inline_script('getaddshare-studio-resize', 'window.GetaddshareStudioOrigin = ' . wp_json_encode(getaddshare_app_origin()) . ';', 'before');
}
add_action('admin_enqueue_scripts', 'getaddshare_enqueue_admin_assets');

function getaddshare_ajax_save() {
    check_ajax_referer('getaddshare_save', 'nonce');
    if (!current_user_can('manage_options')) {
        wp_send_json_error(array('message' => __('You do not have permission to perform this action.', 'getaddshare')), 403);
    }

    // JSON is decoded before the shared state and widget sanitizers validate its fields.
    // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
    $state_json = isset($_POST['state']) && is_string($_POST['state']) ? wp_unslash($_POST['state']) : '';
    // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
    $widgets_json = isset($_POST['widgets']) && is_string($_POST['widgets']) ? wp_unslash($_POST['widgets']) : '';
    if (strlen($state_json) > 100000 || strlen($widgets_json) > 50000) {
        wp_send_json_error(array('message' => __('The settings data is too large.', 'getaddshare')), 413);
    }

    $state = json_decode($state_json, true);
    $widgets = json_decode($widgets_json, true);
    if (!is_array($state) || !is_array($widgets)) {
        wp_send_json_error(array('message' => __('Unable to read the widget settings.', 'getaddshare')), 400);
    }

    $share_enabled = isset($widgets['share']['enabled']) && true === $widgets['share']['enabled'];
    $follow_enabled = isset($widgets['follow']['enabled']) && true === $widgets['follow']['enabled'];
    if ($share_enabled && $follow_enabled) {
        wp_send_json_error(array('message' => __('Sharing and profile links cannot be enabled at the same time. Enable only one of these features to prevent the widgets from conflicting.', 'getaddshare')), 400);
    }

    $options = get_option(GETADDSHARE_OPTION, getaddshare_default_options());
    $options = is_array($options) ? array_merge(getaddshare_default_options(), $options) : getaddshare_default_options();
    $options['state'] = getaddshare_sanitize_state($state);
    $options['widgets'] = getaddshare_sanitize_widgets($widgets);
    update_option(GETADDSHARE_OPTION, $options, false);

    wp_send_json_success(array('saved' => true));
}
add_action('wp_ajax_getaddshare_save', 'getaddshare_ajax_save');

function getaddshare_ajax_load() {
    check_ajax_referer('getaddshare_save', 'nonce');
    if (!current_user_can('manage_options')) {
        wp_send_json_error(array('message' => __('You do not have permission to perform this action.', 'getaddshare')), 403);
    }

    $options = get_option(GETADDSHARE_OPTION, getaddshare_default_options());
    $options = is_array($options) ? array_merge(getaddshare_default_options(), $options) : getaddshare_default_options();
    wp_send_json_success(array(
        'state' => is_array($options['state']) ? $options['state'] : new stdClass(),
    ));
}
add_action('wp_ajax_getaddshare_load', 'getaddshare_ajax_load');

function getaddshare_studio_url() {
    $config = wp_json_encode(array(
        'ajaxUrl' => admin_url('admin-ajax.php'),
        'nonce' => wp_create_nonce('getaddshare_save'),
        'locale' => substr(determine_locale(), 0, 2),
    ));
    $encoded = rtrim(strtr(base64_encode((string) $config), '+/', '-_'), '=');
    return add_query_arg(array('action' => 'getaddshare_frame', 'frame' => 'studio', 'v' => GETADDSHARE_VERSION), admin_url('admin-ajax.php')) . '#getaddshare=' . $encoded;
}

function getaddshare_render_admin_page() {
    if (!current_user_can('manage_options')) {
        return;
    }
    $options = get_option(GETADDSHARE_OPTION, getaddshare_default_options());
    $options = is_array($options) ? array_merge(getaddshare_default_options(), $options) : getaddshare_default_options();
    $studio_url = getaddshare_studio_url();
    $app_ready = getaddshare_app_ready();
    $widget_cards = array(
        'share' => array(
            'title' => __('Share', 'getaddshare'),
            'text' => __('Visitors can share your page on social networks.', 'getaddshare'),
        ),
        'follow' => array(
            'title' => __('Follow', 'getaddshare'),
            'text' => __('Link visitors directly to your social profiles.', 'getaddshare'),
        ),
        'contact' => array(
            'title' => __('Contact Form', 'getaddshare'),
            'text' => __('Receive messages directly by email.', 'getaddshare'),
        ),
    );
    ?>
    <div class="wrap getaddshare-admin">
        <header class="getaddshare-admin__header">
            <img src="<?php echo esc_url(GETADDSHARE_URL . 'assets/logo.png'); ?>" alt="getaddshare" width="206" height="46">
            <div>
                <h1><?php esc_html_e('Widget Studio', 'getaddshare'); ?></h1>
                <p><?php esc_html_e('Configure your three widgets here. They will then appear automatically across your website.', 'getaddshare'); ?></p>
            </div>
            <a class="button" href="<?php echo esc_url(home_url('/')); ?>" target="_blank" rel="noopener"><?php esc_html_e('View website', 'getaddshare'); ?></a>
        </header>

        <ul class="getaddshare-admin__cards" aria-label="<?php esc_attr_e('Your three widgets', 'getaddshare'); ?>">
            <?php foreach ($widget_cards as $mode => $card) :
                $active = !empty($options['widgets'][$mode]['enabled']);
                ?>
                <li class="getaddshare-admin__card">
                    <strong><?php echo esc_html($card['title']); ?></strong>
                    <span><?php echo esc_html($card['text']); ?></span>
                    <em class="<?php echo $active ? 'is-active' : 'is-inactive'; ?>">
                        <?php echo $active ? esc_html__('Active on your website', 'getaddshare') : esc_html__('Not active yet', 'getaddshare'); ?>
                    </em>
                </li>
            <?php endforeach; ?>
        </ul>

        <?php if (!$app_ready) : ?>
            <div class="notice notice-error inline getaddshare-admin__notice">
                <p><strong><?php esc_html_e('The editor is missing from the plugin directory.', 'getaddshare'); ?></strong>
                <?php esc_html_e('Please reinstall the plugin using the latest getaddshare ZIP package. It includes the "app" directory containing the widget editor.', 'getaddshare'); ?></p>
            </div>
        <?php endif; ?>

        <?php if ($app_ready) : ?>
            <section aria-labelledby="getaddshare-studio-title" class="getaddshare-admin__studio">
                <div class="getaddshare-admin__studio-heading">
                    <h2 id="getaddshare-studio-title"><?php esc_html_e('Widget Studio', 'getaddshare'); ?></h2>
                    <p><?php esc_html_e('Edit your widgets right here in WordPress.', 'getaddshare'); ?></p>
                </div>
                <iframe
                    id="getaddshare-studio-frame"
                    class="getaddshare-admin__studio-frame"
                    src="<?php echo esc_url($studio_url); ?>"
                    title="<?php esc_attr_e('getaddshare Widget Studio', 'getaddshare'); ?>"
                    width="1240"
                    height="900"
                    loading="eager"
                    referrerpolicy="strict-origin-when-cross-origin"
                ></iframe>
            </section>
        <?php endif; ?>

        <?php $field = GETADDSHARE_OPTION; ?>
        <section class="getaddshare-admin__settings" aria-labelledby="getaddshare-settings-title">
            <h2 id="getaddshare-settings-title"><?php esc_html_e('Settings', 'getaddshare'); ?></h2>
            <form action="options.php" method="post">
                <?php settings_fields('getaddshare_settings'); ?>
                <input type="hidden" name="<?php echo esc_attr($field); ?>[_form]" value="1">

                <fieldset class="getaddshare-admin__group">
                    <legend><?php esc_html_e('Where should the widgets appear?', 'getaddshare'); ?></legend>
                    <p class="description"><?php esc_html_e('Applies to automatic display. Widgets added with a block or shortcode are always displayed.', 'getaddshare'); ?></p>
                    <?php
                    $areas = array(
                        'home' => __('Homepage', 'getaddshare'),
                        'posts' => __('Individual posts', 'getaddshare'),
                        'pages' => __('Pages', 'getaddshare'),
                        'other' => __('Archives, search results, and other content types', 'getaddshare'),
                    );
                    foreach ($areas as $key => $label) : ?>
                        <label class="getaddshare-admin__check">
                            <input type="checkbox" name="<?php echo esc_attr($field); ?>[show_on][<?php echo esc_attr($key); ?>]" value="1" <?php checked(!empty($options['show_on'][$key])); ?>>
                            <?php echo esc_html($label); ?>
                        </label>
                    <?php endforeach; ?>
                </fieldset>

                <div class="getaddshare-admin__group">
                    <label for="getaddshare-exclude"><strong><?php esc_html_e('Exclude these pages', 'getaddshare'); ?></strong></label>
                    <p class="description"><?php esc_html_e('Enter one post or page ID (for example, 42) or path (for example, /privacy-policy/) per line. Add * at the end to exclude everything below a path (for example, /shop/*).', 'getaddshare'); ?></p>
                    <textarea class="large-text code" id="getaddshare-exclude" name="<?php echo esc_attr($field); ?>[exclude]" rows="4" placeholder="42&#10;/impressum/&#10;/shop/*"><?php echo esc_textarea($options['exclude']); ?></textarea>
                </div>

                <div class="getaddshare-admin__group">
                    <label class="getaddshare-admin__check">
                        <input type="checkbox" name="<?php echo esc_attr($field); ?>[hide_for_editors]" value="1" <?php checked(!empty($options['hide_for_editors'])); ?>>
                        <strong><?php esc_html_e('Hide from logged-in editors', 'getaddshare'); ?></strong>
                    </label>
                    <p class="description"><?php esc_html_e('Users who can edit posts will not see the widgets. This keeps them out of the way while editing.', 'getaddshare'); ?></p>
                </div>

                <div class="getaddshare-admin__group">
                    <label for="getaddshare-recipient"><strong><?php esc_html_e('Contact form recipient email', 'getaddshare'); ?></strong></label>
                    <p class="description"><?php esc_html_e('WordPress sends contact form messages to this address using wp_mail(). You do not need to enter SMTP credentials here. Delivery depends on your WordPress hosting mail configuration.', 'getaddshare'); ?></p>
                    <input autocomplete="email" class="regular-text" id="getaddshare-recipient" name="<?php echo esc_attr($field); ?>[recipient]" type="email" value="<?php echo esc_attr($options['recipient']); ?>" required>
                </div>

                <div class="getaddshare-admin__group">
                    <label class="getaddshare-admin__check">
                        <input type="checkbox" name="<?php echo esc_attr($field); ?>[delete_data]" value="1" <?php checked(!empty($options['delete_data'])); ?>>
                        <strong><?php esc_html_e('Delete all data when uninstalling the plugin', 'getaddshare'); ?></strong>
                    </label>
                    <p class="description"><?php esc_html_e('Permanently deletes widget configurations and settings when you uninstall the plugin.', 'getaddshare'); ?></p>
                </div>

                <?php submit_button(__('Save settings', 'getaddshare')); ?>
            </form>
        </section>

        <section class="getaddshare-admin__settings" aria-labelledby="getaddshare-help-title" id="getaddshare-help">
            <h2 id="getaddshare-help-title"><?php esc_html_e('Help & Info', 'getaddshare'); ?></h2>
            <div class="getaddshare-admin__help">
                <div>
                    <h3><?php esc_html_e('Place a widget in a specific location', 'getaddshare'); ?></h3>
                    <p><?php esc_html_e('Find the “getaddshare Widget” block in the block editor, or use a shortcode:', 'getaddshare'); ?></p>
                    <p><code>[getaddshare_widget type="share"]</code> <code>[getaddshare_widget type="follow"]</code> <code>[getaddshare_widget type="contact"]</code></p>
                </div>
                <div>
                    <h3><?php esc_html_e('Control display with code', 'getaddshare'); ?></h3>
                    <p><?php esc_html_e('Use the getaddshare_should_display filter to allow or prevent automatic display on each page:', 'getaddshare'); ?></p>
                    <p><code>add_filter('getaddshare_should_display', '__return_false');</code></p>
                </div>
                <div>
                    <h3><?php esc_html_e('Widgets are not appearing?', 'getaddshare'); ?></h3>
                    <p><?php esc_html_e('Check that the widget is enabled and saved in Studio, the page is not excluded, and your theme calls wp_body_open or wp_footer.', 'getaddshare'); ?></p>
                </div>
            </div>
            <table class="widefat striped getaddshare-admin__status" role="presentation">
                <tbody>
                    <tr><th scope="row"><?php esc_html_e('Plugin version', 'getaddshare'); ?></th><td><?php echo esc_html(GETADDSHARE_VERSION); ?></td></tr>
                    <tr><th scope="row"><?php esc_html_e('WordPress / PHP', 'getaddshare'); ?></th><td><?php echo esc_html(get_bloginfo('version') . ' / ' . PHP_VERSION); ?></td></tr>
                    <tr><th scope="row"><?php esc_html_e('Widget editor', 'getaddshare'); ?></th><td><?php echo $app_ready ? esc_html__('Available', 'getaddshare') : esc_html__('Missing – reinstall the plugin', 'getaddshare'); ?></td></tr>
                    <tr><th scope="row"><?php esc_html_e('Active widgets', 'getaddshare'); ?></th><td><?php
                        $labels = array();
                        foreach ($widget_cards as $mode => $card) {
                            if (!empty($options['widgets'][$mode]['enabled'])) {
                                $labels[] = $card['title'];
                            }
                        }
                        echo esc_html($labels ? implode(', ', $labels) : __('None', 'getaddshare'));
                    ?></td></tr>
                </tbody>
            </table>
        </section>
    </div>
    <?php
}
