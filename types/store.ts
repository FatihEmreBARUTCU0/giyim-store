export type SavedAddress = {
  id: string;
  label: string;
  full_name: string;
  phone: string;
  city: string;
  district: string;
  street_address: string;
  postal_code: string;
  is_default: boolean;
  created_at: string;
};

export type ProductReview = {
  id: string;
  product_id: string;
  user_id: string;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
};

export type ProductReviewSummary = {
  reviews: ProductReview[];
  average: number;
  count: number;
};
