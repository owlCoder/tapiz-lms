import { PLAN_FEATURES, PLAN_TYPES } from "../models/planConfig";
import { PLAN_BASES } from "../models/planData";

export const planService = {
  getPlanTypes: () => PLAN_TYPES,
  getPlanFeatures: () => PLAN_FEATURES,
  getPlanBases: () => PLAN_BASES,
};
