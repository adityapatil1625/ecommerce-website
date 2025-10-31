import { PriceRange, specificationType, RatingType } from "./business";
import { BaseType } from "./core";
import { BusinessCategory } from "./enums";

export interface Service extends BaseType {
  businessId: string;
  name: string;
  description: string;
  specification: specificationType[];
  categories: BusinessCategory[];
  tags: string[];
  images: string[];

  priceRange: PriceRange;

  isAvailable: boolean;
  isEnabled: boolean;

  inquiryCount: number;
  inquiries: string[]

  rating: {
    raw: RatingType[];
    average: number; // 4.5
  }

  createdBy: string;
}

