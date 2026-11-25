import { BaseCrudService } from "@/services/base-crud.service";
import type { Combo, CreateComboDTO, UpdateComboDTO } from "@/types/combo.types";

export const comboService = new BaseCrudService<Combo, CreateComboDTO, UpdateComboDTO>("combos");
