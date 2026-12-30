import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { getChannelSubscribers, getSubscribedChannels, toggleSubscription } from "../controllers/subscription.controller.js";



const router = Router();

router.route("/u").get(
    verifyJWT,
    getSubscribedChannels
)

router.route("/:channelId").post(
    verifyJWT,
    toggleSubscription
)

router.route("/:channelId").get(
    verifyJWT,
    getChannelSubscribers
);






export default router;