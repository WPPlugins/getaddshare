<?php
if (!defined('ABSPATH')) {
    exit;
}

function getaddshare_settings_url($anchor = '') {
    return admin_url('admin.php?page=getaddshare') . $anchor;
}

function getaddshare_action_links($links) {
    $links[] = '<a href="' . esc_url(getaddshare_settings_url()) . '">' . esc_html__('Settings', 'getaddshare') . '</a>';
    return $links;
}
add_filter('plugin_action_links_' . plugin_basename(GETADDSHARE_FILE), 'getaddshare_action_links');

function getaddshare_row_meta($links, $file) {
    if (plugin_basename(GETADDSHARE_FILE) !== $file) {
        return $links;
    }

    $details_url = self_admin_url('plugin-install.php?tab=plugin-information&plugin=getaddshare&TB_iframe=true&width=640&height=550');
    $links[] = '<a href="' . esc_url($details_url) . '" class="thickbox open-plugin-details-modal" aria-label="'
        . esc_attr__('More information about getaddshare Widgets', 'getaddshare')
        . '" data-title="' . esc_attr__('getaddshare Widgets', 'getaddshare') . '">'
        . esc_html__('View details', 'getaddshare') . '</a>';
    $links[] = '<a href="' . esc_url(getaddshare_settings_url('#getaddshare-help-title')) . '">' . esc_html__('Help', 'getaddshare') . '</a>';
    return $links;
}
add_filter('plugin_row_meta', 'getaddshare_row_meta', 10, 2);

function getaddshare_load_thickbox() {
    add_thickbox();
}
add_action('load-plugins.php', 'getaddshare_load_thickbox');

