import mongoose, {Schema} from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2"


const videoSchema = new Schema({
    videoFile: {
        type: String, // cloudinary
        required: true,
    },
    thumbnail: {
        type: String, //cloudinary
        required: true,
    },
    videoPublicId: {
    type: String,
    required: true
    },
    thumbnailPublicId: {
    type: String,
    required: true
    },
    title: {
            type: String, 
            required: true,
            trim: true,
        },
    description: {
            type: String, 
            required: true,
            trim: true
        },
    duration: {
            type: Number, //cloudinary 
            required: true
        },
        views: {
            type: Number,
            default: 0
        },
        isPublished: {
            type: Boolean,
            default: false
        },
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
}, {timestamps: true})

videoSchema.plugin(mongooseAggregatePaginate)

export const Video = mongoose.model("Video", videoSchema)