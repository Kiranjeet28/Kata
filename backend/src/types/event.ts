export interface EventInput {
  name: string;
  venue: string;
  category: string;
  date: string;
  price: number;
}

export interface Event extends EventInput {
  id: string;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  date?: string;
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
