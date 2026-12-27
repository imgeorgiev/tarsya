import type { Condition, PartCategory, VehicleType } from "@/data/vehicles";

export type Kind = "WANTED" | "FOR_SALE";

export type User = {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  city: string | null;
  is_business: number;
  company_name: string | null;
  created_at: string;
};

export type Listing = {
  id: number;
  user_id: number;
  kind: Kind;
  title: string;
  description: string;
  lang: string;
  vehicle_type: VehicleType | null;
  make: string | null;
  model: string | null;
  year_from: number | null;
  year_to: number | null;
  engine: string | null;
  fuel: string | null;
  part_category: PartCategory | null;
  oem_number: string | null;
  condition: Condition | null;
  price: number | null; // FOR_SALE asking price, EUR
  budget_max: number | null; // WANTED budget, EUR
  negotiable: number;
  city: string | null;
  delivery: string; // JSON array of DELIVERY values
  images: string; // JSON array of upload file names
  status: "ACTIVE" | "CLOSED";
  views: number;
  created_at: string;
  updated_at: string;
};

export type ListingWithSeller = Listing & {
  seller_name: string;
  seller_is_business: number;
  seller_company: string | null;
  offer_count: number;
};

export type Offer = {
  id: number;
  listing_id: number;
  seller_id: number;
  price: number;
  condition: Condition | null;
  message: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  created_at: string;
};
