import { Router, type IRouter } from "express";
import healthRouter from "./health";
import outfitAnalysisRouter from "./outfit-analysis";
import complexionRouter from "./complexion";
import faceShapeRouter from "./face-shape";

const router: IRouter = Router();

router.use(healthRouter);
router.use(outfitAnalysisRouter);
router.use(complexionRouter);
router.use(faceShapeRouter);

export default router;
