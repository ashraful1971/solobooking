import Dashboard from '@/features/dashboard';
import Bookings from '@/features/bookings';
import BookingTypes from '@/features/booking-types';
import Payments from '@/features/payments';
import Settings from '@/features/settings';
import type { ComponentType } from 'react';

interface AppRoute {
  name: string;
  path: string;
  component: ComponentType;
}

export const routes: AppRoute[] = [
  { name: 'Dashboard',     path: '/dashboard',    component: Dashboard    },
  { name: 'Bookings',      path: '/bookings',     component: Bookings     },
  { name: 'Booking Types', path: '/booking_types',component: BookingTypes },
  { name: 'Payments',      path: '/payments',     component: Payments     },
  { name: 'Options',       path: '/options',      component: Settings     },
];
