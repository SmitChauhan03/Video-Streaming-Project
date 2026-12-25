import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import {Video} from "../models/video.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";


const getAllVideos = asyncHandler (async (req, res) => {
    
    const {page, limit, query, sortBy} = req.query;

    const pageNumber = Number(page ?? 1);
    const limitNumber = Number(limit ?? 10);

    if(!Number.isInteger(pageNumber) || pageNumber < 1) {
        throw new ApiError(400, "Invalid page number.");
    }
    
    if(!Number.isInteger(limitNumber) || limitNumber < 1 || limitNumber > 50){
        throw new ApiError(400, "Invalid limit.");
    }

    // const skip = (pageNumber - 1) * limitNumber;

    let sortStage;
    if(sortBy === "mostViewed"){
        sortStage = {views: -1}
    }
    else if( sortBy === "oldest"){
        sortStage = {createdAt: 1};
    }
    else {
        sortStage = {createdAt: -1};
    }

    const searchQuery = query?.trim();
    if (searchQuery && searchQuery.length > 300) {
    throw new ApiError(400, "Search query is too long.");
    }
    const escapedQuery = searchQuery ? searchQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : "";


    const videos = Video.aggregate([
        {
            $match: {
                isPublished : true,
                ...(searchQuery?.trim() ? {
                    $or: [
                        {title: {
                            $regex: escapedQuery, $options: "i"
                        }},
                        {description: {
                            $regex: escapedQuery, $options: "i"
                        }}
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
                _id:1,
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
                avatar:{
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
    .json (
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

export {
    getAllVideos
}