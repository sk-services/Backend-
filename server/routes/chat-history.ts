import express from 'express';
import Chat from '../../models/Chat.js';

const router = express.Router();

// Store chat history
router.post('/chat-history', async (req, res) => {
  try {
    const { sessionId, clientName, clientPhone, messages, conversationData, startTime, endTime } = req.body;

    if (!sessionId || !clientName || !clientPhone || !messages) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: sessionId, clientName, clientPhone, messages'
      });
    }

    console.log('💬 [Chat] Received chat history request for session:', sessionId);

    // Check if session already exists
    let chat = await Chat.findOne({ sessionId });

    if (chat) {
      console.log('🔄 [Chat] Updating existing session...');
      // Update existing session
      chat.messages = messages.map((msg: any) => ({
        ...msg,
        timestamp: new Date(msg.timestamp)
      }));
      chat.endTime = endTime ? new Date(endTime) : undefined;
      if (conversationData) chat.conversationData = conversationData;
      await chat.save();
      console.log('✅ [Chat] Session updated successfully');
    } else {
      console.log('wq [Chat] Creating new session...');
      // Create new session
      chat = await Chat.create({
        sessionId,
        clientName,
        clientPhone,
        messages: messages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        })),
        conversationData: conversationData || {},
        startTime: new Date(startTime),
        endTime: endTime ? new Date(endTime) : undefined
      });
      console.log('✅ [Chat] New session created successfully');
    }

    res.status(201).json({
      success: true,
      message: 'Chat history stored successfully',
      sessionId
    });
  } catch (error) {
    console.error('Error storing chat history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to store chat history',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get all chat history
router.get('/chat-history', async (req, res) => {
  try {
    const chats = await Chat.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      chatHistory: chats,
      count: chats.length
    });
  } catch (error) {
    console.error('Error fetching chat history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch chat history'
    });
  }
});

// Get chat history by session ID
router.get('/chat-history/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const chat = await Chat.findOne({ sessionId });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat session not found'
      });
    }

    res.json({
      success: true,
      chat: chat
    });
  } catch (error) {
    console.error('Error fetching chat session:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch chat session'
    });
  }
});

// Delete chat history
router.delete('/chat-history/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    const result = await Chat.deleteOne({ sessionId });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Chat session not found'
      });
    }

    res.json({
      success: true,
      message: 'Chat history deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting chat session:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete chat session'
    });
  }
});

export default router;
