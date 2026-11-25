import { BaseCrudService } from "@/services/base-crud.service";
import type { Promotion, CreatePromotionDTO, UpdatePromotionDTO } from "@/types/promotion.types";

export const promotionService = new BaseCrudService<
  Promotion,
  CreatePromotionDTO,
  UpdatePromotionDTO
>("promotions");
