import { Router } from "express";
import { optionalAuth, verifyJWT } from "../middlewares/auth.middleware.js";
import { addVideoToPlaylist, createPlaylist, deletePlaylist, getPlaylistById, getUserPlaylists, removeVideoFromPlaylist, updatePlaylist } from "../controllers/playlist.controller.js";



const router = Router();


router.route("/create").post(
    verifyJWT,
    createPlaylist
)

router.route("/").get(
    verifyJWT,
    getUserPlaylists
)

router.route("/:playlistId").get(
    optionalAuth,
    getPlaylistById
)

router.route("/:playlistId").patch(
    verifyJWT,
    updatePlaylist
)

router.route("/:playlistId").delete(
    verifyJWT,
    deletePlaylist
)

router.route("/:playlistId/videos/:videoId").post(
    verifyJWT,
    addVideoToPlaylist
)

router.route("/:playlistId/videos/:videoId").delete(
    verifyJWT,
    removeVideoFromPlaylist
)


export default router