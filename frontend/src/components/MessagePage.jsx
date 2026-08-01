// MessagePage.jsx
import React, { useEffect, useState, useRef } from 'react'
import { useSelector } from 'react-redux';
import { useParams, Link } from 'react-router-dom'
import Avatar from './Avatar';
import { BsThreeDotsVertical } from "react-icons/bs";
import { FaAngleLeft, FaPlus } from "react-icons/fa";
import { FaImage } from "react-icons/fa6";
import { PiVideoFill } from "react-icons/pi";
import { IoIosClose } from "react-icons/io";
import uploadFile from '../helpers/uploadFile';
import CircularLoading from './CircularLoading';
import backgroundImg from '../assets/backgroundimg.jpg'
import { LuSendHorizontal } from "react-icons/lu";
import moment from 'moment/moment';

const MessagePage = () => {
  const params = useParams();                     // params.userId = selected user id
  const socketConnection = useSelector(state => state.user.socketConnection);
  const user = useSelector(state => state.user);
  const [allMessage, setAllMessage] = useState([]);
  const [dataUser, setDataUser] = useState({ name: "", email: "", profile_pic: "", online: false, _id: "" });
  const [message, setMessage] = useState({ text: "", imageUrl: "", videoUrl: "" });
  const [loading, setLoading] = useState(false);
  const [openImageVideoUpload, setOpenImageVideoUpload] = useState(false);
  const currentMessage = useRef(null);

  // Scroll to latest message whenever messages update
  useEffect(() => {
    currentMessage.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [allMessage]);

  // Fetch user info and previous messages on mount / user change
  useEffect(() => {
    if (!socketConnection) return;
    socketConnection.emit('message-page', params.userId);
    socketConnection.emit('seen', params.userId);

    const handleUser = (data) => setDataUser(data);
    const handleMessage = (data) => setAllMessage(data);

    socketConnection.on('message-user', handleUser);
    socketConnection.on('message', handleMessage);

    // Cleanup listeners on unmount or params.userId change
    return () => {
      socketConnection.off('message-user', handleUser);
      socketConnection.off('message', handleMessage);
    };
  }, [socketConnection, params.userId]);

  const handleUploadImageVideoOpen = () => {
    setOpenImageVideoUpload(!openImageVideoUpload);
  };
  const handleClearUploadImage = () => setMessage(prev => ({ ...prev, imageUrl: "" }));
  const handleClearUploadVideo = () => setMessage(prev => ({ ...prev, videoUrl: "" }));

  const handleUploadImage = async (e) => {
    const file = e.target.files[0];
    setOpenImageVideoUpload(false);
    setLoading(true);
    const uploadResponse = await uploadFile(file);
    setLoading(false);
    setMessage(prev => ({ ...prev, imageUrl: uploadResponse.url }));
  };

  const handleUploadVideo = async (e) => {
    const file = e.target.files[0];
    setOpenImageVideoUpload(false);
    setLoading(true);
    const uploadResponse = await uploadFile(file);
    setLoading(false);
    setMessage(prev => ({ ...prev, videoUrl: uploadResponse.url }));
  };

  const handleOnChange = (e) => {
    setMessage(prev => ({ ...prev, text: e.target.value }));
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (message.text || message.imageUrl || message.videoUrl) {
      socketConnection?.emit('new-message', {
        sender: user._id,
        receiver: params.userId,
        text: message.text,
        imageUrl: message.imageUrl,
        videoUrl: message.videoUrl,
        msgByUserId: user._id
      });
    }
    setOpenImageVideoUpload(false);
    setMessage({ text: "", imageUrl: "", videoUrl: "" });
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-no-repeat bg-cover" style={{ backgroundImage: `url(${backgroundImg})` }}>
      {/* Header */}
      <header className='h-16 bg-white flex items-center justify-between px-3 shrink-0'>
        <div className='flex items-center gap-3'>
          <Link to={"/"} className='lg:hidden'><FaAngleLeft size={25} /></Link>
          <Avatar width={50} height={50} imageUrl={dataUser.profile_pic} name={dataUser.name} userId={dataUser._id} />
          <div>
            <h3 className='font-semibold text-lg'>{dataUser.name}</h3>
            <p className='-mt-1'>
              {dataUser.online ? 
                 <span className='text-primary text-sm'>online</span> : 
                 <span className='text-slate-400 text-sm'>offline</span>
              }
            </p>
          </div>
        </div>
        <BsThreeDotsVertical size={25} className='cursor-pointer hover:text-primary' />
      </header>

      {/* Message List */}
      <section className='relative flex-1 bg-slate-400/25 overflow-x-hidden overflow-y-auto scrollbar-hide [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-100 [&::-webkit-scrollbar-thumb]:bg-slate-400 [&::-webkit-scrollbar-thumb]:rounded-full'>
        <div className='flex flex-col gap-2 py-2 mx-2'>
          {allMessage.map((msg) => (
            <div
              key={msg._id || msg.createdAt}
              className={`p-1 rounded w-fit ${user._id === msg.msgByUserId ? "ml-auto bg-teal-100" : "bg-white"}`}
            >
              {msg.imageUrl && (
                <img src={msg.imageUrl} alt="sent" className="w-60 h-auto object-contain rounded-md m-2" />
              )}
              {msg.videoUrl && (
                <video src={msg.videoUrl} controls className="w-60 h-auto object-contain rounded-md m-2" />
              )}
              {msg.text && <p className='px-1 py-1'>{msg.text}</p>}
              <p className='text-xs ml-auto w-fit'>{moment(msg.createdAt).format('hh:mm A')}</p>
            </div>
          ))}
          <div ref={currentMessage} /> {/* Dummy div to scroll into view */}
        </div>

        {/* Preview uploaded image */}
        {message.imageUrl && (
          <div className='w-full h-full sticky bottom-0 flex justify-center items-center bg-white/70'>
            <button onClick={handleClearUploadImage} className='absolute top-1 right-2 text-red-600'>
              <IoIosClose size={24} />
            </button>
            <img src={message.imageUrl} alt="Uploaded" className='h-full max-h-48 object-contain m-2' />
          </div>
        )}
        {/* Preview uploaded video */}
        {message.videoUrl && (
          <div className='w-full h-full sticky bottom-0 flex justify-center items-center bg-white/70'>
            <button onClick={handleClearUploadVideo} className='absolute top-1 right-2 text-red-600'>
              <IoIosClose size={24} />
            </button>
            <video src={message.videoUrl} className='h-full max-h-48 object-contain m-2' controls muted />
          </div>
        )}
        {loading && (
          <div className='absolute inset-0 flex items-center justify-center bg-white/50'>
            <CircularLoading height={80} width={80} />
          </div>
        )}
      </section>

      {/* Message Input */}
      <section className='h-16 bg-white shrink-0 flex items-center px-4'>
        <button onClick={handleUploadImageVideoOpen}
                className='flex justify-center items-center w-10 h-10 rounded-full hover:bg-primary hover:text-white'>
          <FaPlus size={20} />
        </button>
        {openImageVideoUpload && (
          <div className='absolute bottom-16 w-28 bg-white shadow rounded p-2'>
            <form>
              <label htmlFor='uploadImage' className='flex items-center p-2 gap-3 hover:bg-slate-200 cursor-pointer'>
                <FaImage size={18} className='text-primary' /><span>Image</span>
              </label>
              <label htmlFor="uploadVideo" className='flex items-center p-2 gap-3 hover:bg-slate-200 cursor-pointer'>
                <PiVideoFill size={18} className='text-purple-500' /><span>Video</span>
              </label>
              <input className='hidden' type="file" id='uploadImage' onChange={handleUploadImage} />
              <input className='hidden' type="file" id='uploadVideo' onChange={handleUploadVideo} />
            </form>
          </div>
        )}
        <form onSubmit={handleSendMessage} className='h-full w-full flex items-center gap-2'>
          <input
            type="text"
            placeholder='Type message...'
            value={message.text}
            onChange={handleOnChange}
            className='py-1 px-4 outline-none w-full h-full'
          />
          <button type="submit" className='text-primary hover:text-secondary w-12 flex justify-center items-center'>
            <LuSendHorizontal size={30} />
          </button>
        </form>
      </section>
    </div>
  );
};

export default MessagePage;
