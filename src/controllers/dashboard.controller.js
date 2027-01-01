import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Video } from "../models/video.model.js";
import { Like } from "../models/like.model.js";
import { Subscription } from "../models/subscription.model.js";


const getChannelStats = asyncHandler( async (req , res)=> {

    
    const videoStats = await Video.aggregate([
        {
            $match: {
                owner: req.user._id
            }
        },
        {
            $group: {
                _id: null,
                totalVideos: {$sum : 1},
                totalViews : {
                    $sum: "$views"
                }
            }
        }
    ])

    const stats = videoStats[0];

    const totalVideos = stats?.totalVideos ?? 0;
    const totalViews = stats?.totalViews ?? 0;

    const videos = await Video.find(
        {
            owner: req.user._id
        },
        {_id: 1}
    )
    const totalLikes = await Like.countDocuments({
        video: {
            $in: videos.map(video => video._id)
        }
    });

    const totalSubscribers = await Subscription.countDocuments({
        channel : req.user._id
    })

    return res
    .status(200)
    .json(
        new ApiResponse (
            200, 
            {
                totalVideos,
                totalViews,
                totalLikes,
                totalSubscribers
            },
            "Dashboard data fetched Successfully."
        )
    )
} )

const getChannelVideos = asyncHandler( async (req , res)=> {
    const {page, limit, sortBy} = req.query;

    const pageNumber = Number(page ?? 1);
    const limitNumber = Number(limit ?? 10);

    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
        throw new ApiError(400, "Invalid page number.");
    }

    if (!Number.isInteger(limitNumber) || limitNumber < 1 || limitNumber > 50) {
        throw new ApiError(400, "Invalid limit.");
    }

    const skip = (pageNumber - 1)*limitNumber;

    let sortStage;
    if (sortBy === "mostViewed") {
        sortStage = { views: -1, createdAt: -1 }
    }
    else if (sortBy === "oldest") {
        sortStage = { createdAt: 1, _id: 1 };
    }
    else {
        sortStage = { createdAt: -1, _id: -1 };
    }


    const videos = await Video.find(
        {
            owner: req.user._id
        }
    ).sort(sortStage)
    .skip(skip)
    .limit(limitNumber)

    const totalVideos = await Video.countDocuments({
        owner: req.user._id
    });

    const totalPages = Math.ceil(totalVideos/limitNumber);
    const hasNextPage = pageNumber < totalPages;
    const hasPrevPage = pageNumber > 1 && totalPages > 0;

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {
                videos,
                pagination : {
                    totalVideos,
                    totalPages,
                    currentPage : pageNumber,
                    limit: limitNumber,
                    hasNextPage,
                    hasPrevPage
                }
            },
            "Videos fetched successfully."
        )
    )


})


export{
    getChannelStats,
    getChannelVideos
}