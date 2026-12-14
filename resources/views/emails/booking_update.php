<?php defined( 'ABSPATH' ) || exit; ?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
.wrap { max-width: 560px; margin: 32px auto; background: #fff; border-radius: 8px; overflow: hidden; border: 1px solid #e0e0e0; }
.header { background: #1a1a1a; color: #fff; padding: 28px 32px; }
.header h1 { margin: 0; font-size: 20px; font-weight: 600; }
.body { padding: 28px 32px; color: #333; }
.body p { margin: 0 0 16px; line-height: 1.6; }
.details { background: #f9f9f9; border-radius: 6px; padding: 18px 20px; margin: 20px 0; }
.row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #eee; font-size: 14px; }
.row:last-child { border-bottom: none; }
.label { color: #888; }
.value { font-weight: 600; color: #1a1a1a; }
.footer { padding: 20px 32px; font-size: 12px; color: #aaa; border-top: 1px solid #eee; text-align: center; }
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <h1><?php echo esc_html( $heading ); ?></h1>
  </div>
  <div class="body">
    <?php foreach ( $intro as $solo_booking_line ) : ?>
    <p><?php echo nl2br( esc_html( $solo_booking_line ) ); ?></p>
    <?php endforeach; ?>
    <div class="details">
      <?php foreach ( $rows as $solo_booking_label => $solo_booking_value ) : ?>
      <div class="row">
        <span class="label"><?php echo esc_html( $solo_booking_label ); ?></span>
        <span class="value"><?php echo esc_html( $solo_booking_value ); ?></span>
      </div>
      <?php endforeach; ?>
    </div>
    <?php if ( ! empty( $manageUrl ) ) : ?>
    <p><?php echo esc_html( $linkLabel ); ?><br><a href="<?php echo esc_url( $manageUrl ); ?>"><?php echo esc_html( $manageUrl ); ?></a></p>
    <?php endif; ?>
    <?php if ( ! empty( $outro ) ) : ?>
    <p><?php echo esc_html( $outro ); ?></p>
    <?php endif; ?>
  </div>
  <div class="footer">
    <?php echo esc_html( $business ); ?><?php if ( ! empty( $contact ) ) : ?> · <?php echo esc_html( $contact ); ?><?php endif; ?>
  </div>
</div>
</body>
</html>
