import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Comment } from "../models/comment.model.js";
import mongoose from "mongoose";
import { Video } from "../models/video.model.js";


const addComment = asyncHandler(async (req, res) => {

    const { content } = req.body;
    const { videoId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "Invalid Video ID.");
    }
    const video = await Video.findById(videoId)

    if (!video) {
        throw new ApiError(404, "Video not found.")
    }

    if (typeof content !== "string" || !content.trim()) {
        throw new ApiError(400, "Comment content is required.");
    }

    if (content.trim().length > 2000) {
        throw new ApiError(400, "Comment cannot exceed 2000 characters.");
    }

    const createdComment = await Comment.create(
        {
            content: content.trim(),
            video: videoId,
            commentBy: req.user._id
        }
    )

    await createdComment.populate(
        "commentBy",
        "username fullName avatar"
    );


    return res
        .status(201)
        .json(
            new ApiResponse(
                200,
                createdComment,
                "Comment added successfully."
            )
        )

});

const getVideoComments = asyncHandler(async (req, res) => {

    const { videoId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "Invalid Video ID.");
    }
    const video = await Video.findById(videoId)

    if (!video) {
        throw new ApiError(404, "Video not found.")
    }

    const { page, limit } = req.query;

    const pageN = Number(page ?? 1);
    const limitN = Number(limit ?? 10);

    if (!Number.isInteger(pageN) || pageN < 1) {
        throw new ApiError(400, "Invalid page number.");
    }

    if (!Number.isInteger(limitN) || limitN < 1 || limitN > 50) {
        throw new ApiError(400, "Invalid limit.");
    }

    const skip = (pageN - 1) * limitN;


    const comments = await Comment.find({
        video: videoId
    }).populate(
        "commentBy", "username fullName avatar"
    ).sort(
        {
            createdAt: -1
        }
    )
        .skip(skip)
        .limit(limitN);

    // :WECANUSE PAGINATION AGGREGATE INSTAD OF THIS BUT AS OF NOW FOR UNDERSTANDING DIFFERENT CONCEPT USING THIS

    const totalComments = await Comment.countDocuments({
        video: videoId
    });

    const totalPages = Math.ceil(totalComments / limitN);

    const hasNextPage = pageN < totalPages;
    const hasPreviousPage = pageN > 1 && totalPages > 0;

    return res
        .status(200)
        .json(new ApiResponse(200,
            {
                comments,
                pagination: {
                    totalComments,
                    totalPages,
                    currentPage: pageN,
                    limit: limitN,
                    hasNextPage,
                    hasPreviousPage
                }
            },
            "Comments fetched successfully."
        ))
})

const updateComment = asyncHandler(async (req, res) => {

    const { commentId } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
        throw new ApiError(400, "Invalid Comment ID.")
    }

    if (typeof content !== "string" || !content.trim()) {
        throw new ApiError(400, "Comment content is required.");
    }

    if (!content.trim().length > 2000) {
        throw new ApiError(400, "Comment cannot exceed 2000 characters.");
    }

    const updatedComment = await Comment.findOneAndUpdate(
        {
            _id: commentId,
            commentBy: req.user._id
        },
        {
            $set: {
                content: content.trim()
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedComment) {
        throw new ApiError(404, "Comment not found.")
    }

    await updatedComment.populate(
        "commentBy",
        "username fullName avatar"
    )

    return res
    .status(200)
    .json( 
        new ApiResponse(
            200, 
            updatedComment,
            "Comment updated Successfully."
        )
    )

})

const deleteComment = asyncHandler(async (req,res) => {

    const {commentId} = req.params;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
            throw new ApiError(400, "Invalid Comment ID.")
    }

    const deletedComment  = await Comment.findOneAndDelete({
        _id: commentId,
        commentBy: req.user._id
        });
    
    if (!deletedComment ) {
        throw new ApiError(404, "Comment not found.")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
        200,
        deletedComment,
        "Comment deleted successfully."
        )
    )
 })

export {
    addComment,
    getVideoComments,
    updateComment,
    deleteComment
}