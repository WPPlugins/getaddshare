=== getaddshare Widgets ===
Contributors: getaddshare
Tags: social media, sharing, share buttons, contact form, widgets
Requires at least: 6.2
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.2.7
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Social sharing, profile, and contact widgets with a built-in editor. Configure them once in WordPress and display them across your website.

== Description ==

getaddshare adds three widgets to your website. Configure them in the Widget Studio in your WordPress dashboard, enable them with one click, and they will appear automatically across your site.

**The three widgets**

* **Share** – A social sharing bar with selectable networks, placement options (side of the page or bottom), size, shape, and colors. On mobile devices, it appears as a compact bar at the bottom of the screen.
* **Follow** – Direct links to your social media profiles.
* **Contact form** – Lets visitors email you directly. Includes CAPTCHA, honeypot protection, a consent checkbox, file attachments, and rate limiting.

**Backend settings**

* **Display locations** – Choose whether widgets appear on the homepage, posts, pages, archives, and other content types.
* **Exclusion list** – Exclude individual pages by ID or path, for example `42`, `/privacy/`, or `/shop/*`.
* **Hide from editors** – Hide widgets from logged-in users with editing permissions.
* **Recipient email address** – Choose where contact form messages are sent. Messages are sent using WordPress `wp_mail()`; no SMTP credentials are required in the plugin.
* **Delete data on uninstall** – Optionally remove all plugin data when uninstalling the plugin.

**Convenience features**

* “Settings” and “View details” links directly in the plugin list.
* A “Help & Info” section in the dashboard with shortcodes, tips, and a status overview.
* A “getaddshare Widget” block and shortcode for placing widgets in specific locations.

== Installation ==

1. In WordPress, go to Plugins > Add New Plugin > Upload Plugin and upload `getaddshare-wordpress.zip`.
2. Activate “getaddshare Widgets”.
3. Open “getaddshare” from the WordPress admin menu. The Widget Studio is embedded directly in the dashboard.
4. Configure Share, Follow, and Contact Form, enable the widgets you want, and click “Save in WordPress”.
5. Under “Settings”, choose where the widgets should appear, then save your changes.

You can also open the settings using the “Settings” link in the plugin list.

== Frequently Asked Questions ==

= How do I place a widget in a specific location? =

Use the “getaddshare Widget” block in the block editor or the shortcode `[getaddshare_widget type="share"]`. Available types are `share`, `follow`, and `contact`. A widget added using a block or shortcode is displayed regardless of the automatic display-location settings.

= Why is the widget not appearing on my website? =

Check the following:

1. Is the widget enabled in the Studio, and did you click “Save in WordPress”?
2. Is the relevant location enabled under “Where should the widgets appear?”?
3. Is the page included in the exclusion list?
4. Are you logged in as an editor while “Hide from logged-in editors” is enabled?
5. Does your theme call `wp_body_open` or `wp_footer`?

= How do I exclude pages? =

In Settings, add one page ID or path per line under “Exclude these pages”. A `*` at the end excludes everything below that path, for example `/shop/*`.

= Can I control the display using code? =

Yes. Use the `getaddshare_should_display` filter to allow or prevent automatic display on a page:

`add_filter('getaddshare_should_display', function ($display) { return is_user_logged_in() ? false : $display; });`

= Contact form messages are not arriving. What should I do? =

The form uses the WordPress mail handler `wp_mail`; you do not need to enter SMTP details in the plugin. Check the recipient address under “Settings”. If your hosting provider does not support WordPress mail or messages are not delivered, configure mail delivery at the WordPress or hosting level (for example, with an SMTP plugin).

= What happens to my data when I delete the plugin? =

By default, settings are retained so you can reinstall the plugin later without losing them. Enable “Delete all plugin data on uninstall” if you want the data removed.

== Contact Form ==

Messages are sent to the configured recipient using `wp_mail`. The form includes CAPTCHA, honeypot protection, rate limiting, and upload validation (JPG, PNG, WebP, PDF, and TXT files up to 5 MB).

