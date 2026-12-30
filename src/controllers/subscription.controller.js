import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import mongoose from "mongoose";
import { Subscription } from "../models/subscription.model.js";
import {User} from "../models/user.model.js"



const toggleSubscription = asyncHandler(async (req, res) => {

    const { channelId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(channelId)) {
        throw new ApiError(400, "Invalid Channel ID.");
    }

    if (req.user._id.toString() === channelId) {
        throw new ApiError(400, "You cannot subscribe to yourself.");
    }

    const channel = await User.findById(channelId);

    if (!channel) {
        throw new ApiError(404, "Channel not found.");
    }

    const existingSubscription = await Subscription.findOne({
        subscriber: req.user._id,
        channel: channelId
    })

    let isSubscribed;
    if (existingSubscription) {
        await Subscription.findByIdAndDelete(existingSubscription._id);
        isSubscribed = false;
    }
    else {
        await Subscription.create({
            subscriber: req.user._id,
            channel: channelId
        });
        isSubscribed = true;
    }

    return res
    .status(200)
    .json(
        new ApiResponse (
            200,
            {isSubscribed},
            isSubscribed ? 
            "Channel subscribed successfully."
            : "Channel unsubscribed successfully."
        )
    )

})

const getChannelSubscribers = asyncHandler ( async (req, res) => {

    const { channelId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(channelId)) {
        throw new ApiError(400, "Invalid Channel ID.");
    }

    const channel = await User.findById(channelId);

    if (!channel) {
        throw new ApiError(404, "Channel not found.");
    }

    const subscribers = await Subscription.find(
        {
            channel: channelId
        }
    )
    // .populate("subscriber", "username fullName avatar"); 
    
    const totalSubscribers = await Subscription.countDocuments({
        channel: channelId
    });


    return res
    .status(200)
    .json(
        new ApiResponse
        (
            200,
            {
                totalSubscribers,
                // subscribers
            },
            "Channel subscribers fetched successfully."
        )
    )

})

const getSubscribedChannels = asyncHandler( async (req, res ) => {

    const subscribedChannel = await Subscription.find({
        subscriber: req.user._id,
    }).populate("channel", "username fullName avatar")

    return res
    .status(200)
    .json(
        new ApiResponse (
            200,
            subscribedChannel,
            "Subscribed Channel fetched Successfully."
        )
    )
  
}) 

export {
    toggleSubscription,
    getChannelSubscribers,
    getSubscribedChannels
}