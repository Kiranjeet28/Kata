export interface BookingHold {
  id: string;
  user_id: string;
  event_id: string;
  quantity: number;
  expires_at: string;
  status: 'held';
}
