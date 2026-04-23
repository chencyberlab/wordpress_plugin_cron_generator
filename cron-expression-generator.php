<?php
/**
 * Plugin Name: Cron Expression Generator
 * Plugin URI:  https://example.com/cron-expression-generator
 * Description: Front-end cron expression generator and explainer with real-time preview, validation, and dark mode. Use the [cron_generator] shortcode to embed it anywhere.
 * Version:     1.0.0
 * Author:      You
 * License:     GPL-2.0-or-later
 * Text Domain: cron-expression-generator
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

define( 'CEG_VERSION', '1.0.0' );
define( 'CEG_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
define( 'CEG_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );

/**
 * Register front-end styles & scripts. Registered (not enqueued) so they only
 * load on pages that actually use the shortcode.
 */
function ceg_register_assets() {
    wp_register_style(
        'ceg-style',
        CEG_PLUGIN_URL . 'assets/css/cron-generator.css',
        array(),
        CEG_VERSION
    );

    wp_register_script(
        'ceg-script',
        CEG_PLUGIN_URL . 'assets/js/cron-generator.js',
        array(),
        CEG_VERSION,
        true
    );
}
add_action( 'wp_enqueue_scripts', 'ceg_register_assets' );

/**
 * [cron_generator] shortcode.
 *
 * Attributes:
 *   mode   : "both" (default), "generator", "parser"
 *   fields : "6" (default, includes seconds) or "5" (classic unix cron)
 *   dark   : "auto" (default), "on", "off"
 */
function ceg_shortcode( $atts ) {
    $atts = shortcode_atts(
        array(
            'mode'   => 'both',
            'fields' => '6',
            'dark'   => 'auto',
        ),
        $atts,
        'cron_generator'
    );

    wp_enqueue_style( 'ceg-style' );
    wp_enqueue_script( 'ceg-script' );

    $mode   = in_array( $atts['mode'], array( 'both', 'generator', 'parser' ), true ) ? $atts['mode'] : 'both';
    $fields = ( '5' === $atts['fields'] ) ? '5' : '6';
    $dark   = in_array( $atts['dark'], array( 'auto', 'on', 'off' ), true ) ? $atts['dark'] : 'auto';

    ob_start();
    include CEG_PLUGIN_DIR . 'templates/cron-ui.php';
    return ob_get_clean();
}
add_shortcode( 'cron_generator', 'ceg_shortcode' );
