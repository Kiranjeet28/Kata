export interface Booking {
  id: string;
  user_id: string;
  event_id: string;
  quantity: number;
  total_price: number;
  booking_date: string;
  status: 'confirmed' | 'cancelled';
}
