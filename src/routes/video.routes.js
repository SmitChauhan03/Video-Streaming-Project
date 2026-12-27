import { Router } from "express";
import { deleteVideo, getAllVideos, getVideoById, publishVideo, updateVideoDetails } from "../controllers/video.controller.js";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";


const router = Router()

router.route("/publish").post(
    verifyJWT,
    upload.fields(
        [
            {
                name: "videoFile", maxCount: 1
            },
            {
                name: "thumbnail",
                maxCount: 1
            }
        ]
    ),
    publishVideo
)

router.route("/update/:videoId").patch(
    verifyJWT,
    upload.single("thumbnail"),
    updateVideoDetails
)

router.route("/delete/:videoId").delete(
    verifyJWT,
    deleteVideo
)

router.route("/").get(getAllVideos);
router.route("/:videoId").get(getVideoById);

export default router;