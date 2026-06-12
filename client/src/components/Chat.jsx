import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import { Send, Image, CheckCheck, Loader2, MessageSquare, Paperclip, MoreVertical } from 'lucide-react';

export default function Chat({ activeProperty, onCloseChat }) {
  const { user, profile } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loadingConv, setLoadingConv] = useState(true);
  const [loadingMsg, setLoadingMsg] = useState(false);
  const [isSending, setIsSending] = useState(false);
  
  // Typing indicator states
  const [isCounterpartTyping, setIsCounterpartTyping] = useState(false);
  const messagesEndRef = useRef(null);

  // Load user's conversations
  const loadConversations = async () => {
    if (!user) return;
    setLoadingConv(true);
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select('*');
      
      if (!error && data) {
        // Resolve profiles for details
        const enriched = await Promise.all(data.map(async (c) => {
          // Robust scanning for counterpart ID in either participants array or old column fields
          let counterpartId = null;
          if (c.participants && Array.isArray(c.participants)) {
            counterpartId = c.participants.find(id => id !== user.id);
          } else {
            counterpartId = c.landlord_id === user.id ? c.tenant_id : c.landlord_id;
          }

          if (!counterpartId) counterpartId = 'landlord-1-id'; // Safe fallback

          const { data: prof } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', counterpartId)
            .single();
          
          return {
            ...c,
            counterpart: prof || { full_name: 'Resident Agent', role: 'landlord', avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Resident' }
          };
        }));
        
        // Sort conversations by updated_at descending
        enriched.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
        setConversations(enriched);
      }
    } catch (e) {
      console.error("Failed to load conversations:", e);
    } finally {
      setLoadingConv(false);
    }
  };

  // Load messages for chosen conversation
  const loadMessages = async (conv) => {
    if (!conv) return;
    setLoadingMsg(true);
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conv.id)
        .order('created_at', { ascending: true });

      if (!error && data) {
        setMessages(data);
        
        // Update unread messages status to 'seen'
        const unread = data.filter(m => m.sender_id !== user.id && m.status !== 'seen');
        if (unread.length > 0) {
          await supabase
            .from('messages')
            .update({ status: 'seen' })
            .eq('conversation_id', conv.id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMsg(false);
    }
  };

  // Set up conversation if clicked via a specific listing
  useEffect(() => {
    const initChatFromProperty = async () => {
      if (!activeProperty || !user) return;

      const tenantId = user.id;
      // Assign either landlord or broker as the target counterpart
      const counterpartId = activeProperty.broker_id || activeProperty.landlord_id;

      if (tenantId === counterpartId) {
        alert("You cannot chat with yourself.");
        return;
      }

      // Check if conversation already exists by checking participants intersection
      const { data: convList } = await supabase
        .from('conversations')
        .select('*');

      const existing = convList?.find(c => 
        c.participants && 
        c.participants.includes(tenantId) && 
        c.participants.includes(counterpartId)
      );

      if (existing) {
        setSelectedConv(existing);
        await loadConversations();
        await loadMessages(existing);
      } else {
        // Create new conversation
        const { data: created, error } = await supabase
          .from('conversations')
          .insert({
            participants: [tenantId, counterpartId],
            last_message: 'Interested in property: ' + activeProperty.title
          })
          .select()
          .single();

        if (!error && created) {
          // Pre-populate with initial listing link message
          await supabase.from('messages').insert({
            conversation_id: created.id,
            sender_id: tenantId,
            text: `Interested in property: *${activeProperty.title}* at ${activeProperty.address}.`,
            status: 'seen'
          });

          // Send notification alert to recipient counterpart
          await supabase.from('notifications').insert({
            user_id: counterpartId,
            title: 'New Conversation Request',
            message: `A client is interested in chatting about ${activeProperty.title}.`,
            type: 'message'
          });

          setSelectedConv(created);
          await loadConversations();
          await loadMessages(created);
        }
      }
    };

    initChatFromProperty();
  }, [activeProperty]);

  useEffect(() => {
    loadConversations();
  }, [user]);

  useEffect(() => {
    if (selectedConv) {
      loadMessages(selectedConv);

      // Realtime listener integration
      const messageChannel = supabase
        .channel(`chat-messages-${selectedConv.id}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${selectedConv.id}`
        }, (payload) => {
          setMessages(prev => {
            if (prev.some(m => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
          
          if (payload.new.sender_id !== user.id) {
            supabase
              .from('messages')
              .update({ status: 'seen' })
              .eq('id', payload.new.id);
          }
        })
        .subscribe();

      return () => {
        supabase.removeChannel(messageChannel);
      };
    }
  }, [selectedConv]);

  // Scroll to bottom on updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedConv || isSending) return;

    const textToSend = inputText.trim();
    setInputText('');
    setIsSending(true);

    try {
      const optimisticMsg = {
        id: `opt-${Date.now()}`,
        conversation_id: selectedConv.id,
        sender_id: user.id,
        text: textToSend,
        created_at: new Date().toISOString(),
        status: 'sending'
      };

      setMessages(prev => [...prev, optimisticMsg]);

      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: selectedConv.id,
          sender_id: user.id,
          text: textToSend,
          status: 'delivered'
        })
        .select()
        .single();

      if (!error && data) {
        setMessages(prev => prev.map(m => m.id === optimisticMsg.id ? data : m));
        
        // Update unread notification for messages
        let counterpartId = selectedConv.participants?.find(id => id !== user.id) || 'landlord-1-id';
        await supabase.from('notifications').insert({
          user_id: counterpartId,
          title: 'New Message Recieved',
          message: textToSend.slice(0, 50),
          type: 'message'
        });
      }

      // Simulate typing indicator and replies from mock counterpart
      setIsCounterpartTyping(true);
      setTimeout(async () => {
        setIsCounterpartTyping(false);
        // Auto-reply simulation
        const autoReplyText = `Received. I will verify your inquiry regarding this scheduling detail shortly. Let's arrange a time.`;
        const { data: replyData } = await supabase.from('messages').insert({
          conversation_id: selectedConv.id,
          sender_id: selectedConv.participants?.find(id => id !== user.id) || 'landlord-1-id',
          text: autoReplyText,
          status: 'delivered'
        }).select().single();

        if (replyData) {
          setMessages(prev => [...prev, replyData]);
        }
        loadConversations();
      }, 2500);

    } catch (e) {
      console.error(e);
    } finally {
      setIsSending(false);
      loadConversations();
    }
  };

  // Progressive blur image uploads simulation
  const handleUploadImageSim = async () => {
    if (!selectedConv) return;
    setIsSending(true);

    const optimisticImgMsg = {
      id: `opt-img-${Date.now()}`,
      conversation_id: selectedConv.id,
      sender_id: user.id,
      text: null,
      image_url: 'BLURRED_PLACEHOLDER_LOADING',
      created_at: new Date().toISOString(),
      status: 'sending'
    };

    setMessages(prev => [...prev, optimisticImgMsg]);

    setTimeout(async () => {
      const { data } = await supabase
        .from('messages')
        .insert({
          conversation_id: selectedConv.id,
          sender_id: user.id,
          text: 'Uploaded property reference photo',
          image_url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
          status: 'delivered'
        })
        .select()
        .single();

      if (data) {
        setMessages(prev => prev.map(m => m.id === optimisticImgMsg.id ? data : m));
      }
      setIsSending(false);
      loadConversations();
    }, 2000);
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex bg-[#121212] border border-white/5 h-[80vh] rounded-lg overflow-hidden glass-panel shadow-md font-sans select-none">
      
      {/* Sidebar conversations list */}
      <div className="w-1/3 border-r border-white/5 flex flex-col">
        <div className="p-4 border-b border-white/5 bg-neutral-950 flex justify-between items-center">
          <h2 className="font-outfit text-white text-xs uppercase tracking-widest font-semibold">Active Channels</h2>
          <span className="text-[9px] uppercase tracking-wider text-white/40">{conversations.length} Logs</span>
        </div>
        <div className="flex-grow overflow-y-auto divide-y divide-white/5 bg-neutral-950/20">
          {loadingConv ? (
            <div className="p-12 text-center text-white/30 text-xs italic">Loading channels...</div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center text-white/30 text-xs italic">
              No conversations started. Click "Chat" on any listing to begin.
            </div>
          ) : (
            conversations.map((c) => {
              const active = selectedConv?.id === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedConv(c);
                    loadMessages(c);
                  }}
                  className={`w-full p-4 flex items-center space-x-3 text-left transition-colors duration-200 ${
                    active ? 'bg-white/5' : 'hover:bg-white/[0.01]'
                  }`}
                >
                  <img src={c.counterpart?.avatar_url} alt="" className="w-9 h-9 rounded-full border border-white/10 flex-shrink-0" />
                  <div className="flex-grow min-w-0">
                    <div className="flex justify-between items-baseline">
                      <p className="text-xs font-semibold text-white truncate">{c.counterpart?.full_name}</p>
                      <span className="text-[8px] text-white/40 uppercase tracking-widest">{c.counterpart?.role}</span>
                    </div>
                    <p className="text-[11px] text-white/60 truncate mt-1 font-light leading-snug">{c.last_message}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Main chat viewport */}
      <div className="w-2/3 flex flex-col justify-between bg-neutral-900/40">
        {selectedConv ? (
          <>
            {/* Header */}
            <div className="p-4 border-b border-white/5 bg-[#121212] flex justify-between items-center">
              <div className="flex items-center space-x-3">
                <img src={selectedConv.counterpart?.avatar_url} alt="" className="w-8 h-8 rounded-full border border-white/10" />
                <div>
                  <h3 className="text-xs font-semibold text-white">{selectedConv.counterpart?.full_name}</h3>
                  <p className="text-[9px] uppercase tracking-wider text-white/40">{selectedConv.counterpart?.role} Clearance</p>
                </div>
              </div>
              <MoreVertical size={16} className="text-white/40 cursor-pointer" />
            </div>

            {/* Messages box list */}
            <div className="flex-grow p-6 overflow-y-auto space-y-4">
              {loadingMsg ? (
                <div className="flex justify-center items-center h-full text-white/30 text-xs italic">
                  <Loader2 className="animate-spin mr-1.5" size={14} /> Fetching messages...
                </div>
              ) : (
                messages.map((m) => {
                  const isOwn = m.sender_id === user?.id;
                  const isBlur = m.image_url === 'BLURRED_PLACEHOLDER_LOADING';
                  return (
                    <div key={m.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                      <div className={`flex items-end space-x-2 max-w-[70%] ${isOwn ? 'flex-row-reverse space-x-reverse' : 'flex-row'}`}>
                        
                        {/* Text bubble */}
                        <div className={`p-3.5 rounded-lg text-xs leading-relaxed font-light ${
                          isOwn ? 'bg-white text-black font-normal' : 'bg-[#121212] border border-white/5 text-white'
                        }`}>
                          {m.text && <p className="whitespace-pre-wrap">{m.text}</p>}
                          
                          {/* Image Attachments */}
                          {m.image_url && (
                            <div className="relative mt-2 rounded overflow-hidden aspect-video w-60 border border-white/5 bg-neutral-950">
                              {isBlur ? (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                                  <Loader2 className="animate-spin text-white/40" size={16} />
                                </div>
                              ) : (
                                <img src={m.image_url} alt="" className="object-cover w-full h-full" />
                              )}
                            </div>
                          )}

                          <div className={`flex justify-end items-center mt-1.5 text-[8px] ${
                            isOwn ? 'text-black/50 font-normal' : 'text-white/30 font-light'
                          }`}>
                            <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            {isOwn && (
                              <span className="ml-1 flex-shrink-0">
                                {m.status === 'sending' ? (
                                  <Loader2 size={10} className="animate-spin text-neutral-400" />
                                ) : (
                                  <CheckCheck size={10} className={m.status === 'seen' ? 'text-blue-500' : 'text-neutral-400'} />
                                )}
                              </span>
                            )}
                          </div>
                        </div>

                      </div>
                    </div>
                  );
                })
              )}
              
              {/* Typing indicators */}
              {isCounterpartTyping && (
                <div className="flex justify-start">
                  <div className="p-3 bg-[#121212] border border-white/5 rounded-lg text-white/40 text-[10px] tracking-wide flex items-center space-x-1.5">
                    <Loader2 size={10} className="animate-spin" />
                    <span>{selectedConv.counterpart?.full_name} is typing...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input message form */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-white/5 flex items-center space-x-2 bg-neutral-950">
              <button
                type="button"
                onClick={handleUploadImageSim}
                className="p-2.5 text-white/50 hover:text-white bg-white/5 rounded-md border border-white/10 hover:bg-white/10 transition-colors"
                title="Upload Photo"
              >
                <Image size={15} />
              </button>
              
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type your message with elegance..."
                className="flex-grow glass-input text-xs text-white px-4 py-2.5 rounded-md focus:border-white/30 focus:outline-none bg-white/5 font-light"
              />
              
              <button
                type="submit"
                disabled={!inputText.trim()}
                className="p-2.5 bg-white disabled:bg-white/20 text-black rounded-md hover:bg-white/90 transition-colors"
              >
                <Send size={15} />
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-white/20 space-y-3">
            <MessageSquare size={36} className="text-white/10 animate-pulse" />
            <p className="text-[10px] uppercase tracking-widest font-light">Select a conversation channel</p>
          </div>
        )}
      </div>
    </div>
  );
}
