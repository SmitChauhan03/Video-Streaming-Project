import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { Like } from "../models/like.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Video } from "../models/video.model.js";
import mongoose from "mongoose";

const toggleVideoLike = asyncHandler( async (req, res) => {

    const {videoId } = req.params;

    if(!mongoose.Types.ObjectId.isValid(videoId)){
        throw new ApiError( 400, "Invalid Video Id.")
    }

    const video = await Video.findById(videoId)

    if(!video){
        throw new ApiError(404, "Video not found.")
    }


    let isLiked;
    const existingLike = await Like.findOne({
        video : videoId,
        likedBy: req.user._id
    });

    if(existingLike){
        await Like.findByIdAndDelete(existingLike._id);
        isLiked = false;
    }
    else{
        await Like.create({
            video: videoId,
            likedBy: req.user._id
        })
        isLiked = true;
    }

    return res
    .status(200)
    .json( new ApiResponse(
        200,
        {isLiked},
        isLiked ? "Video liked Successfully." : "Video dislike Successfully"
    ))

})

const getVideoLikes = asyncHandler( async (req, res)=> {

    const { videoId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "Invalid Video ID.")
    }

    const video = await Video.findById(videoId)

    if (!video) {
        throw new ApiError(404, "Video not found.")
    }

    const likes = await Like.find(
        {
            video: videoId
        }
    ).populate(
        "likedBy", "username fullName avatar"
    );

    const likesCount = likes.length;

    const isLiked = likes.some((like) => {
        return like.likedBy._id.toString() === req.user._id.toString();
    });

    const likedBy = likes.map((like) => {
        return like.likedBy;
    })

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
             {
             likesCount, isLiked, likedBy
             },
              "Video likes fetched successfully."
        )
    )

})

export {
    toggleVideoLike,
    getVideoLikes
}