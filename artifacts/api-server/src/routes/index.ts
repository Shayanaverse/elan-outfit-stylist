import { Router, type IRouter } from "express";
import healthRouter from "./health";
import outfitAnalysisRouter from "./outfit-analysis";
import complexionRouter from "./complexion";

const router: IRouter = Router();

router.use(healthRouter);
router.use(outfitAnalysisRouter);
router.use(complexionRouter);

export default router;
