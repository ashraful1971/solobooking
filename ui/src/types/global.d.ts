interface SoloBookingConfig {
  rest_url: string;
  nonce: string;
  plugin_url: string;
  stripe_key?: string | null;
  accept_cash?: boolean;
  accept_card?: boolean;
  redirect_url?: string;
  business_tz?: string;
  timezone_mode?: string;
  currency?: string;
  start_of_week?: number | string;
  business_name?: string;
  business_email?: string;
  success_message?: string;
  /** Visitor form design (C9 `BookingForm::design()`). */
  design?: 'coast' | 'bloom' | 'tempo';
  /** Admin only: the site address. */
  site_url?: string;
  /** Admin only: the current user's layout preferences. */
  preferences?: {
    statistics: boolean;
    coastal: boolean;
    section_icons: boolean;
    reduce_motion: boolean;
  };
}

declare global {
  // Available as bare `soloBooking` in hooks (WordPress localizes it on window)
  const soloBooking: SoloBookingConfig;

  interface Window {
    soloBooking: SoloBookingConfig;
  }
}

export {};
