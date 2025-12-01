import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
    text: { type: String, required: true },
    sender: { type: String, enum: ['user', 'bot'], required: true },
    timestamp: { type: Date, default: Date.now }
});

const chatSchema = new mongoose.Schema({
    sessionId: { type: String, required: true, unique: true },
    clientName: { type: String, required: true },
    clientPhone: { type: String, required: true },
    messages: [messageSchema],
    conversationData: { type: Map, of: String },
    startTime: { type: Date, required: true },
    endTime: { type: Date },
    timestamp: { type: Date, default: Date.now }
}, {
    timestamps: true
});

const Chat = mongoose.model('Chat', chatSchema);

export default Chat;
