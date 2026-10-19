export interface BookingType {
  id: number;
  name: string;
  duration: number;
  price: number;
  deposit_type: 'fixed' | 'percent';
  deposit_amount: number;
  buffer_time: number;
  description: string | null;
}

export interface Booking {
  id: number;
  booking_type_id: number;
  name: string;
  phone: string;
  email: string;
  start_local: string;
  end_local: string;
  amount: number;
  paid_amount: number;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'expired';
  description: string | null;
  payment_id: number | null;
  created_at: string;
}

export interface Payment {
  id: number;
  amount: number;
  method: string;
  transaction_id: string | null;
  status: string;
  created_at: string;
}

export interface Option {
  id: number;
  name: string;
  value: string;
}

export interface PaginatedResponse<T> {
  results: T[];
  total: number;
  limit: number;
  last_page: number | false;
  counts?: Record<string, number>;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface DashboardData {
  total_bookings: number;
  approved_bookings: number;
  pending_bookings: number;
  total_revenue: number;
  upcoming_bookings: Array<{
    name: string;
    start_local: string;
    end_local: string;
    status: string;
    service: string;
  }>;
}
