<?php
if (!defined('ABSPATH')) {
    exit;
}

function getaddshare_clean_url($value) {
    return is_string($value) ? esc_url_raw(substr($value, 0, 500), array('http', 'https')) : '';
}

function getaddshare_sanitize_state_tree($value, $key = '', $depth = 0) {
    if ($depth > 12) {
        return null;
    }
    if (is_bool($value) || is_int($value) || is_float($value) || null === $value) {
        return $value;
    }
    if (is_string($value)) {
        if (in_array($key, array('url', 'privacyUrl', 'endpoint'), true)) {
            return getaddshare_clean_url($value);
        }
        if ('accent' === $key) {
            return sanitize_hex_color($value) ?: '';
        }
        if (in_array($key, array('id', 'type', 'network'), true)) {
            return sanitize_key(substr($value, 0, 80));
        }
        return sanitize_textarea_field(substr($value, 0, 20000));
    }
    if (!is_array($value)) {
        return null;
    }
    $allowed = array('share', 'follow', 'contact', 'enabled', 'networks', 'position', 'desktop', 'mobile', 'layout', 'size', 'style', 'shape', 'iconColor', 'showLabels', 'profiles', 'network', 'label', 'url', 'title', 'description', 'fields', 'id', 'type', 'required', 'placeholder', 'help', 'options', 'rows', 'half', 'intro', 'submitLabel', 'successTitle', 'successMessage', 'errorMessage', 'consentEnabled', 'consentText', 'privacyUrl', 'captcha', 'accent', 'bubble', 'bubblePhrases', 'endpoint');
    $clean = array();
    foreach (array_slice($value, 0, 300, true) as $child_key => $item) {
        if (!is_int($child_key) && !in_array($child_key, $allowed, true)) {
            continue;
        }
        $clean[$child_key] = getaddshare_sanitize_state_tree($item, is_string($child_key) ? $child_key : $key, $depth + 1);
    }
    return $clean;
}

function getaddshare_sanitize_state($state) {
    if (!is_array($state)) {
        return array();
    }
    $clean = array();
    foreach (array('share', 'follow', 'contact', 'enabled') as $key) {
        if (isset($state[$key]) && is_array($state[$key])) {
            $clean[$key] = getaddshare_sanitize_state_tree($state[$key], $key);
        }
    }
    return $clean;
}

function getaddshare_sanitize_contact($value) {
    $data = json_decode($value, true);
    if (!is_array($data)) {
        return null;
    }
    $clean = array();
    foreach (array('ti' => 120, 'in' => 300, 'sb' => 60, 'st' => 120, 'sm' => 400, 'em' => 300, 'ct' => 400) as $key => $limit) {
        if (isset($data[$key]) && is_string($data[$key])) {
            $clean[$key] = sanitize_textarea_field(substr($data[$key], 0, $limit));
        }
    }
    foreach (array('ce', 'ca', 'bb') as $key) {
        if (isset($data[$key]) && is_scalar($data[$key])) {
            $clean[$key] = 1 === (int) $data[$key] ? 1 : 0;
        }
    }
    foreach (array('pu', 'ep') as $key) {
        if (isset($data[$key])) {
            $clean[$key] = getaddshare_clean_url($data[$key]);
        }
    }
    if (isset($data['ac']) && is_string($data['ac'])) {
        $clean['ac'] = sanitize_hex_color($data['ac']) ?: '#2563eb';
    }
    if (isset($data['sh']) && in_array($data['sh'], array('circle', 'rounded', 'square'), true)) {
        $clean['sh'] = $data['sh'];
    }
    if (isset($data['bp']) && is_array($data['bp'])) {
        $clean['bp'] = array();
        foreach (array_slice($data['bp'], 0, 3) as $phrase) {
            if (is_string($phrase)) {
                $clean['bp'][] = sanitize_text_field(substr($phrase, 0, 60));
            }
        }
    }
    if (isset($data['f']) && is_array($data['f'])) {
        $clean['f'] = array();
        $types = array('text', 'number', 'paragraph', 'checkboxes', 'radio', 'dropdown', 'name', 'date', 'time', 'phone', 'address', 'rating', 'price', 'email', 'matrix', 'file', 'section', 'page', 'signature', 'media');
        foreach (array_slice($data['f'], 0, 40) as $field) {
            if (!is_array($field) || !isset($field['i'], $field['t']) || !is_string($field['i']) || !preg_match('/^f[0-9]{1,3}$/', $field['i']) || !in_array($field['t'], $types, true)) {
                continue;
            }
            $item = array('i' => sanitize_key($field['i']), 't' => sanitize_key($field['t']));
            foreach (array('l' => 160, 'p' => 160, 'h' => 300) as $key => $limit) {
                if (isset($field[$key]) && is_string($field[$key])) {
                    $item[$key] = sanitize_text_field(substr($field[$key], 0, $limit));
                }
            }
            foreach (array('r', 'w') as $key) {
                if (isset($field[$key]) && is_scalar($field[$key])) {
                    $item[$key] = 1 === (int) $field[$key] ? 1 : 0;
                }
            }
            if (isset($field['u'])) {
                $item['u'] = getaddshare_clean_url($field['u']);
            }
            foreach (array('o' => 30, 'm' => 20) as $key => $limit) {
                if (isset($field[$key]) && is_array($field[$key])) {
                    $item[$key] = array();
                    foreach (array_slice($field[$key], 0, $limit) as $option) {
                        if (is_string($option)) {
                            $item[$key][] = sanitize_text_field(substr($option, 0, 120));
                        }
                    }
                }
            }
            $clean['f'][] = $item;
        }
    }
    return wp_json_encode($clean);
}