function getaddshare_plugin_information($result, $action, $args) {
    if ('plugin_information' !== $action || !is_object($args) || empty($args->slug) || 'getaddshare' !== $args->slug) {
        return $result;
    }

    $description = '<p>' . esc_html__('getaddshare adds three widgets to your WordPress website: social sharing, profile links, and a contact form. Configure them once in the Widget Studio in your dashboard, and they will appear automatically across your site.', 'getaddshare') . '</p>'
        . '<ul>'
        . '<li><strong>' . esc_html__('Share', 'getaddshare') . '</strong> – ' . esc_html__('A social sharing bar with selectable networks, placement, and styling.', 'getaddshare') . '</li>'
        . '<li><strong>' . esc_html__('Follow', 'getaddshare') . '</strong> – ' . esc_html__('Direct links to your social media profiles.', 'getaddshare') . '</li>'
        . '<li><strong>' . esc_html__('Contact Form', 'getaddshare') . '</strong> – ' . esc_html__('Email messages with CAPTCHA, honeypot protection, consent, and file attachments.', 'getaddshare') . '</li>'
        . '</ul>'
        . '<h4>' . esc_html__('Settings', 'getaddshare') . '</h4>'
        . '<ul>'
        . '<li>' . esc_html__('Display rules: show widgets only on the homepage, posts, pages, or other areas.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Exclusion list: exclude individual pages by ID or path, including paths with a trailing wildcard.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Hide widgets from logged-in editors.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Set the recipient address for contact form messages, sent using WordPress wp_mail().', 'getaddshare') . '</li>'
        . '</ul>';

    $installation = '<ol>'
        . '<li>' . esc_html__('Upload and activate the plugin.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Open Widget Studio from the getaddshare menu and configure your widgets.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Enable the widgets you want and click “Save in WordPress”.', 'getaddshare') . '</li>'
        . '</ol>';

    $faq = '<h4>' . esc_html__('How do I place a widget in a specific location?', 'getaddshare') . '</h4>'
        . '<p>' . esc_html__('Use the “getaddshare Widget” block in the editor or the [getaddshare_widget type="share"] shortcode. Available types: share, follow, contact.', 'getaddshare') . '</p>'
        . '<h4>' . esc_html__('Why is the widget not appearing?', 'getaddshare') . '</h4>'
        . '<p>' . esc_html__('Check that the widget is enabled and saved, the page is not excluded, and your theme calls wp_body_open or wp_footer.', 'getaddshare') . '</p>'
        . '<h4>' . esc_html__('Can I control display using code?', 'getaddshare') . '</h4>'
        . '<p>' . esc_html__('Yes. Use the getaddshare_should_display filter to allow or prevent automatic display on a page.', 'getaddshare') . '</p>';

    $changelog = '<h4>1.2.7</h4><ul>'
        . '<li>' . esc_html__('Uses .txt extensions for third-party license and notice files in the plugin package.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Limits the included license information to bundled packages and stylesheet dependencies instead of build-only dependencies.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Excludes unrelated website images from the packaged build sources to reduce the download size.', 'getaddshare') . '</li>'
        . '</ul>'
        . '<h4>1.2.6</h4><ul>'
        . '<li>' . esc_html__('Loads the consent script locally and enqueues administration assets through WordPress.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Sanitizes widget settings and nested contact and profile data using shared validation.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Includes build sources and third-party license information.', 'getaddshare') . '</li>'
        . '</ul>'
        . '<h4>1.2.5</h4><ul>'

        . '<li>' . esc_html__('Removes the global start animation and the temporary “Connecting to WordPress” loading message.', 'getaddshare') . '</li>'
        . '</ul>'
        . '<h4>1.2.4</h4><ul>'
        . '<li>' . esc_html__('Removes global right-click quick navigation and protected-content popups from the embedded WordPress editor.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Normalizes WordPress subpaths consistently for Studio and splash routes.', 'getaddshare') . '</li>'
        . '</ul>'
        . '<h4>1.2.3</h4><ul>'
        . '<li>' . esc_html__('Prevents the splash intro from appearing in the WordPress widget embed and updates the cache version.', 'getaddshare') . '</li>'
        . '</ul>'
        . '<h4>1.2.1</h4><ul>'
        . '<li>' . esc_html__('Loads Widget Studio assets relative to the plugin directory, including when the plugin is installed in a custom directory.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Removes the misleading notice that the plugin must be installed in the default directory.', 'getaddshare') . '</li>'
        . '</ul>'
        . '<h4>1.1.1</h4><ul>'
        . '<li>' . esc_html__('Contact form messages use WordPress wp_mail(); only the recipient address needs to be configured in the plugin.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('Adds the plugin version to the Studio URL so updated Studio and widget files are not loaded from an outdated browser cache.', 'getaddshare') . '</li>'
        . '</ul>'
        . '<h4>1.1.0</h4><ul>'
        . '<li>' . esc_html__('New: Display rules for the homepage, posts, pages, and other areas, plus an exclusion list by ID or path.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('New: Option to hide widgets from logged-in editors.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('New: Custom subject line for contact form emails.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('New: Settings, View details, and Help links in the plugin list, plus an in-dashboard help section.', 'getaddshare') . '</li>'
        . '<li>' . esc_html__('New: Option to delete all plugin data on uninstall.', 'getaddshare') . '</li>'
        . '</ul>'
        . '<h4>1.0.4</h4><ul><li>' . esc_html__('Embeds Widget Studio directly in WordPress.', 'getaddshare') . '</li></ul>'
        . '<h4>1.0.0</h4><ul><li>' . esc_html__('Initial release with Share, Follow, and Contact Form widgets.', 'getaddshare') . '</li></ul>';

    return (object) array(
        'name' => 'getaddshare Widgets',
        'slug' => 'getaddshare',
        'version' => GETADDSHARE_VERSION,
        'author' => 'getaddshare',
        'requires' => '6.2',
        'requires_php' => '7.4',
        'last_updated' => gmdate('Y-m-d H:i:s', (int) filemtime(GETADDSHARE_FILE)) . ' GMT',
        'sections' => array(
            'description' => $description,
            'installation' => $installation,
            'faq' => $faq,
            'changelog' => $changelog,
        ),
    );
}
add_filter('plugins_api', 'getaddshare_plugin_information', 10, 3);
