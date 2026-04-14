// app/(tabs)/chat.tsx — Phase 3: Full Real-time Chat
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { io, Socket } from 'socket.io-client';
import { useThemeStore } from '../../store/theme.store';
import { useAuthStore }  from '../../store/auth.store';
import { useChatStore, ChatMessage } from '../../store/chat.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';

const REACTIONS = ['❤️','😊','😂','🙏','💕','👍'];

// ── Message Bubble ─────────────────────────────────────────────────────────────
function MessageBubble({
  msg, isMe, partnerName, onReact, onReply, onDelete,
}: {
  msg: ChatMessage; isMe: boolean; partnerName: string;
  onReact: (id: string, emoji: string) => void;
  onReply: (msg: ChatMessage) => void;
  onDelete: (id: string) => void;
}) {
  const { colors } = useThemeStore();
  const [showActions, setShowActions] = useState(false);

  const reactionEntries = Object.entries(msg.reactions ?? {});
  const bgColor = isMe ? colors.primary : colors.bgSurface;
  const txtColor = isMe ? '#FFF' : colors.textPrimary;

  return (
    <View style={[bS.row, isMe ? bS.rowMe : bS.rowPartner]}>
      <TouchableOpacity
        onLongPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setShowActions(true); }}
        onPress={() => setShowActions(false)}
        activeOpacity={0.85}
        style={[bS.bubble, { backgroundColor: bgColor, alignSelf: isMe ? 'flex-start' : 'flex-end' }]}
      >
        {/* Reply preview */}
        {msg.replyTo && (
          <View style={[bS.replyPreview, { backgroundColor: isMe ? 'rgba(255,255,255,0.15)' : colors.bgCard }]}>
            <Text style={[bS.replyText, { color: isMe ? 'rgba(255,255,255,0.7)' : colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              ↩ رد
            </Text>
          </View>
        )}

        {/* Session invite card */}
        {msg.type === 'session_invite' ? (
          <View style={bS.inviteCard}>
            <Text style={{ fontSize: 24 }}>🕌</Text>
            <Text style={[bS.inviteText, { color: txtColor, fontFamily: Typography.fontFamily.arabic }]}>
              {msg.text}
            </Text>
            <View style={bS.inviteBtns}>
              <TouchableOpacity style={[bS.inviteBtn, { backgroundColor: colors.success }]}>
                <Text style={[bS.inviteBtnTxt, { fontFamily: Typography.fontFamily.arabic }]}>قبول ✓</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[bS.inviteBtn, { backgroundColor: colors.error }]}>
                <Text style={[bS.inviteBtnTxt, { fontFamily: Typography.fontFamily.arabic }]}>رفض ✗</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <Text style={[bS.msgText, { color: txtColor, fontFamily: Typography.fontFamily.arabic }]}>
            {msg.text}
          </Text>
        )}

        <Text style={[bS.time, { color: isMe ? 'rgba(255,255,255,0.6)' : colors.textMuted }]}>
          {new Date(msg.createdAt).toLocaleTimeString('ar-SA', { hour:'2-digit', minute:'2-digit' })}
          {isMe && (msg.read ? ' ✓✓' : ' ✓')}
        </Text>
      </TouchableOpacity>

      {/* Reactions display */}
      {reactionEntries.length > 0 && (
        <View style={[bS.reactions, isMe ? { alignSelf:'flex-start' } : { alignSelf:'flex-end' }]}>
          {reactionEntries.map(([uid, emoji]) => (
            <Text key={uid} style={{ fontSize: 16 }}>{emoji}</Text>
          ))}
        </View>
      )}

      {/* Actions popup */}
      {showActions && (
        <View style={[bS.actionsPopup, { backgroundColor: colors.bgCard, borderColor: colors.border }, isMe ? bS.actionsMe : bS.actionsPartner]}>
          <View style={bS.reactionsRow}>
            {REACTIONS.map(e => (
              <TouchableOpacity key={e} onPress={() => { onReact(msg.id, e); setShowActions(false); }} style={bS.reactBtn}>
                <Text style={{ fontSize: 22 }}>{e}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={[bS.actionsDivider, { backgroundColor: colors.border }]} />
          <TouchableOpacity style={bS.actionItem} onPress={() => { onReply(msg); setShowActions(false); }}>
            <Text style={[bS.actionTxt, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>↩ رد</Text>
          </TouchableOpacity>
          {isMe && (
            <TouchableOpacity style={bS.actionItem} onPress={() => { onDelete(msg.id); setShowActions(false); }}>
              <Text style={[bS.actionTxt, { color: colors.error, fontFamily: Typography.fontFamily.arabic }]}>🗑 حذف</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const bS = StyleSheet.create({
  row:           { marginVertical: 4, paddingHorizontal: Spacing[4] },
  rowMe:         { alignItems: 'flex-start' }, // RTL: flex-start = يمين الشاشة (رسائلي على اليمين)
  rowPartner:    { alignItems: 'flex-end' },   // RTL: flex-end = يسار الشاشة (رسائل الشريك على اليسار)
  bubble:        { maxWidth: '78%', borderRadius: Radius.xl, padding: Spacing[4], gap: Spacing[1] },
  replyPreview:  { borderRadius: Radius.sm, padding: Spacing[2], marginBottom: Spacing[2] },
  replyText:     { fontSize: Typography.fontSize.xs },
  msgText:       { fontSize: Typography.fontSize.base, lineHeight: 22, textAlign: 'right' },
  time:          { fontSize: Typography.fontSize.xs, textAlign: 'right' },
  reactions:     { flexDirection: 'row', gap: 2, marginTop: 2 },
  actionsPopup:  { position:'absolute', top:-60, zIndex:99, borderRadius: Radius.lg, borderWidth:1, padding: Spacing[3], gap: Spacing[2] },
  actionsMe:     { left: 0 },  // RTL: رسائلي على اليمين، القائمة تبدأ من اليسار
  actionsPartner:{ right: 0 }, // RTL: رسائل الشريك على اليسار، القائمة تبدأ من اليمين
  reactionsRow:  { flexDirection: 'row', gap: Spacing[2] },
  reactBtn:      { padding: 4 },
  actionsDivider:{ height: 1, marginVertical: 2 },
  actionItem:    { padding: Spacing[2] },
  actionTxt:     { fontSize: Typography.fontSize.sm },
  inviteCard:    { alignItems: 'center', gap: Spacing[3] },
  inviteText:    { fontSize: Typography.fontSize.sm, textAlign: 'center' },
  inviteBtns:    { flexDirection: 'row', gap: Spacing[3] },
  inviteBtn:     { borderRadius: Radius.full, paddingHorizontal: Spacing[4], paddingVertical: 8 },
  inviteBtnTxt:  { color: '#FFF', fontWeight: '700', fontSize: Typography.fontSize.sm },
});

// ── Main Chat Screen ───────────────────────────────────────────────────────────
export default function ChatScreen() {
  const { colors } = useThemeStore();
  const { user }   = useAuthStore();
  const {
    messages, partnerTyping, partnerOnline,
    setMessages, addMessage, updateReaction, removeMessage,
    setPartnerTyping, setPartnerOnline, setLoading, setReplyingTo, replyingTo,
  } = useChatStore();

  const [text,         setText]         = useState('');
  const [sendingLove,  setSendingLove]  = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const socketRef   = useRef<Socket | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const coupleId = user?.coupleId ?? '';
  const myUid    = user?.id ?? '';

  const getToken = async () => {
    const { firebaseAuth } = await import('../../lib/firebase');
    return firebaseAuth.currentUser?.getIdToken() ?? '';
  };

  // Socket.io connection for real-time
  useEffect(() => {
    if (!coupleId || !myUid) return;
    const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

    getToken().then((token) => {
      const socket = io(apiUrl, {
        auth: { token },
        transports: ['websocket'],
        reconnectionAttempts: 5,
      });
      socketRef.current = socket;

      socket.emit('chat:join', { coupleId, userId: myUid });

      socket.on('chat:message_received', (msg: ChatMessage) => {
        if (msg.senderId !== myUid) addMessage(msg);
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
      });
      socket.on('chat:partner_typing', ({ isTyping }: { isTyping: boolean }) => setPartnerTyping(isTyping));
      socket.on('chat:partner_online', ({ userId }: { userId: string }) => setPartnerOnline(true));
      socket.on('chat:partner_offline', ({ userId }: { userId: string }) => setPartnerOnline(false));
      socket.on('chat:reaction_updated', ({ messageId, userId, emoji }: { messageId: string; userId: string; emoji: string }) => {
        updateReaction(messageId, userId, emoji);
      });
    });

    return () => {
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [coupleId, myUid]);

  // Emit typing indicator
  const handleTextChange = useCallback((val: string) => {
    setText(val);
    if (!socketRef.current || !coupleId) return;
    socketRef.current.emit('chat:typing', { coupleId, userId: myUid, isTyping: true });
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socketRef.current?.emit('chat:typing', { coupleId, userId: myUid, isTyping: false });
    }, 1500);
  }, [coupleId, myUid]);

  // Load messages
  useEffect(() => {
    if (!coupleId) return;
    const loadMessages = async () => {
      try {
        const token = await getToken();
        const res   = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/chat/messages/${coupleId}?limit=50`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setMessages(data.messages ?? []);
      } catch {}
    };
    loadMessages();
  }, [coupleId]);

  // Send message
  const handleSend = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed || !coupleId) return;
    setText('');
    try {
      const token = await getToken();
      const res   = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/chat/messages`, {
        method:  'POST',
        headers: { 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
        body: JSON.stringify({ coupleId, text: trimmed, replyTo: replyingTo?.id ?? null }),
      });
      const data = await res.json();
      addMessage(data.message);
      setReplyingTo(null);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    } catch { Alert.alert('خطأ', 'تعذر إرسال الرسالة'); }
  }, [text, coupleId, replyingTo]);

  const handleReact = useCallback(async (messageId: string, emoji: string) => {
    try {
      const token = await getToken();
      await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/chat/react`, {
        method:  'POST',
        headers: { 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
        body: JSON.stringify({ coupleId, messageId, emoji }),
      });
      updateReaction(messageId, myUid, emoji);
    } catch {}
  }, [coupleId, myUid]);

  const handleDelete = useCallback(async (messageId: string) => {
    Alert.alert('حذف الرسالة', 'هل تريد حذف هذه الرسالة؟', [
      { text:'إلغاء', style:'cancel' },
      {
        text:'حذف', style:'destructive',
        onPress: async () => {
          try {
            const token = await getToken();
            await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/chat/messages/${coupleId}/${messageId}`, {
              method:  'DELETE',
              headers: { Authorization:`Bearer ${token}` },
            });
            removeMessage(messageId);
          } catch {}
        },
      },
    ]);
  }, [coupleId]);

  const handleLoveTap = useCallback(async () => {
    setSendingLove(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setSendingLove(false), 1000);
    // Send via chat as special message
    try {
      const token = await getToken();
      const res   = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/chat/messages`, {
        method:  'POST',
        headers: { 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
        body: JSON.stringify({ coupleId, text:'💕', type:'text' }),
      });
      const data = await res.json();
      addMessage(data.message);
    } catch {}
  }, [coupleId]);

  const partnerName = user?.role === 'husband' ? 'زوجتي' : 'زوجي';

  return (
    <KeyboardAvoidingView
      style={[s.screen, { backgroundColor: colors.bgDeep }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>

        {/* Header */}
        <View style={[s.header, { backgroundColor: colors.bgDeep, borderBottomColor: colors.border }]}>
          <View style={s.headerActions}>
            <TouchableOpacity style={[s.iconBtn, { backgroundColor: colors.bgSurface }]}>
              <Text style={{ fontSize: 18 }}>📞</Text>
            </TouchableOpacity>
          </View>
          <View style={s.headerCenter}>
            <View style={[s.avatar, { backgroundColor: colors.primary }]}>
              <Text style={{ fontSize: 20 }}>{user?.role === 'husband' ? '👩' : '👨'}</Text>
            </View>
            <View>
              <Text style={[s.headerName, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
                {partnerName}
              </Text>
              <Text style={[s.headerStatus, { color: partnerOnline ? colors.success : colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                {partnerTyping ? 'يكتب...' : partnerOnline ? '🟢 متصل' : '⚫ غير متصل'}
              </Text>
            </View>
          </View>
          <TouchableOpacity style={[s.iconBtn, { backgroundColor: colors.bgSurface }]} onPress={() => {}}>
            <Text style={{ fontSize: 18 }}>⋮</Text>
          </TouchableOpacity>
        </View>

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ paddingVertical: Spacing[4] }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => (
            <MessageBubble
              msg={item}
              isMe={item.senderId === myUid}
              partnerName={partnerName}
              onReact={handleReact}
              onReply={setReplyingTo}
              onDelete={handleDelete}
            />
          )}
          ListEmptyComponent={() => (
            <View style={s.emptyWrap}>
              <Text style={{ fontSize: 56 }}>💬</Text>
              <Text style={[s.emptyText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                ابدأ المحادثة مع شريك حياتك 💕
              </Text>
            </View>
          )}
        />

        {/* Reply preview bar */}
        {replyingTo && (
          <View style={[s.replyBar, { backgroundColor: colors.bgSurface, borderTopColor: colors.border }]}>
            <TouchableOpacity onPress={() => setReplyingTo(null)}>
              <Text style={{ color: colors.error, fontSize: 20 }}>✕</Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={[s.replyBarLabel, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>رد على:</Text>
              <Text style={[s.replyBarText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]} numberOfLines={1}>
                {replyingTo.text}
              </Text>
            </View>
          </View>
        )}

        {/* Input bar */}
        <View style={[s.inputBar, { backgroundColor: colors.bgCard, borderTopColor: colors.border }]}>
          <TouchableOpacity
            style={[s.loveBtn, { backgroundColor: sendingLove ? colors.accent : colors.bgSurface }]}
            onPress={handleLoveTap}
          >
            <Text style={{ fontSize: 22 }}>{sendingLove ? '💕' : '❤️'}</Text>
          </TouchableOpacity>

          <TextInput
            style={[s.input, { backgroundColor: colors.bgSurface, color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}
            value={text}
            onChangeText={handleTextChange}
            placeholder="اكتب رسالة..."
            placeholderTextColor={colors.textMuted}
            multiline
            textAlign="right"
            maxLength={500}
          />

          <TouchableOpacity
            style={[s.sendBtn, { backgroundColor: text.trim() ? colors.primary : colors.bgSurface }]}
            onPress={handleSend}
            disabled={!text.trim()}
          >
            <Text style={{ fontSize: 20 }}>▶</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:Spacing[4], paddingTop:52, paddingBottom:Spacing[3], borderBottomWidth:1 },
  headerCenter: { flexDirection:'row', alignItems:'center', gap:Spacing[3] },
  headerName:   { fontSize:Typography.fontSize.md, fontWeight:'700' },
  headerStatus: { fontSize:Typography.fontSize.xs },
  headerActions:{ flexDirection:'row', gap:Spacing[2] },
  avatar:  { width:40, height:40, borderRadius:20, alignItems:'center', justifyContent:'center' },
  iconBtn: { width:36, height:36, borderRadius:18, alignItems:'center', justifyContent:'center' },
  emptyWrap: { flex:1, alignItems:'center', justifyContent:'center', paddingTop:80, gap:Spacing[4] },
  emptyText: { fontSize:Typography.fontSize.base, textAlign:'center' },
  replyBar: { flexDirection:'row', alignItems:'center', paddingHorizontal:Spacing[4], paddingVertical:Spacing[3], gap:Spacing[3], borderTopWidth:1 },
  replyBarLabel:{ fontSize:Typography.fontSize.xs, fontWeight:'600' },
  replyBarText: { fontSize:Typography.fontSize.xs },
  inputBar: { flexDirection:'row', alignItems:'flex-end', gap:Spacing[2], paddingHorizontal:Spacing[4], paddingVertical:Spacing[3], borderTopWidth:1 },
  loveBtn: { width:44, height:44, borderRadius:22, alignItems:'center', justifyContent:'center' },
  input:   { flex:1, borderRadius:Radius.xl, paddingHorizontal:Spacing[4], paddingVertical:Spacing[3], maxHeight:120, fontSize:Typography.fontSize.base },
  sendBtn: { width:44, height:44, borderRadius:22, alignItems:'center', justifyContent:'center' },
});
