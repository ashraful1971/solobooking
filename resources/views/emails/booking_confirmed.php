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
    <h1><?php esc_html_e( 'Booking Confirmed', 'solo-booking' ); ?></h1>
  </div>
  <div class="body">
    <p><?php /* translators: %s: customer name */ printf( esc_html__( 'Hi %s,', 'solo-booking' ), esc_html( $booking->name ) ); ?></p>
    <p><?php esc_html_e( 'Your booking has been received. Here are your details:', 'solo-booking' ); ?></p>
    <div class="details">
      <?php if ( ! empty( $service ) ) : ?>
      <div class="row">
        <span class="label"><?php esc_html_e( 'Service', 'solo-booking' ); ?></span>
        <span class="value"><?php echo esc_html( $service ); ?></span>
      </div>
      <?php endif; ?>
      <?php foreach ( $when as $solo_booking_label => $solo_booking_value ) : ?>
      <div class="row">
        <span class="label"><?php echo esc_html( $solo_booking_label ); ?></span>
        <span class="value"><?php echo esc_html( $solo_booking_value ); ?></span>
      </div>
      <?php endforeach; ?>
      <div class="row">
        <span class="label"><?php esc_html_e( 'Status', 'solo-booking' ); ?></span>
        <span class="value"><?php echo esc_html( \Techimium\SoloBooking\Enums\BookingStatus::label( (string) $booking->status ) ); ?></span>
      </div>
      <?php if ( (float) $booking->amount > 0 ) : ?>
      <div class="row">
        <span class="label"><?php esc_html_e( 'Amount', 'solo-booking' ); ?></span>
        <span class="value"><?php echo esc_html( $amount ); ?></span>
      </div>
      <?php endif; ?>
    </div>
    <p><?php esc_html_e( 'A calendar invite is attached so you can add this to your calendar. If you have any questions, just reply to this email.', 'solo-booking' ); ?></p>
    <?php if ( ! empty( $manageUrl ) ) : ?>
    <p><?php esc_html_e( 'Need to cancel? You can manage your booking here:', 'solo-booking' ); ?><br><a href="<?php echo esc_url( $manageUrl ); ?>"><?php echo esc_html( $manageUrl ); ?></a></p>
    <?php endif; ?>
  </div>
  <div class="footer">
    <?php echo esc_html( $business ); ?><?php if ( ! empty( $contact ) ) : ?> · <?php echo esc_html( $contact ); ?><?php endif; ?>
  </div>
</div>
</body>
</html>