function getaddshare_sanitize_profiles($value) {
    $profiles = json_decode($value, true);
    if (!is_array($profiles)) {
        return null;
    }
    $networks = array('instagram', 'tiktok', 'youtube', 'facebook', 'x', 'linkedin', 'whatsapp', 'pinterest', 'telegram', 'threads', 'bluesky');
    $clean = array();
    foreach (array_slice($profiles, 0, 30) as $profile) {
        if (!is_array($profile) || !isset($profile['network']) || !in_array($profile['network'], $networks, true)) {
            continue;
        }
        $clean[] = array(
            'network' => sanitize_key($profile['network']),
            'label' => isset($profile['label']) && is_string($profile['label']) ? sanitize_text_field(substr($profile['label'], 0, 160)) : '',
            'url' => isset($profile['url']) ? getaddshare_clean_url($profile['url']) : '',
        );
    }
    return wp_json_encode($clean);
}

function getaddshare_sanitize_widgets($widgets) {
    $widgets = is_array($widgets) ? $widgets : array();
    $allowed_attributes = array('mode', 'lang', 'layout', 'size', 'style', 'shape', 'icon-color', 'labels', 'height', 'networks', 'desktop-position', 'mobile-position', 'profiles', 'contact');
    $safe_widgets = array();
    foreach (array('share', 'follow', 'contact') as $mode) {
        $item = isset($widgets[$mode]) && is_array($widgets[$mode]) ? $widgets[$mode] : array();
        $attributes = isset($item['attributes']) && is_array($item['attributes']) ? $item['attributes'] : array();
        $safe_attributes = array();
        foreach ($allowed_attributes as $name) {
            if (!isset($attributes[$name]) || !is_scalar($attributes[$name])) {
                continue;
            }
            $value = substr((string) $attributes[$name], 0, 'contact' === $name ? 40000 : 20000);
            if ('contact' === $name) {
                $value = getaddshare_sanitize_contact($value);
            } elseif ('profiles' === $name) {
                $value = getaddshare_sanitize_profiles($value);
            } elseif ('height' === $name) {
                $value = (string) min(2000, max(40, absint($value)));
            } else {
                $value = sanitize_text_field($value);
            }
            if (is_string($value) && ('mode' !== $name || $value === $mode)) {
                $safe_attributes[$name] = $value;
            }
        }
        $safe_attributes['mode'] = $mode;
        $safe_widgets[$mode] = array('enabled' => isset($item['enabled']) && true === $item['enabled'], 'attributes' => $safe_attributes);
    }
    if ($safe_widgets['share']['enabled'] && $safe_widgets['follow']['enabled']) {
        $safe_widgets['follow']['enabled'] = false;
    }
    return $safe_widgets;
}
