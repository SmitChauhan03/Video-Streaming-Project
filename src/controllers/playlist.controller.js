import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { Video } from "../models/video.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import mongoose from "mongoose";
import { Playlist } from "../models/playlist.model.js";



const createPlaylist = asyncHandler(async (req, res) => {

    const { title } = req.body;

    if (typeof title !== "string" || !title.trim()) {
    throw new ApiError(400, "Playlist title must be a non-empty string.");
    }

    const playlist = await Playlist.create({
        title: title.trim(),
        owner: req.user._id
    })

    return res
    .status(201)
    .json(
        new ApiResponse( 201,
            playlist,
            "Playlist created Successfully."
        )
    )
})


const getUserPlaylists = asyncHandler ( async (req, res) => {

    const playlists = await Playlist.find({
        owner: req.user._id
    }).populate(
        "videos", "videoFile thumbnail title views "
    )

    return res
    .status(200)
    .json(
        new ApiResponse
        (
            200,
            playlists,
            "User playlists fetched successfully."
        )
    )

})

const getPlaylistById = asyncHandler( async (req, res)=> {

    const {playlistId} = req.params;

    if (!mongoose.Types.ObjectId.isValid(playlistId)) {
        throw new ApiError(400, "Invalid Playlist ID.");
    }


    const playlist = await Playlist.findById(playlistId)
    if(!playlist){
        throw new ApiError(404, "Playlist not found.")
    }

    if(!playlist.isPublic && (!req.user || !playlist.owner.equals(req.user._id))){
        throw new ApiError(403, "You are not authorized to access this playlist." );
    }

    const isOwner = req.user && playlist.owner.equals(req.user._id);

    const populateOptions = {
    path: "videos",
    select: "videoFile thumbnail title views"
    };

    if(!isOwner){
        populateOptions.match = {
            isPublished : true
        }
    }

    await playlist.populate(populateOptions);


    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            playlist,
            "Playlist fetched successfully."
        )
    );
})

const updatePlaylist = asyncHandler ( async ( req, res ) => {

    const { title, isPublic } = req.body;
    const { playlistId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(playlistId)) {
    throw new ApiError(400, "Invalid Playlist ID.")
    }

    if (title === undefined && isPublic === undefined) {
    throw new ApiError(400, "At least one field is required.");
    }

    if (title !== undefined && typeof title !== "string") {
    throw new ApiError(400, "Title must be a string.");
    }

    if (title !== undefined && !title.trim()) {
    throw new ApiError(400, "Title cannot be empty.");
    }

    if (isPublic !== undefined && typeof isPublic !== "boolean") {
        throw new ApiError(400, "isPublic must be a boolean.");
    }

    const updateFields = {};
    if(title !== undefined){
        updateFields.title = title.trim();
    }
    if(isPublic !== undefined){
        updateFields.isPublic = isPublic;
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate(
        {
            _id: playlistId,
            owner: req.user._id
        },
        {
            $set: updateFields
        },
        {
            new: true,
            runValidators: true
        }
    )

    if (!updatedPlaylist) {
        throw new ApiError(404, "Playlist not found.")
    }


    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            updatedPlaylist,
            "Playlist updated successfully."
        )
    )

})

const deletePlaylist = asyncHandler ( async ( req, res)=> {
    
    const { playlistId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(playlistId)) {
        throw new ApiError(400, "Invalid Playlist ID.")
        }
    
    const deletedPlaylist  = await Playlist.findOneAndDelete({
        _id: playlistId,
        owner: req.user._id
        });
        
    if (!deletedPlaylist ) {
        throw new ApiError(404, "Playlist not found.")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
        200,
        deletedPlaylist,
        "Playlist deleted successfully."
        )
    )
})

const addVideoToPlaylist = asyncHandler ( async ( req, res) => {

    const { playlistId, videoId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(playlistId)) {
    throw new ApiError(400, "Invalid Playlist ID.")
    }
    if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new ApiError(400, "Invalid Video ID.")
    }

    const video = await Video.findById(videoId)

    if(!video){
        throw new ApiError (404, "Video not found.")
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate({
        _id: playlistId,
        owner: req.user._id
    },
    {
        $addToSet: {
            videos : videoId
        }
    },
    {
        new: true
    })

    if(!updatedPlaylist){
        throw new ApiError( 404, "Playlist not found.")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            updatedPlaylist,
            "Video added to playlist successfully."
        )
    )

})

const removeVideoFromPlaylist = asyncHandler( async ( req, res) => {
    const { playlistId, videoId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(playlistId)) {
    throw new ApiError(400, "Invalid Playlist ID.")
    }
    if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new ApiError(400, "Invalid Video ID.")
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate({
        _id: playlistId,
        owner: req.user._id
    },
    {
        $pull:{
            videos: videoId
        }
    },
    {
        new: true
    })
    
    if(!updatedPlaylist){
        throw new ApiError( 404, "Playlist not found.")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            updatedPlaylist,
            "Video removed from playlist successfully."
        )
    )

})


export {
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    updatePlaylist,
    deletePlaylist,
    addVideoToPlaylist,
    removeVideoFromPlaylist
}