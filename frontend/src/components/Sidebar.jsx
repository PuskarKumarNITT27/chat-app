// Sidebar.jsx
import React, { useState, useEffect } from 'react'
import { BsChatDotsFill } from "react-icons/bs";
import { FaUserPlus, FaPowerOff, FaLocationArrow } from "react-icons/fa6";
import { PiVideoFill } from "react-icons/pi";
import { FaImage } from "react-icons/fa6";
import { NavLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Avatar from './Avatar';
import EditUserDetails from './EditUserDetails';
import { logout } from '../redux/userSlice';
import toast from 'react-hot-toast';
import Divider from './Divider';
import SearchUser from './SearchUser';
import { useNavigate } from 'react-router-dom';

const Sidebar = () => {
    const user = useSelector(state => state.user);
    const socketConnection = useSelector(state => state.user.socketConnection);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [editUserOpen, setEditUserOpen] = useState(false);
    const [openSearchUser, setOpenSearchUser] = useState(false);
    const [allUser, setAllUser] = useState([]);

    useEffect(() => {
        if (!socketConnection || !user?._id) return;

        // Handler for 'conversation' events from server
        const handleConversation = (data) => {
            const conversationUserData = data.map((conv) => {
                const senderId = conv.sender?._id?.toString();
                const receiverId = conv.receiver?._id?.toString();

                if (senderId === receiverId) {
                    // Conversation with self
                    return {
                        ...conv,
                        sentTo: conv.sender,
                        sentBy: conv.receiver,
                        self: true,
                        sent: true
                    };
                } else if (senderId === user._id?.toString()) {
                    // User sent the conversation
                    return {
                        ...conv,
                        sentTo: conv.receiver,
                        sentBy: conv.sender,
                        self: false,
                        sent: true
                    };
                } else {
                    // User received the conversation
                    return {
                        ...conv,
                        sentTo: conv.sender,
                        sentBy: conv.receiver,
                        self: false,
                        sent: false
                    };
                }
            });
            setAllUser(conversationUserData);
        };

        // Request conversation list for current user
        socketConnection.emit('sidebar', user._id);
        socketConnection.on('conversation', handleConversation);

        // Cleanup to avoid duplicate listeners
        return () => {
            socketConnection.off('conversation', handleConversation);
        };
    }, [socketConnection, user._id]);

    const handleLogout = () => {
        dispatch(logout());
        toast.success("Logged Out");
        navigate("/email");
        localStorage.clear();
    };

    return (
        <div className='w-full h-full grid grid-cols-[48px_1fr] bg-white'>
            <div className='bg-slate-300 w-12 h-full rounded-tr-lg rounded-br-lg py-5 text-slate-600 flex flex-col justify-between'>
                <div>
                    <NavLink to="/" title='chat' 
                        className={({ isActive }) => `w-12 h-12 flex justify-center items-center cursor-pointer hover:bg-slate-200 rounded ${isActive && "bg-slate-200"}`}>
                        <BsChatDotsFill size={25} />
                    </NavLink>
                    <div title='add Friend' onClick={() => setOpenSearchUser(true)}
                        className='w-12 h-12 flex justify-center items-center cursor-pointer hover:bg-slate-200 rounded'>
                        <FaUserPlus size={25} />
                    </div>
                </div>
                <div className='flex flex-col items-center'>
                    <button className='mx-auto cursor-pointer' title={user?.name} onClick={() => setEditUserOpen(true)}>
                        <Avatar width={38} height={38} name={user.name} imageUrl={user?.profile_pic} userId={user?._id} />
                    </button>
                    <button title='logout' onClick={handleLogout}
                        className='w-12 h-12 flex justify-center items-center cursor-pointer hover:bg-slate-200 rounded'>
                        <FaPowerOff size={24} />
                    </button>
                </div>
            </div>
            <div className='w-full'>
                <div className='h-16 flex items-center'>
                    <h2 className='text-xl font-bold p-4 text-slate-800 h-16'>Message</h2>
                </div>
                <Divider />
                <div className='h-[calc(100vh-65px)] overflow-x-hidden overflow-y-auto scrollbar'>
                    {allUser.length === 0 && (
                        <div className='flex flex-col items-center mt-10'>
                            <FaLocationArrow className='text-green-600' size={50} />
                            <p className='text-lg text-center text-slate-400 mt-4'>Explore Users to start a conversation</p>
                        </div>
                    )}
                    {allUser.map((conv) => (
                        <NavLink
                            to={`/${conv.sentTo?._id}`}
                            key={conv._id || conv.sentTo?._id}
                            className='flex flex-row gap-2 p-2 border border-transparent cursor-pointer hover:bg-green-200 hover:rounded'
                        >
                            <Avatar
                                imageUrl={conv.sentTo?.profile_pic}
                                name={conv.sentTo?.name}
                                width={45}
                                height={45}
                                userId={conv.sentTo?._id}
                            />
                            <div>
                                <h3 className='text-ellipsis line-clamp-1 font-semibold'>
                                    {conv.sentTo?.name} {conv.self && "(You)"}
                                </h3>
                                <div className='text-slate-500 text-sm flex items-center gap-1'>
                                    {conv.lastMsg?.imageUrl && (
                                        <div className='flex flex-row gap-2 items-center'>
                                            <FaImage />
                                            {!conv.lastMsg?.text && <span>Image</span>}
                                        </div>
                                    )}
                                    {conv.lastMsg?.videoUrl && (
                                        <div className='flex flex-row gap-2 items-center'>
                                            <PiVideoFill />
                                            {!conv.lastMsg?.text && <span>Video</span>}
                                        </div>
                                    )}
                                    <p className='text-sm text-slate-500 text-ellipsis line-clamp-1'>
                                        {conv.lastMsg?.text}
                                    </p>
                                </div>
                            </div>
                            {!conv.self && !conv.sent && conv.unseenMsg > 0 && (
                                <p className='text-xs w-6 h-6 flex justify-center items-center text-white ml-auto p-1 bg-primary font-semibold rounded-full'>
                                    {conv.unseenMsg}
                                </p>
                            )}
                        </NavLink>
                    ))}
                </div>
            </div>
            {editUserOpen && <EditUserDetails onClose={() => setEditUserOpen(false)} user={user} />}
            {openSearchUser && <SearchUser onClose={() => setOpenSearchUser(false)} />}
        </div>
    );
};

export default Sidebar;
