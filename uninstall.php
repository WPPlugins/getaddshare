<?php
if (!defined('WP_UNINSTALL_PLUGIN')) {
    exit;
}

function getaddshare_uninstall_cleanup() {
    global $wpdb;

    $getaddshare_options = get_option('getaddshare_options');
    if (!is_array($getaddshare_options) || empty($getaddshare_options['delete_data'])) {
        return;
    }

    $getaddshare_table = $wpdb->prefix . 'getaddshare_analytics_events';
    // Removing the plugin's own table on uninstall; identifier placeholders require WordPress 6.2+.
    // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.DirectDatabaseQuery.SchemaChange
    $wpdb->query($wpdb->prepare('DROP TABLE IF EXISTS %i', $getaddshare_table));

    delete_option('getaddshare_options');
    delete_option('getaddshare_premium_analytics');
    delete_option('getaddshare_premium_analytics_schema');
    delete_transient('getaddshare_analytics_cleanup');
}

getaddshare_uninstall_cleanup();
