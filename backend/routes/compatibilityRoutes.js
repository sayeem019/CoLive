import express from "express";
import auth from "../middleware/auth.js";
import { requireRole } from "../middleware/auth.js";
import { getRoomCompatibility, getStudentMatches } from "../controllers/compatibilityController.js";
 
const router = express.Router();
 


router.get("/students/matches", auth, requireRole("tenant"), getStudentMatches);
 

router.get("/:roomId", auth, requireRole("tenant"), getRoomCompatibility);
 
export default router;
 