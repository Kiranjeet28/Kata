export const EVENT_CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventInput {
  name: string;
  venue: string;
  category: EventCategory;
  date: string;
  price: number;
  availableSeats: number;
}

export interface Event extends EventInput {
  id: string;
  eventCode: string;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: EventCategory;
  date?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
  sortBy?: 'date' | 'name' | 'price';
  sortOrder?: 'asc' | 'desc';
}

export interface EventPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface EventListResponse {
  events: Event[];
  pagination?: EventPagination;
}
