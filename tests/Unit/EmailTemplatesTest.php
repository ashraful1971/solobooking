<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Support\EmailTemplates;

final class EmailTemplatesTest extends TestCase {

	public function test_replaces_known_placeholders(): void {
		$text = EmailTemplates::replace(
			'Hi {customer_name}, see you at {business_name} for {service}',
			[
				'customer_name' => 'Ana',
				'business_name' => 'Sunny Studio',
				'service'       => 'Haircut',
			]
		);

		$this->assertSame( 'Hi Ana, see you at Sunny Studio for Haircut', $text );
	}

	public function test_unknown_placeholders_are_left_as_typed(): void {
		$this->assertSame( 'Hi {nobody}, {customer_name}', EmailTemplates::replace( 'Hi {nobody}, {customer_name}', [ 'customer_name' => '{customer_name}' ] ) );
	}

	public function test_replaced_values_are_not_expanded_again(): void {
		$this->assertSame(
			'Ana {service}',
			EmailTemplates::replace(
				'{customer_name}',
				[
					'customer_name' => 'Ana {service}',
					'service'       => 'X',
				]
			)
		);
	}

	public function test_every_kind_has_a_default_subject_and_message(): void {
		$defaults = EmailTemplates::defaults();

		foreach ( EmailTemplates::KINDS as $kind ) {
			$this->assertNotSame( '', $defaults[ $kind ]['subject'] );
			$this->assertStringContainsString( '{customer_name}', $defaults[ $kind ]['message'] );
		}
	}
}
