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
}
