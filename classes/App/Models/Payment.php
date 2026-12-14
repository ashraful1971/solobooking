<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

class Payment extends Model {

	protected static $table_name = 'sb_payments';

	protected static $timestamps = true;

	protected static $fillable = array( 'amount', 'method', 'transaction_id', 'status', 'data' );

	protected static $casts = array(
		'id'     => 'int',
		'amount' => 'int',
		'data'   => 'json',
	);
}
