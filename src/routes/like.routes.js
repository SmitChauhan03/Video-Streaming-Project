import { Router } from "express";

import { verifyJWT } from "../middlewares/auth.middleware.js";
import { getVideoLikes, toggleVideoLike } from "../controllers/like.controller.js";



const router = Router();

router.route("/toggle/:videoId").post(
    verifyJWT,
    toggleVideoLike
);

router.route("/:videoId").get(
    verifyJWT,
    getVideoLikes
);

export default router;