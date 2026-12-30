import mongoose, { Schema } from 'mongoose';


const commentSchema = new Schema({
    content : {
        type: String,
        required : true,
        trim: true,
        maxlength : 2000
    },
    video: {
        type: Schema.Types.ObjectId,
        ref: "Video",
        required: true
    },
    commentBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    }
},{timestamps: true})

commentSchema.index({
    video: 1,
    createdAt : -1
});

export const Comment = mongoose.model("Comment", commentSchema)