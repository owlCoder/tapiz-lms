import { PLAN_FEATURES, PLAN_TYPES } from "../models/planConfig";
import { PLANS } from "../models/planData";

export const planService = {
  getPlanTypes: () => PLAN_TYPES,
  getPlanFeatures: () => PLAN_FEATURES,
  getPlans: () => PLANS,
};
