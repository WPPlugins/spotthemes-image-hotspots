<?php
/**
 * The few places WordPress.org allows a Pro mention: a card on this plugin's own settings page,
 * and "Settings" / "Get Pro" / "Live demo" links on the Plugins screen.
 * Plain text and local CSS only: no remote calls, no tracking, no notices elsewhere, nothing locked.
 * All of it is hidden while the Pro add-on is active.
 *
 * @package SpotThemes\Hotspots
 */

namespace SpotThemes\Hotspots;

defined( 'ABSPATH' ) || exit;

final class Upsell {

	const DEMO_URL = 'https://spotthemes.com/hotspots/';
	const BUY_URL  = 'https://spotthemes.com/hotspots/#buy';

	public static function boot() {
		add_filter( 'plugin_action_links_' . plugin_basename( SPOTTHEMES_HS_FILE ), array( __CLASS__, 'action_links' ) );
		add_filter( 'plugin_row_meta', array( __CLASS__, 'row_meta' ), 10, 2 );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'assets' ) );
	}

	/** The Pro add-on is active on this site. */
	public static function has_pro() {
		return (bool) apply_filters( 'spotthemes_hs_has_pro', defined( 'SPOTTHEMES_HS_PRO_VERSION' ) );
	}

	private static function link( $url, $text, $class = '' ) {
		return '<a href="' . esc_url( $url ) . '" target="_blank" rel="noopener"' . ( $class ? ' class="' . esc_attr( $class ) . '"' : '' ) . '>' . esc_html( $text ) . '</a>';
	}

	public static function action_links( $links ) {
		$add = array( '<a href="' . esc_url( Settings::url() ) . '">' . esc_html__( 'Settings', 'spotthemes-image-hotspots' ) . '</a>' );
		if ( ! self::has_pro() ) {
			$add[] = self::link( self::BUY_URL, __( 'Get Pro', 'spotthemes-image-hotspots' ), 'spotthemes-get-pro' );
		}
		return array_merge( $add, (array) $links );
	}

	public static function row_meta( $meta, $file ) {
		if ( plugin_basename( SPOTTHEMES_HS_FILE ) === $file && ! self::has_pro() ) {
			$meta[] = self::link( self::DEMO_URL, __( 'Live demo', 'spotthemes-image-hotspots' ) );
		}
		return $meta;
	}

	public static function assets( $hook ) {
		if ( 'plugins.php' === $hook && ! self::has_pro() ) {
			wp_add_inline_style( 'common', '.plugins .spotthemes-get-pro{font-weight:600;color:#1f8a4c}' );
		}
		if ( false === strpos( (string) $hook, Settings::PAGE ) || self::has_pro() ) {
			return;
		}
		wp_enqueue_style( 'spotthemes-image-hotspots-upsell', SPOTTHEMES_HS_URL . 'assets/css/upsell.css', array(), SPOTTHEMES_HS_VERSION );
	}

	/** Pro features that exist in the Pro add-on (keep in step with its code). */
	private static function rows() {
		return array(
			array( __( 'WooCommerce product cards', 'spotthemes-image-hotspots' ), __( 'Photo, live price and Add to cart on the card', 'spotthemes-image-hotspots' ) ),
			array( __( 'Lookbook, list and tour layouts', 'spotthemes-image-hotspots' ), __( 'Add all to cart, feature lists, step-by-step tours', 'spotthemes-image-hotspots' ) ),
			array( __( 'Shape areas and floors', 'spotthemes-image-hotspots' ), __( 'Rooms and units with sold, reserved and available', 'spotthemes-image-hotspots' ) ),
			array( __( 'Zoom and pan', 'spotthemes-image-hotspots' ), __( 'Plus cards on hover and the night style', 'spotthemes-image-hotspots' ) ),
			array( __( 'JSON import and export', 'spotthemes-image-hotspots' ), __( 'Move hotspots between sites in one file', 'spotthemes-image-hotspots' ) ),
			array( __( 'Elementor widget', 'spotthemes-image-hotspots' ), __( 'Place any hotspot image in Elementor pages', 'spotthemes-image-hotspots' ) ),
		);
	}

	/** Card on this plugin's own settings page. */
	public static function card() {
		if ( self::has_pro() ) {
			return;
		}
		echo '<section class="spotthemes-upsell" aria-labelledby="spotthemes-upsell-h">';
		echo '<div class="spotthemes-upsell-ch"><span class="ic" aria-hidden="true">◇</span><span id="spotthemes-upsell-h">' . esc_html__( 'Pro', 'spotthemes-image-hotspots' ) . '</span></div>';
		echo '<p class="spotthemes-upsell-story">' . esc_html__( 'Your images, ready to sell.', 'spotthemes-image-hotspots' ) . ' <span>' . esc_html__( 'Pro adds WooCommerce product cards, lookbooks and guided tours.', 'spotthemes-image-hotspots' ) . '</span></p>';
		echo '<ul class="spotthemes-upsell-rows">';
		foreach ( self::rows() as $i => $r ) {
			echo '<li><span class="n">' . esc_html( sprintf( '%02d', $i + 1 ) ) . '</span><span class="t">' . esc_html( $r[0] ) . '</span><span class="d">' . esc_html( $r[1] ) . '</span><span class="ok" aria-hidden="true">✓</span></li>';
		}
		echo '</ul>';
		echo '<p class="spotthemes-upsell-price">' . esc_html__( 'From $49 a year', 'spotthemes-image-hotspots' ) . '<i aria-hidden="true">·</i>' . esc_html__( 'Your hotspots keep working if you stop paying', 'spotthemes-image-hotspots' ) . '</p>';
		echo wp_kses_post( '<p class="spotthemes-upsell-btns">' . self::link( self::BUY_URL, __( 'Get Pro', 'spotthemes-image-hotspots' ), 'button button-primary' ) . ' ' . self::link( self::DEMO_URL, __( 'See live demo', 'spotthemes-image-hotspots' ), 'button' ) . '</p>' );
		echo '</section>';
	}
}
