import { Router, type IRouter } from "express";
import healthRouter from "./health";
import outfitAnalysisRouter from "./outfit-analysis";

const router: IRouter = Router();

router.use(healthRouter);
router.use(outfitAnalysisRouter);

export default router;
