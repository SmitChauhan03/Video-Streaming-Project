import mongoose, {Schema} from "mongoose";


const playlistSchema = new Schema({
    title: {
        type: String, 
        required: true,
        trim: true,
    },
    videos: [{
        type: Schema.Types.ObjectId,
        ref: "Video"
    }],
    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    isPublic: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

playlistSchema.index({
    owner: 1
});

export const Playlist = mongoose.model("Playlist", playlistSchema);
