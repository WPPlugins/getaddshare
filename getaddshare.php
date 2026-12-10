<?php
/**
 * Plugin Name: getaddshare Widgets
 * Description: Social sharing, profile, and contact widgets with a built-in editor. Configure them once in WordPress and display them across your website. Includes display rules, an exclusion list, and email settings.
 * Version: 1.2.7
 * Requires at least: 6.2
 * Requires PHP: 7.4
 * Author: getaddshare
 * License: GPLv2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: getaddshare
 */

if (!defined('ABSPATH')) {
    exit;
}

define('GETADDSHARE_VERSION', '1.2.7');
define('GETADDSHARE_FILE', __FILE__);
define('GETADDSHARE_PATH', plugin_dir_path(__FILE__));
define('GETADDSHARE_URL', plugin_dir_url(__FILE__));
define('GETADDSHARE_OPTION', 'getaddshare_options');

function getaddshare_app_url() {
    return untrailingslashit(GETADDSHARE_URL . 'app');
}

function getaddshare_app_origin() {
    $parts = wp_parse_url(GETADDSHARE_URL);
    if (!$parts || empty($parts['host'])) {
        return '';
    }
    $scheme = isset($parts['scheme']) ? $parts['scheme'] : 'https';
    return $scheme . '://' . $parts['host'] . (isset($parts['port']) ? ':' . absint($parts['port']) : '');
}

function getaddshare_app_ready() {
    return is_file(GETADDSHARE_PATH . 'app/widget.js') && is_file(GETADDSHARE_PATH . 'app/manifest.json');
}

function getaddshare_default_options() {
    return array(
        'recipient' => sanitize_email(get_option('admin_email')),
        'show_on' => array(
            'home' => 1,
            'posts' => 1,
            'pages' => 1,
            'other' => 1,
        ),
        'exclude' => '',
        'hide_for_editors' => 0,
        'delete_data' => 0,
        'state' => array(),
        'widgets' => array(),
    );
}

function getaddshare_activate() {
    if (false === get_option(GETADDSHARE_OPTION)) {
        add_option(GETADDSHARE_OPTION, getaddshare_default_options(), '', false);
    }
}
register_activation_hook(GETADDSHARE_FILE, 'getaddshare_activate');

require_once GETADDSHARE_PATH . 'includes/frame.php';
require_once GETADDSHARE_PATH . 'includes/sanitize.php';
require_once GETADDSHARE_PATH . 'includes/admin.php';
require_once GETADDSHARE_PATH . 'includes/plugin-info.php';
require_once GETADDSHARE_PATH . 'includes/frontend.php';
