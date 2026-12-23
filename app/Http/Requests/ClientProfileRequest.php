<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Http\FormRequest;

class ClientProfileRequest extends FormRequest {

	public function labels(): array {
		return array( 'email' => __( 'Email', 'solo-booking' ) );
	}

	public function rules(): array {
		return array( 'email' => array( 'required', 'max:254' ) );
	}
}
