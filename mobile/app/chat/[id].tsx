import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useUser } from '../../contexts/UserContext';
import { OfferCard } from '../../components/OfferCard';
import { API_ORIGIN } from '@/constants/api';

const API_BASE_URL = API_ORIGIN;

type MessageInfo = {
  id: number;
  senderId: number;
  senderName: string;
  content: string;
  isRead: boolean;
  createdAt: string;
  type?: string;
  offerId?: number;
};

export default function ChatDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; name?: string; draft?: string }>();
  const conversationId = params.id;
  const { user } = useUser();

  const [messages, setMessages] = useState<MessageInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const initialDraft = typeof params.draft === 'string' ? params.draft : '';
  const [draft, setDraft] = useState(initialDraft);
  const [sending, setSending] = useState(false);
  
  const scrollViewRef = useRef<ScrollView>(null);

  // Follow Figma (force the light palette for now).
  const backgroundColor = Colors.light.background;
  const ink = Colors.light.text;
  const accent = Colors.light.amber;

  const secondaryText = useMemo(() => 'rgba(20, 20, 19, 0.6)', []);
  const dividerColor = useMemo(() => 'rgba(20, 20, 19, 0.15)', []);

  const chatName = typeof params.name === 'string' && params.name.trim() ? params.name : 'Chat';

  const fetchMessages = useCallback(async () => {
    if (!conversationId) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/conversations/${conversationId}/messages`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.content || []);
      } else {
        console.error('Failed to fetch messages');
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  const markAsRead = useCallback(async () => {
    if (!conversationId) return;
    try {
      await fetch(`${API_BASE_URL}/api/v1/conversations/${conversationId}/mark-read`, {
        method: 'PATCH',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  }, [conversationId]);

  useFocusEffect(
    useCallback(() => {
      if (!conversationId) return;

      setLoading(true);
      fetchMessages();
      markAsRead();

      const intervalId = setInterval(() => {
        fetchMessages();
        markAsRead();
      }, 3000);

      return () => clearInterval(intervalId);
    }, [conversationId, fetchMessages, markAsRead])
  );

  useEffect(() => {
    if (typeof params.draft !== 'string') return;
    const text = params.draft.trim();
    if (!text) return;
    setDraft((prev) => (prev.trim() ? prev : text));
  }, [params.draft]);

  const handleSend = async () => {
    if (!draft.trim() || sending) return;
    
    setSending(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/conversations/${conversationId}/messages`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: draft.trim() }),
      });
      if (res.ok) {
        const newMessage = await res.json();
        // Optimistically update or just re-fetch (we'll just append for speed)
        setMessages((prev) => [...prev, newMessage]);
        setDraft('');
        setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
      } else {
        console.error('Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const formatTime = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            hitSlop={10}
            activeOpacity={0.85}
          >
            <IconSymbol name="chevron.left" size={22} color={ink} />
          </TouchableOpacity>

          <ThemedText style={[styles.chatWith, { color: secondaryText }]}>Chat with</ThemedText>
        </View>

        <View style={styles.titleBlock}>
          <ThemedText style={[styles.title, { color: ink }]}>{chatName}</ThemedText>
        </View>

        <View style={[styles.divider, { backgroundColor: dividerColor }]} />

        {loading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color={accent} />
          </View>
        ) : (
          <ScrollView
            ref={scrollViewRef}
            style={styles.messages}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          >
            {messages.map((msg, idx) => {
              const isMe = msg.senderId === user?.id;
              
              // Only show timestamp if it's the first message or > 1 hr apart
              let showTimestamp = false;
              if (idx === 0) {
                showTimestamp = true;
              } else {
                const prev = new Date(messages[idx - 1].createdAt).getTime();
                const curr = new Date(msg.createdAt).getTime();
                if (curr - prev > 1000 * 60 * 60) showTimestamp = true;
              }

              return (
                <View key={String(msg.id)}>
                  {showTimestamp && (
                    <View style={styles.timestampRow}>
                      <ThemedText style={[styles.timestamp, { color: secondaryText }]}>
                        {formatTime(msg.createdAt)}
                      </ThemedText>
                    </View>
                  )}
                  {msg.type && msg.type !== 'TEXT' ? (
                    <OfferCard 
                      offerId={msg.offerId ?? null} 
                      messageType={msg.type} 
                      content={msg.content} 
                      isMe={isMe} 
                    />
                  ) : (
                    <View
                      style={[
                        isMe ? styles.bubbleRight : styles.bubbleLeft,
                        isMe ? { backgroundColor: accent } : { borderColor: accent },
                      ]}
                    >
                      <ThemedText style={[styles.bubbleText, { color: ink }]}>
                        {msg.content}
                      </ThemedText>
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.composerRow}>
          <View style={[styles.inputContainer, { backgroundColor: '#ffffff', borderColor: dividerColor }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              style={[styles.input, { color: ink }]}
              multiline
              placeholder="Type a message..."
              placeholderTextColor={secondaryText}
            />
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.sendButton, { backgroundColor: accent, opacity: draft.trim() ? 1 : 0.5 }]}
            onPress={handleSend}
            disabled={!draft.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color={ink} />
            ) : (
              <IconSymbol name="paperplane.fill" size={18} color={ink} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
    marginRight: 8,
  },
  chatWith: {
    marginLeft: 'auto',
    fontSize: 14,
    fontWeight: '600',
  },
  titleBlock: {
    paddingHorizontal: 16,
    paddingTop: 0,
    paddingBottom: 10,
    alignItems: 'flex-end',
  },
  title: {
    fontSize: 30,
    paddingTop: 10,
    marginTop: -15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  messages: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    gap: 12,
  },
  timestampRow: {
    alignItems: 'center',
    paddingBottom: 2,
  },
  timestamp: {
    fontSize: 12,
    fontWeight: '600',
  },
  bubbleLeft: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 14,
    maxWidth: '78%',
  },
  bubbleRight: {
    alignSelf: 'flex-end',
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 14,
    maxWidth: '78%',
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  inputContainer: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    maxHeight: 140,
  },
  input: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    padding: 0,
    margin: 0,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
