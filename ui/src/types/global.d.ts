interface SoloBookingConfig {
  rest_url: string;
  nonce: string;
  plugin_url: string;
}

declare global {
  // Available as bare `soloBooking` in hooks (WordPress localizes it on window)
  const soloBooking: SoloBookingConfig;

  interface Window {
    soloBooking: SoloBookingConfig;
    siteShadowRoot: ShadowRoot;
  }
}

export {};
