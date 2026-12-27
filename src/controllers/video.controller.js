import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { Video } from "../models/video.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import mongoose from "mongoose";
import { deleteFromCloudinary, uploadOnCloudinary } from "../utils/cloudinary.js";
import { json } from "express";


const getAllVideos = asyncHandler(async (req, res) => {

    const { page, limit, query, sortBy } = req.query;

    const pageNumber = Number(page ?? 1);
    const limitNumber = Number(limit ?? 10);

    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
        throw new ApiError(400, "Invalid page number.");
    }

    if (!Number.isInteger(limitNumber) || limitNumber < 1 || limitNumber > 50) {
        throw new ApiError(400, "Invalid limit.");
    }

    // const skip = (pageNumber - 1) * limitNumber;

    let sortStage;
    if (sortBy === "mostViewed") {
        sortStage = { views: -1 }
    }
    else if (sortBy === "oldest") {
        sortStage = { createdAt: 1 };
    }
    else {
        sortStage = { createdAt: -1 };
    }

    const searchQuery = query?.trim();
    if (searchQuery && searchQuery.length > 300) {
        throw new ApiError(400, "Search query is too long.");
    }
    const escapedQuery = searchQuery ? searchQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : "";


    const videos = Video.aggregate([
        {
            $match: {
                isPublished: true,
                ...(searchQuery?.trim() ? {
                    $or: [
                        {
                            title: {
                                $regex: escapedQuery, $options: "i"
                            }
                        },
                        {
                            description: {
                                $regex: escapedQuery, $options: "i"
                            }
                        }
                    ]
                } : {}),
            },
        },
        {
            $sort: sortStage
        },
        {
            $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "ownerDetails"
            }
        },
        {
            $project: {
                _id: 1,
                title: 1,
                thumbnail: 1,
                description: 1,
                duration: 1,
                views: 1,
                fullName: {
                    $arrayElemAt: ["$ownerDetails.fullName", 0]
                },
                username: {
                    $arrayElemAt: ["$ownerDetails.username", 0]
                },
                avatar: {
                    $arrayElemAt: ["$ownerDetails.avatar", 0]
                },
                createdAt: 1
            }
        }
    ])

    const options = {
        page: pageNumber,
        limit: limitNumber
    }

    const result = await Video.aggregatePaginate(videos, options)

    return res
        .status(200)
        .json(
            new ApiResponse(200,
                {
                    videos: result.docs,
                    pagination: {
                        totalDocs: result.totalDocs,
                        totalPages: result.totalPages,
                        currentPage: result.page,
                        limit: result.limit,
                        hasNextPage: result.hasNextPage,
                        hasPrevPage: result.hasPrevPage
                    }
                },
                "Videos fetched Successfully."
            )
        )

})

const getVideoById = asyncHandler(async (req, res) => {

    const { videoId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "Invalid Video ID.");
    }

    const video = await Video.findOneAndUpdate(
        {
            _id: videoId,
            isPublished: true
        },
        {
            $inc: {
                views: 1
            }
        },
        {
            new: true
        }
    ).populate("owner", "fullName usernmae avatar");

    if (!video) {
        throw new ApiError(404, "Video doesn't found.")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200,
                video,
                "Video found Succefully."
            )
        )

})

const publishVideo = asyncHandler(async (req, res) => {
    const { title, description } = req.body;

    if (
        [title, description].some((field) => !field?.trim())
    ) {
        throw new ApiError(400, "Title and Description are required.")
    }

    const videoLocalPath = req.files?.videoFile?.[0]?.path;
    const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path;

    if (!videoLocalPath) {
        throw new ApiError(400, "Video is required !")
    }

    if (!thumbnailLocalPath) {
        throw new ApiError(400, "Thumbnail is required !")
    }

    let video;
    let thumbnail;

    try {
        //upload videos thumbanail to cloudinary
        video = await uploadOnCloudinary(videoLocalPath);
        thumbnail = await uploadOnCloudinary(thumbnailLocalPath);

        if (!video?.secure_url || !video?.public_id || !Number.isFinite(video?.duration) ||
            video.duration <= 0) {
            throw new ApiError(500, "Invalid video upload response from Cloudinary.")
        }

        if (
            !thumbnail?.secure_url ||
            !thumbnail?.public_id
        ) {
            throw new ApiError(500, "Invalid thumbnail upload response from Cloudinary.");
        }
    }
    catch (error) {
        // deletion if errors occurs 
        // for video
        if (video?.public_id) {
            try {
                await deleteFromCloudinary(video?.public_id, "video");
            } catch (cleanupError) {
                console.error("Video cleanup failed:", cleanupError.message);
            }
        }

        // for thumbnail
        if (thumbnail?.public_id) {
            try {
                await deleteFromCloudinary(thumbnail?.public_id, "image");
            } catch (cleanupError) {
                console.error("Thumbnail cleanup failed:", cleanupError.message);
            }
        }

        throw error;
    }

    let createdVideo;
    try {
        createdVideo = await Video.create({
            videoFile: video.secure_url,
            thumbnail: thumbnail.secure_url,
            videoPublicId: video.public_id,
            thumbnailPublicId: thumbnail.public_id,
            title: title.trim(),
            description: description.trim(),
            duration: video.duration,
            owner: req.user._id
        })
    } catch (error) {
        if (video?.public_id) {
            try {
                await deleteFromCloudinary(video.public_id, "video");
            } catch (cleanupError) {
                console.error("Video cleanup failed:", cleanupError.message);
            }
        }

        // for thumbnail
        if (thumbnail?.public_id) {
            try {
                await deleteFromCloudinary(thumbnail.public_id, "image");
            } catch (cleanupError) {
                console.error("Thumbnail cleanup failed:", cleanupError.message);
            }
        }

        throw error;
    }

    return res
        .status(201)
        .json(
            new ApiResponse(201,
                createdVideo,
                "Video Published Successfully."
            )
        )

})

