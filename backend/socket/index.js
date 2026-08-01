const express = require('express')
const { Server } = require('socket.io')
const http  = require('http')
const getUserDetailsFromToken = require('../helpers/getUserDetailsFromToken')
const UserModel = require('../models/UserModel')
const { ConversationModel,MessageModel } = require('../models/ConversationModel')
const getConversation = require('../helpers/getConversation')

const app = express()

/***socket connection */
const server = http.createServer(app)
const io = new Server(server,{
    cors : {
        origin : [process.env.FRONTEND_URL,"https://chatappfrontend-p2j0.onrender.com","http://localhost:5173"],
        credentials : true
    }
})

/***
 * socket running at http://localhost:8080/
 */

//online user
const onlineUser = new Set()

io.on('connection',async(socket)=>{
    console.log("connect User ", socket.id)

    const token = socket.handshake.auth.token 

    //current user details 
    const user = await getUserDetailsFromToken(token)

    // if token is invalid/expired there's no user to attach to a room
    if(!user?._id){
        console.log("socket connection rejected: invalid/expired token")
        socket.emit('message-user', { logout: true })
        return
    }

    //create a room
    socket.join(user._id.toString())
    onlineUser.add(user._id.toString())

    io.emit('onlineUser',Array.from(onlineUser))

    // When the client opens the message page for userId:
    socket.on('message-page', async (userId) => {
        try{
            // fetch the other user's details
            const otherUser = await UserModel.findById(userId).select("-password")

            const payload = {
                _id: otherUser?._id,
                name: otherUser?.name,
                email: otherUser?.email,
                profile_pic: otherUser?.profile_pic,
                online: onlineUser.has(userId)
            }

            // Fetch conversation and sort messages by creation time (ascending)
            const conversation = await ConversationModel.findOne({
                $or: [
                    { sender: user._id, receiver: userId },
                    { sender: userId, receiver: user._id }
                ]
            }).populate({ path: 'messages', options: { sort: { createdAt: 1 } } });

            socket.emit('message-user', payload);
            socket.emit('message', conversation?.messages || []);
        } catch(err){
            console.log("Error in message-page:", err.message)
        }
    });

    // After saving a new message:
    socket.on('new-message', async (data) => {
        try{
            // find existing conversation between sender and receiver
            let conversation = await ConversationModel.findOne({
                $or: [
                    { sender: data.sender, receiver: data.receiver },
                    { sender: data.receiver, receiver: data.sender }
                ]
            });

            // create the conversation if it doesn't exist yet
            if(!conversation){
                conversation = await ConversationModel.create({
                    sender: data.sender,
                    receiver: data.receiver
                });
            }

            // save the new message
            const message = new MessageModel({
                text: data.text,
                imageUrl: data.imageUrl,
                videoUrl: data.videoUrl,
                msgByUserId: data.msgByUserId
            });
            const savedMessage = await message.save();

            // push the message into the conversation
            await ConversationModel.updateOne(
                { _id: conversation._id },
                { "$push": { messages: savedMessage._id } }
            );

            // Fetch updated conversation and sort messages
            const updatedConversation = await ConversationModel.findOne({
                $or: [
                    { sender: data.sender, receiver: data.receiver },
                    { sender: data.receiver, receiver: data.sender }
                ]
            }).populate({ path: 'messages', options: { sort: { createdAt: 1 } } });

            // Emit updated message list to both users
            io.to(data.sender).emit('message', updatedConversation?.messages || []);
            io.to(data.receiver).emit('message', updatedConversation?.messages || []);

            // Also emit updated conversation list (sidebar) to both users
            const conversationSender = await getConversation(data.sender);
            const conversationReceiver = await getConversation(data.receiver);
            io.to(data.sender).emit('conversation', conversationSender);
            io.to(data.receiver).emit('conversation', conversationReceiver);
        } catch(err){
            console.log("Error in new-message:", err.message)
        }
    });

    //sidebar
    socket.on('sidebar',async(currentUserId)=>{
        console.log("current user",currentUserId)

        const conversation = await getConversation(currentUserId)

        socket.emit('conversation',conversation)
        
    })

    socket.on('seen',async(msgByUserId)=>{
        
        let conversation = await ConversationModel.findOne({
            "$or" : [
                { sender : user?._id, receiver : msgByUserId },
                { sender : msgByUserId, receiver :  user?._id}
            ]
        })

        const conversationMessageId = conversation?.messages || []

        const updateMessages  = await MessageModel.updateMany(
            { _id : { "$in" : conversationMessageId }, msgByUserId : msgByUserId },
            { "$set" : { seen : true }}
        )

        //send conversation
        const conversationSender = await getConversation(user?._id?.toString())
        const conversationReceiver = await getConversation(msgByUserId)

        io.to(user?._id?.toString()).emit('conversation',conversationSender)
        io.to(msgByUserId).emit('conversation',conversationReceiver)
    })

    //disconnect
    socket.on('disconnect',()=>{
        onlineUser.delete(user?._id?.toString())
        io.emit('onlineUser',Array.from(onlineUser))
        console.log('disconnect user ',socket.id)
    })
})

module.exports = {
    app,
    server
}
