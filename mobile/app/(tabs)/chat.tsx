import { useMemo, useState, useCallback, useRef } from 'react';
import { FlatList, StyleSheet, TouchableOpacity, View, ActivityIndicator, RefreshControl, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { API_ORIGIN } from '@/constants/api';

const API_BASE_URL = API_ORIGIN;

type ConversationInfo = {
  id: number;
  otherUser: {
    id: number;
    name: string;
    profilePicture: string | null;
  };
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  createdAt: string;
};

export default function ChatListScreen() {
  const router = useRouter();

  const [conversations, setConversations] = useState<ConversationInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Follow Figma (force the light palette for now).
  const backgroundColor = Colors.light.background;
  const ink = Colors.light.text;
  const accent = Colors.light.amber;

  const separatorColor = useMemo(() => 'rgba(20, 20, 19, 0.15)', []);
  const secondaryText = useMemo(() => 'rgba(20, 20, 19, 0.6)', []);

  const inFlightRef = useRef(false);

  const fetchConversations = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/conversations`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setConversations(data.content || []);
      } else {
        console.error('Failed to fetch conversations');
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
      inFlightRef.current = false;
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchConversations();
      const intervalId = setInterval(fetchConversations, 3000);
      return () => clearInterval(intervalId);
    }, [fetchConversations])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchConversations();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Messages</Text>
        <TouchableOpacity style={styles.plusButton} activeOpacity={0.8}>
          <IconSymbol name="plus" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {loading && !refreshing ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={accent} />
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent} />
          }
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 40 }}>
              <ThemedText style={{ color: secondaryText }}>
                To start a conversation, search for a user and click {"'Message'."}
              </ThemedText>
            </View>
          }
          ItemSeparatorComponent={() => (
            <View style={[styles.separator, { backgroundColor: separatorColor }]} />
          )}
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.row}
              onPress={() =>
                router.push({
                  pathname: '/chat/[id]',
                  params: { id: String(item.id), name: item.otherUser.name },
                } as any)
              }
            >
              <View style={styles.rowText}>
                <ThemedText style={[styles.name, { color: ink }]}>{item.otherUser.name}</ThemedText>
                <ThemedText
                  style={[styles.preview, { color: secondaryText }]}
                  numberOfLines={1}
                >
                  {item.lastMessage || 'No messages yet'}
                </ThemedText>
              </View>

              {item.unreadCount > 0 ? (
                <View style={[styles.newBadge, { borderColor: accent }]}>
                  <ThemedText style={[styles.newBadgeText, { color: accent }]}>new</ThemedText>
                </View>
              ) : null}
            </TouchableOpacity>
          )}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    marginBottom: 24,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
  },
  plusButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F4B400',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 40,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  rowText: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
  },
  preview: {
    fontSize: 14,
  },
  newBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  newBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'lowercase',
  },
  separator: {
    height: 1,
    width: '100%',
  },
});
