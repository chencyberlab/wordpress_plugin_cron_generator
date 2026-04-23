<?php
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}
// $mode, $fields, $dark are provided by the shortcode handler.
$ceg_id = 'ceg-' . wp_generate_uuid4();
?>
<div
    id="<?php echo esc_attr( $ceg_id ); ?>"
    class="ceg-wrap"
    data-mode="<?php echo esc_attr( $mode ); ?>"
    data-fields="<?php echo esc_attr( $fields ); ?>"
    data-dark="<?php echo esc_attr( $dark ); ?>">

    <header class="ceg-header">
        <h2 class="ceg-title">Cron Expression Tool</h2>
        <div class="ceg-theme-switch">
            <label class="ceg-switch" title="Toggle dark mode">
                <input type="checkbox" class="ceg-dark-toggle" />
                <span class="ceg-slider"></span>
            </label>
            <span class="ceg-theme-label">Dark mode</span>
        </div>
    </header>

    <?php
    // Reusable format-toggle + help popover block.
    $render_format_toggle = function ( $fields ) {
        $group_name = 'fmt-' . wp_generate_uuid4();
        ?>
        <div class="ceg-format-bar">
            <div class="ceg-format-toggle" role="group" aria-label="Cron format">
                <span class="ceg-format-label">Format:</span>
                <label class="ceg-seg">
                    <input type="radio" name="<?php echo esc_attr( $group_name ); ?>" class="ceg-fmt-radio" value="5" <?php checked( $fields, '5' ); ?> />
                    <span>5-field</span>
                </label>
                <label class="ceg-seg">
                    <input type="radio" name="<?php echo esc_attr( $group_name ); ?>" class="ceg-fmt-radio" value="6" <?php checked( $fields, '6' ); ?> />
                    <span>6-field (with seconds)</span>
                </label>
                <button type="button" class="ceg-help-btn" data-action="toggle-help" aria-expanded="false" title="When to use 5 vs 6?">?</button>
            </div>
            <div class="ceg-help-panel" hidden>
                <div class="ceg-help-grid">
                    <div class="ceg-help-col">
                        <strong>5-field <code>m h dom mon dow</code></strong>
                        <p>Classic Unix cron. Smallest unit: <em>1 minute</em>.</p>
                        <p><strong>Use for:</strong> Linux/macOS crontab, WordPress wp-cron, GitHub Actions, Kubernetes CronJobs, Laravel scheduler, node-cron, Vercel, most SaaS schedulers.</p>
                    </div>
                    <div class="ceg-help-col">
                        <strong>6-field <code>s m h dom mon dow</code></strong>
                        <p>Adds seconds. Smallest unit: <em>1 second</em>.</p>
                        <p><strong>Use for:</strong> Quartz (Java), Spring <code>@Scheduled</code>, .NET Hangfire, Quartz.NET, or any scheduler that documents a seconds field.</p>
                    </div>
                </div>
                <p class="ceg-help-tip"><strong>Not sure?</strong> Pick <strong>5-field</strong>. It's the most widely supported format.</p>
            </div>
        </div>
        <?php
    };
    ?>

    <?php if ( 'parser' !== $mode ) : ?>
    <section class="ceg-panel ceg-generator">
        <h3 class="ceg-panel-title">Generator</h3>
        <p class="ceg-panel-sub">Pick your schedule; the expression updates live.</p>

        <?php $render_format_toggle( $fields ); ?>

        <div class="ceg-tabs" role="tablist">
            <?php
            $tabs = array(
                'seconds'     => 'Seconds',
                'minutes'     => 'Minutes',
                'hours'       => 'Hours',
                'dayofmonth'  => 'Day of month',
                'month'       => 'Month',
                'dayofweek'   => 'Day of week',
                'year'        => 'Year',
            );
            $first = true;
            foreach ( $tabs as $key => $label ) :
                $extra_cls = ( 'seconds' === $key ) ? ' ceg-tab-seconds' : '';
                $is_first  = $first && ! ( 'seconds' === $key && '5' === $fields );
                if ( 'seconds' === $key && '5' === $fields ) {
                    $extra_cls .= ' hidden';
                }
                ?>
                <button type="button"
                    class="ceg-tab<?php echo $is_first ? ' is-active' : ''; ?><?php echo esc_attr( $extra_cls ); ?>"
                    data-tab="<?php echo esc_attr( $key ); ?>"
                    role="tab">
                    <?php echo esc_html( $label ); ?>
                </button>
                <?php
                if ( $is_first ) {
                    $first = false;
                }
            endforeach;
            ?>
        </div>

        <div class="ceg-tab-panels">
            <?php
            $panels = array(
                'seconds'    => array( 'Seconds', 0, 59, 's' ),
                'minutes'    => array( 'Minutes', 0, 59, 'm' ),
                'hours'      => array( 'Hours', 0, 23, 'h' ),
                'dayofmonth' => array( 'Day of month', 1, 31, 'dom' ),
                'month'      => array( 'Month', 1, 12, 'mon' ),
                'dayofweek'  => array( 'Day of week', 0, 6, 'dow' ),
                'year'       => array( 'Year', 1970, 2099, 'y' ),
            );
            $first = true;
            foreach ( $panels as $key => $cfg ) :
                list( $label, $min, $max, $slug ) = $cfg;
                $is_hidden_by_format = ( 'seconds' === $key && '5' === $fields );
                $is_first            = $first && ! $is_hidden_by_format;
                $hidden              = ( $is_first ? '' : ' hidden' );
                ?>
                <div class="ceg-tab-panel<?php echo esc_attr( $hidden ); ?><?php echo 'seconds' === $key ? ' ceg-panel-seconds' : ''; ?>" data-panel="<?php echo esc_attr( $key ); ?>">
                    <fieldset class="ceg-fieldset" data-field="<?php echo esc_attr( $slug ); ?>">
                        <legend class="ceg-legend"><?php echo esc_html( $label ); ?></legend>

                        <label class="ceg-radio">
                            <input type="radio" name="mode-<?php echo esc_attr( $slug ); ?>" value="every" checked />
                            <span>Every <?php echo esc_html( strtolower( $label ) ); ?></span>
                        </label>

                        <label class="ceg-radio">
                            <input type="radio" name="mode-<?php echo esc_attr( $slug ); ?>" value="interval" />
                            <span>Every
                                <input type="number" class="ceg-num" data-input="interval-step" min="1" max="<?php echo esc_attr( $max ); ?>" value="1" />
                                <?php echo esc_html( strtolower( $label ) ); ?>(s) starting at
                                <input type="number" class="ceg-num" data-input="interval-start" min="<?php echo esc_attr( $min ); ?>" max="<?php echo esc_attr( $max ); ?>" value="<?php echo esc_attr( $min ); ?>" />
                            </span>
                        </label>

                        <label class="ceg-radio">
                            <input type="radio" name="mode-<?php echo esc_attr( $slug ); ?>" value="specific" />
                            <span class="ceg-specific-wrap">
                                Specific <?php echo esc_html( strtolower( $label ) ); ?>(s):
                                <span class="ceg-checkbox-grid" data-input="specific">
                                    <?php
                                    if ( 'dow' === $slug ) {
                                        $names = array( 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat' );
                                        for ( $i = 0; $i <= 6; $i++ ) {
                                            printf(
                                                '<label class="ceg-chip"><input type="checkbox" value="%d"/><span>%s</span></label>',
                                                esc_attr( $i ),
                                                esc_html( $names[ $i ] )
                                            );
                                        }
                                    } elseif ( 'mon' === $slug ) {
                                        $names = array( '', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec' );
                                        for ( $i = 1; $i <= 12; $i++ ) {
                                            printf(
                                                '<label class="ceg-chip"><input type="checkbox" value="%d"/><span>%s</span></label>',
                                                esc_attr( $i ),
                                                esc_html( $names[ $i ] )
                                            );
                                        }
                                    } else {
                                        for ( $i = $min; $i <= $max; $i++ ) {
                                            printf(
                                                '<label class="ceg-chip"><input type="checkbox" value="%1$d"/><span>%1$d</span></label>',
                                                esc_attr( $i )
                                            );
                                        }
                                    }
                                    ?>
                                </span>
                            </span>
                        </label>

                        <label class="ceg-radio">
                            <input type="radio" name="mode-<?php echo esc_attr( $slug ); ?>" value="range" />
                            <span>Range
                                <input type="number" class="ceg-num" data-input="range-from" min="<?php echo esc_attr( $min ); ?>" max="<?php echo esc_attr( $max ); ?>" value="<?php echo esc_attr( $min ); ?>" />
                                to
                                <input type="number" class="ceg-num" data-input="range-to" min="<?php echo esc_attr( $min ); ?>" max="<?php echo esc_attr( $max ); ?>" value="<?php echo esc_attr( $max ); ?>" />
                            </span>
                        </label>

                        <?php if ( 'dom' === $slug || 'dow' === $slug ) : ?>
                            <label class="ceg-radio">
                                <input type="radio" name="mode-<?php echo esc_attr( $slug ); ?>" value="any" />
                                <span>No specific value (?)</span>
                            </label>
                        <?php endif; ?>
                    </fieldset>
                </div>
                <?php
                if ( $is_first ) {
                    $first = false;
                }
            endforeach;
            ?>
        </div>

        <div class="ceg-output">
            <label class="ceg-output-label">Expression</label>
            <div class="ceg-expression-row">
                <code class="ceg-expression" data-output="expression">* * * * * *</code>
                <button type="button" class="ceg-copy-btn" data-copy="expression" title="Copy">Copy</button>
                <button type="button" class="ceg-reset-btn" data-action="reset-generator" title="Reset all fields">Reset</button>
            </div>
            <div class="ceg-human" data-output="human">Every second</div>
        </div>

        <div class="ceg-presets">
            <span class="ceg-presets-label">Presets:</span>
            <button type="button" class="ceg-preset" data-preset="@hourly">Hourly</button>
            <button type="button" class="ceg-preset" data-preset="@daily">Daily</button>
            <button type="button" class="ceg-preset" data-preset="@weekly">Weekly</button>
            <button type="button" class="ceg-preset" data-preset="@monthly">Monthly</button>
            <button type="button" class="ceg-preset" data-preset="@yearly">Yearly</button>
        </div>
    </section>
    <?php endif; ?>

    <?php if ( 'generator' !== $mode ) : ?>
    <section class="ceg-panel ceg-parser">
        <h3 class="ceg-panel-title">Parser / Explainer</h3>
        <p class="ceg-panel-sub">Paste a cron expression to validate and translate it. Pick the format below so validation matches your target scheduler.</p>

        <?php $render_format_toggle( $fields ); ?>

        <div class="ceg-parser-input-row">
            <input type="text"
                class="ceg-parser-input"
                data-input="parser"
                placeholder="e.g. 0 30 9 * * 1-5"
                spellcheck="false"
                autocomplete="off" />
            <button type="button" class="ceg-reset-btn" data-action="reset-parser" title="Clear input">Reset</button>
        </div>

        <div class="ceg-parser-status" data-output="parser-status"></div>
        <div class="ceg-parser-human" data-output="parser-human"></div>
        <div class="ceg-parser-breakdown" data-output="parser-breakdown"></div>
    </section>
    <?php endif; ?>
</div>