const updateVideoDetails = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    const { title, description } = req.body;

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "Invalid Video ID.")
    }

    const updatedVideo = await Video.findOne(
        {
            _id: videoId,
            owner: req.user._id
        }
    );

    if (!updatedVideo) {
        throw new ApiError(404, "Video not found.")
    }

    // At least one field must be provided
    if (title === undefined && description === undefined && !req.file) {
        throw new ApiError(400, "At least one field is required.");
    }

    // Validate field types
    if (title !== undefined && typeof title !== "string") {
        throw new ApiError(400, "Title must be a string.");
    }

    if (description !== undefined && typeof description !== "string") {
        throw new ApiError(400, "Description must be a string.");
    }

    // Validate non-empty values
    if (title !== undefined && !title.trim()) {
        throw new ApiError(400, "Title cannot be empty.");
    }

    if (description !== undefined && !description.trim()) {
        throw new ApiError(400, "Description cannot be empty.");
    }

    //then update only provided fields
    if (title !== undefined) {
        updatedVideo.title = title.trim();
    }
    if (description !== undefined) {
        updatedVideo.description = description.trim();
    }

    // const updatedVideoSaved = await updatedVideo.save()

    // thumbnail updatation
    const thumbnailLocalPath = req.file?.path;
const oldThumbnailPublicId = updatedVideo.thumbnailPublicId;

    let updatedThumbnail;
    if (thumbnailLocalPath) {
    try {
        updatedThumbnail = await uploadOnCloudinary(thumbnailLocalPath);

        if (!updatedThumbnail?.secure_url || !updatedThumbnail?.public_id) {
            throw new ApiError(
                500,
                "Invalid thumbnail upload response from Cloudinary."
            );
        }

        updatedVideo.thumbnail = updatedThumbnail.secure_url;
        updatedVideo.thumbnailPublicId = updatedThumbnail.public_id;

    } catch (error) {
        if (updatedThumbnail?.public_id) {
            try {
                await deleteFromCloudinary(
                    updatedThumbnail.public_id,
                    "image"
                );
            } catch (cleanupError) {
                console.error(
                    "New thumbnail cleanup failed:",
                    cleanupError.message
                );
            }
        }

        throw error;
    }
}

    let updatedVideoSaved;

        try {
            updatedVideoSaved = await updatedVideo.save();
        } catch (error) {
            if (updatedThumbnail?.public_id) {
                try {
                    await deleteFromCloudinary(
                        updatedThumbnail.public_id,
                        "image"
                    );
                } catch (cleanupError) {
                    console.error("New thumbnail cleanup failed:", cleanupError.message);
                }
            }

            throw error;
        }

        if (updatedThumbnail && oldThumbnailPublicId) {
            try {
                await deleteFromCloudinary(oldThumbnailPublicId, "image");
            } catch (cleanupError) {
                console.error("Thumbnail cleanup failed:", cleanupError.message);
            }
        }


        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    updatedVideoSaved,
                    "Video details updated successfully."
                )
            )
})

const deleteVideo = asyncHandler (async (req, res) => {

    const { videoId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "Invalid Video ID.")
    }

    const deletedVideo  = await Video.findOneAndDelete({
    _id: videoId,
    owner: req.user._id
    });

    if (!deletedVideo ) {
        throw new ApiError(404, "Video not found.")
    }

    const videoPID = deletedVideo .videoPublicId;
    const thumbnailPID = deletedVideo .thumbnailPublicId;

    //video deletion
    if(videoPID){
    try{
        await deleteFromCloudinary(videoPID, "video");
    }catch(error){
        console.error("Video cleanup failed:", error.message);
    }
    }   
    // thumbnail deletion
    if(thumbnailPID){
    try {
    await deleteFromCloudinary(thumbnailPID, "image");
    } catch (error) {
    console.error("Thumbnail cleanup failed:", error.message);
    }
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            deletedVideo,
            "Video deleted Successfully."
        )
    )
})

export {
    getAllVideos,
    getVideoById,
    publishVideo,
    updateVideoDetails,
    deleteVideo
}

// const video = await uploadOnCloudinary(videoLocalPath)
// const thumbnail = await uploadOnCloudinary(thumbnailLocalPath)

// if(!video || !thumbnail){
//     throw new ApiError(500, "Failed to upload video or thumbnail.")
// }

// console.log(video)
// console.log(thumbnail)