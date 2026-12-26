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
    <h1><?php esc_html_e( 'New Booking', 'solo-booking' ); ?></h1>
  </div>
  <div class="body">
    <p><?php esc_html_e( 'A new booking has been submitted:', 'solo-booking' ); ?></p>
    <div class="details">
      <div class="row">
        <span class="label"><?php esc_html_e( 'Name', 'solo-booking' ); ?></span>
        <span class="value"><?php echo esc_html( $booking->name ); ?></span>
      </div>
      <div class="row">
        <span class="label"><?php esc_html_e( 'Email', 'solo-booking' ); ?></span>
        <span class="value"><?php echo esc_html( $booking->email ); ?></span>
      </div>
      <?php if ( ! empty( $booking->phone ) ) : ?>
      <div class="row">
        <span class="label"><?php esc_html_e( 'Phone', 'solo-booking' ); ?></span>
        <span class="value"><?php echo esc_html( $booking->phone ); ?></span>
      </div>
      <?php endif; ?>
      <?php if ( ! empty( $service ) ) : ?>
      <div class="row">
        <span class="label"><?php esc_html_e( 'Service', 'solo-booking' ); ?></span>
        <span class="value"><?php echo esc_html( $service ); ?></span>
      </div>
      <?php endif; ?>
      <div class="row">
        <span class="label"><?php esc_html_e( 'Date & Time', 'solo-booking' ); ?></span>
        <span class="value"><?php echo esc_html( date_i18n( get_option( 'date_format' ) . ' ' . get_option( 'time_format' ), strtotime( $booking->start_local ) ) ); ?></span>
      </div>
      <div class="row">
        <span class="label"><?php esc_html_e( 'Status', 'solo-booking' ); ?></span>
        <span class="value"><?php echo esc_html( \Techimium\SoloBooking\App\Constants\BookingStatus::label( (string) $booking->status ) ); ?></span>
      </div>
      <?php if ( (float) $booking->amount > 0 ) : ?>
      <div class="row">
        <span class="label"><?php esc_html_e( 'Amount', 'solo-booking' ); ?></span>
        <span class="value"><?php echo esc_html( $amount ); ?></span>
      </div>
      <?php endif; ?>
      <?php foreach ( (array) ( $booking->answers ?? [] ) as $answer ) : ?>
      <div class="row">
        <span class="label"><?php echo esc_html( $answer['label'] ); ?></span>
        <span class="value"><?php echo nl2br( esc_html( \Techimium\SoloBooking\App\Support\Questions::display( $answer ) ) ); ?></span>
      </div>
      <?php endforeach; ?>
    </div>
    <p><?php esc_html_e( 'Log in to your dashboard to review and approve this booking.', 'solo-booking' ); ?></p>
  </div>
  <div class="footer">
    <?php echo esc_html( get_bloginfo( 'name' ) ); ?> · Solo Booking
  </div>
</div>
</body>
</html>
