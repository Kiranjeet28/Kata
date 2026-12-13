import type { EventCategory } from './event';

export interface Booking {
  id: string;
  user_id: string;
  event_id: string;
  quantity: number;
  total_price: number;
  booking_date: string;
  status: 'confirmed' | 'cancelled';
  userId: string;
  userName?: string;
  eventId: string;
  eventCode?: string;
  eventName?: string;
  venue?: string;
  category?: EventCategory;
  eventDateTime?: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: string;
  event?: { name: string; date: string; eventCode?: string; venue?: string; category?: EventCategory };
  currentEventDateTime?: string;
}