== Theme Compatibility ==

Automatic display uses the `wp_body_open` and `wp_footer` hooks. A theme that does not provide these hooks cannot display widgets automatically. Add at least one of the hooks to your theme or use a block or shortcode instead.

== Privacy ==

The widgets are loaded from the plugin directory on your own WordPress installation. Contact form data entered by visitors is submitted to WordPress and emailed to the configured recipient.

== Source code and build ==

The readable sources for the bundled editor and widgets are included in `source/`; the compiled files used by the plugin are in `app/`. Website-only images unrelated to the WordPress editor and widgets are omitted from `source/public/` to reduce the package size. `source/package.json`, `source/pnpm-lock.yaml`, and `source/pnpm-workspace.yaml` specify the build dependencies and configuration. Install Node.js 20.9 or newer and pnpm 12.3.4, then run `pnpm install --frozen-lockfile` in `source/`, followed by `GETADDSHARE_WP_BUILD=1 pnpm exec next build` and `node scripts/wordpress-build-app.mjs ../app`. Copy `source/.wp-build/addshare-consent.js` to `assets/consent.js`. The widget build uses React and ReactDOM provided by WordPress. Builds may require network access to obtain packages and Google fonts. `source/THIRD-PARTY-LICENSES.txt` lists the bundled packages and stylesheet dependencies, their installed versions, licenses, and repositories; their available license and notice texts are included as `.txt` files in `source/licenses/`. Build-only dependencies are not distributed in the plugin.

== Security ==

* Settings and widget configuration can only be saved by users with the `manage_options` capability and a valid nonce.
* Messages between the Studio and widgets are accepted only from the plugin’s own origin.
* Form submissions are validated and sanitized server-side and protected against requests from unauthorized origins.

== Changelog ==

= 1.2.7 =
* Uses .txt extensions for third-party license and notice files in the plugin package.
* Limits the included license information to bundled packages and stylesheet dependencies instead of build-only dependencies.
* Excludes unrelated website images from the packaged build sources to reduce the download size.

= 1.2.6 =
* Loads the consent script locally and enqueues administration assets through WordPress.
* Sanitizes widget settings and nested contact and profile data using shared validation.
* Includes build sources and third-party license information.

= 1.2.5 =
* Removes the global start animation and the temporary “Connecting to WordPress” loading message.

= 1.2.4 =
* Removes the global right-click quick navigation and protected-content popups from the embedded WordPress editor.
* Normalizes WordPress subpaths consistently for Studio and splash routes.

= 1.2.3 =
* Prevents the splash intro from appearing in the WordPress widget embed and updates the cache version.

= 1.2.1 =
* Loads Widget Studio assets relative to the plugin directory, including when the plugin is installed in a custom directory.
* Removes the misleading notice that the plugin must be installed in the default directory.

= 1.1.1 =
* Contact form messages are sent exclusively through WordPress `wp_mail`; only the recipient address needs to be configured in the plugin.
* Adds the plugin version to the Studio URL so updated Studio and widget files are not loaded from an outdated browser cache.

= 1.1.0 =
* New: Display-location options (homepage, posts, pages, and other content) and an exclusion list by ID or path.
* New: Option to hide widgets from logged-in editors.
* New: Custom subject line for contact emails with the `{site}` placeholder.
* New: `getaddshare_should_display` filter for controlling display in code.
* New: “Settings”, “View details”, and “Help” links in the plugin list.
* New: “Help & Info” section with shortcodes and a status overview.
* New: Option to delete all data on uninstall.
* Updated: Installation guide and README.

= 1.0.4 =
* Embeds the Widget Studio directly in WordPress again, with a larger display and automatic height adjustment.

= 1.0.0 =
* Initial release with Share, Follow, and Contact Form widgets.

== Upgrade Notice ==

= 1.1.1 =
Contact form messages are sent using WordPress `wp_mail`; only the recipient address needs to be configured in the plugin. Studio and widget URLs include the plugin version after updates so the current color settings are loaded.
