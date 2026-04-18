import Payments from '@/pages/Payments/Index';
import Bookings from '@/pages/Bookings/Index';
import BookingTypes from '@/pages/BookingTypes/Index';
import Dashboard from '@/pages/Dashboard/Dashboard';
import Settings from '@/pages/Settings/Setttings';
import type { ComponentType } from 'react';

interface AppRoute {
  name: string;
  path: string;
  component: ComponentType;
}

export const routes: AppRoute[] = [
  { name: 'Dashboard',     path: '/dashboard',     component: Dashboard },
  { name: 'Bookings',      path: '/bookings',       component: Bookings },
  { name: 'Booking Types', path: '/booking_types',  component: BookingTypes },
  { name: 'Payments',      path: '/payments',       component: Payments },
  { name: 'Options',       path: '/options',        component: Settings },
];
