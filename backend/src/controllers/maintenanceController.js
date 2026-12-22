import { maintenanceRequestSchema } from "../validators/maintenanceValidator.js";
import { analyzeMaintenance } from "../services/groqService.js";

export async function analyzeMaintenanceController(request, response, next) {
  try {
    const payload = maintenanceRequestSchema.parse(request.body);
    const analysis = await analyzeMaintenance(payload);
    return response.json({ analysis, advisory: true });
  } catch (error) {
    if (error?.name === "ZodError") return response.status(400).json({ error: "Invalid maintenance analysis request." });
    return next(error);
  }
}
